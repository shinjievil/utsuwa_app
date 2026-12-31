package pe.shinjievil.utsuwa

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat
import org.json.JSONObject

/** Llamadas. La página confirma con el usuario antes de pedir cada una. */
class PhoneBridge(
  private val activity: MainActivity,
  private val webView: WebView,
  private val askPermission: () -> Unit,
) {
  private var pending: Pair<String, String>? = null

  @JavascriptInterface
  fun call(id: String, number: String) {
    activity.runOnUiThread {
      // Sin * ni #, que ejecutan códigos del operador.
      if (!Regex("\\+?\\d{3,15}").matches(number)) done(id, "El número no es válido.")
      else if (ContextCompat.checkSelfPermission(activity, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) dial(id, number)
      else {
        pending?.let { done(it.first, "Se canceló la llamada.") }
        pending = id to number
        askPermission()
      }
    }
  }

  fun onPermission(granted: Boolean) {
    val (id, number) = pending ?: return
    pending = null
    if (granted) dial(id, number)
    else done(id, "No diste el permiso de llamadas. Actívalo en Ajustes de Android > Apps > Utsuwa > Permisos.")
  }

  private fun dial(id: String, number: String) {
    try {
      activity.startActivity(Intent(Intent.ACTION_CALL, Uri.fromParts("tel", number, null)))
      done(id)
    } catch (error: Exception) {
      done(id, "Este dispositivo no pudo hacer la llamada.")
    }
  }

  private fun done(id: String, error: String = "") {
    val detail = JSONObject().put("id", id).put("error", error)
    webView.post {
      webView.evaluateJavascript("window.__utsuwaPhone && window.__utsuwaPhone($detail)", null)
    }
  }
}
