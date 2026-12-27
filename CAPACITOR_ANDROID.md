# PROJECT ZERO — Android APK Packaging (GitHub Actions & Capacitor)

PROJECT ZERO ships with `capacitor.config.json`, a Web App Manifest (`public/manifest.webmanifest`), PNG icons (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`), an offline-first service worker (`public/sw.js`), and a GitHub Actions workflow (`.github/workflows/android-apk.yml`).

## Automatic APK Build via GitHub Actions (No Android Studio Needed)

1. Push/sync this project to GitHub using the **GitHub** button in AI Studio.
2. Open your repository on GitHub and go to the **Actions** tab.
3. Open the **Build Android APK** workflow run (triggered automatically on push to `main`/`master`, or click **Run workflow**).
4. Once it completes, scroll to **Artifacts** and download **`PROJECT-ZERO-debug-apk`**.
5. Unzip the download to get `app-debug.apk` and install it on your Android phone.

## Build an Android APK Locally

Requirements:
- Node.js 20+
- Android Studio (with Android SDK & Gradle)
- JDK 21 (recommended for Capacitor 7)

Commands:

```bash
# 1. Install Capacitor packages
npm install @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7

# 2. Build the web app into dist/
npm run build

# 3. Generate the native Android project
npx cap add android

# 4. Sync built web assets and Capacitor config into android/
npx cap sync android

# 5. Open in Android Studio to run or export APK
npx cap open android

# Or build a debug APK directly from the terminal
cd android && ./gradlew assembleDebug
```

The generated debug APK will be located at:
`android/app/build/outputs/apk/debug/app-debug.apk`
