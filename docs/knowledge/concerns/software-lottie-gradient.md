# Software Lottie gradient
> `assets/animations/in_app_gradient.json` is a 414×896, 60 fps, 15 s loop of three shape layers with gradient fills (`gf`

## Full-screen in_app_gradient Lottie runs in SOFTWARE render mode on five screens, rasterising on the Android UI thread every frame
<!-- meta: status=current confidence=inferred scope=performance last-verified=2026-11-05 -->
`assets/animations/in_app_gradient.json` is a 414×896, 60 fps, 15 s loop of three shape layers with gradient fills (`gf`) and no masks or mattes. These screens play it full-screen and looping with `renderMode="SOFTWARE"`:
- `src/screens/LinkOrder/LinkOrderContent.tsx:35-41`, which also scales it 1.2×;
- `src/components/errorHandling/ErrorScreen.tsx:28`;
- `src/screens/LoginPromptScreen.tsx:65`;
- `src/screens/NoInternetScreen.tsx:26`;
- `src/screens/Onboarding/SignIn.tsx:55,62`.

lottie-react-native 7.3.5 passes the mode through to lottie-android 6.5.2's `RenderMode.SOFTWARE` (`node_modules/lottie-react-native/android/src/main/java/com/airbnb/android/react/lottie/LottieAnimationViewManagerImpl.kt:236-243`). In that mode the composition is drawn on the CPU, on the main thread, for every frame. That same thread dispatches touches and draws `Pressable` pressed states. So the buttons on these screens compete with a 60 fps full-screen rasterisation for as long as the screen is open. `src/screens/SplashScreen.tsx:57` uses `AUTOMATIC` (hardware) instead.

Not measured on a device yet. To confirm:
1. Run `adb shell dumpsys gfxinfo com.more.morecom reset`.
2. Idle on the screen for 10 s.
3. Read the janky-frame percentage from `adb shell dumpsys gfxinfo com.more.morecom`.
4. Repeat with the Lottie removed or set to `AUTOMATIC`, and compare.
