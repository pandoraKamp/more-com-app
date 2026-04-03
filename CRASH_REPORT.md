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
