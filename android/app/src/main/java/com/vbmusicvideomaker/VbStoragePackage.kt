package com.vbmusicvideomaker

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class VbStoragePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return if (name == VbStorageModule.NAME) {
      VbStorageModule(reactContext)
    } else {
      null
    }
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        VbStorageModule.NAME to ReactModuleInfo(
          VbStorageModule.NAME,
          "com.vbmusicvideomaker.VbStorageModule",
          false,
          false,
          false,
          false,
        ),
      )
    }
  }
}
