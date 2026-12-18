const C="leo-v10",F=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./leo-native-brain.js","./leo-worker.js","./leo-theme.css","./leo-ui.js","./ai/leo-core.js","./leo-extras.js","./leo-voice.js","./leo-games.js","./leo-studio.js","./leo-agent.js","./vendor/three.min.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("leo-v")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
 const own=u.origin===location.origin,lib=u.hostname==="esm.run"||u.hostname==="cdn.jsdelivr.net";if(!own&&!lib)return;
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);
  const go=()=>fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
  if(hit){if(!lib)e.waitUntil(go().catch(()=>{}));return hit}return go()}))});
