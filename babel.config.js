module.exports = {
  presets: [
    [
      'module:@react-native/babel-preset',
      { useTransformReactJSXExperimental: true },
    ],
  ],
  plugins: [
    [
      '@babel/plugin-transform-react-jsx',
      {
        runtime: 'automatic',
      },
    ],
    ['react-native-reanimated/plugin'],
    [
      'module-resolver',
      {
        alias: {
          // This needs to be mirrored in tsconfig.json
          '@components': './src/components',
          '@navigation': './src/navigation',
          '@theme': './src/theme',
          '@types': './src/types',
          '@utils': './src/utils',
          '@auth': './src/auth',
          '@api': './src/api',
          '@store': './src/store',
          '@screens': './src/screens',
        },
      },
    ],
  ],
};
