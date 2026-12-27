package pe.shinjievil.utsuwa

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

/**
 * Reconocimiento de voz de Android para la interfaz. utsuwa-android.js lo
 * presenta como la Web Speech API, que el WebView de Android no trae.
 */
class SpeechBridge(
  private val activity: Activity,
  private val webView: WebView,
  private val requestMicrophone: () -> Unit
) {
  private var recognizer: SpeechRecognizer? = null
  private var session = 0
  // Sesión que espera la respuesta al permiso del micrófono.
  private var pending: Pair<Int, String>? = null

  @JavascriptInterface
  fun available(): Boolean = SpeechRecognizer.isRecognitionAvailable(activity)

  @JavascriptInterface
  fun start(id: Int, language: String) = activity.runOnUiThread {
    release()
    session = id
    if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      pending = id to language
      requestMicrophone()
    } else {
      listen(id, language)
    }
  }

  @JavascriptInterface
  fun stop(id: Int) = activity.runOnUiThread {
    if (id != session) return@runOnUiThread
    if (pending != null) {
      pending = null
      send(id, "end")
    } else {
      recognizer?.stopListening()
    }
  }

  @JavascriptInterface
  fun abort(id: Int) = activity.runOnUiThread {
    if (id == session) release()
  }

  fun onMicrophonePermission(granted: Boolean) {
    val (id, language) = pending ?: return
    pending = null
    if (granted) listen(id, language) else fail(id, "not-allowed")
  }

  fun release() {
    pending = null
    recognizer?.destroy()
    recognizer = null
  }

  private fun listen(id: Int, language: String) {
    val next = SpeechRecognizer.createSpeechRecognizer(activity)
    recognizer = next
    next.setRecognitionListener(object : RecognitionListener {
      override fun onPartialResults(partialResults: Bundle?) = result(id, partialResults, false)

      override fun onResults(results: Bundle?) {
        if (recognizer !== next) return
        result(id, results, true)
        release()
        send(id, "end")
      }

      override fun onError(error: Int) {
        if (recognizer !== next) return
        release()
        fail(id, errorCode(error))
      }

      override fun onReadyForSpeech(params: Bundle?) {}
      override fun onBeginningOfSpeech() {}
      override fun onRmsChanged(rmsdB: Float) {}
      override fun onBufferReceived(buffer: ByteArray?) {}
      override fun onEndOfSpeech() {}
      override fun onEvent(eventType: Int, params: Bundle?) {}
    })
    next.startListening(
      Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
        .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    )
  }

  private fun result(id: Int, bundle: Bundle?, isFinal: Boolean) {
    val text = bundle?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
    if (!text.isNullOrBlank()) send(id, "result", JSONObject().put("text", text).put("final", isFinal))
  }

  private fun fail(id: Int, code: String) {
    send(id, "error", JSONObject().put("code", code))
    send(id, "end")
  }

  private fun send(id: Int, type: String, data: JSONObject = JSONObject()) {
    val event = data.put("id", id).put("type", type)
    webView.evaluateJavascript("window.__utsuwaSpeech?.($event)", null)
  }

  // Los nombres son los de la Web Speech API, que la interfaz ya sabe explicar.
  private fun errorCode(error: Int) = when (error) {
    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "no-speech"
    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "not-allowed"
    SpeechRecognizer.ERROR_AUDIO -> "audio-capture"
    SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "network"
    else -> "android-$error"
  }
}
