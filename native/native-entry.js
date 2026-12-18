import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Device } from '@capacitor/device';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Share } from '@capacitor/share';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const listeners = new Set();
let networkState = { connected: navigator.onLine, connectionType: 'unknown' };

const api = {
  isNative,
  get network() { return { ...networkState }; },
  async init() {
    if (!isNative) return { native: false, network: networkState };
    try { await StatusBar.setStyle({ style: Style.Light }); } catch (_) {}
    try { await StatusBar.setBackgroundColor({ color: '#090d18' }); } catch (_) {}
    try { await SplashScreen.hide(); } catch (_) {}
    try { networkState = await Network.getStatus(); } catch (_) {}
    try { Network.addListener('networkStatusChange', state => {
      networkState = state;
      window.dispatchEvent(new CustomEvent('leo:network', { detail: state }));
    }); } catch (_) {}
    try { Keyboard.addListener('keyboardWillShow', info => document.documentElement.style.setProperty('--leo-keyboard-height', `${info.keyboardHeight || 0}px`)); } catch (_) {}
    try { Keyboard.addListener('keyboardWillHide', () => document.documentElement.style.setProperty('--leo-keyboard-height', '0px')); } catch (_) {}
    try { App.addListener('appStateChange', state => window.dispatchEvent(new CustomEvent('leo:appstate', { detail: state }))); } catch (_) {}
    try { App.addListener('backButton', ({ canGoBack }) => {
      const sheet = document.getElementById('sheet');
      if (sheet && !sheet.hidden) { const close = sheet.querySelector('[data-close], .ph button'); if (close) close.click(); else sheet.hidden = true; }
      else if (canGoBack) window.history.back();
      else App.minimizeApp();
    }); } catch (_) {}
    return { native: true, network: networkState, device: await this.deviceInfo() };
  },
  async listen(language) {
    if (!(await SpeechRecognition.available()).available) throw new Error('nomic');
    const permission = await SpeechRecognition.requestPermissions();
    if (permission.speechRecognition !== 'granted') throw new Error('denied');
    const result = await SpeechRecognition.start({ language, maxResults: 1, partialResults: false, popup: true });
    return result.matches?.[0] || '';
  },
  async speak(text, lang, rate) {
    await TextToSpeech.stop().catch(() => {});
    await TextToSpeech.speak({ text, lang: lang || 'en-US', rate: rate || 1.0, pitch: 1.0, volume: 1.0, category: 'ambient' });
  },
  async stopSpeaking() { try { await TextToSpeech.stop(); } catch (_) {} },
  async deviceInfo() { try { return await Device.getInfo(); } catch (_) { return {}; } },
  async haptic(style='light') {
    if (!isNative) { try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) {} return; }
    try { await Haptics.impact({ style: style === 'heavy' ? ImpactStyle.Heavy : style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light }); } catch (_) {}
  },
  async notify(kind='success') {
    if (!isNative) return;
    try { await Haptics.notification({ type: kind === 'error' ? NotificationType.Error : kind === 'warning' ? NotificationType.Warning : NotificationType.Success }); } catch (_) {}
  },
  async get(key) { try { return (await Preferences.get({ key })).value; } catch (_) { return localStorage.getItem(key); } },
  async set(key, value) { try { if (isNative) await Preferences.set({ key, value: String(value) }); else localStorage.setItem(key, String(value)); } catch (_) { try { localStorage.setItem(key, String(value)); } catch (_) {} } },
  async remove(key) { try { if (isNative) await Preferences.remove({ key }); else localStorage.removeItem(key); } catch (_) { try { localStorage.removeItem(key); } catch (_) {} } },
  async share(title, text, url) { try { return await Share.share({ title, text, url, dialogTitle: 'Share with' }); } catch (_) { return { activityType: null }; } },
  async openExternal(url) { if (!/^https:\/\//i.test(url)) throw new Error('Only HTTPS links can be opened.'); if (isNative) return Browser.open({ url }); return window.open(url, '_blank', 'noopener,noreferrer'); },
  async saveText(name, text) {
    if (!isNative) { const blob = new Blob([text], {type:'text/plain;charset=utf-8'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); URL.revokeObjectURL(a.href); return { web:true }; }
    return Filesystem.writeFile({ path:name, data:text, directory:Directory.Documents, encoding:Encoding.UTF8, recursive:true });
  }
};

window.LeoNative = api;
window.dispatchEvent(new CustomEvent('leo-native-ready', { detail: { native: isNative } }));
api.init().then(info => window.dispatchEvent(new CustomEvent('leo-native-initialized', { detail: info })));
