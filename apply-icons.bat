@echo off
xcopy /E /Y /I android-icons\res android\app\src\main\res
echo Lion icon applied. Now rebuild the APK in Android Studio.
pause
