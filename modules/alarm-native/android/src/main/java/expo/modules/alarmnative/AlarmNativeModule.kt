package expo.modules.alarmnative

import android.content.Context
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
  }
}
