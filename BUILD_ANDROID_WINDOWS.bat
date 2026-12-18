@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo       LEO AI - NATIVE ANDROID BUILD
echo ==========================================
where node >nul 2>nul || (echo ERROR: Install Node.js LTS first.& pause& exit /b 1)
where npm >nul 2>nul || (echo ERROR: npm was not found.& pause& exit /b 1)
if not defined ANDROID_HOME if not defined ANDROID_SDK_ROOT (
  echo ERROR: Android SDK not found.
  echo Install Android Studio and set ANDROID_HOME or ANDROID_SDK_ROOT.
  pause
  exit /b 1
)
echo [1/5] Installing dependencies...
call npm install
if errorlevel 1 goto failed
echo [2/5] Building native plugin bridge...
call npm run build:native
if errorlevel 1 goto failed
if not exist android\build.gradle (
  echo [3/5] Creating Android project...
  call npx cap add android
  if errorlevel 1 goto failed
) else (echo [3/5] Android project exists.)
echo [4/5] Syncing native plugins and app assets...
call npx cap sync android
call node scripts\patch-manifest.js
if errorlevel 1 goto failed
echo [5/5] Building debug APK...
if not exist android\gradlew.bat (echo ERROR: Gradle wrapper missing.& goto failed)
pushd android
call gradlew.bat assembleDebug
if errorlevel 1 (popd& goto failed)
popd
echo.
echo SUCCESS! APK:
echo %CD%\android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo Install it on a test phone before publishing.
pause
exit /b 0
:failed
echo.
echo BUILD FAILED. Review the error above and verify Android Studio SDK, Java and internet access.
pause
exit /b 1
