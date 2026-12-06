package com.vbmusicvideomaker

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

class VbAudioModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

  companion object {
    const val NAME = "VbAudioModule"
    private const val TAG = "VbAudioModule"
  }

  private val playerLock = Any()
  private var playbackToken: Long = 0L
  private var mediaPlayer: MediaPlayer? = null
  private var activeTrackName: String? = null
  private var currentVolume: Float = 0.85f
  private var focusRequest: AudioFocusRequest? = null

  private val audioManager: AudioManager by lazy {
    reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  }

  private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
    Log.i(TAG, "Audio focus changed: $focusChange")
    when (focusChange) {
      AudioManager.AUDIOFOCUS_LOSS -> {
        val endedTrack = synchronized(playerLock) {
          playbackToken += 1L
          val track = activeTrackName
          releasePlayerLocked()
          track
        }
        emitEndedEvent(endedTrack)
      }
      AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
        synchronized(playerLock) {
          try {
            mediaPlayer?.setVolume(currentVolume * 0.35f, currentVolume * 0.35f)
          } catch (_: Exception) {
          }
        }
      }
      AudioManager.AUDIOFOCUS_GAIN -> {
        synchronized(playerLock) {
          try {
            mediaPlayer?.setVolume(currentVolume, currentVolume)
          } catch (_: Exception) {
          }
        }
      }
    }
  }

  override fun getName(): String = NAME

  override fun initialize() {
    super.initialize()
    reactApplicationContext.addLifecycleEventListener(this)
    Log.i(TAG, "VbAudioModule initialized")
  }

  override fun invalidate() {
    releasePlayer()
    reactApplicationContext.removeLifecycleEventListener(this)
    super.invalidate()
  }

  override fun onHostResume() = Unit

  override fun onHostPause() {
    val pausedTrack = synchronized(playerLock) {
      playbackToken += 1L
      val track = activeTrackName
      releasePlayerLocked()
      track
    }
    if (pausedTrack != null) {
      emitEndedEvent(pausedTrack)
    }
  }

  override fun onHostDestroy() {
    releasePlayer()
  }

  @ReactMethod
  fun playSampleTrack(
    rawName: String,
    volume: Double,
    loop: Boolean,
    promise: Promise,
  ) {
    startPlayback(
      sourceLabel = rawName.trim().lowercase(),
      rawName = rawName.trim().lowercase(),
      uriString = null,
      volume = volume,
      loop = loop,
      startPositionMs = 0,
      promise = promise,
    )
  }

  @ReactMethod
  fun playAudioUri(
    uriString: String,
    volume: Double,
    loop: Boolean,
    startPositionMs: Int,
    promise: Promise,
  ) {
    startPlayback(
      sourceLabel = uriString,
      rawName = null,
      uriString = uriString,
      volume = volume,
      loop = loop,
      startPositionMs = startPositionMs,
      promise = promise,
    )
  }

  private fun startPlayback(
    sourceLabel: String,
    rawName: String?,
    uriString: String?,
    volume: Double,
    loop: Boolean,
    startPositionMs: Int,
    promise: Promise,
  ) {
    var localPlayer: MediaPlayer? = null
    try {
      val token = synchronized(playerLock) {
        playbackToken += 1L
        releasePlayerLocked()
        playbackToken
      }

      val audioAttrs = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build()

      val focusResult = requestMediaAudioFocus(audioAttrs)
      Log.i(TAG, "AudioFocus request result=$focusResult for $sourceLabel")

      val player = MediaPlayer()
      localPlayer = player
      var resolvedResId = 0
      var resolvedEntryName = sourceLabel

      if (rawName != null) {
        resolvedResId = reactApplicationContext.resources.getIdentifier(
          rawName,
          "raw",
          reactApplicationContext.packageName,
        )
        if (resolvedResId == 0) {
          Log.e(TAG, "Resource not found for '$rawName'")
          player.release()
          abandonMediaAudioFocus()
          promise.reject(
            "RAW_NOT_FOUND",
            "Bundled audio track '$rawName' was not found in Android resources.",
          )
          return
        }
        resolvedEntryName = reactApplicationContext.resources.getResourceEntryName(resolvedResId)
        val afd = reactApplicationContext.resources.openRawResourceFd(resolvedResId)
        if (afd == null) {
          player.release()
          abandonMediaAudioFocus()
          promise.reject(
            "MEDIA_INIT_ERROR",
            "Could not open bundled audio resource '$resolvedEntryName'.",
          )
          return
        }
        try {
          player.setAudioAttributes(audioAttrs)
          player.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
        } finally {
          afd.close()
        }
      } else if (uriString != null) {
        player.setAudioAttributes(audioAttrs)
        player.setDataSource(reactApplicationContext, Uri.parse(uriString))
      } else {
        player.release()
        abandonMediaAudioFocus()
        promise.reject("INVALID_SOURCE", "No audio resource or URI provided.")
        return
      }

      val clampedVol = volume.toFloat().coerceIn(0f, 1f)
      player.isLooping = loop
      player.setVolume(clampedVol, clampedVol)

      player.setOnCompletionListener {
        var completedTrack: String? = null
        synchronized(playerLock) {
          if (token == playbackToken && mediaPlayer === player) {
            Log.i(TAG, "MediaPlayer completed track=$activeTrackName loop=$loop")
            if (!loop) {
              completedTrack = activeTrackName
              releasePlayerLocked()
            }
          }
        }
        if (!loop && completedTrack != null) {
          emitEndedEvent(completedTrack)
        }
      }

      player.setOnErrorListener { _, what, extra ->
        var failedTrack: String? = null
        synchronized(playerLock) {
          if (token == playbackToken && mediaPlayer === player) {
            Log.e(TAG, "MediaPlayer error for '$resolvedEntryName': what=$what extra=$extra")
            failedTrack = activeTrackName
            releasePlayerLocked()
          }
        }
        if (failedTrack != null) {
          emitEndedEvent(failedTrack)
        }
        true
      }

      player.prepare()
      val durationMs = player.duration

      if (startPositionMs > 0 && durationMs > 0) {
        val targetMs = if (loop) startPositionMs % durationMs else startPositionMs.coerceAtMost(durationMs)
        player.seekTo(targetMs)
      }

      synchronized(playerLock) {
        if (token != playbackToken) {
          // Stopped or superseded while preparing; clean up silently
          try {
            player.reset()
            player.release()
          } catch (_: Exception) {
          }
          promise.resolve(
            Arguments.createMap().apply {
              putBoolean("started", false)
              putString("trackName", resolvedEntryName)
              putInt("resId", resolvedResId)
              putInt("durationMs", durationMs)
              putBoolean("isPlaying", false)
              putDouble("playerVolume", clampedVol.toDouble())
              putInt("streamVolume", audioManager.getStreamVolume(AudioManager.STREAM_MUSIC))
              putInt("maxStreamVolume", audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC))
              putInt("routedDeviceType", -1)
              putString("routedDeviceLabel", "Stopped")
              putBoolean("isRemoteSubmix", false)
            },
          )
          return
        }

        currentVolume = clampedVol
        player.start()
        if (!player.isPlaying) {
          Log.e(TAG, "MediaPlayer start() did not enter playing state for '$resolvedEntryName'")
          player.release()
          abandonMediaAudioFocus()
          promise.reject(
            "AUDIO_START_FAILED",
            "MediaPlayer failed to start playback for '$resolvedEntryName'.",
          )
          return
        }

        mediaPlayer = player
        activeTrackName = resolvedEntryName
      }
      localPlayer = null

      val streamVolume = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
      val maxStreamVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
      val routedDevice = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        player.routedDevice
      } else {
        null
      }

      val deviceType = routedDevice?.type ?: -1
      val deviceLabel = describeOutputDevice(routedDevice)
      val isRemoteSubmix =
        deviceType == AudioDeviceInfo.TYPE_REMOTE_SUBMIX ||
          hasActiveRemoteSubmixOutput()

      Log.i(
        TAG,
        "MediaPlayer STATE_STARTED: track=$resolvedEntryName durationMs=$durationMs playerVol=$clampedVol streamVol=$streamVolume/$maxStreamVolume routedDevice=$deviceLabel",
      )

      val result = Arguments.createMap().apply {
        putBoolean("started", true)
        putString("trackName", resolvedEntryName)
        putInt("resId", resolvedResId)
        putInt("durationMs", durationMs)
        putBoolean("isPlaying", true)
        putDouble("playerVolume", clampedVol.toDouble())
        putInt("streamVolume", streamVolume)
        putInt("maxStreamVolume", maxStreamVolume)
        putInt("routedDeviceType", deviceType)
        putString("routedDeviceLabel", deviceLabel)
        putBoolean("isRemoteSubmix", isRemoteSubmix)
      }
      promise.resolve(result)
    } catch (ex: Exception) {
      Log.e(TAG, "Failed to play audio '$sourceLabel'", ex)
      try {
        localPlayer?.release()
      } catch (_: Exception) {
      }
      releasePlayer()
      promise.reject("AUDIO_PLAY_ERROR", ex.message ?: "Failed to play audio track.", ex)
    }
  }

  @ReactMethod
  fun pause(promise: Promise) {
    try {
      synchronized(playerLock) {
        mediaPlayer?.let { player ->
          if (player.isPlaying) {
            player.pause()
          }
        }
      }
      promise.resolve(true)
    } catch (ex: Exception) {
      promise.reject("AUDIO_PAUSE_ERROR", ex.message, ex)
    }
  }

  @ReactMethod
  fun resume(promise: Promise) {
    try {
      synchronized(playerLock) {
        val player = mediaPlayer
        if (player == null) {
          promise.resolve(false)
          return
        }
        if (!player.isPlaying) {
          val audioAttrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()
          requestMediaAudioFocus(audioAttrs)
          player.start()
        }
      }
      promise.resolve(true)
    } catch (ex: Exception) {
      promise.reject("AUDIO_RESUME_ERROR", ex.message, ex)
    }
  }

  @ReactMethod
  fun seekTo(positionMs: Int, promise: Promise) {
    try {
      synchronized(playerLock) {
        val player = mediaPlayer
        if (player == null) {
          promise.resolve(false)
          return
        }
        val duration = player.duration
        if (duration > 0) {
          val clamped = if (player.isLooping) {
            ((positionMs % duration) + duration) % duration
          } else {
            positionMs.coerceIn(0, duration)
          }
          player.seekTo(clamped)
        }
      }
      promise.resolve(true)
    } catch (ex: Exception) {
      promise.reject("AUDIO_SEEK_ERROR", ex.message, ex)
    }
  }

  @ReactMethod
  fun setVolume(volume: Double, promise: Promise) {
    try {
      synchronized(playerLock) {
        val clamped = volume.toFloat().coerceIn(0f, 1f)
        currentVolume = clamped
        mediaPlayer?.setVolume(clamped, clamped)
      }
      promise.resolve(true)
    } catch (ex: Exception) {
      Log.e(TAG, "Failed to set volume", ex)
      promise.reject("AUDIO_VOLUME_ERROR", ex.message, ex)
    }
  }

  @ReactMethod
  fun stop(promise: Promise) {
    try {
      synchronized(playerLock) {
        playbackToken += 1L
        Log.i(TAG, "Stopping MediaPlayer for track=$activeTrackName")
        releasePlayerLocked()
      }
      promise.resolve(true)
    } catch (ex: Exception) {
      Log.e(TAG, "Failed to stop MediaPlayer", ex)
      promise.reject("AUDIO_STOP_ERROR", ex.message, ex)
    }
  }

  @ReactMethod
  fun getAudioMetadata(uriString: String, promise: Promise) {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(reactApplicationContext, Uri.parse(uriString))
      val hasAudio = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO)
      val durationStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
      val title = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE)
      val artist = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST)
      val mimeType = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_MIMETYPE)

      val durationMs = durationStr?.toLongOrNull() ?: 0L
      if (hasAudio != "yes" || durationMs <= 0L) {
        promise.reject(
          "INVALID_AUDIO",
          "The selected file does not contain a valid playable audio track.",
        )
        return
      }

      val map = Arguments.createMap().apply {
        putDouble("durationSec", Math.round((durationMs / 1000.0) * 10.0) / 10.0)
        putInt("durationMs", durationMs.toInt())
        if (!title.isNullOrBlank()) putString("title", title)
        if (!artist.isNullOrBlank()) putString("artist", artist)
        if (!mimeType.isNullOrBlank()) putString("mimeType", mimeType)
      }
      promise.resolve(map)
    } catch (ex: Exception) {
      promise.reject(
        "INVALID_AUDIO",
        ex.message ?: "Unable to read audio file metadata.",
        ex,
      )
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {
        // Ignore release errors
      }
    }
  }

  @ReactMethod
  fun addListener(eventName: String) = Unit

  @ReactMethod
  fun removeListeners(count: Int) = Unit

  private fun requestMediaAudioFocus(audioAttrs: AudioAttributes): Int {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(audioAttrs)
        .setOnAudioFocusChangeListener(focusChangeListener)
        .build()
      focusRequest = req
      audioManager.requestAudioFocus(req)
    } else {
      @Suppress("DEPRECATION")
      audioManager.requestAudioFocus(
        focusChangeListener,
        AudioManager.STREAM_MUSIC,
        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT,
      )
    }
  }

  private fun abandonMediaAudioFocus() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
      focusRequest = null
    } else {
      @Suppress("DEPRECATION")
      audioManager.abandonAudioFocus(focusChangeListener)
    }
  }

  private fun hasActiveRemoteSubmixOutput(): Boolean {
    val outputs = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
    return outputs.any { it.type == AudioDeviceInfo.TYPE_REMOTE_SUBMIX }
  }

  private fun describeOutputDevice(device: AudioDeviceInfo?): String {
    if (device == null) {
      return if (hasActiveRemoteSubmixOutput()) "Remote Submix" else "Speaker"
    }
    return when (device.type) {
      AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "Phone Speaker"
      AudioDeviceInfo.TYPE_WIRED_HEADSET,
      AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
      AudioDeviceInfo.TYPE_USB_HEADSET -> "Wired Headphones"
      AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
      AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
      AudioDeviceInfo.TYPE_BLE_HEADSET,
      AudioDeviceInfo.TYPE_BLE_SPEAKER -> "Bluetooth Audio"
      AudioDeviceInfo.TYPE_REMOTE_SUBMIX -> "Remote Submix (Screen Mirroring)"
      else -> device.productName?.toString() ?: "Audio Output (${device.type})"
    }
  }

  private fun releasePlayer() {
    synchronized(playerLock) {
      playbackToken += 1L
      releasePlayerLocked()
    }
  }

  private fun releasePlayerLocked() {
    try {
      mediaPlayer?.let { player ->
        if (player.isPlaying) {
          player.stop()
        }
        player.reset()
        player.release()
      }
    } catch (_: Exception) {
      // Ignore cleanup exceptions on already-released MediaPlayer
    } finally {
      mediaPlayer = null
      activeTrackName = null
      abandonMediaAudioFocus()
    }
  }

  private fun emitEndedEvent(trackName: String?) {
    if (!reactApplicationContext.hasActiveReactInstance()) {
      return
    }
    reactApplicationContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("VbAudioTrackEnded", trackName)
  }
}
