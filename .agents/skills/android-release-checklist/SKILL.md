---
name: android-release-checklist
description: Pre-release Android verification checklist for HAKI (permissions, Play Data Safety, EAS AAB, assets).
---

# HAKI Android Release Checklist

1. **Permissions Audit (`mobile/app.json`):**
   - `expo-media-library` uses `granularPermissions: ["photo"]` and `isAccessMediaLocationEnabled: false`.
   - `expo-image-picker` & `expo-audio` declare `cameraPermission: false`, `microphonePermission: false`; `android.blockedPermissions` includes `android.permission.RECORD_AUDIO`.
   - Zero unused `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permissions.
2. **Versioning & Identity (`mobile/app.json` & `mobile/eas.json`):**
   - `package: "com.mxohaki.app"`, `owner: "mystic_ak"`, `slug: "haki"`.
   - Increment `android.versionCode` for every Play Store upload.
   - `eas.json` `production` profile builds `android.buildType: "app-bundle"` (AAB).
3. **Play Data Safety & Offline Integrity:**
   - 100% offline-first (zero network calls, no analytics/telemetry SDKs).
   - Every SQLite table in `mobile/src/data/migrations.ts` is present in `EMERGENCY_DUMP_TABLES` (`mobile/src/data/sqliteDatabase.ts`).
4. **Assets & Local Gates:**
   - Concept B icons in `mobile/assets/` (`icon.png`, `android-icon-*.png`, `splash-icon.png`, `favicon.png`) untouched.
   - All local gates pass (`check:parity`, `typecheck`, `test:all`, `lint`, `npm ci --include=dev`, `0 pow()` in `VolumetricDepthCanvas.tsx`, `0` banned RN primitives).
   - **Never run `eas build` or trigger GitHub Actions APK builds without explicit user command.**
