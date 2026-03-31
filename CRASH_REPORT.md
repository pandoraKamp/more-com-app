# Crash Report Log

Production crash issues tracked and resolved for **more.com** Android app.

---

## Summary

| ID | Issue | Events | Users | Root Cause | Status |
|----|-------|--------|-------|------------|--------|
| CRASH-001 | FastImage ConcurrentModification | 48 | 48 | Thread-unsafe list iteration | ✅ Solved |
| CRASH-002 | SIGSEGV on 32-bit devices | 126 | 87 | RN New Arch + ARMV7 incompatible | ✅ Solved |
| CRASH-003 | SIGABRT at startup | 240 | 233 | OkHttp init race condition | ✅ Solved (v1.3.1) |
| CRASH-004 | Maximum update depth exceeded | 21 | 17 | Infinite loop in onLoadEnd | ✅ Solved |
| CRASH-005 | SoLoaderDSONotFoundError | 1 | 1 | Play Store delivery failure | ⚠️ Not actionable |

**Total resolved:** 435 crashes affecting 385 users

---

## Fixes Applied

| ID | Fix | File Changed | Version |
|----|-----|--------------|---------|
| CRASH-001 | Copy list before iterating in `onProgress()` | `patches/react-native-fast-image+8.6.3.patch` | 1.2 |
| CRASH-002 | Drop 32-bit support: `ndk.abiFilters "arm64-v8a", "x86_64"` | `android/app/build.gradle` | 1.2 |
| CRASH-003 | Move OkHttp config from `init{}` to `onCreate()` (partial) | `MainApplication.kt` | 1.2 |
| CRASH-003 | Move `configureOkHttp()` AFTER `SoLoader.init()` (complete) | `MainApplication.kt` | 1.3.1 |
| CRASH-004 | Use ref guard in `onLoadEnd` to prevent duplicate state updates | `src/screens/Home/HomeCarousel.tsx` | 1.2 |

---

## Details

### CRASH-001: FastImage ConcurrentModificationException

| Field | Value |
|-------|-------|
| Crashlytics ID | [`4485947f7264753ad42c94eb6948bffc`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/4485947f7264753ad42c94eb6948bffc) |
| Component | `react-native-fast-image` v8.6.3 |
| Trigger | Tapping order history cards with images |
| Error | `java.util.ConcurrentModificationException` at `FastImageViewManager.onProgress` |

**Fix:** Patch creates a copy of the listener list before iterating to avoid concurrent modification.

---

### CRASH-002: SIGSEGV on 32-bit Devices

| Field | Value |
|-------|-------|
| Crashlytics ID | [`042ac2c3f803f56e1b15dd6b73e4c927`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/042ac2c3f803f56e1b15dd6b73e4c927) |
| Component | `libreactnative.so` (React Native New Architecture) |
| Affected Devices | 98% Samsung Galaxy A13 (ARMV7/32-bit) |
| Error | `SIGSEGV` at app startup |

**Fix:** Drop 32-bit support. Google Play hasn't required it since 2021, and RN New Architecture doesn't support it well.

---

### CRASH-003: SIGABRT at Startup

| Field | Value |
|-------|-------|
| Crashlytics ID | [`85c581edcdb39b941df627e7b1324a71`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/85c581edcdb39b941df627e7b1324a71) |
| Component | `MainApplication.kt` / OkHttp + SoLoader initialization |
| Affected Devices | Various ARM64 (S23, A16, Xiaomi, etc.) |
| Error | `SIGABRT` within first second of launch |

**Root Cause:** `OkHttpClientProvider` (a React Native module) was being configured before `SoLoader.init()` loaded the native libraries, causing a race condition.

**Fix History:**
| Version | Fix | Result |
|---------|-----|--------|
| 1.2 | Moved OkHttp config from `init{}` to `onCreate()` | Reduced frequency but didn't eliminate |
| 1.3.1 | Moved `configureOkHttp()` to AFTER `SoLoader.init()` | Complete fix |

**Correct initialization order:**
```kotlin
onCreate() {
  1. Firebase.init()        // No RN dependency
  2. SoLoader.init()        // Loads libreactnative.so
  3. load()                 // New Architecture entry point
  4. configureOkHttp()      // Safe - native libs now loaded
  5. Intercom/Maps init
}
```

---

### CRASH-004: Maximum Update Depth Exceeded

| Field | Value |
|-------|-------|
| Crashlytics ID | [`77ff1260158bc72b21e24873621a5563`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/77ff1260158bc72b21e24873621a5563) |
| Component | `HomeCarousel.tsx` / `onLoadEnd` callback |
| Affected Screens | OrderDetails, EventDetails (carousel still mounted) |
| Error | `Maximum update depth exceeded` - infinite setState loop |

**Fix:** Added ref guard (`loadedImagesRef`) to prevent duplicate `setLoadedImages` calls. The `onLoadEnd` callback was triggering setState, which updated the `useCallback` dependency, causing re-render and re-firing `onLoadEnd`.

---

### CRASH-005: SoLoaderDSONotFoundError

| Field | Value |
|-------|-------|
| Crashlytics ID | [`d8c93dec6ca877abecca14ed25fd56d0`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/d8c93dec6ca877abecca14ed25fd56d0) |
| Component | `SoLoader` / `libreactnative.so` |
| Affected Devices | ARM64 devices with failed APK installation |
| Error | `SoLoaderDSONotFoundError: couldn't find DSO to load: libreactnative.so` |
| First seen | v1.3 (60) - March 31, 2026 |

**Root Cause:** Play Store delivery failure. When using Android App Bundles (AAB), Google Play splits the app into base + config APKs. This crash occurs when the native library config split fails to download or extract properly.

**Why it's not actionable:**
- Build config is correct (`useLegacyPackaging = true`, proper `abiFilters`)
- Only 1 event (isolated incident)
- The native library literally doesn't exist on the device
- Likely caused by: network interruption, storage issues, or Play Store bug

**Recommendation:** Monitor. If frequency increases significantly (>10 events), investigate build pipeline.

---
