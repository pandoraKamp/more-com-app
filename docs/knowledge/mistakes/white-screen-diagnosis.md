# White screen diagnosis
> **What happened.** `docs/plans/PLAN-fix-offline-cold-start.md` blamed Android's offline white screen only on the Lottie 

## Android white screen was blamed on one layer from source reading; the BootSplash dialog on top was found only by dumping windows
<!-- meta: status=current confidence=verified scope=startup last-verified=2026-11-13 -->
**What happened.** `docs/plans/PLAN-fix-offline-cold-start.md` blamed Android's offline white screen only on the Lottie splash overlay, which never faded. The fix for that (`NoInternetScreen` calling `onNavReady`) went in, and the device still showed white. A second white layer was on top: the BootSplash dialog, never hidden because react-native-app-auth's `prefetchConfiguration` had deadlocked the native-modules thread (→ knowledge:concerns/app-auth-prefetch-offline-deadlock.md). Costs: one extra device round, a plan amendment (A1), and the first diagnosis written into knowledge that had to be removed.

**Why.** The root cause was reasoned from JS source (`InitializationWrapper.tsx`), and the white frame was matched to the Lottie's last frame. Nobody checked which native window was actually on screen. Two full-screen white layers look identical in a screenshot.

**How to avoid.** For a white or blank screen on Android, identify the top window before writing the cause. Two quick checks:
- `adb shell dumpsys window windows | rg "Window\{.*com.more.morecom/"`: more than one window means a dialog (BootSplash, a Modal) is on top.
- `uiautomator dump`: few views under `android:id/content` means the RN content is hidden or not drawn.

If a JS callback ran but a native call never resolved, take a thread dump: run `adb forward tcp:8700 jdwp:<pid>`, then `jdb -connect com.sun.jdi.SocketAttach:hostname=localhost,port=8700` and `where all`. Look for `mqt_v_native` blocked.
