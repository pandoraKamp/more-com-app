module.exports = {
  dependencies: {
    ...(process.env.NO_FLIPPER ? { 'react-native-flipper': { platforms: { ios: null, android: null } } } : {}),
    // CRITICAL FIX: Disable react-native-fbsdk-next autolinking on Android
    // The TurboModule initialization happens too early, before native SDK is ready
    // We'll use the native Facebook SDK directly in MainApplication.kt
    'react-native-fbsdk-next': {
      platforms: {
        android: null, // Disable on Android only
      },
    },
  },
  assets: ['./assets/fonts'],
};
