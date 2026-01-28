# Fix OneDrive File Lock Issues - Complete Guide

## 🔴 The Problem
OneDrive is syncing your build folders, causing file locks that prevent Gradle from deleting files.

## ✅ Solution 1: Pause OneDrive Sync (Quick Fix)

### Step 1: Pause OneDrive
1. Click **OneDrive icon** in system tray (bottom right)
2. Click **Settings** (gear icon)
3. Go to **Sync and backup** tab
4. Click **Pause syncing** → Choose **2 hours** or **24 hours**

### Step 2: Clean Build
1. Close Android Studio
2. Run: `.\force-clean-build.ps1`
3. Reopen Android Studio and sync

### Step 3: Exclude Build Folders (Permanent)
After cleaning, exclude build folders from OneDrive:
1. Right-click `app\build` → **OneDrive → Always keep on this device**
2. Right-click `build` (root) → Same
3. Right-click `.gradle` → Same

## ✅ Solution 2: Move Build Output Outside OneDrive (Best)

Edit `app/build.gradle` and uncomment line 11:

```gradle
buildDir = new File(System.getProperty("user.home"), ".android-builds/speak2journal/app")
```

This moves ALL build files to `C:\Users\keert\.android-builds\` which is NOT synced by OneDrive.

**Benefits:**
- ✅ No more file locks
- ✅ Faster builds (no OneDrive overhead)
- ✅ Build files don't count against OneDrive storage
- ✅ Works permanently

## ✅ Solution 3: Move Entire Project (Nuclear Option)

Move your project outside OneDrive:
1. Close Android Studio
2. Move `speak2journal` folder to: `C:\Users\keert\Projects\speak2journal`
3. Open Android Studio
4. File → Open → Select new location

## 🚀 Quick Fix Right Now:

1. **Pause OneDrive sync** (see Solution 1)
2. **Close Android Studio**
3. **Run:** `.\force-clean-build.ps1`
4. **Reopen Android Studio**
5. **Sync project**

## 📝 Why This Happens:

- OneDrive syncs files in real-time
- Gradle tries to delete/modify files
- OneDrive has files locked for syncing
- Windows denies access → Error!

**Solution:** Keep build files out of OneDrive sync! ✅

