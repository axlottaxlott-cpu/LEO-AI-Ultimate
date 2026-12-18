/* Leo AI v1.4.0 native LiteRT-LM bridge. Load after Capacitor is initialized. */
(() => {
  const plugin = () => {
    if (!window.Capacitor?.Plugins?.LeoLiteRtLm) throw new Error('Leo LiteRT-LM plugin is not installed in this Android build.');
    return window.Capacitor.Plugins.LeoLiteRtLm;
  };
  const listeners = new Set();
  let stateListener;
  const api = {
    async pickModel() { return plugin().pickModel(); },
    async load() { return plugin().load(); },
    async send(prompt) { return plugin().send({ prompt }); },
    async status() { return plugin().status(); },
    async unload() { return plugin().unload(); },
    onToken(callback) {
      if (typeof callback !== 'function') throw new TypeError('callback must be a function');
      listeners.add(callback);
      if (!stateListener) stateListener = plugin().addListener('brainToken', event => listeners.forEach(fn => fn(event)));
      return () => listeners.delete(callback);
    }
  };
  window.LeoNativeBrain = api;
})();
