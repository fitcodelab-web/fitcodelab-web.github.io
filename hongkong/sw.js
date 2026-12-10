/* Keeps the trip board opening on bad signal: the network gets four seconds, then the last saved copy is shown.
   Only this folder's own files are handled. Calls to the trip log are never touched. */
const C='hkmo-web-v2',A=['./','app.js','net.js','config.js','places-1.js','places-2.js','places-3.js','guide.js','icon.svg','icon-192.png','manifest.webmanifest','app.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('hkmo-web-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
const hit=()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match('./'):m)));
const net=fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y)).catch(()=>{})}return x});
e.respondWith(Promise.race([net.catch(()=>null),new Promise(s=>setTimeout(()=>s(null),4000))]).then(x=>x||hit().then(m=>m||net)))});
