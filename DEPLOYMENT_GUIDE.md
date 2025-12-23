# LrnAi Mobile App Deployment Guide

You have converted the web app into a Native App project. Follow these steps to build the APK/IPA.

### 1. Install Dependencies
Run this in your terminal to install the new build tools:
```bash
npm install
```

### 2. Build the Web Assets
This compiles your React code into a `dist` folder that the mobile app will load:
```bash
npm run build
```

### 3. Initialize Mobile Platforms
```bash
npx cap add android
npx cap add ios
```
*(Note: iOS requires a Mac with Xcode)*

### 4. Open & Run
**For Android:**
```bash
npx cap open android
```
*   Wait for Android Studio to open.
*   Let Gradle sync.
*   Press the "Play" button to run on an emulator or connected device.
*   **To Publish:** Go to `Build > Generate Signed Bundle / APK`.

**For iOS:**
```bash
npx cap open ios
```
*   Wait for Xcode to open.
*   Select your connected iPhone or Simulator.
*   Press "Play".
*   **To Publish:** Product > Archive.

### 5. Permissions
Since your app uses the Camera and Microphone, ensure these are declared.
*   **Android:** Open `android/app/src/main/AndroidManifest.xml` and ensure these lines exist:
    ```xml
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.INTERNET" />
    ```
*   **iOS:** Open `ios/App/App/Info.plist` and add keys for `NSCameraUsageDescription` and `NSMicrophoneUsageDescription`.
