# Force clean build script - handles locked files
# Run this with Administrator privileges if needed

Write-Host "=== Force Clean Build Script ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Stop Gradle daemon
Write-Host "1. Stopping Gradle daemon..." -ForegroundColor Yellow
try {
    & .\gradlew.bat --stop 2>&1 | Out-Null
    Write-Host "   ✓ Gradle daemon stopped" -ForegroundColor Green
} catch {
    Write-Host "   ! Could not stop Gradle daemon (may not be running)" -ForegroundColor Gray
}

# Step 2: Kill any Java processes that might be locking files
Write-Host "2. Checking for Java/Gradle processes..." -ForegroundColor Yellow
$javaProcesses = Get-Process -Name "java" -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*gradle*" -or $_.CommandLine -like "*gradle*" }
if ($javaProcesses) {
    Write-Host "   Found Gradle processes, stopping them..." -ForegroundColor Yellow
    $javaProcesses | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "   ✓ Processes stopped" -ForegroundColor Green
} else {
    Write-Host "   ✓ No Gradle processes found" -ForegroundColor Green
}

# Step 3: Wait for file locks to release
Write-Host "3. Waiting 5 seconds for file locks to release..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Step 4: Force delete build directories
Write-Host "4. Force deleting build directories..." -ForegroundColor Yellow

function Remove-LockedDirectory {
    param([string]$Path)
    
    if (-not (Test-Path $Path)) {
        return $true
    }
    
    Write-Host "   Attempting to remove: $Path" -ForegroundColor Cyan
    
    # Try multiple methods
    $success = $false
    
    # Method 1: Standard delete
    try {
        Remove-Item -Path $Path -Recurse -Force -ErrorAction Stop
        $success = $true
        Write-Host "     ✓ Removed successfully" -ForegroundColor Green
    } catch {
        # Method 2: Use robocopy to empty then delete
        try {
            $emptyDir = Join-Path $env:TEMP "empty_$(Get-Random)"
            New-Item -ItemType Directory -Path $emptyDir -Force | Out-Null
            & robocopy $emptyDir $Path /MIR /R:0 /W:0 /NFL /NDL /NJH /NJS 2>&1 | Out-Null
            Remove-Item -Path $emptyDir -Force -ErrorAction SilentlyContinue
            Remove-Item -Path $Path -Recurse -Force -ErrorAction Stop
            $success = $true
            Write-Host "     ✓ Removed using robocopy method" -ForegroundColor Green
        } catch {
            # Method 3: Take ownership and delete
            try {
                & takeown /F $Path /R /D Y 2>&1 | Out-Null
                & icacls $Path /grant "$env:USERNAME`:F" /T /C /Q 2>&1 | Out-Null
                Remove-Item -Path $Path -Recurse -Force -ErrorAction Stop
                $success = $true
                Write-Host "     ✓ Removed after taking ownership" -ForegroundColor Green
            } catch {
                Write-Host "     ✗ Could not remove (file may be locked by OneDrive)" -ForegroundColor Red
                Write-Host "       Try: Close OneDrive, then run this script again" -ForegroundColor Yellow
            }
        }
    }
    
    return $success
}

# Clean build directories
$dirsToClean = @(
    ".\app\build",
    ".\build",
    ".\app\.cxx",
    ".\app\.externalNativeBuild"
)

$allSuccess = $true
foreach ($dir in $dirsToClean) {
    if (-not (Remove-LockedDirectory $dir)) {
        $allSuccess = $false
    }
}

Write-Host ""
if ($allSuccess) {
    Write-Host "✓ All build directories cleaned successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "You can now rebuild your project in Android Studio." -ForegroundColor Cyan
} else {
    Write-Host "⚠ Some directories could not be removed." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "1. Pause OneDrive sync temporarily" -ForegroundColor White
    Write-Host "2. Close Android Studio completely" -ForegroundColor White
    Write-Host "3. Run this script again" -ForegroundColor White
    Write-Host "4. Or move project outside OneDrive folder" -ForegroundColor White
}

Write-Host ""
pause

