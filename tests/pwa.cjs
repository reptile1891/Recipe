// Run from the repository with Node 18+: node tests/pwa.cjs
// Test service-worker lifecycle and routing with a deterministic cache double.
async function testPwa(html,manifestText,source,pwaSource){
 const m=JSON.parse(manifestText),passed=[],check=(v,n)=>{if(!v)throw Error(n);passed.push(n)};
 check(m.scope==='./'&&m.start_url==='./'&&m.display==='standalone'&&m.icons.some(i=>i.sizes==='192x192')&&m.icons.some(i=>i.sizes==='512x512'),'manifest install metadata');
 const assets=JSON.parse(source.match(/const ASSETS=(\[[\s\S]*?\]);/)[1]);
 const scripts=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map(x=>x[1]);
 check(scripts.every(u=>assets.includes(u))&&m.icons.every(i=>assets.includes(i.src))&&assets.includes('index.html'),'all application files included in snapshot');
 const root='https://example.test/Recipe/',handlers={},deleted=[],store=new Map(),keyMap=new Map(),key=x=>typeof x==='string'?x:x.url;
 class U{constructor(p,base){this.href=p.startsWith('https://')?p:p==='./'?base:base+p;this.pathname=this.href.replace(/^https:\/\/[^/]+/,'').split('?')[0]}}
 class R{constructor(u,o){this.url=u.href;this.method='GET';this.mode='same-origin';this.cache=o.cache}}
 let claimed=false,skipped=false,fail=false,network=0;
 const self={registration:{scope:root},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{claimed=true}},skipWaiting:()=>{skipped=true}};
 const cache={addAll:async reqs=>{if(fail)throw Error('offline');for(const r of reqs)store.set(r.url,'cached:'+r.url)},match:async r=>store.get(key(r))};
 const caches={open:async n=>{keyMap.set(n,true);return cache},keys:async()=>['vkus-azii-older','unrelated-cache',...keyMap.keys()],delete:async n=>{deleted.push(n);keyMap.delete(n)}};
 const fetch=async r=>{network++;return 'network:'+r.url};
 new Function('self','caches','URL','Request','fetch',source)(self,caches,U,R,fetch);
 let promise;const waitUntil=p=>promise=p;
 handlers.install({waitUntil});await promise;check(store.size===assets.length,'install precaches complete snapshot');
 handlers.activate({waitUntil});await promise;check(claimed&&deleted.includes('vkus-azii-older')&&!deleted.includes('unrelated-cache'),'activation cleans only own old caches');
 const route=async(url,mode='same-origin',method='GET')=>{let response;handlers.fetch({request:{url,mode,method},respondWith:p=>response=p});return response?await response:undefined};
 check(await route(root,'navigate')==='cached:'+root+'index.html'&&network===0,'offline navigation returns matching index');
 check(await route(root+scripts[0])==='cached:'+root+scripts[0]&&network===0,'offline assets use snapshot');
 check(await route('https://other.test/x')===undefined&&await route(root+'other.js')===undefined&&await route(root,'navigate','POST')===undefined,'unrelated requests are not intercepted');
 handlers.message({data:'OTHER'});check(!skipped,'update waits for explicit command');handlers.message({data:'ACTIVATE_UPDATE'});check(skipped,'explicit update activates waiting worker');
 fail=true;handlers.install({waitUntil});let rejected=false;try{await promise}catch{rejected=true}check(rejected&&deleted.length===2,'failed installation rejects and deletes incomplete snapshot');
 check(pwaSource.includes("updateViaCache:'none'")&&pwaSource.includes("controllerchange")&&pwaSource.includes("location.protocol"),'registration update and single-file guard');
 return passed;
}
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const worker=read('sw.js');
 const photos=[...new Set(read('data/ingredients.js').match(/assets\/ingredients\/[a-f0-9]{12}\.webp/g)||[])];
 if(!photos.length||!photos.every(photo=>worker.includes(JSON.stringify(photo))&&fs.statSync(path.join(root,photo)).size>0))throw Error('Missing local or offline ingredient photo');
 const dishPhotos=[...new Set(read('data/dish-photos.js').match(/assets\/dishes\/[a-f0-9]{12}\.webp/g)||[])];
 if(!dishPhotos.length||!dishPhotos.every(photo=>worker.includes(JSON.stringify(photo))&&fs.statSync(path.join(root,photo)).size>0))throw Error('Missing local or offline dish photo');
 testPwa(read('index.html'),read('manifest.webmanifest'),worker,read('pwa.js')).then(x=>{for(const n of [192,512]){const b=fs.readFileSync(path.join(root,'icons',n+'.png'));if(b.readUInt32BE(16)!==n||b.readUInt32BE(20)!==n||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('PNG '+n)}console.log(x.concat('PNG dimensions','all referenced ingredient and dish photos are present and precached'))}).catch(e=>{console.error(e);process.exitCode=1});
}
module.exports={testPwa};
