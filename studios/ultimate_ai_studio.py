"""
ULTIMATE AI STUDIO (single file)
--------------------------------
Combines:
1. Multi-model chat: single, auto-route, ensemble
2. Search AI: web search with citations
3. Model catalog: up to 500 endpoints + tool routing
4. Antigravity-style coding agent: plan, write files, verify, optional commands
5. Workspace browser and artifacts

Run:
    pip install streamlit openai python-dotenv duckduckgo-search
    streamlit run ultimate_ai_studio.py
"""

import csv
import difflib
import json
import os
import py_compile
import re
import shlex
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

import streamlit as st
from dotenv import load_dotenv
from duckduckgo_search import DDGS
from openai import OpenAI

load_dotenv()

# -----------------------------
# Configuration
# -----------------------------
MODELS = {
    "GPT (general)": "openai/gpt-4o-mini",
    "Claude (writing)": "anthropic/claude-3.5-sonnet",
    "Gemini (long context)": "google/gemini-2.0-flash-001",
    "DeepSeek (reasoning)": "deepseek/deepseek-chat",
    "Llama (open source)": "meta-llama/llama-3.3-70b-instruct",
}

JUDGE_MODEL = os.getenv("JUDGE_MODEL", "openai/gpt-4o-mini")
PLANNER_MODEL = os.getenv("PLANNER_MODEL", "openai/gpt-4o-mini")
EXECUTOR_MODEL = os.getenv("EXECUTOR_MODEL", "openai/gpt-4o-mini")
DEFAULT_MODEL = "GPT (general)"

CATALOG_URL = "https://openrouter.ai/api/v1/models"
MAX_CATALOG = 500

WORKSPACE = Path("ultimate_workspace").resolve()
WORKSPACE.mkdir(exist_ok=True)
ALLOWED_COMMANDS = {"python", "python3", "pytest", "pip", "pip3", "npm", "node"}

ROUTES = [
    ("DeepSeek (reasoning)", ["prove", "derive", "algorithm", "math", "logic", "step by step"]),
    ("Claude (writing)", ["write", "essay", "story", "email", "blog", "rewrite", "summarize"]),
    ("Gemini (long context)", ["document", "pdf", "long", "transcript", "research paper"]),
    ("GPT (general)", ["code", "python", "javascript", "debug", "api", "sql"]),
]

TASK_RULES = {
    "coding": ["code", "coder", "devstral", "qwen", "deepseek", "codestral"],
    "reasoning": ["reason", "r1", "thinking", "o1", "o3", "o4"],
    "writing": ["claude", "sonnet", "opus", "gemini", "command"],
    "vision": ["vision", "vl", "multimodal", "pixtral", "llava"],
    "image_generation": ["image", "flux", "stable-diffusion", "dall-e"],
    "speech": ["audio", "whisper", "speech", "tts"],
    "embeddings": ["embed", "embedding"],
    "long_context": ["gemini", "claude", "qwen", "llama-4"],
}

# -----------------------------
# Model client
# -----------------------------
def get_client():
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise RuntimeError("Set OPENROUTER_API_KEY in your .env file.")
    return OpenAI(
        base_url=os.getenv("OPENAI_BASE_URL", "https://openrouter.ai/api/v1"),
        api_key=api_key,
    )

def complete(model, messages, temperature=0.7):
    response = get_client().chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
    )
    return response.choices[0].message.content or ""

def parallel_completions(models, messages, temperature=0.7):
    results = {}

    def run(name):
        try:
            return name, complete(MODELS[name], messages, temperature)
        except Exception as e:
            return name, f"[{name} failed: {e}]"

    with ThreadPoolExecutor(max_workers=len(models)) as pool:
        for name, text in pool.map(run, models):
            results[name] = text
    return results

def synthesize(question, answers):
    panel_text = "\n\n".join(f"### {name}\n{text}" for name, text in answers.items())
    messages = [
        {
            "role": "system",
            "content": (
                "Merge multiple AI answers into one accurate, concise response. "
                "Resolve disagreements, keep correct details, ignore failed responses."
            ),
        },
        {"role": "user", "content": f"Question:\n{question}\n\nAnswers:\n{panel_text}"},
    ]
    return complete(JUDGE_MODEL, messages, 0.3)

def choose_model(text):
    lowered = text.lower()
    scores = []
    for model, keywords in ROUTES:
        score = sum(1 for kw in keywords if re.search(r"\b" + re.escape(kw) + r"\b", lowered))
        scores.append((score, model))
    scores.sort(reverse=True)
    return scores[0][1] if scores[0][0] > 0 else DEFAULT_MODEL

def run_ensemble(models, messages):
    question = messages[-1]["content"]
    answers = parallel_completions(models, messages)
    return synthesize(question, answers), models

# -----------------------------
# Web search
# -----------------------------
def web_search(query, max_results=5):
    with DDGS() as ddgs:
        return list(ddgs.text(query, max_results=max_results))

def build_context(results):
    return "\n\n".join(
        f"[{i}] {r.get('title', 'Untitled')}\nURL: {r.get('href', '')}\nSnippet: {r.get('body', '')}"
        for i, r in enumerate(results, start=1)
    )

def search_answer(question, history):
    results = web_search(question)
    messages = [
        {
            "role": "system",
            "content": (
                "Answer using the provided web sources. Cite claims with bracketed numbers "
                "like [1], [2]. If the sources do not contain the answer, say so clearly."
            ),
        }
    ]
    messages.extend(history[-6:])
    messages.append({
        "role": "user",
        "content": f"Question: {question}\n\nWeb sources:\n{build_context(results)}",
    })
    return complete(MODELS[DEFAULT_MODEL], messages, 0.3), results

# -----------------------------
# Model catalog
# -----------------------------
def categorize(model_id, name):
    text = f"{model_id} {name}".lower()
    tags = [task for task, kws in TASK_RULES.items() if any(k in text for k in kws)]
    return ",".join(tags) if tags else "general"

@st.cache_data(ttl=3600, show_spinner=False)
def load_catalog(limit=MAX_CATALOG):
    request = Request(CATALOG_URL, headers={"User-Agent": "ultimate-ai-studio/1.0"})
    with urlopen(request, timeout=30) as response:
        payload = json.loads(response.read().decode("utf-8"))

    catalog = []
    for m in payload.get("data", [])[:limit]:
        pricing = m.get("pricing", {}) or {}
        arch = m.get("architecture", {}) or {}
        catalog.append({
            "id": m.get("id", ""),
            "name": m.get("name", ""),
            "context_length": m.get("context_length", 0),
            "prompt_price_per_million": float(pricing.get("prompt", 0) or 0) * 1_000_000,
            "completion_price_per_million": float(pricing.get("completion", 0) or 0) * 1_000_000,
            "input_modalities": ",".join(arch.get("input_modalities", []) or []),
            "output_modalities": ",".join(arch.get("output_modalities", []) or []),
            "task_tags": categorize(m.get("id", ""), m.get("name", "")),
        })
    return catalog

def route_tool(tool, catalog, prefer_cheap=True):
    matches = [m for m in catalog if tool in m["task_tags"].split(",")]
    if not matches:
        matches = [m for m in catalog if "general" in m["task_tags"].split(",")]
    if not matches:
        return None
    if prefer_cheap:
        matches.sort(key=lambda m: (m["prompt_price_per_million"], -m["context_length"]))
    else:
        matches.sort(key=lambda m: -m["context_length"])
    return matches[0]

# -----------------------------
# Agent workspace tools
# -----------------------------
def safe_path(relative):
    target = (WORKSPACE / relative).resolve()
    if target != WORKSPACE and WORKSPACE not in target.parents:
        raise ValueError(f"Unsafe path: {relative}")
    return target

def list_files():
    return sorted(
        str(p.relative_to(WORKSPACE))
        for p in WORKSPACE.rglob("*") if p.is_file()
    )[:200]

def read_file(relative, limit=20000):
    path = safe_path(relative)
    if not path.exists() or not path.is_file():
        return ""
    return path.read_text(encoding="utf-8", errors="replace")[:limit]

def write_file(relative, content):
    path = safe_path(relative)
    old = path.read_text(encoding="utf-8", errors="replace") if path.exists() else ""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    diff = "\n".join(difflib.unified_diff(
        old.splitlines(), content.splitlines(),
        fromfile=f"a/{relative}", tofile=f"b/{relative}", lineterm="",
    ))
    return diff or "(new empty file)"

def verify_python():
    results = []
    for relative in list_files():
        if relative.endswith(".py"):
            try:
                py_compile.compile(str(safe_path(relative)), doraise=True)
                results.append({"file": relative, "status": "ok", "detail": ""})
            except Exception as e:
                results.append({"file": relative, "status": "failed", "detail": str(e)})
    return results

def run_command(command, timeout=60):
    try:
        parts = shlex.split(command)
    except ValueError as e:
        return {"command": command, "status": "blocked", "output": str(e)}
    if not parts:
        return {"command": command, "status": "blocked", "output": "Empty command."}
    executable = Path(parts[0]).name
    if executable not in ALLOWED_COMMANDS:
        return {"command": command, "status": "blocked", "output": f"{executable} is not allowlisted."}
    try:
        result = subprocess.run(parts, cwd=str(WORKSPACE), capture_output=True, text=True, timeout=timeout)
        output = (result.stdout + "\n" + result.stderr).strip()
        return {
            "command": command,
            "status": "ok" if result.returncode == 0 else "failed",
            "output": output[-6000:] or "(no output)",
        }
    except subprocess.TimeoutExpired:
        return {"command": command, "status": "timeout", "output": f"Timed out after {timeout}s."}
    except Exception as e:
        return {"command": command, "status": "error", "output": str(e)}

PLAN_SYSTEM = """
You are the planner inside an agentic coding platform. Return ONLY valid JSON:

{
  "summary": "short approach",
  "steps": ["step 1"],
  "files": [{"path": "relative/path.py", "content": "complete file contents"}],
  "commands": ["python -m pytest"]
}

Rules:
- Relative paths inside the workspace only.
- Complete file contents, not snippets.
- Allowed executables: python, python3, pytest, pip, pip3, npm, node.
- No markdown fences around the JSON.
"""

def plan_task(task):
    snapshot = {}
    for relative in list_files()[:30]:
        if relative.endswith((".py", ".js", ".ts", ".html", ".css", ".md", ".txt", ".json", ".toml", ".yml", ".yaml")):
            snapshot[relative] = read_file(relative, 3000)

    workspace_text = "\n\n".join(
        f"### {name}\n```\n{content}\n```" for name, content in snapshot.items()
    ) or "(empty workspace)"

    raw = complete(PLANNER_MODEL, [
        {"role": "system", "content": PLAN_SYSTEM},
        {"role": "user", "content": f"Task:\n{task}\n\nWorkspace:\n{workspace_text}"},
    ], 0.2)

    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        raise RuntimeError("Planner did not return valid JSON.")
    return json.loads(match.group(0))

def repair_task(task, failures):
    failure_text = "\n".join(f"{f['file']}: {f['detail']}" for f in failures)
    raw = complete(EXECUTOR_MODEL, [
        {"role": "system", "content": PLAN_SYSTEM},
        {"role": "user", "content": (
            f"Task:\n{task}\n\nThese files failed:\n{failure_text}\n\n"
            "Return corrected complete files as JSON."
        )},
    ], 0.2)
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        raise RuntimeError("Repair response was not valid JSON.")
    return json.loads(match.group(0))

def apply_files(plan):
    changes = []
    for item in plan.get("files", []):
        relative = item.get("path", "").strip()
        if relative:
            changes.append({"path": relative, "diff": write_file(relative, item.get("content", ""))})
    return changes

# -----------------------------
# UI
# -----------------------------
st.set_page_config(page_title="Ultimate AI Studio", page_icon="🧠", layout="wide")
st.title("🧠 Ultimate AI Studio")
st.caption("Chat, search, model catalog, and an Antigravity-style coding agent — all in one file.")

for key, default in [("chat", []), ("search_chat", []), ("artifacts", [])]:
    if key not in st.session_state:
        st.session_state[key] = default

with st.sidebar:
    st.header("Settings")
    mode = st.radio("Chat mode", ["Auto route", "Single model", "Ensemble"])

    if mode == "Single model":
        selected_model = st.selectbox("Model", list(MODELS.keys()))
        panel = []
    elif mode == "Ensemble":
        selected_model = None
        panel = st.multiselect("Panel models", list(MODELS.keys()), default=list(MODELS.keys())[:3])
        if len(panel) < 2:
            st.warning("Choose at least two models.")
    else:
        selected_model = None
        panel = []

    temperature = st.slider("Temperature", 0.0, 1.5, 0.7, 0.1)
    allow_commands = st.checkbox(
        "Allow agent terminal commands",
        value=False,
        help="Runs only python, pytest, pip, npm, and node inside the workspace.",
    )
    st.divider()
    st.write(f"Workspace: `{WORKSPACE}`")
    if st.button("Clear chats"):
        st.session_state.chat = []
        st.session_state.search_chat = []
        st.rerun()

chat_tab, search_tab, agent_tab, catalog_tab, workspace_tab = st.tabs(
    ["💬 Chat", "🔎 Search", "🛠 Agent", "📚 Models", "📁 Workspace"]
)

# -----------------------------
# Chat tab
# -----------------------------
with chat_tab:
    for msg in st.session_state.chat:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])
            if msg.get("meta"):
                st.caption(msg["meta"])

    prompt = st.chat_input("Ask anything...", key="chat_input")

    if prompt:
        st.session_state.chat.append({"role": "user", "content": prompt})
        with st.chat_message("user"):
            st.markdown(prompt)

        history = [
            {"role": m["role"], "content": m["content"]}
            for m in st.session_state.chat if m["role"] in ("user", "assistant")
        ]

        with st.chat_message("assistant"):
            placeholder = st.empty()
            meta = ""
            try:
                if mode == "Auto route":
                    chosen = choose_model(prompt)
                    meta = f"Routed to: {chosen}"
                    with st.spinner(f"Asking {chosen}..."):
                        answer = complete(MODELS[chosen], history, temperature)
                elif mode == "Single model":
                    meta = f"Model: {selected_model}"
                    with st.spinner(f"Asking {selected_model}..."):
                        answer = complete(MODELS[selected_model], history, temperature)
                else:
                    if len(panel) < 2:
                        raise RuntimeError("Select at least two panel models.")
                    with st.spinner("Running ensemble..."):
                        answer, used = run_ensemble(panel, history)
                    meta = "Ensemble: " + ", ".join(used)

                placeholder.markdown(answer)
                st.caption(meta)
                st.session_state.chat.append({"role": "assistant", "content": answer, "meta": meta})
            except Exception as e:
                placeholder.error(f"Request failed: {e}")

# -----------------------------
# Search tab
# -----------------------------
with search_tab:
    for msg in st.session_state.search_chat:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])
            if msg.get("sources"):
                with st.expander("Sources"):
                    for i, src in enumerate(msg["sources"], start=1):
                        st.markdown(f"**[{i}]** [{src.get('title', 'Source')}]({src.get('href', '')})")

    search_prompt = st.chat_input("Search the web...", key="search_input")

    if search_prompt:
        st.session_state.search_chat.append({"role": "user", "content": search_prompt})
        with st.chat_message("user"):
            st.markdown(search_prompt)

        search_history = [
            {"role": m["role"], "content": m["content"]}
            for m in st.session_state.search_chat if m["role"] in ("user", "assistant")
        ]

        with st.chat_message("assistant"):
            placeholder = st.empty()
            try:
                with st.spinner("Searching..."):
                    answer, results = search_answer(search_prompt, search_history)
                placeholder.markdown(answer)
                if results:
                    with st.expander("Sources"):
                        for i, src in enumerate(results, start=1):
                            st.markdown(f"**[{i}]** [{src.get('title', 'Source')}]({src.get('href', '')})")
                st.session_state.search_chat.append({
                    "role": "assistant", "content": answer, "sources": results,
                })
            except Exception as e:
                placeholder.error(f"Request failed: {e}")

# -----------------------------
# Agent tab
# -----------------------------
with agent_tab:
    task = st.text_area(
        "Coding task",
        placeholder="Build a FastAPI todo API with tests and run the tests.",
        height=130,
    )

    if st.button("Run agent", type="primary"):
        if not task.strip():
            st.warning("Enter a task first.")
        else:
            try:
                with st.status("Planning...", expanded=True) as status:
                    plan = plan_task(task)
                    st.write(plan.get("summary", "No summary."))
                    st.write("Steps:", plan.get("steps", []))
                    st.write("Files:", [f.get("path", "") for f in plan.get("files", [])])
                    st.write("Commands:", plan.get("commands", []))

                    status.update(label="Writing files...", state="running")
                    changes = apply_files(plan)

                    status.update(label="Verifying...", state="running")
                    verification = verify_python()
                    failed = [v for v in verification if v["status"] == "failed"]

                    if failed:
                        st.write(f"{len(failed)} file(s) failed. Repairing...")
                        repair = repair_task(task, failed)
                        changes.extend(apply_files(repair))
                        verification = verify_python()
                        failed = [v for v in verification if v["status"] == "failed"]

                    command_results = []
                    if allow_commands:
                        status.update(label="Running commands...", state="running")
                        for command in plan.get("commands", []):
                            command_results.append(run_command(command))

                    status.update(
                        label="Complete" if not failed else "Complete with errors",
                        state="complete" if not failed else "error",
                    )

                st.subheader("Verification")
                st.dataframe(verification, use_container_width=True, hide_index=True)
                if command_results:
                    st.subheader("Command results")
                    st.dataframe(command_results, use_container_width=True, hide_index=True)

                st.session_state.artifacts.append({
                    "task": task,
                    "summary": plan.get("summary", ""),
                    "steps": plan.get("steps", []),
                    "changes": changes,
                    "verification": verification,
                    "commands": command_results,
                })
            except Exception as e:
                st.error(f"Agent failed: {e}")

    if st.session_state.artifacts:
        st.subheader("Previous runs")
        for i, art in enumerate(reversed(st.session_state.artifacts), start=1):
            with st.expander(f"Run {i}: {art['task'][:60]}"):
                st.write(art["summary"])
                for change in art["changes"]:
                    with st.expander(change["path"]):
                        st.code(change["diff"], language="diff")

# -----------------------------
# Catalog tab
# -----------------------------
with catalog_tab:
    st.subheader("Model catalog")
    if st.button("Refresh catalog"):
        st.cache_data.clear()

    try:
        with st.spinner("Loading models..."):
            catalog = load_catalog()
    except Exception as e:
        st.error(f"Could not load catalog: {e}")
        catalog = []

    if catalog:
        st.success(f"Loaded {len(catalog)} models.")
        tool = st.selectbox("Route a tool", sorted(TASK_RULES.keys()) + ["general"])
        best = route_tool(tool, catalog)
        if best:
            st.markdown(f"**Best for {tool}:** `{best['id']}`")
            st.json(best)

        query = st.text_input("Filter models")
        filtered = [
            m for m in catalog
            if not query or query.lower() in m["name"].lower() or query.lower() in m["task_tags"]
        ]
        st.dataframe(filtered, use_container_width=True, hide_index=True)
    else:
        st.info("Catalog unavailable. Check internet access.")

# -----------------------------
# Workspace tab
# -----------------------------
with workspace_tab:
    st.subheader("Workspace")
    files = list_files()
    if not files:
        st.info("Workspace is empty.")
    else:
        selected = st.selectbox("Open file", files)
        st.code(read_file(selected), language="python" if selected.endswith(".py") else "text")

        if st.button("Verify Python files"):
            st.dataframe(verify_python(), use_container_width=True, hide_index=True)

        if st.button("Delete all workspace files"):
            for relative in files:
                try:
                    safe_path(relative).unlink()
                except Exception:
                    pass
            st.rerun()
