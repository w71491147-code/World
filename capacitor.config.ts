/**
 * Capacitor Android packaging configuration for PROJECT ZERO.
 *
 * To generate the native Android project and build an APK locally:
 *   1. npm install @capacitor/core @capacitor/cli @capacitor/android
 *   2. npm run build
 *   3. npx cap add android
 *   4. npx cap sync android
 *   5. npx cap open android   (or cd android && ./gradlew assembleDebug)
 */
const config = {
  appId: 'com.projectzero.multiverse',
  appName: 'PROJECT ZERO',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#05060f',
    buildOptions: {
      keystorePath: undefined,
      releaseType: 'APK',
    },
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#05060f',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#05060f',
    },
  },
};

export default config;
