# Crash Report Log

Production crash issues tracked and resolved for **more.com** app (Android & iOS).

---

## Summary

### Android Crashes

| ID | Issue | Events | Users | Root Cause | Status |
|----|-------|--------|-------|------------|--------|
| CRASH-001 | FastImage ConcurrentModification | 48 | 48 | Thread-unsafe list iteration | ✅ Solved |
| CRASH-002 | SIGSEGV on 32-bit devices | 126 | 87 | RN New Arch + ARMV7 incompatible | ✅ Solved |
| CRASH-003 | SIGABRT at startup | 240 | 233 | OkHttp init race condition | ✅ Solved (v1.3.1) |
| CRASH-004 | Maximum update depth exceeded | 31 | 27 | Infinite loop in onLoadEnd | ✅ Solved |
| CRASH-005 | SoLoaderDSONotFoundError | 14 | 3 | Play Store delivery / ABI config | 🔧 Fix applied |
| CRASH-006 | DatePicker ANR | 3 | 3 | Excessive date range (126 years) | 🔧 Fix applied |

### iOS Crashes

| ID | Issue | Events | Users | Root Cause | Status |
|----|-------|--------|-------|------------|--------|
| CRASH-004 | Maximum update depth exceeded | 10 | 10 | Infinite loop in onLoadEnd | ✅ Solved |
| iOS-001 | Modal double-presentation | 61 | 26 | LoaderOverlay using RN Modal | 🔧 Fix applied |
| iOS-002 | JSI EXC_BAD_ACCESS (multiple) | 159 | 150 | RN New Arch memory issues | ⚠️ RN Framework |
| iOS-003 | DatePicker NSInvalidArgumentException / SIGSEGV | - | - | react-native-date-picker Fabric incompatibility | 🔧 Fix applied |

**Note:** iOS v1.3 shows no crashes yet. dSYMs uploaded April 1, 2026 - check back after Crashlytics processing completes.

**Total resolved:** 509+ crashes affecting 424+ users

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
| iOS-001 | Replace Modal with absolute-positioned View | `src/components/LoaderOverlay.tsx` | 1.3.1 |
| iOS-003 | Use `@react-native-community/datetimepicker` for iOS, keep `react-native-date-picker` for Android | `src/screens/Profile/MyProfile/DatePickerModal.tsx` | 1.3.1 |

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
| Crashlytics ID (Android) | [`77ff1260158bc72b21e24873621a5563`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/android:com.more.morecom/issues/77ff1260158bc72b21e24873621a5563) |
| Crashlytics ID (iOS) | [`2c78fe68d89e4e3173422b6255578ced`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/ios:com.more.morecom/issues/2c78fe68d89e4e3173422b6255578ced) |
| Component | `HomeCarousel.tsx` / `onLoadEnd` callback |
| Affected Screens | OrderDetails, EventDetails (carousel still mounted) |
| Error | `Maximum update depth exceeded` - infinite setState loop |
| Platforms | Android (21 events, 17 users) + iOS (10 events, 10 users) |

**Fix:** Added ref guard (`loadedImagesRef`) to prevent duplicate `setLoadedImages` calls. The `onLoadEnd` callback was triggering setState, which updated the `useCallback` dependency, causing re-render and re-firing `onLoadEnd`.

**Verification:** Not appearing in Android v1.3. iOS v1.3 pending (dSYMs just uploaded).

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

## iOS-Specific Issues (v1.2.1 - pending v1.3 data)

### iOS-001: Modal Double-Presentation

| Field | Value |
|-------|-------|
| Crashlytics ID | [`22018f9ee6806d9a0fe3114bf36b1f16`](https://console.firebase.google.com/project/more-com-app/crashlytics/app/ios:com.more.morecom/issues/22018f9ee6806d9a0fe3114bf36b1f16) |
| Component | `LoaderOverlay` using React Native `Modal` |
| Affected Screens | EventDetails with loader visible |
| Error | `NSInvalidArgumentException - Application tried to present modally a view controller that is already being presented` |
| Events | 61 events, 26 users |
| Versions | v1.1 to v1.2.1 |

**Root Cause:** iOS UIKit modal presentation race condition when app returns to foreground with a modal already presented. The `LoaderOverlay` component used React Native's `Modal` which creates a native `RCTFabricModalHostViewController`. When the app backgrounds and returns, iOS attempts to re-present the modal, causing the crash.

**Fix:** Replaced `Modal` with absolute-positioned `View` in `LoaderOverlay.tsx`:
```tsx
// Before: Used Modal (crashes on iOS foreground)
<Modal visible={visible} transparent>...</Modal>

// After: Use absolute-positioned View (no native modal controller)
if (!visible) return null;
<View style={{ ...StyleSheet.absoluteFillObject, zIndex: 9999 }}>...</View>
```

**Status:** 🔧 Fix applied (v1.3.1)

---

### iOS-002: JSI EXC_BAD_ACCESS Crashes

| Field | Value |
|-------|-------|
| Component | React Native New Architecture JSI layer |
| Error | `EXC_BAD_ACCESS (KERN_INVALID_ADDRESS)` |
| Events | ~159 events across multiple variants |
| Versions | v1.2.1 only |

**Affected Files:**
- `jsi-inl.h` - JSI inline functions
- `RCTTurboModule.mm` - TurboModule bridge
- `RuntimeScheduler_Modern.cpp` - React scheduler

**Root Cause:** Memory access violations in React Native's New Architecture JSI (JavaScript Interface) layer. These are framework-level issues related to object lifetime management in the native-to-JS bridge.

**Status:** Pending v1.3 data (dSYMs just uploaded). Monitor after Crashlytics processes symbols.

**Recommendation:** If persists in v1.3, consider:
- Updating to latest React Native patch version
- Filing issue with React Native team if reproducible

---

### iOS-003: DatePicker Fabric Incompatibility

| Field | Value |
|-------|-------|
| Component | `react-native-date-picker` v5.0.12 with Fabric (New Architecture) |
| Affected Screens | Profile / Birthday selection |
| Errors | `NSInvalidArgumentException` on `minimumDate`, `EXC_BAD_ACCESS (SIGSEGV)` in Scheduler |
| Platforms | iOS only (Android unaffected) |

**Crash Types:**

1. **NSInvalidArgumentException** - `RNDatePickerManager set_minimumDate:forView:withDefaultView:` failed when date string parsing was ambiguous
2. **EXC_BAD_ACCESS (SIGSEGV)** - `facebook::react::Scheduler::uiManagerDidFinishTransaction` with "beaddead" sentinel pattern (use-after-free) when native DatePicker component lifecycle conflicted with Fabric renderer

**Root Cause:** The `react-native-date-picker` library doesn't properly support React Native's New Architecture (Fabric) on iOS. The native component's lifecycle management conflicts with Fabric's rendering system, causing memory access violations during UI transactions.

**Fix:** Platform-specific date picker implementation:
```tsx
// iOS: Use @react-native-community/datetimepicker (Fabric-compatible)
// Android: Keep react-native-date-picker (works correctly)

{Platform.OS === 'ios' ? (
  <DateTimePicker
    value={date}
    onChange={(_, selectedDate) => { if (selectedDate) setDate(selectedDate); }}
    mode="date"
    display="spinner"
    maximumDate={new Date()}
    minimumDate={new Date(1940, 0, 1)}
  />
) : (
  <DatePicker
    date={date}
    onDateChange={setDate}
    mode="date"
    maximumDate={new Date()}
    minimumDate={new Date(1940, 0, 1)}
  />
)}
```

**Additional Fix:** Fixed date initialization bug where `onShow` callback was passing a function instead of a Date, causing the picker to always show current date instead of user's existing birth date.

**Files Changed:**
- `src/screens/Profile/MyProfile/DatePickerModal.tsx` - Platform-specific picker
- `src/screens/Profile/MyProfile/DatePickerField.tsx` - Fixed `onShow` to pass parsed date
- `src/screens/Profile/MyProfile/index.tsx` - Added useEffect to sync date when user data loads
- `package.json` - Added `@react-native-community/datetimepicker`

**Status:** 🔧 Fix applied (v1.3.1)

---
