
# How to Build the LrnAi Android App

You have installed the tools. Now follow these steps to put the app on your phone.

### Step 1: Build the Website
Run this command to compile your React code into the `dist` folder.
```bash
npm run build
```

### Step 2: Add Android Platform
Run this command to create the native Android project folder.
```bash
npx cap add android
```

### Step 3: Open in Android Studio
Run this command to launch Android Studio.
```bash
npx cap open android
```

### Step 4: Run on Phone
1. Connect your Android phone to your PC via USB.
2. Enable "USB Debugging" on your phone (in Developer Options).
3. In Android Studio, select your phone from the top dropdown menu.
4. Click the green **Play** button (Run 'app').

### Setting the App Icon
1. Open `logo_export.html` in your browser.
2. Click "Download icon.png".
3. In Android Studio, right-click `app > res`.
4. Select `New > Image Asset`.
5. Select the `icon.png` you downloaded as the "Path".
