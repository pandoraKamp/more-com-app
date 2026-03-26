# Crash Report Log

Production crash issues tracked and resolved for **more.com** Android app.

---

## Summary

| ID | Issue | Events | Users | Root Cause | Status |
|----|-------|--------|-------|------------|--------|
| CRASH-001 | FastImage ConcurrentModification | 48 | 48 | Thread-unsafe list iteration | ✅ Solved |
| CRASH-002 | SIGSEGV on 32-bit devices | 126 | 87 | RN New Arch + ARMV7 incompatible | ✅ Solved |
| CRASH-003 | SIGABRT at startup | 239 | 232 | OkHttp init race condition | ✅ Solved |
| CRASH-004 | Maximum update depth exceeded | 21 | 17 | Infinite loop in onLoadEnd | ✅ Solved |

**Total resolved:** 434 crashes affecting 384 users

---

## Fixes Applied

| ID | Fix | File Changed |
|----|-----|--------------|
| CRASH-001 | Copy list before iterating in `onProgress()` | `patches/react-native-fast-image+8.6.3.patch` |
| CRASH-002 | Drop 32-bit support: `ndk.abiFilters "arm64-v8a", "x86_64"` | `android/app/build.gradle` |
| CRASH-003 | Move OkHttp config from `init{}` to `onCreate()` | `android/app/src/main/java/com/more/morecom/MainApplication.kt` |
| CRASH-004 | Use ref guard in `onLoadEnd` to prevent duplicate state updates | `src/screens/Home/HomeCarousel.tsx` |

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
| Component | `MainApplication.kt` / OkHttp initialization |
| Affected Devices | Various ARM64 (S23, A16, Xiaomi, etc.) |
| Error | `SIGABRT` within first second of launch |

**Fix:** Moved OkHttp configuration from `init{}` block to `onCreate()` to avoid race conditions with other native SDK initializations.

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
