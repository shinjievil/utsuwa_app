package pe.shinjievil.utsuwa

import android.app.Activity
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

/**
 * Voces del teléfono. Genera un archivo WAV y se lo entrega a la interfaz, que lo
 * reproduce como cualquier otra voz (así el avatar mueve los labios).
 */
class TtsBridge(private val activity: Activity, private val webView: WebView) {
  @Volatile private var ready = false
  private val pending = ConcurrentHashMap<String, File>()
  private val engine: TextToSpeech = TextToSpeech(activity.applicationContext) { status ->
    ready = status == TextToSpeech.SUCCESS
  }

  init {
    engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(id: String) {}
      override fun onDone(id: String) = finish(id, true)
      @Deprecated("Deprecated in Java")
      override fun onError(id: String) = finish(id, false)
    })
  }

  /** Voces en español e inglés que funcionan sin conexión. */
  @JavascriptInterface
  fun voices(): String {
    val list = JSONArray()
    if (!ready) return list.toString()
    val found: Collection<Voice> = runCatching { engine.voices }.getOrNull() ?: emptyList()
    found
      .filter { it.locale.language in setOf("es", "en") && !it.isNetworkConnectionRequired }
      .filter { TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }
      .sortedWith(compareBy<Voice>({ it.locale.language != "es" }, { it.locale.toLanguageTag() }, { it.name }))
      .forEach {
        list.put(JSONObject().put("id", it.name).put("locale", it.locale.getDisplayName(Locale.getDefault())))
      }
    return list.toString()
  }

  @JavascriptInterface
  fun synthesize(id: String, text: String, voice: String, rate: Float) {
    if (!ready) return send(id, null)
    val chosen = runCatching { engine.voices?.firstOrNull { it.name == voice } }.getOrNull()
    if (chosen != null) engine.voice = chosen else engine.language = Locale.getDefault()
    engine.setSpeechRate(rate.coerceIn(0.5f, 2f))
    val file = File(activity.cacheDir, "tts-${System.nanoTime()}.wav")
    pending[id] = file
    val limit = TextToSpeech.getMaxSpeechInputLength()
    if (engine.synthesizeToFile(text.take(limit), null, file, id) != TextToSpeech.SUCCESS) finish(id, false)
  }

  fun release() = engine.shutdown()

  private fun finish(id: String, done: Boolean) {
    val file = pending.remove(id) ?: return
    val data = if (done) runCatching { Base64.encodeToString(file.readBytes(), Base64.NO_WRAP) }.getOrNull() else null
    file.delete()
    send(id, data)
  }

  private fun send(id: String, data: String?) {
    val detail = JSONObject().put("id", id).put("data", data ?: JSONObject.NULL)
    activity.runOnUiThread { webView.evaluateJavascript("window.__utsuwaTts?.($detail)", null) }
  }
}
