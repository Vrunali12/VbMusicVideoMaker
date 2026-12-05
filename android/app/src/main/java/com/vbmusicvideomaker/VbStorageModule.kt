package com.vbmusicvideomaker

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class VbStorageModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  private val prefs by lazy {
    reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun getItem(key: String, promise: Promise) {
    try {
      promise.resolve(prefs.getString(key, null))
    } catch (e: Exception) {
      promise.reject("STORAGE_READ_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun setItem(key: String, value: String, promise: Promise) {
    try {
      prefs.edit().putString(key, value).apply()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("STORAGE_WRITE_ERROR", e.message, e)
    }
  }

  companion object {
    const val NAME = "VbStorageModule"
    private const val PREFS_NAME = "vb_music_video_maker_prefs"
  }
}
