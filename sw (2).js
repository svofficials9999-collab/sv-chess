const V='sv-chess-v53';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-future-32.png','./icon-future-180.png','./icon-future-192.png','./icon-future-512.png','./icon-future-maskable-512.png','./vendor/chess.js','./vendor/stockfish.asm.js','./vendor/three.min.js','./royal3d.js','./netplay.js','./enhancements.js','./environment.js','./audio/checkmate.mp3','./audio/move.mp3','./audio/solace-scott-buckley.mp3','./audio/SOURCES.txt','./assets/me.jpg','./assets/logo.png','./assets/royal-horse.webp','./pieces/wp.webp','./pieces/wn.webp','./pieces/wb.webp','./pieces/wr.webp','./pieces/wq.webp','./pieces/wk.webp','./pieces/bp.webp','./pieces/bn.webp','./pieces/bb.webp','./pieces/br.webp','./pieces/bq.webp','./pieces/bk.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(ASSETS.map(a=>c.add(new Request(a,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sv-chess-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request).then(r=>{
    if(r.ok&&new URL(e.request.url).origin===location.origin){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}
    return r;
  }).catch(()=>caches.open(V).then(c=>c.match('./index.html')))));
});
