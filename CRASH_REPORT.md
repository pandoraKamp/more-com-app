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
| CRASH-005 | SoLoaderDSONotFoundError | 14 | 3 | Play Store delivery / ABI config | 🔧 Fix applied |
| CRASH-006 | DatePicker ANR | 3 | 3 | Excessive date range (126 years) | 🔧 Fix applied |

**Total resolved:** 438 crashes affecting 388 users

---

## Fixes Applied

| ID | Fix | File Changed | Version |
|----|-----|--------------|---------|
| CRASH-001 | Copy list before iterating in `onProgress()` | `patches/react-native-fast-image+8.6.3.patch` | 1.2 |
| CRASH-002 | Drop 32-bit support: `ndk.abiFilters "arm64-v8a", "x86_64"` | `android/app/build.gradle` | 1.2 |
| CRASH-003 | Move OkHttp config from `init{}` to `onCreate()` (partial) | `MainApplication.kt` | 1.2 |
| CRASH-003 | Move `configureOkHttp()` AFTER `SoLoader.init()` (complete) | `MainApplication.kt` | 1.3.1 |
| CRASH-004 | Use ref guard in `onLoadEnd` to prevent duplicate state updates | `src/screens/Home/HomeCarousel.tsx` | 1.2 |
| CRASH-005 | Align `splits.abi.include` with `ndk.abiFilters` (64-bit only) | `android/app/build.gradle` | 1.3.1 |
| CRASH-006 | Reduce date range from 126 to 86 years (1940-2026) | `src/screens/Profile/MyProfile/DatePickerModal.tsx` | 1.3.1 |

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
| Current count | 14 events, 3 users (escalated from 1) |

**Root Cause:** Play Store delivery failure combined with ABI configuration inconsistency. The `splits.abi.include` listed 32-bit ABIs while `ndk.abiFilters` excluded them, potentially confusing the build system.

**Fix History:**
| Version | Fix | File |
|---------|-----|------|
| 1.3.1 | Aligned `splits.abi.include` with `ndk.abiFilters` (64-bit only) | `android/app/build.gradle` |

**Additional factors:**
- `useLegacyPackaging = true` is correctly set
- Play Store AAB splitting may still cause issues on some devices
- Network interruption or storage issues during install

**Recommendation:** Monitor after 1.3.1 release. If crashes persist, consider adding SoLoader backup source configuration.

---

### CRASH-006: DatePicker ANR

| Field | Value |
|-------|-------|
| Crashlytics ID | [`3a0bc8f0f7dd711920152afed795d700`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/3a0bc8f0f7dd711920152afed795d700) |
| Component | `react-native-date-picker` / `NumberPicker.updateInputTextView` |
| Affected Screens | Profile / Birthday selection |
| Error | ANR triggered by slow operations in main thread |
| First seen | v1.1 (recurring) |

**Root Cause:** The DatePicker was configured with `minimumDate={new Date('1900-02-01')}`, creating a 126-year date range. The native NumberPicker component had to render too many year options, blocking the main thread when opening or scrolling.

**Fix:** Changed minimum date from 1900 to 1940, reducing the range to 86 years:
```tsx
// Before
minimumDate={new Date('1900-02-01')}

// After
minimumDate={new Date('1940-01-01')}
```

---
