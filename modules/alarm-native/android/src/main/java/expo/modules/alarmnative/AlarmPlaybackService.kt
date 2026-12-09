package expo.modules.alarmnative

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

class AlarmPlaybackService : Service() {
  companion object {
    private const val EXTRA_ALARM_ID = "alarmId"

    private var instance: AlarmPlaybackService? = null

    fun setSoundEnabled(enabled: Boolean) {
      instance?.setSoundEnabled(enabled)
    }

    fun start(context: Context, alarmId: String) {
      val intent = Intent(context, AlarmPlaybackService::class.java)
        .putExtra(EXTRA_ALARM_ID, alarmId)

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, AlarmPlaybackService::class.java))
    }
  }

  private var player: MediaPlayer? = null
  private var originalAlarmVolume: Int? = null

  fun setSoundEnabled(enabled: Boolean) {
    val current = player ?: return

    if (enabled) {
      if (!current.isPlaying) current.start()
    } else {
      if (current.isPlaying) current.pause()
    }
  }

  override fun onCreate() {
    super.onCreate()
    instance = this
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val alarmId = intent?.getStringExtra(EXTRA_ALARM_ID)

    if (alarmId == null) {
      stopSelf()
      return START_NOT_STICKY
    }

    startForegroundCompat(alarmId)
    startPlayback()
    return START_STICKY
  }

  override fun onDestroy() {
    instance = null
    player?.release()
    player = null
    restoreAlarmVolume()
    stopForegroundCompat()
    super.onDestroy()
  }

  private fun startPlayback() {
    if (player != null) return

    raiseAlarmVolume()

    player = runCatching {
      MediaPlayer().apply {
        setAudioAttributes(AlarmNotifications.alarmAudioAttributes())
        setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
        setDataSource(applicationContext, AlarmNotifications.defaultAlarmUri())
        isLooping = true
        prepare()
        start()
      }
    }.getOrNull()
  }

  private fun raiseAlarmVolume() {
    if (originalAlarmVolume != null) return

    val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    originalAlarmVolume = audio.getStreamVolume(AudioManager.STREAM_ALARM)

    runCatching {
      audio.setStreamVolume(
        AudioManager.STREAM_ALARM,
        audio.getStreamMaxVolume(AudioManager.STREAM_ALARM),
        0
      )
    }
  }

  private fun restoreAlarmVolume() {
    val original = originalAlarmVolume ?: return
    originalAlarmVolume = null

    val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, original, 0) }
  }

  private fun startForegroundCompat(alarmId: String) {
    val notification = AlarmNotifications.build(this, alarmId)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        AlarmNotifications.NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      )
    } else {
      startForeground(AlarmNotifications.NOTIFICATION_ID, notification)
    }
  }

  private fun stopForegroundCompat() {
    stopForeground(STOP_FOREGROUND_REMOVE)
  }
}
