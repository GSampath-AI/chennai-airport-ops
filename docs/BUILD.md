# BUILD — Chennai Airport (MAA) Ops

One Vite + React codebase packages as **web**, **Windows (Tauri 2)**, **Android**, and **iOS (Capacitor 6)**.

All simulation data and the GLB live under `public/`, so packaged apps run **offline** after install.

---

## Prerequisites

| Target | Need |
|---|---|
| Web | Node.js 20+ |
| Windows `.msi` / NSIS | Node 20+, [Rust](https://rustup.rs/) (stable), MSVC Build Tools / Visual Studio C++ workload, WebView2 (usually preinstalled on Win10/11) |
| Android `.apk` / `.aab` | Node 20+, JDK 17+, Android Studio (SDK + platform-tools), `ANDROID_HOME` set |
| iOS | **macOS** with Xcode 15+, CocoaPods (`sudo gem install cocoapods`) |

```bash
npm install
npm run build    # always works — static site in dist/
npm test
npm run typecheck
```

---

## Web (static)

```bash
npm run build
npm run preview   # http://localhost:4173
```

Deploy the contents of `dist/` to any static host. No server required.

---

## Windows — Tauri 2

App id: `com.maa.ops` · product name: **MAA Ops**

### Dev (hot reload)

```bash
npm run tauri:dev
```

Starts Vite on port `5173` and opens the native window.

### Release installer

```bash
npm run tauri:build
```

Outputs (typical paths):

- MSI: `src-tauri/target/release/bundle/msi/MAA Ops_0.1.0_x64_en-US.msi`
- NSIS: `src-tauri/target/release/bundle/nsis/MAA Ops_0.1.0_x64-setup.exe`

Install either; the app loads the bundled `dist/` assets and works offline.

### Icons

Source art: `resources/icon.svg` (original MAA Ops mark).

```bash
npm run icons
```

Regenerates `src-tauri/icons/` (Windows / macOS / Android / iOS sizes).

---

## Android — Capacitor 6

### Sync web assets into the native project

```bash
npm run cap:sync
```

### Debug APK

Requires JDK 17+ and Android SDK.

```bash
npm run android:apk
```

APK path:

`android/app/build/outputs/apk/debug/app-debug.apk`

Sideload with:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Or open Android Studio:

```bash
npm run cap:android
```

Then **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

### Release AAB (Play Store)

1. Create a keystore (once) and configure signing in `android/app` (see [Capacitor Android deploy](https://capacitorjs.com/docs/android/deploying-to-google-play)).
2. Run:

```bash
npm run android:aab
```

AAB path:

`android/app/build/outputs/bundle/release/app-release.aab`

### Splash / status bar

- Launch splash uses dark `#0a0e17` + app icon (`SplashScreen` + `StatusBar` plugins).
- Config: `capacitor.config.ts`.

---

## iOS / iPad — Capacitor 6 (Mac only)

On a Mac with Xcode:

```bash
npm install
npm run build
npx cap sync ios
npx cap open ios
```

In Xcode:

1. Select the **App** target → Signing & Capabilities → your Team.
2. Set deployment target ≥ iOS 14.
3. Product → Run on a simulator or device.
4. Product → Archive for TestFlight / App Store.

CocoaPods (first time / after plugin changes):

```bash
cd ios/App
pod install
cd ../..
```

App icon: `ios/App/App/Assets.xcassets/AppIcon.appiconset/` (regenerate via `npm run icons` then copy `src-tauri/icons/ios/AppIcon-512@2x.png` into the set).

---

## Offline notes

- Seed JSON: `public/data/seed/` (copied into `dist/`).
- Model: `public/models/Chennai_Airport.glb` + Draco wasm under `public/draco/`.
- Simulation runs in a Web Worker; no network calls in v1.
- Packaged shells (Tauri / Capacitor) serve these files from the app bundle.

---

## Graphics / FPS on devices

Phone-width screens default to **Low** graphics. The 3D view also **adapts** (HUD shows `auto Low` / `auto Medium`) when FPS dips. Prefer Settings → Graphics → Low on mid-range phones; High only on strong GPUs.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `tauri build` fails: `rustc` not found | Install Rust from https://rustup.rs/ and reopen the terminal |
| Tauri linker / MSVC errors | Install “Desktop development with C++” in Visual Studio Build Tools |
| `gradlew` / Java errors | Install JDK 17, set `JAVA_HOME`, install Android SDK via Android Studio |
| Blank 3D / missing model | Confirm `dist/models/Chennai_Airport.glb` exists after `npm run build` |
| Capacitor iOS `pod` errors | Use system Ruby or `brew install cocoapods`, then `pod install` in `ios/App` |
| Port 5173 in use | Stop other Vite processes; Tauri expects a fixed port |

---

## Licence note (packaging deps)

| Package | Licence |
|---|---|
| `@tauri-apps/api`, `@tauri-apps/cli` | MIT / Apache-2.0 |
| `@capacitor/*` | MIT |
