# Why the App Isn't Running - Troubleshooting Guide

## ✅ I Fixed the Deprecated Warnings

I've updated `MainActivity.kt` to:
- ✅ Use modern `OnBackPressedDispatcher` (replaces deprecated `onBackPressed()`)
- ✅ Added error handling and logging
- ✅ Added Toast messages for debugging

## 🔴 Most Common Reason: React Dev Server Not Running

**The Android app loads your React web app from a development server. If the server isn't running, the app will show a blank screen or error.**

### Step 1: Start React Dev Server
1. Open a terminal in the project folder
2. Run: `npm run dev`
3. **Keep this terminal open!** The server must stay running
4. You should see: `Local: http://localhost:3000`

### Step 2: Check the URL
The app is configured to load from:
- **Emulator:** `http://10.0.2.2:3000` ✅ (already configured)
- **Physical Device:** Your computer's IP address (needs to be changed)

### Step 3: Run the Android App
1. In Android Studio, click **Run** (green play button)
2. Select an emulator or connected device
3. The app should launch and load your React app

## 🔍 How to Debug

### Check Logcat in Android Studio
1. Open **Logcat** tab (bottom of Android Studio)
2. Filter by: `WebView` or `MainActivity`
3. Look for error messages

### Common Errors:

**"Failed to load page"**
- ✅ React dev server not running → Start `npm run dev`
- ✅ Wrong URL → Check if using emulator (10.0.2.2) or physical device (your IP)

**"ERR_CONNECTION_REFUSED"**
- ✅ Dev server not running
- ✅ Firewall blocking connection
- ✅ Wrong port (should be 3000)

**"ERR_CLEARTEXT_NOT_PERMITTED"**
- ✅ Already fixed in AndroidManifest.xml (`usesCleartextTraffic="true"`)

**Blank white screen**
- ✅ Check Logcat for errors
- ✅ Verify `npm run dev` is running
- ✅ Check if URL is correct

## 📱 For Physical Device Testing

If testing on a real Android device:

1. **Find your computer's IP address:**
   - Windows: Open CMD, type `ipconfig`
   - Look for "IPv4 Address" (e.g., `192.168.1.100`)

2. **Update MainActivity.kt:**
   - Change line 71 from:
     ```kotlin
     val devServerUrl = "http://10.0.2.2:3000"
     ```
   - To:
     ```kotlin
     val devServerUrl = "http://192.168.1.100:3000"  // Use YOUR IP
     ```

3. **Make sure:**
   - Phone and computer are on the same WiFi network
   - Firewall allows connections on port 3000
   - `npm run dev` is running

## ✅ Quick Checklist

Before running the Android app:
- [ ] `npm run dev` is running (check terminal)
- [ ] Can access `http://localhost:3000` in browser
- [ ] Using emulator (10.0.2.2) OR physical device (your IP)
- [ ] Android Studio shows "Build successful"
- [ ] No errors in Logcat

## 🚀 Test Steps

1. **Start React server:**
   ```bash
   npm run dev
   ```

2. **Verify it works:**
   - Open browser: `http://localhost:3000`
   - Should see your React app

3. **Run Android app:**
   - Click Run in Android Studio
   - App should load the same React app

## Still Not Working?

Check Logcat for specific error messages and share them - I can help fix it!

