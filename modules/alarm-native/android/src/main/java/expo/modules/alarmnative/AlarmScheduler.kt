package expo.modules.alarmnative

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import java.util.Calendar
import java.util.Locale

data class ScheduledAlarm(
  val identifier: String,
  val alarmId: String,
  val triggerAtMs: Long
)

object AlarmScheduler {
  private const val ACTION_FIRE = "expo.modules.alarmnative.FIRE_ALARM"

  fun sync(context: Context, desired: List<ScheduledAlarm>) {
    val desiredIds = desired.map { it.identifier }.toSet()
    ScheduledAlarms.read(context).keys
      .filterNot(desiredIds::contains)
      .forEach { cancel(context, it) }

    desired.forEach { schedule(context, it) }
    ScheduledAlarms.write(context, desired.associate { it.identifier to it.triggerAtMs })
  }

  fun cancel(context: Context, identifiers: List<String>) {
    identifiers.forEach { cancel(context, it) }
  }

  fun cancelToday(context: Context) {
    val today = localDateKey(System.currentTimeMillis())
    ScheduledAlarms.read(context)
      .filterValues { localDateKey(it) == today }
      .keys
      .forEach { cancel(context, it) }
  }

  fun cancelAll(context: Context) {
    ScheduledAlarms.read(context).keys.forEach { cancel(context, it) }
  }

  fun rearm(context: Context) {
    val scheduled = ScheduledAlarms.read(context)
    val future = scheduled.filterValues { it > System.currentTimeMillis() }

    scheduled.keys
      .filterNot(future::containsKey)
      .forEach { ScheduledAlarms.remove(context, it) }

    future.forEach { (identifier, triggerAtMs) ->
      schedule(context, ScheduledAlarm(identifier, identifier.substringBefore('@'), triggerAtMs))
    }

    ScheduledAlarms.write(context, future)
  }

  private fun schedule(context: Context, occurrence: ScheduledAlarm) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    manager.setAlarmClock(
      AlarmManager.AlarmClockInfo(occurrence.triggerAtMs, null),
      pendingIntent(context, occurrence.identifier, occurrence.alarmId)
    )
  }

  private fun cancel(context: Context, identifier: String) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val pending = pendingIntent(context, identifier, "")
    manager.cancel(pending)
    pending.cancel()
    ScheduledAlarms.remove(context, identifier)
  }

  // Los extras no cuentan para la igualdad del PendingIntent: el requestCode y la action lo identifican.
  private fun pendingIntent(context: Context, identifier: String, alarmId: String): PendingIntent {
    val intent = Intent(context, AlarmReceiver::class.java).apply {
      action = ACTION_FIRE
      putExtra(AlarmReceiver.EXTRA_IDENTIFIER, identifier)
      putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
    }

    return PendingIntent.getBroadcast(
      context,
      identifier.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun localDateKey(epochMs: Long): String {
    val calendar = Calendar.getInstance().apply { timeInMillis = epochMs }
    return String.format(
      Locale.US,
      "%04d-%02d-%02d",
      calendar.get(Calendar.YEAR),
      calendar.get(Calendar.MONTH) + 1,
      calendar.get(Calendar.DAY_OF_MONTH)
    )
  }
}
