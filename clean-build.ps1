# PowerShell script to clean build directories and stop Gradle daemon
# Run this if you get AccessDeniedException errors

Write-Host "Stopping Gradle daemon..." -ForegroundColor Yellow
& .\gradlew.bat --stop
if ($LASTEXITCODE -ne 0) {
    Write-Host "Gradle daemon stopped or not running" -ForegroundColor Gray
}

Write-Host "`nWaiting 2 seconds for file locks to release..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

Write-Host "`nCleaning build directories..." -ForegroundColor Yellow

# Clean build directories
$buildDirs = @(
    ".\build",
    ".\app\build",
    ".\app\.cxx",
    ".\app\.externalNativeBuild"
)

foreach ($dir in $buildDirs) {
    if (Test-Path $dir) {
        Write-Host "Removing: $dir" -ForegroundColor Cyan
        try {
            Remove-Item -Path $dir -Recurse -Force -ErrorAction SilentlyContinue
            Write-Host "  ✓ Removed" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Could not remove (may be locked)" -ForegroundColor Red
            Write-Host "    Try closing Android Studio and running this script again" -ForegroundColor Yellow
        }
    }
}

Write-Host "`nDone! You can now rebuild your project." -ForegroundColor Green
Write-Host "If files are still locked, close Android Studio and try again." -ForegroundColor Yellow

