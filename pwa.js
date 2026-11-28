/* Installation/update controls are optional; regular site and file build remain usable. */
(function(){
 if(!/^https?:$/.test(location.protocol))return;
 const controls=document.getElementById('pwa-controls'),install=document.getElementById('pwa-install'),update=document.getElementById('pwa-update'),status=document.getElementById('pwa-status');
 if(!controls||!install||!update||!status)return;
 controls.hidden=false;let prompt=null,registration=null,requested=false;
 install.hidden=false;install.onclick=async()=>{if(prompt){const p=prompt;prompt=null;await p.prompt();await p.userChoice.catch(()=>{});install.hidden=window.matchMedia('(display-mode: standalone)').matches}else alert('В меню браузера выберите «Установить приложение» или «Добавить на главный экран». Возможность зависит от браузера.')};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;install.hidden=false});
 window.addEventListener('appinstalled',()=>{prompt=null;install.hidden=true});
 if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
 if(!('serviceWorker' in navigator)){status.textContent='Офлайн-кеш не поддерживается.';return}
 function waiting(){if(registration?.waiting&&navigator.serviceWorker.controller){update.hidden=false;status.textContent='Доступно обновление.'}}
 update.onclick=()=>{if(registration?.waiting){requested=true;registration.waiting.postMessage('ACTIVATE_UPDATE')}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requested)location.reload()});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;waiting();
  reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed')waiting();if(worker.state==='redundant'&&!navigator.serviceWorker.controller)status.textContent='Офлайн-загрузка не завершена.'})});
  navigator.serviceWorker.ready.then(()=>{if(!registration.waiting)status.textContent='Офлайн-кеш готов.'});
  reg.update().catch(()=>{});
 }).catch(()=>{status.textContent='Офлайн-кеш недоступен. Сайт работает онлайн.'});
})();
