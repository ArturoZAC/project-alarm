package expo.modules.alarmnative

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class NativeOccurrenceRecord : Record {
  @Field
  val identifier: String = ""

  @Field
  val alarmId: String = ""

  @Field
  val triggerAtMs: Double = 0.0
}

class AlarmNativeModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React context is not available" }

  override fun definition() = ModuleDefinition {
    Name("AlarmNative")

    AsyncFunction("scheduleOccurrences") { occurrences: List<NativeOccurrenceRecord> ->
      AlarmNotifications.ensureChannel(context)
      AlarmScheduler.sync(
        context,
        occurrences.map {
          ScheduledAlarm(it.identifier, it.alarmId, it.triggerAtMs.toLong())
        }
      )
    }

    AsyncFunction("cancelOccurrences") { identifiers: List<String> ->
      AlarmScheduler.cancel(context, identifiers)
    }

    AsyncFunction("cancelTodayOccurrences") {
      AlarmScheduler.cancelToday(context)
    }

    AsyncFunction("cancelAllOccurrences") {
      AlarmScheduler.cancelAll(context)
    }

    Function("stopAlarm") {
      AlarmPlaybackService.stop(context)
    }

    Function("setAlarmSoundEnabled") { enabled: Boolean ->
      AlarmPlaybackService.setSoundEnabled(enabled)
    }

    Function("isIgnoringBatteryOptimizations") {
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      power.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("openBatteryOptimizationSettings") {
      startFirst(
        listOf(
          Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).setData(packageUri()),
          Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        )
      )
    }

    Function("openAutostartSettings") {
      startFirst(
        listOf(
          Intent().setComponent(
            ComponentName(
              "com.miui.securitycenter",
              "com.miui.permcenter.autostart.AutoStartManagementActivity"
            )
          ),
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).setData(packageUri())
        )
      )
    }
  }

  private fun packageUri(): Uri = Uri.parse("package:${context.packageName}")

  private fun startFirst(candidates: List<Intent>) {
    for (intent in candidates) {
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      if (runCatching { context.startActivity(intent) }.isSuccess) return
    }
  }
}
