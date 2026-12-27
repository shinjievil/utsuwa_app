package pe.shinjievil.utsuwa

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.os.FileObserver
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.util.Log
import android.webkit.MimeTypeMap
import android.widget.Toast
import java.io.File

/**
 * La interfaz guarda exportaciones y fotos en la carpeta "Download" privada de
 * la app, que el explorador de archivos no muestra. Esta clase mueve cada
 * archivo terminado a Descargas/Utsuwa.
 *
 * Solo desde Android 10. En versiones anteriores el archivo queda en la carpeta
 * privada, que en esas versiones sí se puede abrir.
 */
class ExportedFiles(private val context: Context) {
  private val folder: File? = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
  private var observer: FileObserver? = null

  fun start() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || folder == null) return
    observer = object : FileObserver(folder, CLOSE_WRITE) {
      override fun onEvent(event: Int, name: String?) {
        if (name != null) publish(File(folder, name))
      }
    }.also { it.startWatching() }
  }

  fun stop() {
    observer?.stopWatching()
    observer = null
  }

  private fun publish(file: File) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    if (!file.isFile || file.length() == 0L) return
    val resolver = context.contentResolver
    val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.extension.lowercase())
    val values = ContentValues().apply {
      put(MediaStore.Downloads.DISPLAY_NAME, file.name)
      put(MediaStore.Downloads.MIME_TYPE, mime ?: "application/octet-stream")
      put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Utsuwa")
      put(MediaStore.Downloads.IS_PENDING, 1)
    }
    val uri = try {
      resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
    } catch (e: Exception) {
      Log.e(TAG, "No se pudo crear ${file.name} en Descargas", e)
      null
    } ?: return

    try {
      val output = resolver.openOutputStream(uri) ?: error("Descargas no disponible")
      output.use { out -> file.inputStream().use { it.copyTo(out) } }
      resolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
      file.delete()
      Handler(Looper.getMainLooper()).post {
        Toast.makeText(context, "Guardado en Descargas/Utsuwa", Toast.LENGTH_LONG).show()
      }
    } catch (e: Exception) {
      // El original sigue en la carpeta privada, así que no se pierde nada.
      Log.e(TAG, "No se pudo copiar ${file.name} a Descargas", e)
      resolver.delete(uri, null, null)
    }
  }

  private companion object {
    const val TAG = "UtsuwaExport"
  }
}
