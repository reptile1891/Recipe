/* 0.40.0: complete local snapshot; change cache version and asset list on every release. */
const CACHE='vkus-azii-04000',PREFIX='vkus-azii-';
const ASSETS=[
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/192.png",
  "icons/512.png",
  "style.css?v=03900",
  "assets/cuisines/cambodia.webp",
  "assets/cuisines/china.webp",
  "assets/cuisines/indonesia.webp",
  "assets/cuisines/laos.webp",
  "assets/cuisines/malaysia.webp",
  "assets/cuisines/myanmar.webp",
  "assets/cuisines/north-korea.webp",
  "assets/cuisines/philippines.webp",
  "assets/cuisines/singapore.webp",
  "assets/cuisines/south-korea.webp",
  "assets/cuisines/thailand.webp",
  "assets/cuisines/vietnam.webp",
  "data/recipes.js",
  "data/recipes/thailand.js?v=03800",
  "data/recipes/vietnam.js?v=03800",
  "data/recipes/indonesia.js?v=03800",
  "data/recipes/malaysia.js?v=03800",
  "data/recipes/philippines.js?v=03800",
  "data/recipes/singapore.js?v=03300",
  "data/recipes/laos.js?v=03300",
  "data/recipes/cambodia.js?v=03300",
  "data/recipes/myanmar.js?v=03300",
  "data/recipes/south-korea.js?v=03700",
  "data/recipes/north-korea.js?v=03300",
  "data/recipes/china.js?v=03222",
  "data/recipes/japan.js?v=04000",
  "data/recipes/taiwan.js?v=04000",
  "data/ingredients.js?v=04000",
  "data/encyclopedia.js?v=027",
  "app.js?v=03900",
  "pwa.js?v=029"
];
const ROOT=self.registration.scope;
const known=new Set(ASSETS.map(p=>new URL(p,ROOT).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(ASSETS.map(p=>new Request(new URL(p,ROOT),{cache:'reload'})))}catch(e){await caches.delete(CACHE);throw e}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||!u.href.startsWith(ROOT))return;
 if(req.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL('index.html',ROOT).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(new URL('index.html',ROOT).href)||fetch(req)})());return;
 }
 if(known.has(u.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req)})());
});
