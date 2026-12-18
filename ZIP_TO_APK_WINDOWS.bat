@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo ================================================
echo       LEO AI - ZIP PROJECT TO ANDROID APK
echo ================================================
if "%~1"=="" (
  echo Drag a supported project ZIP onto this BAT file.
  echo Supported: Capacitor project ZIP containing package.json,
  echo www\ and capacitor.config.json, or an existing Android project.
  echo A random ZIP, source archive, or APK cannot be converted directly.
  pause
  exit /b 2
)
where node >nul 2>nul || (echo ERROR: Install Node.js LTS first.& pause& exit /b 1)
where npm >nul 2>nul || (echo ERROR: npm is missing.& pause& exit /b 1)
where powershell >nul 2>nul || (echo ERROR: Windows PowerShell is required.& pause& exit /b 1)
if not defined ANDROID_HOME if not defined ANDROID_SDK_ROOT (
 echo ERROR: Android SDK not found. Install Android Studio and SDK, then set ANDROID_HOME.
 pause
 exit /b 1
)
set "ZIP=%~f1"
set "WORK=%~dp0zip-apk-work"
if exist "%WORK%" rmdir /s /q "%WORK%"
mkdir "%WORK%"
echo [1/6] Extracting project ZIP...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%WORK%\src' -Force"
if errorlevel 1 goto failed
set "PROJECT="
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "Get-ChildItem -Path '%WORK%\src' -Filter package.json -Recurse -File | Where-Object { Test-Path (Join-Path $_.DirectoryName 'www') } | Select-Object -First 1 -ExpandProperty DirectoryName"`) do set "PROJECT=%%D"
if not defined PROJECT (
 echo ERROR: No Capacitor-style project found. ZIP must contain package.json and www folder.
 echo If this is a native Android Studio project, open it in Android Studio and build there.
 goto failed
)
cd /d "%PROJECT%"
if not exist capacitor.config.json if not exist capacitor.config.ts (
 echo ERROR: capacitor.config.json or capacitor.config.ts is missing.
 goto failed
)
echo [2/6] Installing project dependencies...
call npm install
if errorlevel 1 goto failed
call npm run build:native --if-present
if errorlevel 1 goto failed
echo [3/6] Adding Android platform if needed...
if not exist android\gradlew.bat call npx cap add android
if errorlevel 1 goto failed
echo [4/6] Syncing native project...
call npx cap sync android
call node scripts\patch-manifest.js
if errorlevel 1 goto failed
echo [5/6] Building debug APK...
pushd android
call gradlew.bat assembleDebug
if errorlevel 1 (popd& goto failed)
popd
echo [6/6] Copying APK beside this script...
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "%~dp0converted-app-debug.apk" >nul
if errorlevel 1 goto failed
echo.
echo SUCCESS! APK created:
echo %~dp0converted-app-debug.apk
echo This is a DEBUG APK. For public release, configure signing and build a signed release APK.
pause
exit /b 0
:failed
echo.
echo BUILD FAILED. Review the error above. Some ZIP files are not Android app projects.
pause
exit /b 1
