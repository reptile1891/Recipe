/* 0.32.3: complete local snapshot; change cache version and asset list on every release. */
const CACHE='vkus-azii-0323',PREFIX='vkus-azii-';
const ASSETS=[
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/192.png",
  "icons/512.png",
  "style.css?v=031",
  "data/recipes.js",
  "data/recipes/thailand.js?v=0323",
  "data/recipes/vietnam.js",
  "data/recipes/indonesia.js",
  "data/recipes/malaysia.js",
  "data/recipes/philippines.js",
  "data/recipes/singapore.js",
  "data/recipes/laos.js",
  "data/recipes/cambodia.js",
  "data/recipes/myanmar.js",
  "data/recipes/south-korea.js?v=0322",
  "data/recipes/north-korea.js",
  "data/recipes/china.js?v=018",
  "data/ingredients.js?v=025",
  "data/encyclopedia.js?v=027",
  "app.js?v=0321",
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
