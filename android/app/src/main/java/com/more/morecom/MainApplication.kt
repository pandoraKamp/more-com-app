
package com.more.morecom
 
import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.soloader.SoLoader
import com.intercom.reactnative.IntercomModule
import com.huawei.hms.maps.MapsInitializer

class MainApplication : Application(), ReactApplication {
 
  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              // Packages that cannot be autolinked yet can be added manually here, for example:
              // add(MyReactNativePackage())
            }
 
        override fun getJSMainModuleName(): String = "index"
 
        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG
 
        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }
 
  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)
 
  override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, OpenSourceMergedSoMapping)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      // If you opted-in for the New Architecture, we load the native entry point for this app.
      load()
    }
    IntercomModule.initialize(
      this,
      "android_sdk-890ac696254d2f7a8f862f7a81d0a659b2ad7a23",
      "emurbqpt"                                           
    )
    MapsInitializer.setApiKey("DAEDAN6sTgwKhSQqolM7Pht0aUmmd3ft3KZbEuoOywPbyv5kJbU4aWraYUkFRKykKr8DO77cOYR8rC5RDjS94JVh6qmO6638Pi1TTQ=="); 
    MapsInitializer.initialize(this, "DAEDAN6sTgwKhSQqolM7Pht0aUmmd3ft3KZbEuoOywPbyv5kJbU4aWraYUkFRKykKr8DO77cOYR8rC5RDjS94JVh6qmO6638Pi1TTQ==");
  }
}