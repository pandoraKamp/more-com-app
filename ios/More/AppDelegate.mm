#import "AppDelegate.h"
#import <Firebase.h>
#import <Foundation/Foundation.h>
#import <React/RCTBundleURLProvider.h>
#import <IntercomModule.h>

#import "RNCConfig.h"

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"More";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};
  
  [FIRApp configure];

  NSString *apiKey = [RNCConfig envFor:@"INTERCOM_IOS_API_KEY"];
  NSString *appId = [RNCConfig envFor:@"INTERCOM_APP_ID"];

  [IntercomModule initialize:apiKey withAppId:appId];
  [application registerForRemoteNotifications];

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (void)application:(UIApplication *)application
 didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken {
 [FIRMessaging messaging].APNSToken = deviceToken;
}

- (BOOL)application: (UIApplication *)application
        openURL: (NSURL *)url
        options: (NSDictionary<UIApplicationOpenURLOptionsKey, id> *) options
{
  // return [self.authorizationFlowManagerDelegate resumeExternalUserAgentFlowWithURL:url];
  return [RCTLinkingManager application:application openURL:url options:options];
}

- (BOOL)application: (UIApplication *) application
        continueUserActivity: (nonnull NSUserActivity *)userActivity
        restorationHandler: (nonnull void (^)(NSArray<id<UIUserActivityRestoring>> * _Nullable))restorationHandler
{
  if ([userActivity.activityType isEqualToString:NSUserActivityTypeBrowsingWeb]) {
    if (self.authorizationFlowManagerDelegate) {
      BOOL resumableAuth = [self.authorizationFlowManagerDelegate resumeExternalUserAgentFlowWithURL:userActivity.webpageURL];
      if (resumableAuth) {
        return YES;
      }
    }
  }
  return [RCTLinkingManager application:application continueUserActivity:userActivity restorationHandler:restorationHandler];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

@end
