package pe.shinjievil.utsuwa

import android.content.ClipboardManager
import android.content.Context
import android.util.Base64
import android.webkit.JavascriptInterface
import java.io.ByteArrayOutputStream

/** Imagen copiada en el portapapeles, para pegarla en el chat. */
class ClipboardBridge(context: Context) {
  private val resolver = context.contentResolver
  private val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager

  /**
   * Marca de la imagen copiada, o "" si no hay ninguna. Solo mira la descripción:
   * no lee el contenido, así que Android no avisa de un acceso al portapapeles.
   */
  @JavascriptInterface
  fun imageStamp(): String {
    val description = clipboard.primaryClipDescription ?: return ""
    return if (description.hasMimeType("image/*")) description.timestamp.toString() else ""
  }

  /** La imagen como data URL, o "" si no se puede leer o pesa más de 15 MB. */
  @JavascriptInterface
  fun readImage(): String = try {
    val uri = clipboard.primaryClip?.getItemAt(0)?.uri
    val type = uri?.let { resolver.getType(it) }
    if (uri == null || type?.startsWith("image/") != true) "" else {
      val bytes = resolver.openInputStream(uri)?.use { input ->
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(64 * 1024)
        while (output.size() <= LIMIT) {
          val read = input.read(buffer)
          if (read < 0) break
          output.write(buffer, 0, read)
        }
        output.toByteArray()
      }
      if (bytes == null || bytes.size > LIMIT) ""
      else "data:$type;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
  } catch (error: Exception) {
    ""
  }

  private companion object {
    const val LIMIT = 15 * 1024 * 1024
  }
}
