# Fix AccessDeniedException Error

## 🔴 Problem
Files in the build directory are locked, preventing Gradle from deleting them. This is common when:
- **OneDrive is syncing** the build folder
- **Gradle daemon** is holding file locks
- **Android Studio** has files open
- **Antivirus** is scanning files

## ✅ Quick Fix (Try This First)

### Option 1: Use the Clean Script
1. Close Android Studio completely
2. Open PowerShell in the project folder
3. Run: `.\clean-build.ps1`
4. Reopen Android Studio and sync

### Option 2: Manual Clean
1. **Stop Gradle daemon:**
   ```powershell
   .\gradlew.bat --stop
   ```

2. **Close Android Studio**

3. **Delete build folders manually:**
   - Delete `app\build` folder
   - Delete `build` folder (root)
   - Delete `.gradle` folder in project root (optional)

4. **Reopen Android Studio and sync**

## 🎯 Permanent Fix: Exclude Build Folders from OneDrive

Since your project is in OneDrive, it's syncing build files which causes locks:

### Step 1: Exclude Build Folders
1. Right-click the `build` folder → **OneDrive → Always keep on this device** (or exclude from sync)
2. Right-click the `app\build` folder → Same action
3. Right-click the `.gradle` folder → Same action

### Step 2: Add to .gitignore (Already done)
Build folders are already in `.gitignore`, but OneDrive still syncs them.

### Step 3: Move Build Output (Recommended)
Add to `gradle.properties`:
```
android.buildCacheDir=C\:\\Users\\keert\\AppData\\Local\\Android\\build-cache
```

Or move the entire project outside OneDrive to avoid sync issues.

## 🔧 Alternative: Change Build Directory Location

Edit `app/build.gradle` and add:
```gradle
android {
    buildDir = new File(rootProject.projectDir, "build-output/app")
}
```

And in root `build.gradle`:
```gradle
buildDir = new File(projectDir, "build-output")
```

This moves build files outside OneDrive sync.

## 🚀 Quick Steps Right Now:

1. **Close Android Studio**
2. **Run:** `.\gradlew.bat --stop` (stops Gradle daemon)
3. **Wait 5 seconds**
4. **Delete:** `app\build` folder manually
5. **Reopen Android Studio**
6. **Sync project**

## ⚠️ If Still Failing:

1. **Check OneDrive sync status** - pause syncing temporarily
2. **Disable antivirus** temporarily for the build folder
3. **Run as Administrator** - sometimes helps with locked files
4. **Restart computer** - releases all file locks

The most common cause is **OneDrive syncing build files**. Excluding build folders from OneDrive is the best permanent solution!

