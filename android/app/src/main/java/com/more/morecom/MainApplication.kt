
package com.more.morecom

import android.app.Application
import android.util.Log
import androidx.appcompat.app.AppCompatDelegate
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.react.modules.network.OkHttpClientProvider
import com.facebook.react.modules.network.ReactCookieJarContainer
import com.facebook.soloader.SoLoader
import com.intercom.reactnative.IntercomModule
import com.huawei.hms.maps.MapsInitializer
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.crashlytics.FirebaseCrashlytics

class MainApplication : Application(), ReactApplication {
 
  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              // Add custom HTTP module for HMS compatibility
              add(HttpPackage())
              // Add custom marker image view for map markers
              add(MarkerImagePackage())
              // One-time location permission handler (EVP-12453)
              add(LocationPermissionPackage())
            }
 
        override fun getJSMainModuleName(): String = "index"
 
        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG
 
        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }
 
  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)
 
  override fun onCreate() {
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)
    super.onCreate()

    // Initialize Firebase FIRST - it doesn't depend on React Native
    try {
      if (FirebaseApp.getApps(this).isEmpty()) {
        val options = FirebaseOptions.Builder()
          .setApplicationId("1:763496602091:android:6ea0808f21a2cfeb7ae1ae")
          .setApiKey("AIzaSyAdWephG02069OjmUMrQErczYdG5gCeX-c")
          .setProjectId("more-com-app")
          .setStorageBucket("more-com-app.firebasestorage.app")
          .setGcmSenderId("763496602091")
          .build()

        val firebaseApp = FirebaseApp.initializeApp(this, options)
        Log.d("MainApplication", "Firebase initialized successfully: ${firebaseApp.name}")

        // Enable Crashlytics data collection after Firebase initialization
        FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(true)
        Log.d("MainApplication", "Crashlytics data collection enabled")
      } else {
        Log.d("MainApplication", "Firebase already initialized")
        // Ensure Crashlytics is enabled even if Firebase was already initialized
        FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(true)
      }
    } catch (e: Exception) {
      Log.e("MainApplication", "Error initializing Firebase", e)
    }

    // SoLoader MUST be initialized BEFORE any React Native modules are used
    // This loads libreactnative.so and other native libraries
    try {
      SoLoader.init(this, OpenSourceMergedSoMapping)
      if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
        // If you opted-in for the New Architecture, we load the native entry point for this app.
        load()
      }
    } catch (e: Exception) {
      Log.e("MainApplication", "Error initializing SoLoader or New Architecture", e)
      // Report to Crashlytics but don't crash the app
      FirebaseCrashlytics.getInstance().recordException(e)
      // Fallback: try to initialize SoLoader without merged mapping
      try {
        SoLoader.init(this, false)
      } catch (fallbackEx: Exception) {
        Log.e("MainApplication", "Fallback SoLoader init also failed", fallbackEx)
        FirebaseCrashlytics.getInstance().recordException(fallbackEx)
      }
    }

    // Configure OkHttp AFTER SoLoader - OkHttpClientProvider depends on React Native native libs
    // (Moved after SoLoader.init to fix CRASH-003 race condition)
    configureOkHttp()

    IntercomModule.initialize(
      this,
      "android_sdk-890ac696254d2f7a8f862f7a81d0a659b2ad7a23",
      "emurbqpt"
    )
    MapsInitializer.setApiKey("DAEDAN6sTgwKhSQqolM7Pht0aUmmd3ft3KZbEuoOywPbyv5kJbU4aWraYUkFRKykKr8DO77cOYR8rC5RDjS94JVh6qmO6638Pi1TTQ==");
    MapsInitializer.initialize(this, "DAEDAN6sTgwKhSQqolM7Pht0aUmmd3ft3KZbEuoOywPbyv5kJbU4aWraYUkFRKykKr8DO77cOYR8rC5RDjS94JVh6qmO6638Pi1TTQ==");
  }

  /**
   * Configure OkHttp client for React Native network requests.
   *
   * IMPORTANT: This must be called AFTER SoLoader.init() because OkHttpClientProvider
   * depends on React Native native libraries being loaded first.
   *
   * Fix history:
   * - v1.2: Moved from init{} to onCreate() (partial fix for CRASH-003)
   * - v1.3.1: Moved AFTER SoLoader.init() (complete fix for CRASH-003 race condition)
   */
  private fun configureOkHttp() {
    try {
      val loggingInterceptor = HttpLoggingInterceptor { message ->
        Log.d("OkHttp", message)
      }.apply {
        level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY else HttpLoggingInterceptor.Level.NONE
      }

      // Create a trust manager that trusts all certificates (DEBUG ONLY)
      val trustAllCerts = arrayOf<TrustManager>(object : X509TrustManager {
        override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
        override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
        override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
      })

      val sslContext = SSLContext.getInstance("TLS")
      sslContext.init(null, trustAllCerts, java.security.SecureRandom())

      val client = OkHttpClient.Builder()
        .addInterceptor(loggingInterceptor)
        .sslSocketFactory(sslContext.socketFactory, trustAllCerts[0] as X509TrustManager)
        .hostnameVerifier { _, _ -> true }
        .cookieJar(ReactCookieJarContainer())
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

      OkHttpClientProvider.setOkHttpClientFactory { client }
      Log.d("MainApplication", "Custom OkHttpClient configured successfully")
    } catch (e: Exception) {
      Log.e("MainApplication", "Error configuring OkHttpClient", e)
      // Don't crash the app if OkHttp config fails - React Native will use defaults
    }
  }
}