package com.vbmusicvideomaker

import android.content.Context
import android.graphics.Matrix
import android.graphics.SurfaceTexture
import android.net.Uri
import android.view.TextureView
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.VideoSize
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event

@OptIn(UnstableApi::class)
class VbVideoPlayerView(context: Context) : FrameLayout(context) {

  private val textureView = TextureView(context)
  private var exoPlayer: ExoPlayer? = null
  private var currentSourceUri: String? = null
  private var isPaused: Boolean = true
  private var targetVolume: Float = 0f
  private var pendingSeekMs: Int = 0
  private var hasPendingSeek: Boolean = false
  private var lastSeekRequestId: Int = -1
  private var videoWidth: Int = 0
  private var videoHeight: Int = 0
  private var pixelRatio: Float = 1f

  init {
    addView(
      textureView,
      LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT),
    )

    textureView.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
      override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
        updateTextureTransform()
      }

      override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) {
        updateTextureTransform()
      }

      override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean = true

      override fun onSurfaceTextureUpdated(surface: SurfaceTexture) = Unit
    }
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    super.onLayout(changed, left, top, right, bottom)
    if (changed) {
      updateTextureTransform()
    }
  }

  private fun ensurePlayer(): ExoPlayer {
    exoPlayer?.let { return it }

    val player = ExoPlayer.Builder(context).build().apply {
      repeatMode = Player.REPEAT_MODE_ONE
      volume = targetVolume
      setVideoTextureView(textureView)
      addListener(object : Player.Listener {
        override fun onPlaybackStateChanged(playbackState: Int) {
          when (playbackState) {
            Player.STATE_BUFFERING -> dispatchBuffering(true)
            Player.STATE_READY -> {
              if (hasPendingSeek) {
                executeSeekOnPlayer(this@apply)
              }
              dispatchBuffering(false)
              dispatchLoad(duration.coerceAtLeast(0L), videoWidth, videoHeight)
            }
            Player.STATE_ENDED, Player.STATE_IDLE -> dispatchBuffering(false)
          }
        }

        override fun onVideoSizeChanged(size: VideoSize) {
          videoWidth = size.width
          videoHeight = size.height
          pixelRatio = size.pixelWidthHeightRatio
          updateTextureTransform()
        }

        override fun onPlayerError(error: PlaybackException) {
          dispatchBuffering(false)
          dispatchError(error.message ?: "Unable to play video clip.")
        }
      })
    }

    exoPlayer = player
    return player
  }

  fun setSourceUri(uriString: String?) {
    if (uriString.isNullOrBlank()) {
      currentSourceUri = null
      exoPlayer?.stop()
      return
    }
    if (uriString == currentSourceUri && exoPlayer != null) {
      return
    }

    currentSourceUri = uriString
    videoWidth = 0
    videoHeight = 0

    val player = ensurePlayer()
    player.setMediaItem(MediaItem.fromUri(Uri.parse(uriString)))
    player.prepare()
    player.playWhenReady = !isPaused
  }

  fun setPaused(paused: Boolean) {
    isPaused = paused
    exoPlayer?.let { player ->
      if (!paused && player.playbackState == Player.STATE_ENDED) {
        player.seekTo(0)
      }
      player.playWhenReady = !paused
    }
  }

  fun setVolumeValue(vol: Float) {
    targetVolume = vol.coerceIn(0f, 1f)
    exoPlayer?.volume = targetVolume
  }

  fun setPendingSeekPositionMs(positionMs: Int) {
    pendingSeekMs = positionMs.coerceAtLeast(0)
  }

  fun applySeekRequest(requestId: Int) {
    if (requestId <= 0 || requestId == lastSeekRequestId) {
      return
    }
    lastSeekRequestId = requestId
    hasPendingSeek = true
    val player = exoPlayer ?: return
    if (player.playbackState == Player.STATE_READY) {
      executeSeekOnPlayer(player)
    }
  }

  private fun executeSeekOnPlayer(player: ExoPlayer) {
    hasPendingSeek = false
    val dur = player.duration
    val safePos = if (dur > 0) {
      pendingSeekMs.toLong() % dur
    } else {
      pendingSeekMs.toLong().coerceAtLeast(0L)
    }
    player.seekTo(safePos)
  }

  fun pauseForLifecycle() {
    exoPlayer?.playWhenReady = false
  }

  fun releasePlayer() {
    exoPlayer?.let { player ->
      player.setVideoTextureView(null)
      player.release()
    }
    exoPlayer = null
    currentSourceUri = null
  }

  private fun updateTextureTransform() {
    val vw = width.toFloat()
    val vh = height.toFloat()
    if (vw <= 0f || vh <= 0f || videoWidth <= 0 || videoHeight <= 0) {
      return
    }

    val viewRatio = vw / vh
    val videoRatio = (videoWidth.toFloat() * pixelRatio) / videoHeight.toFloat()

    var scaleX = 1f
    var scaleY = 1f
    if (videoRatio > viewRatio) {
      scaleX = videoRatio / viewRatio
    } else {
      scaleY = viewRatio / videoRatio
    }

    val matrix = Matrix()
    matrix.setScale(scaleX, scaleY, vw / 2f, vh / 2f)
    textureView.setTransform(matrix)
  }

  private fun dispatchLoad(durationMs: Long, w: Int, h: Int) {
    val reactContext = context as? ReactContext ?: return
    val surfaceId = UIManagerHelper.getSurfaceId(this)
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id) ?: return
    val data = Arguments.createMap().apply {
      putDouble("durationMs", durationMs.toDouble())
      putInt("width", w)
      putInt("height", h)
    }
    dispatcher.dispatchEvent(SimpleViewEvent(surfaceId, id, "onVideoLoad", data))
  }

  private fun dispatchBuffering(isBuffering: Boolean) {
    val reactContext = context as? ReactContext ?: return
    val surfaceId = UIManagerHelper.getSurfaceId(this)
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id) ?: return
    val data = Arguments.createMap().apply {
      putBoolean("isBuffering", isBuffering)
    }
    dispatcher.dispatchEvent(SimpleViewEvent(surfaceId, id, "onVideoBuffering", data))
  }

  private fun dispatchError(message: String) {
    val reactContext = context as? ReactContext ?: return
    val surfaceId = UIManagerHelper.getSurfaceId(this)
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id) ?: return
    val data = Arguments.createMap().apply {
      putString("message", message)
    }
    dispatcher.dispatchEvent(SimpleViewEvent(surfaceId, id, "onVideoError", data))
  }

  private class SimpleViewEvent(
    surfaceId: Int,
    viewTag: Int,
    private val name: String,
    private val payload: com.facebook.react.bridge.WritableMap,
  ) : Event<SimpleViewEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = name
    override fun getEventData() = payload
  }
}
