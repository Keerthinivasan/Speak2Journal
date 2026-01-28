# 🚨 Quick Fix for Access Denied Error - Do This Now!

## Immediate Steps (2 minutes):

### Step 1: Stop Everything
1. **Close Android Studio completely**
2. **Stop Gradle daemon:**
   - Open PowerShell in project folder
   - Run: `.\gradlew.bat --stop`

### Step 2: Clean Build Folders
**Option A - Use the script:**
```powershell
.\clean-build.ps1
```

**Option B - Manual:**
1. Delete `app\build` folder (if it exists)
2. Delete `build` folder in root (if it exists)
3. Wait 5 seconds

### Step 3: Fix OneDrive (IMPORTANT!)
Your project is in OneDrive, which is syncing build files and causing locks:

1. **Right-click on `app\build` folder** (if it exists)
2. Select **OneDrive → Always keep on this device** 
   OR
   **Exclude from OneDrive sync**

3. Do the same for:
   - `build` folder (root)
   - `.gradle` folder (if exists)

### Step 4: Rebuild
1. **Reopen Android Studio**
2. **File → Sync Project with Gradle Files**
3. Should work now!

## If Still Failing:

**Move build output outside OneDrive:**
1. Edit `app/build.gradle`
2. Uncomment line 11: `buildDir = new File(...)`
3. Sync again

This moves all build files to `C:\Users\keert\.android-builds\` which is NOT synced by OneDrive.

## Why This Happens:
- OneDrive syncs build folders
- Gradle tries to delete locked files
- Windows denies access → Error!

**Solution:** Keep build folders out of OneDrive sync! ✅

