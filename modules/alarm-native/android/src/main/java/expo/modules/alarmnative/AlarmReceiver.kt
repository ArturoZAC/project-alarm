package expo.modules.alarmnative

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
  companion object {
    const val EXTRA_IDENTIFIER = "identifier"
    const val EXTRA_ALARM_ID = "alarmId"
  }

  override fun onReceive(context: Context, intent: Intent) {
    val alarmId = intent.getStringExtra(EXTRA_ALARM_ID) ?: return
    AlarmNotifications.ensureChannel(context)
    AlarmPlaybackService.start(context, alarmId)
  }
}
