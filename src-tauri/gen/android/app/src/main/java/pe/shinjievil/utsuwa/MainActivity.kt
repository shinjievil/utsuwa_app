package pe.shinjievil.utsuwa

import android.Manifest
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.IntentSenderRequest
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

class MainActivity : TauriActivity() {
  private val exports by lazy { ExportedFiles(applicationContext) }
  private var speech: SpeechBridge? = null
  private var voices: TtsBridge? = null
  private val appLock by lazy { AppLock(this) }
  private var google: GoogleBridge? = null
  private var phone: PhoneBridge? = null
  private val callPermission =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      phone?.onPermission(granted)
    }
  private val googleConsent =
    registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { result ->
      google?.onResult(result.data)
    }
  private val microphone =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      speech?.onMicrophonePermission(granted)
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    keepClearOfSystemBars()
    exports.start()
    appLock.onCreate()
  }

  override fun onResume() {
    super.onResume()
    appLock.onResume()
  }

  override fun onStop() {
    appLock.onStop()
    super.onStop()
  }

  /** Tauri llama a esto antes de cargar la interfaz. */
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    speech = SpeechBridge(this, webView) { microphone.launch(Manifest.permission.RECORD_AUDIO) }
      .also { webView.addJavascriptInterface(it, "UtsuwaSpeechNative") }
    voices = TtsBridge(this, webView).also { webView.addJavascriptInterface(it, "UtsuwaTtsNative") }
    webView.addJavascriptInterface(UpdateBridge(this, webView), "UtsuwaUpdateNative")
    webView.addJavascriptInterface(ClipboardBridge(this), "UtsuwaClipboardNative")
    google = GoogleBridge(this, webView) { request: IntentSenderRequest -> googleConsent.launch(request) }
      .also { webView.addJavascriptInterface(it, "UtsuwaGoogleNative") }
    phone = PhoneBridge(this, webView) { callPermission.launch(android.Manifest.permission.CALL_PHONE) }
      .also { webView.addJavascriptInterface(it, "UtsuwaPhoneNative") }
    webView.addJavascriptInterface(PermissionsBridge(this), "UtsuwaPermissionsNative")
    appLock.webView = webView
    webView.addJavascriptInterface(appLock, "UtsuwaLockNative")
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
    val script = assets.open("utsuwa-android.js").bufferedReader().use { it.readText() }
    WebViewCompat.addDocumentStartJavaScript(webView, script, setOf("*"))
  }

  override fun onDestroy() {
    exports.stop()
    speech?.release()
    voices?.release()
    super.onDestroy()
  }

  /**
   * Android dibuja la app debajo de la barra de estado, la de navegación y el
   * teclado. Este margen evita que tapen los botones de arriba y el chat.
   */
  private fun keepClearOfSystemBars() {
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }
}
