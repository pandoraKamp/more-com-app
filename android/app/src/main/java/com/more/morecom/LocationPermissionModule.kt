package com.more.morecom

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener

/**
 * Handles the Android "Only this time" (one-time) location permission edge case (EVP-12453).
 *
 * react-native-permissions guards request() with checkSelfPermission and returns GRANTED
 * immediately when the permission is active — no dialog shown. For one-time grants that
 * are still alive in the same process session this is wrong: the user should be re-prompted.
 *
 * Detection: AppOpsManager reports MODE_FOREGROUND (4) for one-time grants,
 * MODE_ALLOWED (0) for permanent grants. Available from API 29; one-time grants exist from API 30.
 *
 * If a one-time grant is detected, we call requestPermissions() directly so Android re-shows
 * the dialog. For permanent grants we resolve "use_default" immediately — no dialog.
 */
class LocationPermissionModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), PermissionListener {

  companion object {
    const val NAME = "LocationPermissionModule"
    private const val REQUEST_CODE = 12453
  }

  private var pendingPromise: Promise? = null

  override fun getName() = NAME

  /**
   * Resolves with:
   *   "granted"      — granted (or re-granted) after showing dialog
   *   "denied"       — user denied, can ask again
   *   "blocked"      — permanently denied ("Don't ask again")
   *   "use_default"  — not a one-time grant; caller should use the normal GRANTED path
   */
  @ReactMethod
  fun requestIfOneTime(promise: Promise) {
    // One-time permissions only exist on Android 11+ (API 30)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
      promise.resolve("use_default")
      return
    }

    val context = reactContext.baseContext

    // If not currently granted, normal flow handles it
    if (context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) !=
      PackageManager.PERMISSION_GRANTED) {
      promise.resolve("use_default")
      return
    }

    // Use AppOpsManager to distinguish one-time (MODE_FOREGROUND=4) from permanent (MODE_ALLOWED=0)
    val isOneTime = try {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      val mode = appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_FINE_LOCATION,
        Process.myUid(),
        reactContext.packageName
      )
      // MODE_FOREGROUND (4) is used for "Only this time" grants
      mode == AppOpsManager.MODE_FOREGROUND
    } catch (e: Exception) {
      false
    }

    if (!isOneTime) {
      // Permanent grant — no re-prompt needed
      promise.resolve("use_default")
      return
    }

    // One-time grant detected: call requestPermissions() so Android re-shows the dialog
    val activity = getCurrentActivity()
    if (activity == null || activity !is PermissionAwareActivity) {
      promise.resolve("use_default")
      return
    }

    pendingPromise = promise
    (activity as PermissionAwareActivity).requestPermissions(
      arrayOf(Manifest.permission.ACCESS_FINE_LOCATION),
      REQUEST_CODE,
      this
    )
  }

  override fun onRequestPermissionsResult(
    requestCode: Int,
    permissions: Array<String>,
    grantResults: IntArray
  ): Boolean {
    if (requestCode != REQUEST_CODE) return false

    val promise = pendingPromise ?: return false
    pendingPromise = null

    if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
      promise.resolve("granted")
      return true
    }

    // Result is DENIED or grantResults is empty. Before treating this as a denial, check
    // whether the permission is still actually granted. This handles OEM devices that show
    // a dialog when requestPermissions() is called on an already-granted permission — if the
    // user dismisses without choosing, grantResults[0] = DENIED but the grant is still active.
    val stillGranted = reactContext.baseContext.checkSelfPermission(
      Manifest.permission.ACCESS_FINE_LOCATION
    ) == PackageManager.PERMISSION_GRANTED

    if (stillGranted) {
      promise.resolve("granted")
      return true
    }

    // Permission is genuinely revoked — determine if user can be asked again
    val activity = getCurrentActivity()
    if (activity?.shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION) == true) {
      promise.resolve("denied")
    } else {
      promise.resolve("blocked")
    }

    return true
  }
}
