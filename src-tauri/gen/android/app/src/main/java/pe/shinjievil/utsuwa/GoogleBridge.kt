package pe.shinjievil.utsuwa

import android.content.Intent
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.result.IntentSenderRequest
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import org.json.JSONObject

/**
 * Permiso de Google (OAuth) mediante los Servicios de Google Play. Google
 * reconoce la app por su nombre de paquete y su firma: aquí no hay claves.
 * Solo lectura, salvo los eventos del calendario (crear y editar).
 */
class GoogleBridge(
  private val activity: MainActivity,
  private val webView: WebView,
  private val launch: (IntentSenderRequest) -> Unit,
) {
  private val client = Identity.getAuthorizationClient(activity)
  private var pending: String? = null

  /** Con interactive = false nunca abre una pantalla de Google. */
  @JavascriptInterface
  fun token(id: String, interactive: Boolean) {
    activity.runOnUiThread { request(id, interactive) }
  }

  @JavascriptInterface
  fun forget(token: String) {
    client.clearToken(ClearTokenRequest.builder().setToken(token).build())
  }

  private fun request(id: String, interactive: Boolean) {
    val request = AuthorizationRequest.builder()
      .setRequestedScopes(SCOPES.map { Scope("https://www.googleapis.com/auth/$it") })
      .build()
    client.authorize(request)
      .addOnSuccessListener { result ->
        val intent = result.pendingIntent
        if (!result.hasResolution() || intent == null) done(id, result.accessToken)
        else if (!interactive) done(id, null, "Vuelve a tocar «Conectar con Google».")
        else {
          pending?.let { done(it, null, "Se canceló la conexión.") }
          pending = id
          launch(IntentSenderRequest.Builder(intent.intentSender).build())
        }
      }
      .addOnFailureListener { done(id, null, it.message) }
  }

  /** Respuesta de la pantalla de permisos. */
  fun onResult(data: Intent?) {
    val id = pending ?: return
    pending = null
    try {
      done(id, client.getAuthorizationResultFromIntent(data).accessToken)
    } catch (error: ApiException) {
      done(id, null, error.message)
    }
  }

  private fun done(id: String, token: String?, error: String? = null) {
    val detail = JSONObject().put("id", id).put("token", token ?: "")
      .put("error", error ?: if (token == null) "Google no dio el permiso." else "")
    webView.post {
      webView.evaluateJavascript("window.__utsuwaGoogle && window.__utsuwaGoogle($detail)", null)
    }
  }

  private companion object {
    val SCOPES = listOf(
      "gmail.readonly",
      "drive.readonly",
      "calendar.calendarlist.readonly",
      "calendar.events",
      "calendar.events.freebusy",
      "contacts.readonly",
      "userinfo.profile",
    )
  }
}
