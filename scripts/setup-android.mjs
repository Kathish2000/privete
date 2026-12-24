import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const capConfigPath = path.join(root, 'capacitor.config.json');

// 1. Optional remote HTTPS server URL so /api/* (Gemini, Zen Tamil TTS, Radar) work inside the APK
const serverUrl = (process.env.CAP_SERVER_URL || process.env.APP_URL || '').trim();
if (serverUrl) {
  const cfg = JSON.parse(fs.readFileSync(capConfigPath, 'utf8'));
  cfg.server = { url: serverUrl, androidScheme: 'https' };
  fs.writeFileSync(capConfigPath, JSON.stringify(cfg, null, 2) + '\n');
  console.log(`[setup-android] Configured Capacitor server.url -> ${serverUrl}`);
}

// 2. Scaffold Android Studio project if missing
if (!fs.existsSync(androidDir)) {
  console.log('[setup-android] Scaffolding Android Studio project via Capacitor...');
  execSync('npx cap add android', { stdio: 'inherit' });
}

execSync('npx cap sync android', { stdio: 'inherit' });

// 3. Ensure required Android permissions exist in AndroidManifest.xml
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const permissions = [
    'android.permission.INTERNET',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
    'android.permission.CAMERA',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
  ];
  for (const perm of permissions) {
    if (!xml.includes(perm)) {
      xml = xml.replace(
        '</manifest>',
        `    <uses-permission android:name="${perm}" />\n</manifest>`
      );
    }
  }
  fs.writeFileSync(manifestPath, xml);
  console.log('[setup-android] AndroidManifest.xml permissions verified.');
}

// 4. Patch android/app/build.gradle to support optional release signing via keystore.properties or env vars
const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  if (!gradle.includes('JARVIS_RELEASE_SIGNING')) {
    const signingBlock = `
// JARVIS_RELEASE_SIGNING
def keystorePropsFile = rootProject.file("keystore.properties")
def keystoreProps = new Properties()
if (keystorePropsFile.exists()) {
    keystorePropsFile.withInputStream { keystoreProps.load(it) }
}
def ksPath = System.getenv("KEYSTORE_PATH") ?: keystoreProps.getProperty("storeFile")
def ksPassword = System.getenv("KEYSTORE_PASSWORD") ?: keystoreProps.getProperty("storePassword")
def ksAlias = System.getenv("KEY_ALIAS") ?: keystoreProps.getProperty("keyAlias")
def ksKeyPassword = System.getenv("KEY_PASSWORD") ?: keystoreProps.getProperty("keyPassword")
def hasReleaseSigning = ksPath && ksPassword && ksAlias && ksKeyPassword && file(ksPath).exists()
`;
    gradle = signingBlock + '\n' + gradle;

    gradle = gradle.replace(
      /buildTypes\s*\{/,
      `signingConfigs {
        release {
            if (hasReleaseSigning) {
                storeFile file(ksPath)
                storePassword ksPassword
                keyAlias ksAlias
                keyPassword ksKeyPassword
            }
        }
    }

    buildTypes {`
    );

    gradle = gradle.replace(
      /release\s*\{/,
      `release {
            if (hasReleaseSigning) {
                signingConfig signingConfigs.release
            }`
    );

    fs.writeFileSync(appGradlePath, gradle);
    console.log('[setup-android] Configured optional release signing in android/app/build.gradle.');
  }
}

console.log('[setup-android] Done. Open ./android in Android Studio or run ./gradlew assembleDebug assembleRelease.');
