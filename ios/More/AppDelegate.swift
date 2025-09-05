import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import FirebaseCore
import Intercom

@main
class AppDelegate: RCTAppDelegate {

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey : Any]? = nil
  ) -> Bool {

    // RN config
    self.moduleName = "More"
    self.dependencyProvider = RCTAppDependencyProvider()
    self.initialProps = [:]

    // Firebase
    FirebaseApp.configure()

    // Read your keys from Info.plist (recommended)
    let apiKey = Bundle.main.object(forInfoDictionaryKey: "INTERCOM_IOS_API_KEY") as? String
    let appId  = Bundle.main.object(forInfoDictionaryKey: "INTERCOM_APP_ID") as? String
    if let apiKey, let appId {
      Intercom.setApiKey(apiKey, forAppId: appId)
    }

    application.registerForRemoteNotifications()

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    return self.bundleURL()
  }

  override func bundleURL() -> URL? {
    #if DEBUG
      return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #else
      return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
}
