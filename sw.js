const C='bots-v4';
const FILES=['./','./index.html','./live-scanner.html','./otc-scanner.html','./5m-bot.html','./live-pairs-round-number.html','./live-pairs-round-number.webmanifest','./deriv-volatility-bot.html','./deriv-volatility-bot.webmanifest','./live-scanner.webmanifest','./5m-bot.webmanifest','./scanner-192.png','./scanner-512.png','./scanner-maskable.png','./bot5m-192.png','./bot5m-512.png','./bot5m-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* network first, so updates show up at once; cached copy when offline */
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))))});
