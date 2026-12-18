package com.example.leo // CHANGE THIS to your app's namespace

import android.content.Intent
import android.net.Uri
import com.getcapacitor.*
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.ActivityCallback
import androidx.activity.result.ActivityResult
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.collect
import java.io.File

@CapacitorPlugin(name = "LeoLiteRtLm")
class LeoLiteRtLmPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var engine: Engine? = null
    private var conversation: com.google.ai.edge.litertlm.Conversation? = null
    private var modelFile: File? = null
    private var busy = false

    @PluginMethod
    fun pickModel(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/octet-stream", "application/x-litet-lm"))
        }
        startActivityForResult(call, intent, "modelPicked")
    }

    @ActivityCallback
    private fun modelPicked(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri: Uri? = result.data?.data
        if (result.resultCode != android.app.Activity.RESULT_OK || uri == null) {
            call.reject("Model selection cancelled")
            return
        }
        scope.launch {
            try {
                val target = File(context.filesDir, "leo-models/model.litertlm")
                target.parentFile?.mkdirs()
                context.contentResolver.openInputStream(uri).use { input ->
                    requireNotNull(input) { "Cannot read selected model" }
                    target.outputStream().use { output -> input.copyTo(output) }
                }
                modelFile = target
                call.resolve(JSObject().put("path", target.absolutePath).put("bytes", target.length()))
                notifyListeners("modelImported", JSObject().put("bytes", target.length()))
            } catch (e: Exception) { call.reject("Model import failed: ${e.message}", e) }
        }
    }

    @PluginMethod
    fun load(call: PluginCall) {
        scope.launch {
            try {
                if (engine != null) { call.resolve(status()); return@launch }
                val file = modelFile ?: File(context.filesDir, "leo-models/model.litertlm")
                require(file.exists() && file.length() > 0) { "Import a .litertlm model first" }
                notifyListeners("brainState", JSObject().put("state", "loading"))
                val newEngine = Engine(EngineConfig(modelPath = file.absolutePath, cacheDir = context.cacheDir.absolutePath))
                newEngine.initialize()
                engine = newEngine
                conversation = newEngine.createConversation()
                notifyListeners("brainState", JSObject().put("state", "ready"))
                call.resolve(status())
            } catch (e: Exception) {
                engine?.close(); engine = null; conversation = null
                notifyListeners("brainState", JSObject().put("state", "error").put("message", e.message ?: "Unknown error"))
                call.reject("Could not load local model: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    fun send(call: PluginCall) {
        val prompt = call.getString("prompt")?.trim().orEmpty()
        if (prompt.isEmpty()) { call.reject("Prompt is empty"); return }
        if (busy) { call.reject("The local model is already generating"); return }
        val activeConversation = conversation ?: run { call.reject("Load a local model first"); return }
        busy = true
        scope.launch {
            try {
                val full = StringBuilder()
                activeConversation.sendMessageAsync(prompt).catch { throw it }.collect { message ->
                    val chunk = message.toString()
                    full.append(chunk)
                    notifyListeners("brainToken", JSObject().put("text", chunk))
                }
                call.resolve(JSObject().put("text", full.toString()))
            } catch (e: Exception) { call.reject("Local inference failed: ${e.message}", e) }
            finally { busy = false }
        }
    }

    @PluginMethod
    fun status(call: PluginCall) { call.resolve(status()) }

    private fun status(): JSObject = JSObject()
        .put("loaded", engine != null)
        .put("busy", busy)
        .put("modelImported", (modelFile ?: File(context.filesDir, "leo-models/model.litertlm")).exists())
        .put("modelBytes", (modelFile ?: File(context.filesDir, "leo-models/model.litertlm")).takeIf { it.exists() }?.length() ?: 0)

    @PluginMethod
    fun unload(call: PluginCall) {
        scope.launch {
            try { conversation?.close(); conversation = null; engine?.close(); engine = null
                notifyListeners("brainState", JSObject().put("state", "unloaded")); call.resolve(status())
            } catch (e: Exception) { call.reject("Unload failed: ${e.message}", e) }
        }
    }

    override fun handleOnDestroy() {
        scope.cancel()
        try { conversation?.close() } catch (_: Exception) {}
        try { engine?.close() } catch (_: Exception) {}
        conversation = null; engine = null
        super.handleOnDestroy()
    }
}
