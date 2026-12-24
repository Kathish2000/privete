# J.A.R.V.I.S. — Android APK Build & Signing Guide

## 1. Repository Architecture (`Kathish2000/privete`)
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`src/`)
- **Backend API**: Express 4 (`server.ts`) hosting `/api/chat`, `/api/tts` (Gemini Zen Neural TTS including Tamil `ta-IN`, Hindi `hi-IN`, Malayalam `ml-IN`, Kannada `kn-IN`), `/api/brain-dump`, `/api/optical-solve`, `/api/translate`, `/api/agent/plan`, `/api/hermes/evolve`, `/api/briefing`, and `/api/radar`
- **Android Packaging**: Capacitor 7 (`capacitor.config.json` + `scripts/setup-android.mjs`)

> **Important**: Because this app uses server-side `/api/*` Gemini routes, set `APP_URL` (your deployed HTTPS URL) so the Android WebView calls your live server securely without embedding any API keys in the APK.

## 2. Build via GitHub Actions (Recommended)
1. Push your changes on a separate branch (`feat/android-apk-build`):
   ```bash
   git checkout -b feat/android-apk-build
   git add .
   git commit -m "chore(android): add Capacitor setup and Debug/Release APK workflow"
   git push -u origin feat/android-apk-build
   ```
2. In GitHub, go to **Settings → Secrets and variables → Actions**:
   - **Variable** `APP_URL`: your published HTTPS app URL.
   - *(Optional for signed Release APK)* **Secrets**:
     - `KEYSTORE_BASE64`: base64-encoded `.jks` keystore (`base64 -w0 release.jks`)
     - `KEYSTORE_PASSWORD`
     - `KEY_ALIAS`
     - `KEY_PASSWORD`
3. Open **Actions → Android APK Build (Debug & Release)** and download:
   - `jarvis-debug-apk` (`app-debug.apk`)
   - `jarvis-release-apk` (`app-release.apk` or `app-release-unsigned.apk`)
   - `jarvis-release-aab` (`app-release.aab` — for Google Play Console when signed)

## 3. Build Locally in Android Studio
Requires **Node.js 22**, **JDK 21** (Capacitor 7 / AGP 8.7+ requirement), and **Android Studio** with Android SDK 35.

```bash
npm install --legacy-peer-deps
npm run build
npm install --no-save --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
CAP_SERVER_URL="https://YOUR-PUBLISHED-APP-URL" npm run android:setup
cd android
./gradlew clean
./gradlew assembleDebug
./gradlew assembleRelease
./gradlew bundleRelease
```

Outputs are generated at:
- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Release APK: `android/app/build/outputs/apk/release/app-release*.apk`
- Release AAB (Play Console): `android/app/build/outputs/bundle/release/app-release.aab`

### Optional Local Release Signing
Create an **untracked** `android/keystore.properties` (already ignored by `.gitignore`):
```properties
storeFile=path/to/your-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=YOUR_KEY_ALIAS
keyPassword=YOUR_KEY_PASSWORD
```
Never commit `.jks`, `.keystore`, `keystore.properties`, `.env`, or Firebase credential files.

## 4. Install APK on Android
```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
Or transfer `app-debug.apk` to your phone, allow **Install unknown apps**, and tap to install.
