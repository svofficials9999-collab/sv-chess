const V='sv-chess-v77';
const FONTS=['./fonts/cinzel-700-latin.woff2','./fonts/cinzel-700-latin-ext.woff2','./fonts/manrope-400-latin.woff2','./fonts/manrope-400-latin-ext.woff2','./fonts/manrope-700-latin.woff2','./fonts/manrope-700-latin-ext.woff2','./fonts/noto-sans-telugu-400-latin.woff2','./fonts/noto-sans-telugu-400-latin-ext.woff2','./fonts/noto-sans-telugu-400-telugu.woff2','./fonts/noto-sans-telugu-700-latin.woff2','./fonts/noto-sans-telugu-700-latin-ext.woff2','./fonts/noto-sans-telugu-700-telugu.woff2','./fonts/noto-serif-telugu-700-latin.woff2','./fonts/noto-serif-telugu-700-latin-ext.woff2','./fonts/noto-serif-telugu-700-telugu.woff2'];
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-knight.svg','./icon-knight-32.png','./icon-knight-180.png','./icon-knight-192.png','./icon-knight-512.png','./icon-knight-maskable-512.png','./vendor/chess.js','./vendor/stockfish.asm.js','./vendor/three.min.js','./netplay.js','./enhancements.js','./environment.js','./royal3d.js','./assets/pieces3d.bin','./fonts/fonts.css',...FONTS,'./audio/checkmate.mp3','./audio/move.mp3','./audio/capture.mp3','./audio/SOURCES.txt','./assets/me.jpg','./assets/logo.png','./assets/royal-horse.webp','./wp.webp','./wn.webp','./wb.webp','./wr.webp','./wq.webp','./wk.webp','./bp.webp','./bn.webp','./bb.webp','./br.webp','./bq.webp','./bk.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(ASSETS.map(a=>c.add(new Request(a,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sv-chess-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window'})).then(cs=>cs.forEach(c=>c.postMessage({type:'rc-updated'}))))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request).then(r=>{
    if(r.ok&&new URL(e.request.url).origin===location.origin){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}
    return r;
  }).catch(()=>caches.open(V).then(c=>c.match('./index.html')))));
});
