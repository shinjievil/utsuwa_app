package pe.shinjievil.utsuwa

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean

/** Descarga el APK de las releases de este fork y abre el instalador de Android. */
class UpdateBridge(private val activity: Activity, private val webView: WebView) {
  private val busy = AtomicBoolean(false)

  @JavascriptInterface
  fun install(url: String) {
    // Cualquier script de la página puede llamar aquí: solo se aceptan APK propios.
    if (!url.startsWith(RELEASES) || !url.endsWith(".apk")) return fail("Dirección no permitida")
    if (!activity.packageManager.canRequestPackageInstalls()) {
      activity.startActivity(
        Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${activity.packageName}"))
      )
      return fail("Permite a Utsuwa instalar apps y vuelve a intentarlo")
    }
    if (!busy.compareAndSet(false, true)) return
    Thread {
      try {
        val apk = download(url)
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", apk)
        activity.startActivity(
          Intent(Intent.ACTION_VIEW)
            .setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        send(JSONObject().put("type", "installer"))
      } catch (error: Exception) {
        fail("No se pudo descargar la actualización: ${error.message}")
      } finally {
        busy.set(false)
      }
    }.start()
  }

  private fun download(url: String): File {
    val target = File(activity.cacheDir, "actualizacion.apk")
    val connection = URL(url).openConnection() as HttpURLConnection
    connection.connectTimeout = 20_000
    connection.readTimeout = 60_000
    try {
      check(connection.responseCode == 200) { "HTTP ${connection.responseCode}" }
      val total = connection.contentLength
      var done = 0
      var reported = 0
      connection.inputStream.use { input ->
        target.outputStream().use { output ->
          val buffer = ByteArray(64 * 1024)
          while (true) {
            val read = input.read(buffer)
            if (read < 0) break
            output.write(buffer, 0, read)
            done += read
            if (done - reported >= 512 * 1024 || done == total) {
              reported = done
              send(JSONObject().put("type", "progress").put("done", done).put("total", total))
            }
          }
        }
      }
      check(total <= 0 || done == total) { "descarga incompleta" }
      return target
    } finally {
      connection.disconnect()
    }
  }

  private fun fail(message: String) = send(JSONObject().put("type", "error").put("message", message))

  private fun send(detail: JSONObject) {
    webView.post {
      webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('fork-update',{detail:$detail}))", null)
    }
  }

  private companion object {
    const val RELEASES = "https://github.com/shinjievil/utsuwa_app/releases/download/"
  }
}
