@echo off
echo Stopping Gradle daemon...
call gradlew.bat --stop

echo.
echo Waiting 2 seconds for file locks to release...
timeout /t 2 /nobreak >nul

echo.
echo Cleaning build directories...

if exist "build" (
    echo Removing: build
    rmdir /s /q "build" 2>nul
    if errorlevel 1 (
        echo   Could not remove build folder - may be locked
        echo   Close Android Studio and try again
    ) else (
        echo   Removed successfully
    )
)

if exist "app\build" (
    echo Removing: app\build
    rmdir /s /q "app\build" 2>nul
    if errorlevel 1 (
        echo   Could not remove app\build folder - may be locked
        echo   Close Android Studio and try again
    ) else (
        echo   Removed successfully
    )
)

echo.
echo Done! You can now rebuild your project.
echo If files are still locked, close Android Studio and try again.
pause

