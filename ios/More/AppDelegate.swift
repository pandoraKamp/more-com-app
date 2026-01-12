import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import FirebaseCore
import Intercom
import RNBootSplash
import FBSDKCoreKit

@main
class AppDelegate: RCTAppDelegate, RNAppAuthAuthorizationFlowManager {

  // Required by RNAppAuthAuthorizationFlowManager
  weak var authorizationFlowManagerDelegate: RNAppAuthAuthorizationFlowManagerDelegate?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey : Any]? = nil
  ) -> Bool {
    // RN bootstrap
    self.moduleName = "More"
    self.dependencyProvider = RCTAppDependencyProvider()
    self.initialProps = [:]

    // Configure Facebook SDK settings
    // For SDK v18, manual initialization is not required
    // The SDK auto-initializes when using auto-logging
    Settings.shared.isAdvertiserIDCollectionEnabled = true
    Settings.shared.isAutoLogAppEventsEnabled = true

    // Note: We do NOT set isAdvertiserTrackingEnabled here
    // Per Meta's guidance for SDK 17.0+, the SDK automatically reads
    // ATT status from ATTrackingManager.trackingAuthorizationStatus
    // Setting it manually is deprecated and not used in SDK 17+

    // Your existing setup
    FirebaseApp.configure()
    Intercom.setApiKey("ios_sdk-bbcb654f5a8355c97c72921cb103168a917ec589", forAppId: "emurbqpt")
    application.registerForRemoteNotifications()

    let result = super.application(application, didFinishLaunchingWithOptions: launchOptions)

    // Configure Facebook SDK settings
    // Set advertiser tracking to disabled (no ATT prompt will be shown)
    Settings.shared.isAdvertiserTrackingEnabled = false
    Settings.shared.isAdvertiserIDCollectionEnabled = true
    Settings.shared.isAutoLogAppEventsEnabled = true

    // Initialize BootSplash
    if let rootView = self.window.rootViewController?.view {
      RNBootSplash.initWithStoryboard("BootSplash", rootView: rootView)
    }

    return result
  }

  // Handle OAuth redirect URL (custom scheme)
  override func application(_ app: UIApplication,
                            open url: URL,
                            options: [UIApplication.OpenURLOptionsKey : Any] = [:]) -> Bool {
    if let delegate = authorizationFlowManagerDelegate,
       delegate.resumeExternalUserAgentFlow(with: url) {
      return true
    }
    // Fall back to RN Linking
    return RCTLinkingManager.application(app, open: url, options: options)
  }

  // Universal links
  override func application(_ application: UIApplication,
                            continue userActivity: NSUserActivity,
                            restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
    if userActivity.activityType == NSUserActivityTypeBrowsingWeb,
       let url = userActivity.webpageURL,
       let delegate = authorizationFlowManagerDelegate,
       delegate.resumeExternalUserAgentFlow(with: url) {
      return true
    }
    // Fall back to RN Linking
    return RCTLinkingManager.application(application,
                                         continue: userActivity,
                                         restorationHandler: restorationHandler)
  }

  override func sourceURL(for bridge: RCTBridge) -> URL? { bundleURL() }
  override func bundleURL() -> URL? {
    #if DEBUG
      return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #else
      return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }

  // MARK: - Push Notifications - APNS Token Handling

  // Called when APNs successfully registers the device
  override func application(_ application: UIApplication,
                            didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    // Convert device token to string for logging
    let tokenParts = deviceToken.map { data in String(format: "%02.2hhx", data) }
    let token = tokenParts.joined()

    // React Native Firebase automatically handles the APNS token via swizzling
    // The token will be available when messaging().getToken() is called from JS
  }

  // Called when APNs fails to register the device
  override func application(_ application: UIApplication,
                            didFailToRegisterForRemoteNotificationsWithError error: Error) {
  }

  // Handle incoming remote notifications
  override func application(_ application: UIApplication,
                            didReceiveRemoteNotification userInfo: [AnyHashable : Any],
                            fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void) {
    completionHandler(.newData)
  }
}
