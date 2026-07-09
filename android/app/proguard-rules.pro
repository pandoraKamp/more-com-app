# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:
-keep class com.shopify.reactnative.skia.** { *; }

# react-native-config ProGuard rules - CRITICAL for .env variables
# Keep BuildConfig and all its fields (contains .env variables)
-keep class com.more.morecom.BuildConfig { *; }
-keepclassmembers class com.more.morecom.BuildConfig { *; }
-keepnames class com.more.morecom.BuildConfig

# Keep react-native-config native module
-keep class com.lugg.ReactNativeConfig.ReactNativeConfigModule { *; }
-keep class com.lugg.ReactNativeConfig.** { *; }
-keepclassmembers class com.lugg.ReactNativeConfig.** { *; }
-dontwarn com.lugg.ReactNativeConfig.**

# Keep all public fields in BuildConfig (where env vars are stored)
-keepclassmembers class **.BuildConfig {
    public static <fields>;
}

# Ensure field names are not obfuscated
-keepclassmembernames class com.more.morecom.BuildConfig {
    public static <fields>;
}

# react-native-date-picker ProGuard rules
-keep class com.henninghall.date_picker.** { *; }
-keepclassmembers class com.henninghall.date_picker.** { *; }

# Keep all WebView-related classes for date picker
-keep class android.webkit.** { *; }
-keepclassmembers class android.webkit.** { *; }

# Prevent R8 from leaving Data object members always null
-keepclassmembers,allowobfuscation class * {
  @com.google.gson.annotations.SerializedName <fields>;
}

# React Native Gesture Handler - prevent touch issues on Xiaomi/MIUI devices
-keep class com.swmansion.gesturehandler.** { *; }
-keep class com.swmansion.reanimated.** { *; }
-dontwarn com.swmansion.gesturehandler.**
-dontwarn com.swmansion.reanimated.**

# React Native Screens - prevent navigation crashes
-keep class com.swmansion.rnscreens.** { *; }

# SoLoader - CRITICAL for loading native libraries (fixes libreactnative.so crash)
-keep class com.facebook.soloader.** { *; }
-keepclassmembers class com.facebook.soloader.** { *; }
-dontwarn com.facebook.soloader.**

# React Native native libraries - prevent stripping
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keepclassmembers class com.facebook.react.** { *; }
-dontwarn com.facebook.react.**
-dontwarn com.facebook.hermes.**
-dontwarn com.facebook.jni.**

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep all classes that load native libraries
-keepclasseswithmembers class * {
    void loadLibrary(...);
}

# New Architecture specific classes
-keep class com.facebook.react.defaults.** { *; }
-keep class com.facebook.react.internal.** { *; }

# Lottie - prevent R8 from stripping JSON model classes used by the animation parser
-keep class com.airbnb.lottie.** { *; }
-dontwarn com.airbnb.lottie.**

# TikTok Business SDK ProGuard rules
-keep class com.tiktok.** { *; }
-keep class com.bytedance.** { *; }
-dontwarn com.tiktok.**
-dontwarn com.bytedance.**
