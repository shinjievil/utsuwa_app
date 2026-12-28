package pe.shinjievil.utsuwa

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject

/**
 * Bloqueo de la app con huella, sin PIN ni patrón como alternativa. Cubre la
 * interfaz al abrir la app y al volver a ella.
 */
class AppLock(private val activity: MainActivity) {
  private enum class Purpose { UNLOCK, ENABLE, DISABLE }

  var webView: WebView? = null
  private val prefs = activity.getSharedPreferences("utsuwa_lock", Context.MODE_PRIVATE)
  private var cover: View? = null
  private var message: TextView? = null
  private var pending: Purpose? = null
  private var askOnResume = false

  private val enabled get() = prefs.getBoolean(KEY, false)

  private val prompt = BiometricPrompt(
    activity,
    ContextCompat.getMainExecutor(activity),
    object : BiometricPrompt.AuthenticationCallback() {
      override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
        val purpose = pending ?: return
        pending = null
        if (purpose == Purpose.UNLOCK) return uncover()
        prefs.edit().putBoolean(KEY, purpose == Purpose.ENABLE).apply()
        hideFromRecents()
        report()
      }

      override fun onAuthenticationError(code: Int, text: CharSequence) {
        val purpose = pending ?: return
        pending = null
        if (purpose == Purpose.UNLOCK) message?.text = text else report(text.toString())
      }
    }
  )

  fun onCreate() {
    hideFromRecents()
    if (enabled) lock()
  }

  fun onResume() {
    if (!askOnResume) return
    askOnResume = false
    cover?.post { ask(Purpose.UNLOCK) }
  }

  fun onStop() {
    pending = null
    if (enabled) lock()
  }

  @JavascriptInterface
  fun isEnabled(): Boolean = enabled

  /** Activar y desactivar piden la huella: la página sola no puede hacerlo. */
  @JavascriptInterface
  fun setEnabled(value: Boolean) {
    activity.runOnUiThread { ask(if (value) Purpose.ENABLE else Purpose.DISABLE) }
  }

  private fun unavailable(): String? {
    val sensor = activity.packageManager.hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)
    if (!sensor) return "Este teléfono no tiene lector de huella"
    val status = BiometricManager.from(activity).canAuthenticate(BIOMETRIC_STRONG)
    return if (status == BiometricManager.BIOMETRIC_SUCCESS) null
    else "Registra una huella en los ajustes de Android"
  }

  private fun ask(purpose: Purpose) {
    if (pending != null) return
    val problem = unavailable()
    if (problem != null) {
      // La app sigue bloqueada: basta con volver a registrar una huella.
      if (purpose == Purpose.UNLOCK) message?.text = problem else report(problem)
      return
    }
    pending = purpose
    message?.text = ""
    prompt.authenticate(
      BiometricPrompt.PromptInfo.Builder()
        .setTitle("Utsuwa")
        .setSubtitle("Pon tu huella para continuar")
        .setNegativeButtonText("Cancelar")
        .setAllowedAuthenticators(BIOMETRIC_STRONG)
        .build()
    )
  }

  private fun lock() {
    askOnResume = true
    if (cover != null) return
    val text = TextView(activity).apply {
      gravity = Gravity.CENTER
      setPadding(48, 48, 48, 48)
    }
    val button = Button(activity).apply {
      setText("Desbloquear con huella")
      setOnClickListener { ask(Purpose.UNLOCK) }
    }
    val view = LinearLayout(activity).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      isClickable = true
      setBackgroundColor(ContextCompat.getColor(activity, R.color.app_background))
      addView(button, ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
      addView(text, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
    }
    message = text
    cover = view
    (activity.window.decorView as ViewGroup).addView(
      view, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
    )
    activity.findViewById<View>(android.R.id.content).visibility = View.INVISIBLE
    WindowCompat.getInsetsController(activity.window, view).hide(WindowInsetsCompat.Type.ime())
  }

  private fun uncover() {
    cover?.let { (it.parent as? ViewGroup)?.removeView(it) }
    cover = null
    message = null
    activity.findViewById<View>(android.R.id.content).visibility = View.VISIBLE
  }

  /** Sin vista previa en las apps recientes (Android 13 o posterior). */
  private fun hideFromRecents() {
    if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(!enabled)
  }

  private fun report(error: String? = null) {
    val detail = JSONObject().put("enabled", enabled).put("error", error ?: "")
    webView?.post {
      webView?.evaluateJavascript("window.dispatchEvent(new CustomEvent('fork-lock',{detail:$detail}))", null)
    }
  }

  private companion object {
    const val KEY = "enabled"
  }
}
