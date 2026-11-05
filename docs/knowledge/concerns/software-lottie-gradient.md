# Software Lottie gradient
> `assets/animations/in_app_gradient.json` is a 414×896, 60 fps, 15 s loop of three shape layers with gradient fills (`gf`

## Full-screen in_app_gradient Lottie runs in SOFTWARE render mode on five screens, rasterising on the Android UI thread every frame
<!-- meta: status=current confidence=verified scope=performance last-verified=2026-11-05 -->
`assets/animations/in_app_gradient.json` is a 414×896, 60 fps, 15 s loop of three shape layers with gradient fills (`gf`) and no masks or mattes. These screens still play it full-screen and looping with `renderMode={Platform.select({ android: 'SOFTWARE' })}`: `SOFTWARE` on Android; iOS gets `undefined`, which lottie-react-native 7.3.5 treats as `AUTOMATIC` (`node_modules/lottie-react-native/ios/LottieReactNative/ContainerView.swift:23,145-149`):
- `src/components/errorHandling/ErrorScreen.tsx:32` (the default when no `background` prop is passed; every caller except LinkOrder);
- `src/screens/LoginPromptScreen.tsx:65`;
- `src/screens/NoInternetScreen.tsx:26`;
- `src/screens/Onboarding/SignIn.tsx:55,62` (`onboarding_gradient.json` and the tagline, same platform split).

lottie-react-native 7.3.5 passes the mode through to lottie-android 6.5.2's `RenderMode.SOFTWARE` (`node_modules/lottie-react-native/android/src/main/java/com/airbnb/android/react/lottie/LottieAnimationViewManagerImpl.kt:236-243`). On Android the composition is drawn on the CPU, on the main thread, every frame. That is the thread that dispatches touches and draws pressed states. `src/screens/SplashScreen.tsx:57` uses `AUTOMATIC` on both platforms.

Measured with `dumpsys gfxinfo` on the Samsung SM-A165F (debug build), idle for 10 s on the LinkOrder error state (`docs/plans/NOTES-link-order-lag.md`):
- with this Lottie, 490 and 498 frames, 23.5% and 22.1% janky, 50th/90th percentile 81/89 ms;
- with the static SVG `src/screens/LinkOrder/LinkOrderBackground.tsx`, 0 frames.

LinkOrder's confirm and success states and its error state now use that SVG.
