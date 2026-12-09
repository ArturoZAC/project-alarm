package expo.modules.alarmnative

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat

object AlarmNotifications {
  const val CHANNEL_ID = "alarms"
  const val NOTIFICATION_ID = 1001

  private const val DEEP_LINK_SCHEME = "project-alarm"

  fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Alarmas",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      setSound(defaultAlarmUri(), alarmAudioAttributes())
      enableVibration(true)
    }
    manager.createNotificationChannel(channel)
  }

  fun build(context: Context, alarmId: String): Notification {
    val openApp = openApp(context, alarmId)

    return NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(context.applicationInfo.icon)
      .setContentTitle("Alarma")
      .setContentText("Toca Apagar para detenerla")
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(openApp)
      .setFullScreenIntent(openApp, true)
      .build()
  }

  fun openApp(context: Context, alarmId: String): PendingIntent {
    val uri = Uri.parse("$DEEP_LINK_SCHEME://alarm?id=$alarmId")
    val intent = Intent(Intent.ACTION_VIEW, uri).setPackage(context.packageName)

    return PendingIntent.getActivity(
      context,
      alarmId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun defaultAlarmUri(): Uri =
    Settings.System.DEFAULT_ALARM_ALERT_URI ?: Settings.System.DEFAULT_NOTIFICATION_URI

  fun alarmAudioAttributes(): AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
}
