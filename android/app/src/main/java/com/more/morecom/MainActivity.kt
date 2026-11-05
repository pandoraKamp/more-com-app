package com.more.morecom

import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.core.view.WindowCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.zoontek.rnbootsplash.RNBootSplash

class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    RNBootSplash.init(this, R.style.BootTheme)

    // Saved state means Android is restoring this Activity (after the process was killed, or a font or language
    // change), and it hands back the original launch intent. That link was already opened, so drop it; otherwise
    // Linking.getInitialURL() would open it again.
    if (savedInstanceState != null) {
      intent.data = null
    }

    // Must be set before super.onCreate() so that initialWindowMetrics captured
    // by react-native-safe-area-context already reflects the edge-to-edge layout.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
      WindowCompat.setDecorFitsSystemWindows(window, false)
      window.navigationBarColor = android.graphics.Color.TRANSPARENT

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        window.isNavigationBarContrastEnforced = false
      }
    }

    super.onCreate(null)

    // Reset window background to white after splash — the AppTheme sets it to the
    // purple splash color (#703eff), which bleeds through the transparent nav bar
    // on devices where the tab bar doesn't fully cover the bottom safe area.
    window.setBackgroundDrawableResource(android.R.color.white)
  }

  // singleTask: a link opened while the app is running, or while it restarts after being killed, arrives here.
  // React Native drops it when React is not ready yet (ReactHostImpl.onNewIntent), so keep it as the Activity's
  // intent, where Linking.getInitialURL() reads it once React starts.
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "More"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
