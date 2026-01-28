# Quick Start: Running in Android Studio

## Step 1: Start React Dev Server
Open a terminal and run:
```bash
npm run dev
```
Keep this running! The Android app needs this server.

## Step 2: Open in Android Studio
1. Open Android Studio
2. File > Open > Select this folder (`speak2journal`)
3. Wait for Gradle sync (first time may take a few minutes)

## Step 3: Run the App
1. Click the green ▶️ Run button
2. Select an emulator or connect a physical device
3. The app will launch and load your React app!

## Important Notes

### For Android Emulator:
- The app is configured to connect to `http://10.0.2.2:3000`
- This is the emulator's special address for your computer's localhost
- No changes needed!

### For Physical Android Device:
1. Find your computer's IP address:
   - Windows: Open CMD, type `ipconfig`, look for "IPv4 Address"
   - Example: `192.168.1.100`
2. Edit `app/src/main/java/com/speak2journal/app/MainActivity.kt`
3. Change line 71 from:
   ```kotlin
   val devServerUrl = "http://10.0.2.2:3000"
   ```
   To:
   ```kotlin
   val devServerUrl = "http://192.168.1.100:3000"  // Use YOUR IP
   ```
4. Make sure your phone and computer are on the same WiFi network

## Troubleshooting

**"Unable to load URL"**
- ✅ Is `npm run dev` running?
- ✅ Check the URL in MainActivity.kt matches your setup
- ✅ For physical device: Are you on the same WiFi?

**Gradle Sync Failed**
- Make sure Android Studio is fully updated
- File > Invalidate Caches / Restart
- Check that `local.properties` exists (Android Studio creates it)

**App crashes or blank screen**
- Check Android Studio's Logcat for error messages
- Make sure microphone permission is granted when prompted

