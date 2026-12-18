// Leo: makes Android allow speech input and read-aloud. Safe to run many times.
const fs = require('fs');
const f = process.argv[2] || 'android/app/src/main/AndroidManifest.xml';
if (!fs.existsSync(f)) { console.log('Manifest not found, skipped: ' + f); process.exit(0); }
let x = fs.readFileSync(f, 'utf8');
const perms = ['android.permission.INTERNET', 'android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS'];
for (const p of perms) if (!x.includes(p)) x = x.replace(/<application/, `<uses-permission android:name="${p}" />\n    <application`);
if (!x.includes('android.speech.RecognitionService')) {
  const q = `<queries>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
        <intent><action android:name="android.speech.action.RECOGNIZE_SPEECH" /></intent>
    </queries>
    `;
  x = x.replace(/<application/, q + '<application');
}
fs.writeFileSync(f, x);
console.log('Leo manifest patched for speech: ' + f);
