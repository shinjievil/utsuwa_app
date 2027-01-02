package pe.shinjievil.utsuwa

import android.content.Context
import android.webkit.JavascriptInterface

/** Permisos de MCP. La web tarda en escribir su almacenamiento; esto guarda al momento. */
class PermissionsBridge(context: Context) {
  private val prefs = context.getSharedPreferences("mcp_permissions", Context.MODE_PRIVATE)

  @JavascriptInterface
  fun get(key: String): String = prefs.getString(key, "") ?: ""

  @JavascriptInterface
  fun set(key: String, value: String) {
    prefs.edit().putString(key, value).commit()
  }
}
