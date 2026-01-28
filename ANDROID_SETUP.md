# Android Studio Setup Guide

This project now includes an Android app wrapper that loads your React web app in a WebView.

## Prerequisites

1. **Android Studio** (latest version recommended)
2. **Android SDK** (API 24 minimum, API 34 target)
3. **Node.js** (for running the React dev server)

## Setup Steps

### 1. Open Project in Android Studio

1. Open Android Studio
2. Click "Open" or "File > Open"
3. Select the `speak2journal` folder
4. Wait for Gradle sync to complete

### 2. Configure local.properties

Android Studio should automatically create `local.properties` with your SDK path. If not:

1. Create `local.properties` in the root directory
2. Add your Android SDK path:
   ```
   sdk.dir=C\:\\Users\\YourUsername\\AppData\\Local\\Android\\Sdk
   ```
   (Replace with your actual SDK path)

### 3. Start the React Development Server

**Important:** The Android app loads the React app from a development server. You need to run both:

1. Open a terminal in the project root
2. Run: `npm run dev`
3. Keep this terminal running

### 4. Configure Network Access

The Android app is configured to connect to `http://10.0.2.2:3000` (Android emulator's alias for localhost).

**For Physical Device Testing:**
1. Find your computer's IP address (e.g., `192.168.1.100`)
2. Update `MainActivity.kt` line 50:
   ```kotlin
   val devServerUrl = "http://192.168.1.100:3000"
   ```
3. Make sure your phone and computer are on the same WiFi network

### 5. Run the Android App

1. In Android Studio, click the green "Run" button
2. Select an emulator or connected device
3. The app will launch and load your React app

## Troubleshooting

### "Unable to load URL"
- Make sure `npm run dev` is running
- Check that the URL in `MainActivity.kt` matches your setup
- For emulator: use `http://10.0.2.2:3000`
- For physical device: use your computer's IP address

### "Permission denied" for microphone
- The app will request microphone permission on first launch
- Grant permission when prompted

### Gradle Sync Failed
- Make sure you have Android SDK installed
- Check that `local.properties` has the correct SDK path
- Try: File > Invalidate Caches / Restart

### Build Errors
- Make sure you're using Android Studio with latest updates
- Try: Build > Clean Project, then Build > Rebuild Project

## Building for Production

To create an APK that works without the dev server, you'll need to:
1. Build the React app: `npm run build`
2. Copy the built files to Android assets
3. Update MainActivity to load from assets instead of URL

This requires additional setup - let me know if you need help with this!

