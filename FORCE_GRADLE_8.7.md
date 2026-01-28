# Force Android Studio to Use Gradle 8.7

## ✅ Configuration is Already Correct!

Your `gradle-wrapper.properties` is already set to Gradle 8.7. The issue is Android Studio is using a cached version.

## Steps to Fix:

### Step 1: Close Android Studio
Close Android Studio completely.

### Step 2: Clear Gradle Cache (Optional but Recommended)
Delete the cached Gradle version:
- Navigate to: `C:\Users\keert\.gradle\wrapper\dists\`
- Delete any `gradle-8.5-*` folders (if they exist)
- This forces Android Studio to download Gradle 8.7 fresh

### Step 3: Clear Project Gradle Cache
In your project folder, delete:
- `.gradle` folder (if it exists)
- `build` folder (if it exists)
- `app/build` folder (if it exists)

### Step 4: Reopen and Sync
1. Open Android Studio
2. Open your project
3. Click **File → Sync Project with Gradle Files**
4. Android Studio will now download Gradle 8.7

### Step 5: Verify Gradle Version
After sync, check:
- **File → Settings → Build, Execution, Deployment → Build Tools → Gradle**
- You should see "Gradle version: 8.7"
- Make sure "Use Gradle from: 'gradle-wrapper.properties' file" is selected

## If It Still Shows 8.5:

1. **Check Gradle Settings:**
   - File → Settings → Build, Execution, Deployment → Build Tools → Gradle
   - Ensure "Use Gradle from: 'gradle-wrapper.properties' file" is selected
   - NOT "Use default gradle wrapper" or a specific version

2. **Invalidate Caches:**
   - File → Invalidate Caches / Restart
   - Select "Invalidate and Restart"
   - Wait for Android Studio to restart
   - Sync again

3. **Manual Verification:**
   - Open `gradle/wrapper/gradle-wrapper.properties`
   - Verify line 3 shows: `distributionUrl=https\://services.gradle.org/distributions/gradle-8.7-bin.zip`

The configuration is correct - Android Studio just needs to pick it up! 🎯

