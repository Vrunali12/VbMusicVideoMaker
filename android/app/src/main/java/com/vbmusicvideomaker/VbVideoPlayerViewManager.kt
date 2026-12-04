package com.vbmusicvideomaker

import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class VbVideoPlayerViewManager : SimpleViewManager<VbVideoPlayerView>() {

  companion object {
    const val REACT_CLASS = "VbVideoPlayerView"
  }

  override fun getName(): String = REACT_CLASS

  override fun createViewInstance(reactContext: ThemedReactContext): VbVideoPlayerView {
    val view = VbVideoPlayerView(reactContext)
    val listener = object : LifecycleEventListener {
      override fun onHostResume() = Unit
      override fun onHostPause() {
        view.pauseForLifecycle()
      }
      override fun onHostDestroy() {
        view.releasePlayer()
      }
    }
    reactContext.addLifecycleEventListener(listener)
    view.tag = listener
    return view
  }

  override fun onDropViewInstance(view: VbVideoPlayerView) {
    val ctx = view.context as? ThemedReactContext
    val listener = view.tag as? LifecycleEventListener
    if (ctx != null && listener != null) {
      ctx.removeLifecycleEventListener(listener)
    }
    view.releasePlayer()
    super.onDropViewInstance(view)
  }

  @ReactProp(name = "sourceUri")
  fun setSourceUri(view: VbVideoPlayerView, uri: String?) {
    view.setSourceUri(uri)
  }

  @ReactProp(name = "paused", defaultBoolean = true)
  fun setPaused(view: VbVideoPlayerView, paused: Boolean) {
    view.setPaused(paused)
  }

  @ReactProp(name = "volume", defaultFloat = 0f)
  fun setVolume(view: VbVideoPlayerView, volume: Float) {
    view.setVolumeValue(volume)
  }

  @ReactProp(name = "seekPositionMs", defaultDouble = 0.0)
  fun setSeekPositionMs(view: VbVideoPlayerView, positionMs: Double) {
    view.setPendingSeekPositionMs(positionMs.toInt().coerceAtLeast(0))
  }

  @ReactProp(name = "seekRequestId", defaultInt = 0)
  fun setSeekRequestId(view: VbVideoPlayerView, requestId: Int) {
    view.applySeekRequest(requestId)
  }

  override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
    mapOf(
      "onVideoLoad" to mapOf("registrationName" to "onVideoLoad"),
      "onVideoBuffering" to mapOf("registrationName" to "onVideoBuffering"),
      "onVideoError" to mapOf("registrationName" to "onVideoError"),
    )
}
