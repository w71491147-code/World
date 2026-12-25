# PROJECT ZERO — Android APK Packaging (Capacitor)

PROJECT ZERO Phase 1 ships with `capacitor.config.ts`, a Web App Manifest (`public/manifest.webmanifest`), PNG icons (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`), and an offline-first service worker (`public/sw.js`).

## Build an Android APK Locally

Requirements:
- Node.js 20+
- Android Studio (with Android SDK & Gradle)
- JDK 17+

Commands:

```bash
# 1. Install Capacitor packages
npm install @capacitor/core @capacitor/cli @capacitor/android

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

## Phase 2 Extension Points
- **Cloud Sync (Supabase)**: Implement the `MultiverseRepository` interface in `src/services/storageAdapter.ts` to sync worlds, portals, history, and profile data with Supabase without modifying UI screens.
- **Playable 3D Worlds (Three.js)**: Feed `buildThreeSceneSpec(world)` from `src/services/threeSceneSpec.ts` into a Three.js scene loader for sky color, fog density, lighting rig, gravity vector, terrain preset, and weather toggles.
