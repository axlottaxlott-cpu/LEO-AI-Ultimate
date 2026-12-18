"""
GPT ALL-TOOLS STUDIO (single file, automatic knowledge base)
------------------------------------------------------------
Uses the OpenAI Responses API with built-in tools:
- Web search
- File search with automatic vector store creation
- Code interpreter
- Image generation

Run:
    pip install streamlit openai python-dotenv
    streamlit run gpt_all_tools.py

Environment:
    OPENAI_API_KEY=sk-...
    OPENAI_MODEL=gpt-5
"""

import base64
import os

import streamlit as st
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

MODEL = os.getenv("OPENAI_MODEL", "gpt-5")

# -----------------------------
# Client
# -----------------------------
def get_client():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("Set OPENAI_API_KEY in your .env file.")
    return OpenAI(api_key=api_key)

# -----------------------------
# Knowledge base
# -----------------------------
def ensure_vector_store(client, name="GPT All-Tools Knowledge"):
    if "vector_store_id" not in st.session_state or not st.session_state.vector_store_id:
        store = client.vector_stores.create(name=name)
        st.session_state.vector_store_id = store.id
    return st.session_state.vector_store_id

def upload_files(client, uploaded_files):
    store_id = ensure_vector_store(client)
    added = []

    for uploaded in uploaded_files:
        file_obj = client.files.create(
            file=(uploaded.name, uploaded.getvalue()),
            purpose="assistants",
        )
        client.vector_stores.files.create(
            vector_store_id=store_id,
            file_id=file_obj.id,
        )
        added.append(uploaded.name)

    return store_id, added

# -----------------------------
# Tool configuration
# -----------------------------
def build_tools(web, files, code, images, vector_store_id):
    tools = []
    if web:
        tools.append({"type": "web_search"})
    if files:
        if not vector_store_id:
            raise RuntimeError("Upload at least one file for file search.")
        tools.append({"type": "file_search", "vector_store_ids": [vector_store_id]})
    if code:
        tools.append({"type": "code_interpreter", "container": {"type": "auto"}})
    if images:
        tools.append({"type": "image_generation"})
    return tools

# -----------------------------
# Response helpers
# -----------------------------
def extract_images(response):
    images = []
    for item in getattr(response, "output", []) or []:
        if getattr(item, "type", "") == "image_generation_call":
            data = getattr(item, "result", None)
            if data:
                images.append(data)
    return images

def extract_sources(response):
    sources = []
    for item in getattr(response, "output", []) or []:
        if getattr(item, "type", "") != "message":
            continue
        for content in getattr(item, "content", []) or []:
            for annotation in getattr(content, "annotations", []) or []:
                url = getattr(annotation, "url", None)
                title = getattr(annotation, "title", None) or url
                if url and url not in [s["url"] for s in sources]:
                    sources.append({"url": url, "title": title})
    return sources

def extract_tool_activity(response):
    activity = []
    for item in getattr(response, "output", []) or []:
        item_type = getattr(item, "type", "")
        if item_type in ("web_search_call", "file_search_call", "code_interpreter_call", "image_generation_call"):
            activity.append(item_type)
    return activity

# -----------------------------
# UI
# -----------------------------
st.set_page_config(page_title="GPT All-Tools Studio", page_icon="🧰", layout="wide")
st.title("🧰 GPT All-Tools Studio")
st.caption("Web search, file search, code interpreter, and image generation in one assistant.")

if "messages" not in st.session_state:
    st.session_state.messages = []
if "last_response_id" not in st.session_state:
    st.session_state.last_response_id = None
if "vector_store_id" not in st.session_state:
    st.session_state.vector_store_id = os.getenv("VECTOR_STORE_ID", "").strip()

with st.sidebar:
    st.header("Tools")
    use_web = st.checkbox("Web search", value=True)
    use_files = st.checkbox("File search", value=False)
    use_code = st.checkbox("Code interpreter", value=True)
    use_images = st.checkbox("Image generation", value=True)

    st.divider()
    st.subheader("Knowledge base")
    uploaded_files = st.file_uploader(
        "Upload documents for file search",
        accept_multiple_files=True,
        type=["pdf", "txt", "md", "docx", "csv", "json"],
    )

    if st.button("Upload to knowledge base"):
        if not uploaded_files:
            st.warning("Choose at least one file.")
        else:
            try:
                with st.spinner("Uploading and indexing..."):
                    store_id, added = upload_files(get_client(), uploaded_files)
                st.success(f"Uploaded {len(added)} file(s).")
                st.caption(f"Vector store: {store_id}")
            except Exception as e:
                st.error(f"Upload failed: {e}")

    if st.session_state.vector_store_id:
        st.caption(f"Active vector store: {st.session_state.vector_store_id}")
    else:
        st.caption("No knowledge base yet.")

    st.divider()
    st.write(f"Model: `{MODEL}`")
    if st.button("New conversation"):
        st.session_state.messages = []
        st.session_state.last_response_id = None
        st.rerun()

for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])
        if msg.get("sources"):
            with st.expander("Sources"):
                for source in msg["sources"]:
                    st.markdown(f"- [{source['title']}]({source['url']})")
        for image_b64 in msg.get("images", []):
            try:
                st.image(base64.b64decode(image_b64))
            except Exception:
                st.caption("An image was generated but could not be displayed.")
        if msg.get("tools"):
            st.caption("Tools used: " + ", ".join(msg["tools"]))

prompt = st.chat_input("Ask anything, search your files, run code, or generate an image...")

if prompt:
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    with st.chat_message("assistant"):
        placeholder = st.empty()
        try:
            with st.spinner("Working..."):
                tools = build_tools(
                    use_web,
                    use_files,
                    use_code,
                    use_images,
                    st.session_state.vector_store_id,
                )
                if not tools:
                    raise RuntimeError("Enable at least one tool.")

                response = get_client().responses.create(
                    model=MODEL,
                    input=prompt,
                    tools=tools,
                    previous_response_id=st.session_state.last_response_id,
                )

                answer = response.output_text or "No text response was returned."
                images = extract_images(response)
                sources = extract_sources(response)
                activity = extract_tool_activity(response)

            placeholder.markdown(answer)

            if sources:
                with st.expander("Sources"):
                    for source in sources:
                        st.markdown(f"- [{source['title']}]({source['url']})")

            for image_b64 in images:
                try:
                    st.image(base64.b64decode(image_b64))
                except Exception:
                    st.caption("An image was generated but could not be displayed.")

            if activity:
                st.caption("Tools used: " + ", ".join(activity))

            st.session_state.last_response_id = response.id
            st.session_state.messages.append({
                "role": "assistant",
                "content": answer,
                "images": images,
                "sources": sources,
                "tools": activity,
            })
        except Exception as e:
            placeholder.error(f"Request failed: {e}")

# Requirements:
# streamlit
# openai
# python-dotenv
