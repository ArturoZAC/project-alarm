package expo.modules.alarmnative

import android.content.Context

object ScheduledAlarms {
  private const val PREFS_NAME = "alarm-native-scheduled"

  fun read(context: Context): Map<String, Long> =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).all
      .mapNotNull { (identifier, value) -> (value as? Long)?.let { identifier to it } }
      .toMap()

  fun write(context: Context, alarms: Map<String, Long>) {
    val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
    editor.clear()
    alarms.forEach { (identifier, triggerAtMs) -> editor.putLong(identifier, triggerAtMs) }
    editor.apply()
  }

  fun remove(context: Context, identifier: String) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .remove(identifier)
      .apply()
  }
}
