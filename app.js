
const $=s=>document.querySelector(s); const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(k,d){try{return JSON.parse(localStorage.getItem('asia-'+k))??d}catch{return d}}function save(k,v){try{localStorage.setItem('asia-'+k,JSON.stringify(v))}catch{}if(k==='shopping')updateShoppingBadge(v)}let fav=load('fav',[]),shopping=load('shopping',[]),pantry=load('pantry',[]),tab='Главная',q='',country='',region='',kind='',current=null,portions=2,step=-1;const countries=[...new Set(recipes.map(x=>x.c))].sort(),allIng=[...new Set([...recipes.flatMap(x=>x.ing.map(i=>i.n)),...chinesePantry.map(p=>p.n)])].sort();
function updateShoppingBadge(items){
 const badge=$('#nav-shopping-count'),n=Array.isArray(items)?items.filter(x=>!x.done).length:0;
 if(badge){badge.hidden=!n;badge.textContent=n>99?'99+':String(n)}
 const homeCount=$('#home-shopping-count');if(homeCount)homeCount.textContent=String(n);
}
function nav(){ $('#nav').innerHTML=['Главная','Рецепты','Мои продукты','Избранное','Покупки','Справочник'].map(x=>`<button class="${tab===x?'active':''}" onclick="go('${x}')"><span class="nav-symbol" aria-hidden="true">${navIcons[x]||""}${x==="Покупки"?`<small id="nav-shopping-count" class="nav-count" ${shopping.some(z=>!z.done)?"":"hidden"}>${Math.min(99,shopping.filter(z=>!z.done).length)}${shopping.filter(z=>!z.done).length>99?"+":""}</small>`:""}</span><span class="nav-label">${x==="Мои продукты"?"Кладовая":x}</span></button>`).join('') }function go(t){if(tab!==t||t==='Мои продукты'){pantryScreen='stock';pantryStockGroup='';pantryStockQuery='';pantryEditorQuery='';pantryEditorGroup='';pantryNotice='';pantryRecipeLimit=24;pantryRecipeSignature=''}tab=t;nav();render();window.scrollTo(0,0)}
function options(a,v){return a.map(x=>`<option value="${esc(x)}" ${v===x?'selected':''}>${esc(x)}</option>`).join('')}
function setRecipeQuery(value){q=value;list()}
function filters(){return `<div class="filters"><input id="q" placeholder="Блюдо, продукт или способ" value="${esc(q)}" oninput="setRecipeQuery(this.value)"><select onchange="country=this.value;region='';render()"><option value="">Все страны</option>${options(countries,country)}</select><select onchange="region=this.value;list()"><option value="">Все регионы</option>${options([...new Set(recipes.filter(r=>!country||r.c===country).flatMap(recipeRegions))].sort(),region)}</select><select onchange="kind=this.value;list()"><option value="">Все категории</option>${options([...new Set([...recipes.map(recipeType),'Соусы и заготовки'])].sort(),kind)}</select></div><div id="results"></div>`}
function render(){let v=$('#view');if(['Рецепты','Избранное','Мои продукты'].includes(tab)){v.innerHTML=(tab==='Мои продукты'?`<div class="panel"><b>Что есть дома?</b><div class="filters"><input id="panq" placeholder="Найти продукт" oninput="chips()"></div><div class="chips" id="selected"></div><div class="chips" id="chips"></div></div>`:'')+filters();if(tab==='Мои продукты')chips();list()}else if(tab==='Покупки'){v.innerHTML=`<div class="panel"><div class="line"><h2>Список покупок</h2><button onclick="shopping=[];save('shopping',shopping);render()">Очистить</button></div>${shopping.length?shopping.map((x,i)=>`<div class="line"><label><input type="checkbox" ${x.done?'checked':''} onchange="setShoppingDone(${i},this.checked)"> ${esc(ingredientLabel(x.n))} — ${fmt(x.q)} ${esc(x.u)}</label><button onclick="shopping.splice(${i},1);save('shopping',shopping);render()">×</button></div>`).join(''):'Пока пусто. Добавьте ингредиенты из рецепта.'}</div>`}else{v.innerHTML=`<div class="panel"><h2>Ингредиенты и замены</h2><p class="muted">Замены приближённые, меняют вкус; проверяйте состав на аллергены.</p><input placeholder="Найти ингредиент" oninput="guide(this.value)"><div id="guide"></div></div>`;guide('')}}
function guide(q){$('#guide').innerHTML=allIng.filter(x=>x.includes(q.toLowerCase())).map(x=>`<p><b>${esc(x)}</b><br>${esc(subs[x]||'Используйте по рецепту; специальная замена пока не описана.')}</p>`).join('')}
function removePan(j){if(j<0||j>=pantry.length)return;pantry.splice(j,1);save('pantry',pantry);chips();list()}
function chips(){let s=$('#panq').value.toLowerCase();$('#selected').innerHTML=pantry.map((x,j)=>`<button class="active" onclick="removePan(${j})">${esc(ingredientLabel(x))} ×</button>`).join('');$('#chips').innerHTML=allIng.filter(x=>!pantry.includes(x)&&ingredientSearch(x).includes(normalizeText(s))).map(x=>`<button onclick="togglePan(${allIng.indexOf(x)})">+ ${esc(ingredientLabel(x))}</button>`).join('')}
function togglePan(i){let x=allIng[i];if(typeof x!=='string')return;pantry=pantry.includes(x)?pantry.filter(y=>y!==x):[...pantry,x];save('pantry',pantry);chips();list()}
function missing(r){return r.ing.filter(i=>!pantry.includes(i.n))}function list(){let a=recipes.filter(r=>(!q||r.n.toLowerCase().includes(q.toLowerCase()))&&(!country||r.c===country)&&(!region||recipeRegions(r).includes(region))&&(!kind||recipeType(r)===kind||kind==='Соусы и заготовки'&&['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r)))&&(tab!=='Избранное'||fav.includes(r.id)));if(tab==='Мои продукты')a.sort((x,y)=>missing(x).length/x.ing.length-missing(y).length/y.ing.length);$('#results').innerHTML=`<p class="muted">Найдено: ${a.length} · база: ${recipes.length} рабочих рецептур</p><div class="grid">${a.map(r=>`<article class="tile"><div><div class="line"><span class="tag">${esc(r.c)} · ${esc(r.r)}</span><button aria-label="Избранное" onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥':'♡'}</button></div><h2>${recipeNameMarkup(r)}</h2><div class="meta">${r.t} · ${r.m} мин</div><div class="recipe-badges"><span>${heatLevel(r)}</span><span>${effortLevel(r)}</span></div>${tab==='Мои продукты'?`<p class="muted">Не хватает: ${missing(r).length} из ${r.ing.length}</p>`:''}</div><button onclick="openRecipe(${r.id})">Открыть рецепт</button></article>`).join('')}</div>`}
function toggleFav(id){fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];save('fav',fav);if($('#results'))list();if(current&&$('#modal').open)detail()}
let recipeReturn=null;
function fmt(x){return Number(x.toFixed(2)).toLocaleString('ru-RU')}function openRecipe(id){current=recipes.find(r=>r.id===id);if(!current)return;recipeReturn={tab,y:window.scrollY||0};portions=cookingSession?.id===id?cookingSession.p:(tab==='Меню'?(menu.find(x=>x.id===id)?.p||current.baseP||2):(current.baseP||2));step=-1;detail();$('#modal').showModal();$('#modal').scrollTop=0}
function detail(){let r=current;$('#detail').innerHTML=`<div class="line recipe-toolbar"><span class="tag recipe-origin">${countryFlag(r.c,'country-flag')} ${esc(r.c)} · ${esc(r.r)}</span><button class="recipe-close" onclick="document.querySelector('dialog').close()">← Закрыть</button></div>${step<0?recipePhoto(r,'recipe-hero-photo',false):''}<h1>${recipeNameMarkup(r)}</h1><p class="recipe-meta">${r.m} мин · ${esc(r.t)}</p><p class="muted recipe-disclaimer">Рабочая домашняя рецептура; граммовки не проверены практической апробацией. Остроту и солёность корректируйте по вкусу.</p><div class="line recipe-controls"><button onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥ В избранном':'♡ В избранное'}</button><div class="recipe-portions">Порции: <button aria-label="Уменьшить порции" onclick="changeRecipePortions(-1)">−</button> <b>${portions}</b> <button aria-label="Увеличить порции" onclick="changeRecipePortions(1)">+</button></div></div>${step<0?`<h2>Ингредиенты</h2><ul class="ingredients">${r.ing.map(i=>`<li><div class="line"><b>${esc(ingredientLabel(i.n))}</b><span>${fmt(i.q*portions/(current.baseP||2))} ${i.u}</span></div>${ingredientSub(i.n)?`<span class="muted">Замена: ${esc(ingredientSub(i.n))}</span>`:''}</li>`).join('')}</ul><div class="line recipe-shopping-actions"><button onclick="addShopping()">Добавить недостающее</button><button class="primary recipe-start" onclick="step=0;detail()">Начать готовить</button></div><h2>Приготовление</h2><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:`<h2>Шаг ${step+1} из ${r.steps.length}</h2><progress max="${r.steps.length}" value="${step+1}" style="width:100%"></progress><p class="step">${esc(r.steps[step])}</p><div class="line"><button onclick="step--;detail()">Назад</button><button class="primary" onclick="if(step+1>=current.steps.length){cooked()}else{step++;detail()}">${step+1===r.steps.length?'Завершить':'Далее'}</button></div>`}<p class="muted recipe-allergens">Проверяйте аллергены по упаковке: рыба, ракообразные, соя, яйца, арахис и пшеница могут присутствовать в соусах.</p>`}
function addShopping(){for(let i of current.ing){if(basic.includes(ingredientKey(i.n))||pantry.includes(ingredientKey(i.n)))continue;let x=shopping.find(x=>ingredientKey(x.n)===ingredientKey(i.n)&&ingredientUnit(x.u)===ingredientUnit(i.u)&&!x.done);if(x)x.q+=i.q*portions/(current.baseP||2);else shopping.push({...i,n:ingredientKey(i.n),u:ingredientUnit(i.u),q:i.q*portions/(current.baseP||2),done:false})}save('shopping',shopping);alert('Ингредиенты добавлены в список покупок (кроме имеющихся дома).')}

let maxTime='',sortMode='default',matchMode='all',prepared=new Set(),timerEnd=0,timerHandle=null;

for(const n of Object.values(equivalents).flat())if(!allIng.includes(n))allIng.push(n);allIng.sort((a,b)=>a.localeCompare(b,'ru'));
const basic=['вода']; function available(i){let k=ingredientKey(i.n);if(basic.includes(k)||pantry.includes(k))return {type:2};let alt=(equivalents[k]||equivalents[i.n]||[]).map(ingredientKey).find(n=>pantry.includes(n));return alt?{type:1,alt}:{type:0}}function coverage(r){let unique=new Map();for(const i of r.ing){let k=ingredientKey(i.n);if(!basic.includes(k)&&!unique.has(k))unique.set(k,i)}let items=[...unique.values()],exact=0,alt=0,missing=[],alternatives=[];for(const i of items){let a=available(i);if(a.type===2)exact++;else if(a.type===1){alt++;alternatives.push({n:i.n,alt:a.alt})}else missing.push(i)}return {total:items.length,exact,alt,missing,alternatives}}
function coveragePercent(c){return c.total?Math.round((c.exact+c.alt)/c.total*100):100}
function pantryMatch(c,mode){return mode==='all'||mode==='smart'&&c.total>0&&c.exact+c.alt>0&&essentialMissing(c)===0&&c.missing.length>0&&coveragePercent(c)>=50||mode==='exact'&&!c.missing.length&&!c.alt||mode==='ready'&&!c.missing.length&&c.alt>0||mode==='near'&&c.missing.length>=1&&c.missing.length<=2}
function compareCoverage(x,y){return Number(!!x.missing.length)-Number(!!y.missing.length)||essentialMissing(x)-essentialMissing(y)||x.missing.length-y.missing.length||x.alt-y.alt||coveragePercent(y)-coveragePercent(x)}
function pantrySummary(a){const cs=a.map(coverage);return 'Всё есть: '+cs.filter(c=>pantryMatch(c,'exact')).length+' · с заменами: '+cs.filter(c=>pantryMatch(c,'ready')).length+' · не хватает 1–2: '+cs.filter(c=>pantryMatch(c,'near')).length}
function shoppingItems(items,factor=1){let candidates=items.filter(i=>available(i).type!==2),alts=candidates.filter(i=>available(i).type===1);let originals=alts.length&&confirm('Для некоторых продуктов есть приближённые замены. Добавить в покупки также оригинальные продукты?');let count=0;for(let i of candidates){if(!originals&&available(i).type===1)continue;let n=ingredientKey(i.n),u=ingredientUnit(i.u),q=i.q*factor;if(!(q>0))continue;let x=shopping.find(x=>ingredientKey(x.n)===n&&ingredientUnit(x.u)===u&&!x.done);if(x)x.q+=q;else shopping.push({...i,n,u,q,done:false});count++}save('shopping',shopping);return count}
function themeToggle(){document.body.classList.toggle('dark');save('dark',document.body.classList.contains('dark'))}if(load('dark',false))document.body.classList.add('dark');
const oldFilters=filters;filters=function(){return oldFilters().replace('<div id="results"></div>',`<div class="filters" style="margin-top:8px"><select onchange="maxTime=this.value;list()"><option value="">Любое время</option>${[15,30,45,60,90].map(t=>`<option value="${t}" ${String(t)===maxTime?'selected':''}>До ${t} мин</option>`).join('')}</select><select onchange="sortMode=this.value;list()"><option value="default" ${sortMode==='default'?'selected':''}>По умолчанию</option><option value="fast" ${sortMode==='fast'?'selected':''}>Быстрые сначала</option><option value="name" ${sortMode==='name'?'selected':''}>По названию</option></select>${tab==='Мои продукты'?`<select onchange="matchMode=this.value;list()"><option value="all" ${matchMode==='all'?'selected':''}>Все блюда по наличию</option><option value="exact" ${matchMode==='exact'?'selected':''}>Всё есть без замен</option><option value="ready" ${matchMode==='ready'?'selected':''}>Всё есть с заменами</option><option value="near" ${matchMode==='near'?'selected':''}>Не хватает 1–2 продуктов</option></select>`:''}<button onclick="resetFilters();render()">Сбросить</button></div><div id="results"></div>`)};
// Local SVG flags: no emoji font or network dependency.
function flagStar(x,y,r,fill='#fff',points=5,inner=.382,angle=-90){
 let p=Array.from({length:points*2},(_,i)=>{let a=(angle+i*180/points)*Math.PI/180,v=i%2?r*inner:r;return (x+v*Math.cos(a)).toFixed(2)+','+(y+v*Math.sin(a)).toFixed(2)}).join(' ');
 return '<polygon points="'+p+'" fill="'+fill+'"/>';
}
function flagRect(x,y,w,h,fill){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'}
function flagCircle(x,y,r,fill){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'}
const flagArtwork={
 'Япония':flagRect(0,0,90,60,'#fff')+flagCircle(45,30,18,'#bc002d'),
 'Тайвань':flagRect(0,0,90,60,'#fe0000')+flagRect(0,0,45,30,'#000095')+flagStar(22.5,15,10.5,'#fff',12,.64)+flagCircle(22.5,15,6.4,'#000095')+flagCircle(22.5,15,5.4,'#fff'),
 'Китай':flagRect(0,0,90,60,'#de2910')+flagStar(15,15,9,'#ffde00')+[[30,6,12],[36,12,35],[36,21,65],[30,27,90]].map(([x,y,a])=>flagStar(x,y,3,'#ffde00',5,.382,a)).join(''),
 'Вьетнам':flagRect(0,0,90,60,'#da251d')+flagStar(45,30,18,'#ff0'),
 'Индонезия':flagRect(0,0,90,30,'#ce1126')+flagRect(0,30,90,30,'#fff'),
 'Таиланд':flagRect(0,0,90,60,'#a51931')+flagRect(0,10,90,40,'#fff')+flagRect(0,20,90,20,'#2d2a4a'),
 'Лаос':flagRect(0,0,90,60,'#ce1126')+flagRect(0,15,90,30,'#002868')+flagCircle(45,30,12,'#fff'),
 'Мьянма':flagRect(0,0,90,20,'#fecb00')+flagRect(0,20,90,20,'#34b233')+flagRect(0,40,90,20,'#ea2839')+flagStar(45,30,22),
 'Сингапур':flagRect(0,0,90,30,'#ef3340')+flagRect(0,30,90,30,'#fff')+flagCircle(15,15,11,'#fff')+flagCircle(19,15,9,'#ef3340')+Array.from({length:5},(_,i)=>flagStar(26+7*Math.cos((-90+i*72)*Math.PI/180),15+7*Math.sin((-90+i*72)*Math.PI/180),2.6)).join(''),
 'Малайзия':Array.from({length:14},(_,i)=>flagRect(0,i*60/14,90,60/14+.1,i%2?'#fff':'#cc0001')).join('')+flagRect(0,0,45,34.3,'#010066')+flagCircle(15,17,11,'#ffcc00')+flagCircle(19,17,9,'#010066')+flagStar(29,17,10,'#ffcc00',14,.55),
 'Филиппины':flagRect(0,0,90,30,'#0038a8')+flagRect(0,30,90,30,'#ce1126')+'<path d="M0 0L45 30 0 60Z" fill="#fff"/>'+flagCircle(14,30,4,'#fcd116')+flagStar(14,30,10,'#fcd116',8,.37)+flagStar(5,9,3.8,'#fcd116')+flagStar(5,51,3.8,'#fcd116')+flagStar(36,30,3.8,'#fcd116'),
 'Северная Корея':flagRect(0,0,90,60,'#024fa2')+flagRect(0,10,90,40,'#fff')+flagRect(0,12,90,36,'#ed1c27')+flagCircle(31,30,13,'#fff')+flagStar(31,30,11,'#ed1c27'),
 'Южная Корея':flagRect(0,0,90,60,'#fff')+'<g transform="rotate(33.7 45 30)"><circle cx="45" cy="30" r="15" fill="#0047a0"/><path d="M30 30a15 15 0 0 1 30 0a7.5 7.5 0 0 1-15 0a7.5 7.5 0 0 0-15 0" fill="#cd2e3a"/></g>'+[[17,14,-56,0],[73,46,-56,7],[73,14,56,5],[17,46,56,2]].map(([x,y,a,b])=>'<g transform="translate('+x+' '+y+') rotate('+a+')">'+[0,1,2].map((j)=>b&(1<<j)?flagRect(-8,-5+j*5,7,3,'#000')+flagRect(1,-5+j*5,7,3,'#000'):flagRect(-8,-5+j*5,16,3,'#000')).join('')+'</g>').join(''),
 'Камбоджа':flagRect(0,0,90,60,'#032ea1')+flagRect(0,15,90,30,'#e00025')+'<g fill="#fff" stroke="#9b1828" stroke-width=".55"><path d="M23 41h44v-3h-4V29l-4-4-4 4v7h-5V23l-5-7-5 7v13h-5v-7l-4-4-4 4v9h-4z"/><path d="M30 30h2v7h-2zM44 25h2v11h-2zM58 30h2v7h-2z" fill="#9b1828"/><path d="M21 43h48v-2H21z"/></g>'
};
function countryFlag(c,cls){return '<span class="'+cls+'" role="img" aria-label="Флаг: '+esc(c)+'"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" aria-hidden="true" focusable="false">'+(flagArtwork[c]||'')+'</svg></span>'}
const cuisineThemes={"Япония":"japan","Тайвань":"taiwan","Китай":"china","Таиланд":"thailand","Южная Корея":"south-korea","Северная Корея":"north-korea","Вьетнам":"vietnam","Индонезия":"indonesia","Малайзия":"malaysia","Сингапур":"singapore","Филиппины":"philippines","Лаос":"laos","Камбоджа":"cambodia","Мьянма":"myanmar"};
function cuisineTheme(c){return cuisineThemes[c]||''}
function cuisineHeading(c){
 const count=recipes.filter(r=>r.c===c).length;
 return '<section class="page-heading cuisine-heading" data-cuisine-theme="'+cuisineTheme(c)+'"><div><small class="cuisine-kicker">КУХНИ АЗИИ</small><h2>'+esc(c)+'</h2><p>Рецептов в коллекции: '+count+'</p></div><div class="cuisine-heading-flag">'+countryFlag(c,'homeflag')+'</div></section>';
}

const hues=['#a14b34','#38684d','#916e36','#526c7c','#785a79'];const symbol={Суп:'♨',Лапша:'〰',Мясо:'◈',Рыба:'◉',Десерт:'✿',Салат:'❋',Закуска:'✧'};

function selectedRecipeFilters(){
 return [['q',q.trim()?'Поиск: '+q.trim():''],['country',country],['region',region],['kind',kind],['maxTime',maxTime?'До '+maxTime+' мин':''],['productFilter',productFilter],['heatFilter',heatFilter],['effortFilter',effortFilter],['sortMode',sortMode==='fast'?'Быстрые сначала':sortMode==='name'?'По названию':'']].filter(([,label])=>label);
}
function clearRecipeFilter(key){
 switch(key){
 case 'q':q='';break;case 'country':country='';region='';break;case 'region':region='';break;case 'kind':kind='';break;case 'maxTime':maxTime='';break;case 'productFilter':productFilter='';break;case 'heatFilter':heatFilter='';break;case 'effortFilter':effortFilter='';break;case 'sortMode':sortMode='default';break;default:return;
 }render();
}
function activeRecipeFiltersMarkup(){
 const items=selectedRecipeFilters();
 return items.length?'<div class="active-recipe-filters" aria-label="Выбранные фильтры">'+items.map(([key,label])=>'<button type="button" class="active-filter-chip" aria-label="Убрать фильтр: '+esc(label)+'" onclick="clearRecipeFilter(\''+key+'\')"><span>'+esc(label)+'</span><b aria-hidden="true">×</b></button>').join('')+'</div>':'';
}

function pantryCoverageMarkup(r,c){
 const missing=c.missing.map(i=>ingredientLabel(i.n));
 const replacements=c.alternatives.map(({n,alt})=>ingredientLabel(n)+' → '+ingredientLabel(alt));
 const status=missing.length===1?'Нужно докупить один продукт':missing.length?'Нужно докупить: '+missing.length:replacements.length?'Можно приготовить с заменами':'Всё есть дома';
 const extra=(items,shown)=>items.length>shown
  ? '<details class="coverage-extra"><summary>Ещё '+(items.length-shown)+'</summary><small>'+esc(items.slice(shown).join('; '))+'</small></details>'
  : '';
 const missingMarkup=missing.length
  ? '<div class="coverage-missing">'+esc(missing.slice(0,2).join(', '))+extra(missing,2)+'</div>'
  : '';
 const replacementMarkup=replacements.length
  ? '<div class="coverage-replacements">Замена из кладовой: '+esc(replacements[0])+extra(replacements,1)+'</div>'
  : '';
 const pending=missing.length&&pendingPantryPurchases(r).length;
 const action=missing.length
  ? '<button type="button" class="coverage-shopping" data-pantry-purchase="'+r.id+'" aria-disabled="'+!pending+'" onclick="addPantryPurchases('+r.id+')">'+(pending?'Недостающее в покупки':'Уже в покупках')+'</button><span class="coverage-feedback" role="status"></span>'
  : '';
 return '<div class="tile-coverage"><strong class="'+(missing.length?'warn':'good')+' coverage-title">'+status+'</strong>'+missingMarkup+replacementMarkup+action+'</div>';
}

function pendingPantryPurchases(r){
 return r.ing.flatMap((item,index)=>available(item).type===0&&!recipePurchaseAmount(r,index)?[index]:[]);
}

function refreshPantryPurchaseButtons(r){
 const buttons=document.querySelectorAll('[data-pantry-purchase="'+r.id+'"]');
 if(!buttons.length)return;
 const pending=pendingPantryPurchases(r).length>0;
 for(const button of buttons){
  button.textContent=pending?'Недостающее в покупки':'Уже в покупках';
  button.setAttribute('aria-disabled',String(!pending));
 }
}

function addPantryPurchases(id){
 const r=recipes.find(recipe=>recipe.id===id);
 if(!r)return;
 const pending=pendingPantryPurchases(r);
 if(!pending.length)return;
 for(const index of pending)setRecipePurchase(r,index,r.baseP||2,true);
 refreshPantryPurchaseButtons(r);
 const button=document.querySelector('[data-pantry-purchase="'+id+'"]');
 if(button?.nextElementSibling)button.nextElementSibling.textContent='Добавлено на '+(r.baseP||2)+' порц.';
}

list=function(){let a=recipes.filter(r=>(!q||matchesRecipe(r,q))&&(!country||r.c===country)&&(!region||recipeRegions(r).includes(region))&&(!kind||recipeType(r)===kind||kind==='Соусы и заготовки'&&['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r)))&&(!maxTime||r.m<=Number(maxTime))&&(!productFilter||r.ing.some(i=>ingredientGroup(ingredientKey(i.n))===productFilter))&&(!heatFilter||heatLevel(r)===heatFilter)&&(!effortFilter||effortLevel(r)===effortFilter)&&(tab!=='Избранное'||fav.includes(r.id)));let pantryStats='',pantryCounts=null;if(tab==='Мои продукты'){const cached=new Map(a.map(r=>[r.id,coverage(r)]));pantryStats=pantrySummary(a);pantryCounts={all:a.length,exact:0,ready:0,near:0,smart:0};for(const c of cached.values())for(const k of ['exact','ready','near','smart'])if(pantryMatch(c,k))pantryCounts[k]++;a=a.filter(r=>pantryMatch(cached.get(r.id),matchMode));a.sort((x,y)=>compareCoverage(cached.get(x.id),cached.get(y.id))||x.m-y.m)}if(q&&tab!=='Мои продукты'&&sortMode==='default')a.sort((x,y)=>recipeSearchRank(y,q)-recipeSearchRank(x,q));if(sortMode==='fast')a.sort((x,y)=>x.m-y.m);if(sortMode==='name')a.sort((x,y)=>recipeNameParts(x).main.localeCompare(recipeNameParts(y).main,'ru'));let total=a.length;if(tab==='Мои продукты'){let signature=JSON.stringify([q,country,region,kind,maxTime,sortMode,matchMode,productFilter,heatFilter,effortFilter,pantry]);if(signature!==pantryRecipeSignature){pantryRecipeSignature=signature;pantryRecipeLimit=24}a=a.slice(0,pantryRecipeLimit)}$('#results').innerHTML=`<p class="muted">Найдено: ${total} из ${recipes.length} · домашние рецептуры</p>${activeRecipeFiltersMarkup()}${tab==='Мои продукты'?`<div class="pantry-matches" aria-label="${esc(pantryStats)}">${pantryMatchButtons(pantryCounts)}</div>${!pantry.length?'<p class="muted">Добавьте продукты, чтобы получить персональный подбор.</p>':''}`:''}${a.length?'':'<div class="panel">Нет подходящих блюд. Измените фильтры.</div>'}<div class="grid">${a.map(r=>{let c=tab==='Мои продукты'?coverage(r):null;return `<article class="tile" data-cuisine-theme="${cuisineTheme(r.c)}">${recipePhoto(r,'tile-photo')}<div class="tilebody"><div class="line tile-top"><span class="tile-country">${countryFlag(r.c,"country-flag")}<span>${esc(r.c)}</span></span><button aria-label="Избранное" onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥':'♡'}</button></div><h2>${recipeNameMarkup(r)}</h2><div class="meta">${esc(r.t)} · ${r.m} мин</div><small class="tag tile-region">${esc(r.r)}</small>${c?pantryCoverageMarkup(r,c):''}<button onclick="openRecipe(${r.id})">Открыть рецепт</button></div></article>`}).join('')}</div>${tab==='Мои продукты'&&total>a.length?`<button class="pantry-more-recipes" onclick="pantryRecipeLimit+=24;list()">Показать ещё · ${a.length} из ${total}</button>`:''}`};
const oldRender=render;render=function(){oldRender();if(tab==='Рецепты'){let el=document.createElement('div');el.className='stats';el.innerHTML=`<div class="stat"><b>${recipes.length}</b>рецептов</div><div class="stat"><b>${countries.length}</b>кухонь</div><div class="stat"><b>${fav.length}</b>избранных</div>`;$('#view').prepend(el)}if(tab==='Мои продукты'){let el=document.createElement('p');el.className='muted';el.textContent='Отметьте наличие продуктов. Одинаковые позиции считаются один раз, вода не учитывается. Кладовая не проверяет вес, срок годности и аллергены; замены меняют вкус.';$('#view').prepend(el)}};
const oldOpen=openRecipe;openRecipe=function(id){prepared=new Set(cookingSession?.id===id?cookingSession.prepared:[]);stopTimer();oldOpen(id)};
// Quantities per piece, bowl or incremental adjustment are not batch totals.
// Keep these original amounts; time, temperature and dimensions never enter the regexp.
const stepUnitAmounts={
 1019:['13 г','18–22 г'],1026:['5 мл'],1028:['5 мл','43–45 г'],
 1029:['5 мл','93 г'],1030:['5 мл','111 г','325 мл','30–50 мл','15 г','5 г'],
 1031:['250–350 мл','65 мл'],1034:['1 л'],1037:['175 г'],
 1039:['15 г'],1040:['20–30 мл'],1044:['20–30 мл'],1164:['200 мл']
};
function scaledStep(s,r=current,p=portions){
 const base=r?.baseP||2;if(!r||p===base)return s;
 const keep=stepUnitAmounts[r.id]||[],factor=p/base;
 return s.replace(/(?<![\d.,])(\d+(?:[.,]\d+)?)(?:([–—-])(\d+(?:[.,]\d+)?))?\s*(мл|кг|г|л)(?![а-яё])/gi,(m,n,dash,n2,u)=>{
  if(keep.includes(m.replace(/\s+/g,' ')))return m;
  const amount=fmt(Number(n.replace(',','.'))*factor);
  return amount+(n2?dash+fmt(Number(n2.replace(',','.'))*factor):'')+' '+u;
 }).replace(/по (?:четырём|двум|трём|шести|пяти|4|2|3|5|6) мискам/gi,'по порционным мискам')
 .replace(/на (\d+) круглые оболочки/gi,'на подготовленные круглые оболочки');
}
function portionNote(r,p=portions){
 const base=r.baseP||2;
 return 'Исходная рецептура: '+base+' порц. Количества продуктов пересчитаны на '+p+' порц. Время, температура, размеры и количество на одно изделие не меняются. Число изделий в тексте — исходный ориентир: меняйте число, а не размер. Вода для варки/замачивания и масло для жарки — ориентиры по посуде; сохраняйте концентрацию рассола. Доли яиц отмеряйте после взбивания. При большой порции готовьте партиями.';
}
function changeRecipePortions(delta){
 if(!current||step>=0)return;
 const next=Math.max(1,Math.min(20,portions+delta));
 if(next===portions)return;
 if(cookingSession?.id===current.id&&cookingSession.p!==next){
  if(!confirm('Изменение порций сбросит сохранённый прогресс этого блюда. Продолжить?'))return;
  clearCooking();renderResumeBanner();
 }
 prepared=new Set();portions=next;detail();
}
function checkIngredient(idx,v){if(!current||!Number.isInteger(idx)||idx<0||idx>=current.ing.length)return;if(v)prepared.add(idx);else prepared.delete(idx);let e=$('#preparedCount');if(e)e.textContent=prepared.size+' / '+current.ing.length;if(step>=0)saveCooking();else if(cookingSession?.id===current.id){cookingSession.prepared=[...prepared];save('cooking-session',cookingSession)}}
function startTimer(){let n=Number($('#minutes').value);if(!Number.isFinite(n)||n<=0||n>240)return;stopTimer();timerEnd=Date.now()+n*60000;timerHandle=setInterval(tick,250);tick()}function stopTimer(){clearInterval(timerHandle);timerHandle=null;timerEnd=0;let e=$('#clock');if(e)e.textContent='00:00'}function tick(){let e=$('#clock');if(!e)return;let n=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));e.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');if(n===0){clearInterval(timerHandle);timerHandle=null;timerEnd=0;e.textContent='Время вышло!'}}
const oldDetail=detail;detail=function(){oldDetail();let r=current;let p=$('#detail');if(step<0){let ul=p.querySelector('.ingredients');let h=ul.previousElementSibling;h.innerHTML='Ингредиенты <small id="recipePurchaseCount" class="muted">В покупках: '+recipePurchaseCount(r)+'</small><small class="recipe-ingredient-hint">Галочка — в покупки. Название — справка.</small>';ul.innerHTML=r.ing.map((i,j)=>recipePurchaseRow(r,i,j)).join('');p.querySelectorAll('ol li').forEach((el,j)=>el.textContent=scaledStep(r.steps[j]));let note=document.createElement('p');note.className='muted recipe-scaling-note';note.textContent=portionNote(r);ul.after(note)}else{p.querySelector('.step').textContent=scaledStep(r.steps[step]);let panel=document.createElement('div');panel.className='panel';panel.innerHTML=`<b>Кухонный таймер</b><div id="clock" class="timer">00:00</div><div class="line"><input id="minutes" type="number" min="1" max="240" value="5" aria-label="Минуты" style="width:90px"><button onclick="startTimer()">Старт</button><button onclick="stopTimer()">Сброс</button></div><details><summary>Ингредиенты на ${portions} порции</summary>${r.ing.map(i=>`<p>${esc(ingredientLabel(i.n))} — ${fmt(i.q*portions/(current.baseP||2))} ${i.u}</p>`).join('')}</details>`;p.querySelector('.step').after(panel);if(timerEnd)tick()}};
$('#modal').addEventListener('close',stopTimer);



guide=function(q){let term=normalizeText(q);$('#guide').innerHTML=allIng.filter(x=>normalizeText([ingredientSearch(x),ingredientDescription(x),ingredientSub(x),ingredientProfiles[ingredientKey(x)]?.original].filter(Boolean).join(' ')).includes(term)).map(x=>ingredientGuideCard(x)).join('')||'<p>Ничего не найдено.</p>'};
function guidePan(i,b){let x=allIng[i];if(typeof x!=='string'||basic.includes(x))return;pantry=pantry.includes(x)?pantry.filter(y=>y!==x):[...pantry,x];save('pantry',pantry);const have=pantry.includes(x);b.textContent=have?'✓ Есть дома':'＋ В кладовую';b.setAttribute('aria-pressed',String(have));b.classList.toggle('guide-owned',have)}
let notes=load('notes',{});if(!notes||typeof notes!=='object'||Array.isArray(notes))notes={};const detail05=detail;detail=function(){detail05();if(step<0){let e=document.createElement('details');e.className='panel recipe-extra';e.open=!!notes[current.id];e.innerHTML=`<summary>Мои заметки</summary><textarea rows="3" placeholder="Что изменить в следующий раз?">${esc(notes[current.id]||'')}</textarea>`;e.querySelector('textarea').oninput=ev=>{notes[current.id]=ev.target.value;save('notes',notes)};$('#detail').append(e)}};
function backup(){let a=document.createElement('a');let url=URL.createObjectURL(new Blob([JSON.stringify({fav,shopping,pantry,notes,menu,history,ratings,cookingSession,kitchenTimers},null,2)],{type:'application/json'}));a.href=url;a.download='vkus-azii-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function restore(f){if(!f)return;try{let d=JSON.parse(await f.text());if(!Array.isArray(d.fav)||!Array.isArray(d.pantry)||!Array.isArray(d.shopping)||!d.notes||typeof d.notes!=='object'||Array.isArray(d.notes))throw Error();if(!d.fav.every(Number.isInteger)||!d.pantry.every(x=>typeof x==='string')||!d.shopping.every(x=>x&&typeof x.n==='string'&&typeof x.u==='string'&&Number.isFinite(x.q)&&x.q>=0)||!Object.values(d.notes).every(x=>typeof x==='string'))throw Error();if(!confirm('Заменить текущие пользовательские данные данными копии?'))return false;({fav,shopping,pantry,notes}=d);normalizeUserIngredients();menu=Array.isArray(d.menu)?d.menu.filter(x=>x&&Number.isInteger(x.id)&&Number.isInteger(x.p)&&x.p>=1&&x.p<=20):[];history=Array.isArray(d.history)?d.history.filter(x=>x&&Number.isInteger(x.id)&&Number.isInteger(x.p)&&x.p>=1&&x.p<=20&&typeof x.date==='string'&&Number.isFinite(Date.parse(x.date))):[];ratings=d.ratings&&typeof d.ratings==='object'&&!Array.isArray(d.ratings)?Object.fromEntries(Object.entries(d.ratings).filter(([k,v])=>/^\d+$/.test(k)&&Number.isInteger(v)&&v>=1&&v<=5)):{};let session=d.cookingSession,recipe=recipes.find(r=>r.id===session?.id);cookingSession=recipe&&Number.isInteger(session.step)&&session.step>=0&&session.step<recipe.steps.length&&Number.isInteger(session.p)&&session.p>=1&&session.p<=20?{id:recipe.id,p:session.p,step:session.step,prepared:[...new Set((Array.isArray(session.prepared)?session.prepared:[]).filter(j=>Number.isInteger(j)&&j>=0&&j<recipe.ing.length))]}:null;kitchenTimers=Array.isArray(d.kitchenTimers)?d.kitchenTimers.filter(t=>t&&typeof t.id==='string'&&typeof t.label==='string'&&Number.isFinite(t.end)).map(t=>({id:t.id,label:t.label.slice(0,120),end:t.end,notified:!!t.notified||t.end<=Date.now()})):[];normalizeMenu();save('cooking-session',cookingSession);save('kitchen-timers',kitchenTimers);for(let [k,v] of Object.entries({fav,shopping,pantry,notes,menu,history,ratings}))save(k,v);render();return true}catch{alert('Не удалось прочитать резервную копию.');return false}}
const render05=render;render=function(){render05();if(tab==='Покупки'){let e=document.createElement('div');e.className='panel';e.innerHTML=`<h3>Перенос данных</h3><button onclick="backup()">Скачать резервную копию</button> <label class="importlabel">Восстановить<input type="file" accept=".json,application/json" onchange="restore(this.files[0])"></label>`;$('#view').append(e)}};
addShopping=function(){let count=bulkRecipePurchases(current,portions);refreshRecipePurchaseRows();alert(count?'Недостающие продукты добавлены в покупки.':'Новых недостающих продуктов для добавления нет. Проверьте количества дома.');};





for(const x of Object.values(equivalents).flat())if(!allIng.includes(x))allIng.push(x);allIng.sort((a,b)=>a.localeCompare(b,"ru"));
const detail06=detail;detail=function(){detail06();if(step<0 && ["Южная Корея","Северная Корея"].includes(current.c)){let e=document.createElement("p");e.className="muted";e.textContent="Домашняя реконструкция, граммовки не апробированы. "+(current.c==="Северная Корея"?"Региональная традиция севера Корейского полуострова, не исключительная принадлежность современной КНДР.":"Блюда могут быть общими для обеих Корей.");let a=document.createElement("a");a.href=current.c==="Северная Корея"?"https://guide.michelin.com/us/en/article/features/north-korea-food-raengmyon-songphyon":"https://www.maangchi.com/recipes";a.textContent=" Справочный источник о кухне (не источник точных граммовок).";a.target="_blank";a.rel="noopener noreferrer";e.append(a);$("#detail").append(e)}};


for(const x of [...Object.keys(descriptions),...Object.values(equivalents).flat()])if(!allIng.includes(x))allIng.push(x);allIng.sort((a,b)=>a.localeCompare(b,"ru"));

const uiIconPaths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 book:'<path d="M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M8 7h8M8 11h6"/>',
 pantry:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 10h14M8 6v2M8 13v3"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
 bag:'<path d="M5 8h14l2 13H3L5 8zM9 8V6a3 3 0 0 1 6 0v2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 shuffle:'<path d="M3 6h3c4 0 6 12 10 12h5m-4-4 4 4-4 4M3 18h3c2 0 3-3 4-5m4-4c1-2 2-3 4-3h3m-4-4 4 4-4 4"/>',
 menu:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5m4-2v6l4 2"/>',
 school:'<path d="m2 9 10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6m4-2v7"/>',
 transfer:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>'
};
function uiIcon(name){return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(uiIconPaths[name]||'')+'</svg>'}
const navIcons={'Главная':uiIcon('home'),'Рецепты':uiIcon('book'),'Мои продукты':uiIcon('pantry'),'Избранное':uiIcon('heart'),'Покупки':uiIcon('bag'),'Справочник':uiIcon('info')};
let productFilter='',heatFilter='',effortFilter='',guideGroup='',panGroup='';
const ingredientGroups=['Мясо и птица','Рыба и морепродукты','Овощи и зелень','Рис, лапша и мука','Соусы и пасты','Специи и приправы','Соевые продукты','Прочее'];
function ingredientGroup(n){
 n=ingredientKey(n);let chinese=chinesePantry.find(p=>ingredientKey(p.n)===ingredientKey(n));if(chinese)return chinese.group;if(Object.hasOwn(pantrySupplementGroups,n))return pantrySupplementGroups[n];
 if(/соус|паста|кочуджан|твендян|мисо|самбал|белачан|кечап|уксус|сироп|масло/.test(n))return 'Соусы и пасты';
 if(/кревет|рыб|анчоус|сом|кальмар|моллюск|краб/.test(n))return 'Рыба и морепродукты';
 if(/куриц|курин|свин|говяж|говядин|фарш|утка|баранин|барань|р[ёе]бра|козлятин|ослятин|голубь/.test(n))return 'Мясо и птица';
 if(/тофу|соевая спаржа|соевая пл[ёе]нка|темпе|доуфугань/.test(n))return 'Соевые продукты';
 if(/лапша|рис|мука|крахмал|вермишель|клецки|клёцки/.test(n))return 'Рис, лапша и мука';
 if(/фасоль|крылатые бобы|сладкий перец|перец сладкий|болгарский перец|перец болгарский/.test(n))return 'Овощи и зелень';
 if(/перец|чили|кочугару|сахар|кориандр|куркума|галангал|имбирь|лемонграсс|кунжут/.test(n)||/(?:^|[\s(])соль(?:$|[\s),])/.test(n))return 'Специи и приправы';
 if(/лук|чеснок|капуст|огур|морков|баклаж|базилик|мят|листья|салат|папай|помидор|фасоль|шпинат|чайот|груш|манго|лайм|батат|гриб|зелень|сельдерей|дайкон|картоф/.test(n))return 'Овощи и зелень';
 return 'Прочее';
}
function heatLevel(r){return r.ing.some(i=>/чили|кочугару|кочуджан|карри-паста|самбал/.test(i.n))?'Есть острые продукты':'Без явного чили'}
function effortLevel(r){return r.m<=30&&r.ing.length<=10?'Быстро и просто':r.m>60?'Длительное':'Среднее'}
function resetFilters(){q='';country='';region='';kind='';maxTime='';sortMode='default';matchMode='all';productFilter='';heatFilter='';effortFilter=''}
function homeCountry(i){resetFilters();country=countries[i];go('Рецепты')}
function homeSearch(){let v=$('#homeq').value;resetFilters();q=v;go('Рецепты')}
function quick(mode){resetFilters();if(mode==='fast'){maxTime='30';go('Рецепты')}else if(mode==='random'){openRecipe(recipes[Math.floor(Math.random()*recipes.length)].id)}else if(mode==='Мои продукты'){openPantryRecipes()}else go(mode)}

let surpriseSeen=new Set(),surpriseLast=null;

const recipePhotos={};
function recipePhoto(r,cls='',lazy=true){
 const url=recipePhotos[r.id];return url?'<img class="'+cls+'" src="'+esc(url)+'" alt="Вариант подачи: '+esc(recipeLabel(r))+'" width="720" height="540" '+(lazy?'loading="lazy" ':'')+'decoding="async">':'';
}
function dailyFeaturedRecipes(date=new Date()){
 const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const start=day*4,eligible=recipes.filter(r=>!['Соусы','Заготовки','Соусы и заготовки','Напитки'].includes(recipeType(r)));
 const availableCountries=countries.filter(c=>eligible.some(r=>r.c===c));
 const count=availableCountries.length;if(!count)return [];
 const mod=(a,b)=>((a%b)+b)%b;
 return Array.from({length:Math.min(4,count)},(_,i)=>{
  const slot=start+i,c=availableCountries[mod(slot,count)],pool=eligible.filter(r=>r.c===c);
  return pool[mod(Math.floor(slot/count),pool.length)];
 });
}
function featuredRecipesMarkup(){
 const chosen=dailyFeaturedRecipes();
 return '<div class="featured-heading"><h2 class="sectiontitle">Откройте для себя</h2><button onclick="resetFilters();go(\'Рецепты\')">Все рецепты ›</button></div><p class="muted">Четыре кухни · новые идеи каждый день</p><div class="featured-grid">'+chosen.map(r=>'<button class="featured-recipe" data-cuisine-theme="'+cuisineTheme(r.c)+'" onclick="openRecipe('+r.id+')">'+(recipePhoto(r,'featured-photo')||'<span class="featured-art" aria-hidden="true">'+countryFlag(r.c,'featured-flag')+'</span>')+'<span class="featured-content"><strong>'+recipeNameMarkup(r,true)+'</strong><small>'+countryFlag(r.c,'country-flag')+' '+esc(r.c)+' · '+r.m+' мин</small></span></button>').join('')+'</div>';
}

function surpriseMarkup(){
 return `<section class="surprise-card" aria-labelledby="surprise-title">
 <div class="surprise-heading"><div><span class="surprise-kicker">ИДЕЯ ДЛЯ СЕГОДНЯ</span><h2 id="surprise-title">Не знаю, что приготовить</h2><p>Доверьте выбор случаю — найдём блюдо на ваш вкус.</p></div><svg class="surprise-art" viewBox="0 0 180 145" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="92" cy="127" rx="70" ry="10" fill="#795332" opacity=".14"/><circle cx="92" cy="70" r="63" fill="#d5aa62" opacity=".22"/><path d="M37 73c-3-18 17-28 55-28s58 10 55 28l-9 24H46Z" fill="#a96d39"/><ellipse cx="92" cy="69" rx="58" ry="24" fill="#e1ae62" stroke="#f8dca0" stroke-width="3"/><g stroke="#f4d18c" stroke-width="3.5" stroke-linecap="round"><path d="M43 69c22-17 63-17 90 2M42 75c22 8 64 7 92-2M57 56c16 9 10 22 29 21 15-1 19-16 41-17M57 78c17-17 27-16 34-11 13 9 21 16 32 10"/></g><path d="M72 55c0-9 7-14 16-14 12 0 21 10 19 18-3 9-14 14-24 10-7-3-11-8-11-14Z" fill="#fff3cd"/><ellipse cx="91" cy="55" rx="9" ry="8" fill="#e99c28"/><g stroke="#4b7448" stroke-width="4" stroke-linecap="round"><path d="m49 64 7-6m57 5 10 6m-17-20 8 7m-48 18 7-5m57-15 6 8"/></g><g fill="#b94631"><circle cx="56" cy="68" r="3"/><circle cx="116" cy="73" r="3"/><circle cx="131" cy="65" r="2.5"/></g><path d="M30 74h124c-5 29-20 48-44 53H74c-24-5-39-24-44-53Z" fill="#2f5b48" stroke="#234a39" stroke-width="2"/><path d="M36 86c28 10 83 11 112 0M48 102c25 8 64 8 87 0M73 127h38" stroke="#8ca17c" stroke-width="2.1" opacity=".85"/><path d="M89 46 158 10M99 48l69-33" stroke="#80512f" stroke-width="4" stroke-linecap="round"/><g stroke="#9e916e" stroke-width="2.6" stroke-linecap="round" opacity=".65"><path d="M57 39c-7-6 7-13 0-22m16 21c-6-6 7-14 0-24m15 19c-6-5 7-12 0-20"/></g><path d="M20 42v12m-6-6h12m134 25v10m-5-5h10" stroke="#b88e49" stroke-width="2" stroke-linecap="round"/></svg></div>
 <details class="surprise-options"><summary>Настроить подбор <span>Кухня, время, кладовая</span></summary><div class="surprise-controls"><label>Кухня<select id="surprise-country" onchange="resetSurprise()"><option value="">Любая — удиви меня</option>${options(countries,'')}</select></label><label>Время<select id="surprise-time" onchange="resetSurprise()"><option value="">Не тороплюсь</option><option value="30">До 30 минут</option><option value="60">До часа</option><option value="90">До 1,5 часа</option></select></label></div>
 <label class="surprise-stock"><input type="checkbox" id="surprise-stock" onchange="resetSurprise()"><span>Учитывать мою кладовую<small>Только блюда, для которых всё есть, в том числе с заменами</small></span></label></details>
 <button type="button" class="surprise-pick" id="surprise-pick" onclick="pickSurprise()">${uiIcon('shuffle')}<span>Удиви меня!</span></button>
 <div id="surprise-result" class="surprise-result" aria-live="polite"></div></section>`;
}
function resetSurprise(){
 surpriseSeen.clear();surpriseLast=null;
 const card=$('.surprise-card'),select=$('#surprise-country');if(card)card.dataset.cuisineTheme=cuisineTheme(select?.value);
 const result=$('#surprise-result'),button=$('#surprise-pick');
 if(result)result.innerHTML='';
 if(button){button.disabled=false;button.querySelector('span').textContent='Удиви меня!'}
}
function pickSurprise(){
 const result=$('#surprise-result'),button=$('#surprise-pick');
 if(!result||!button)return;
 const c=$('#surprise-country').value,time=Number($('#surprise-time').value),stock=$('#surprise-stock').checked;
 const choices=recipes.filter(r=>(!c||r.c===c)&&(!time||r.m<=time)&&!['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r))&&(!stock||!coverage(r).missing.length));
 if(!choices.length){
  result.innerHTML='<div class="surprise-empty"><strong>Пока нет подходящего блюда</strong><p>'+ (stock?'Попробуйте отключить учёт кладовой или добавить продукты.':'Попробуйте другую кухню или увеличьте время.')+'</p></div>';
  button.querySelector('span').textContent='Удиви меня!';return;
 }
 let pool=choices.filter(r=>!surpriseSeen.has(r.id));
 if(!pool.length){surpriseSeen.clear();pool=choices.length>1?choices.filter(r=>r.id!==surpriseLast):choices}
 const r=pool[Math.floor(Math.random()*pool.length)];surpriseSeen.add(r.id);surpriseLast=r.id;
 const cv=coverage(r);
 const region=r.r&&r.r!==r.c?' · '+esc(r.r):'';
 result.innerHTML='<article class="surprise-dish" data-cuisine-theme="'+cuisineTheme(r.c)+'">'+recipePhoto(r,'surprise-photo')+'<div class="surprise-result-label"><span>СЕГОДНЯ ПРЕДЛАГАЮ</span>'+countryFlag(r.c,'surprise-flag')+'</div><h3>'+recipeNameMarkup(r)+'</h3><div class="surprise-meta"><span>'+esc(r.c)+region+'</span><span>'+uiIcon('clock')+' '+r.m+' мин · '+esc(r.t)+'</span></div>'+(stock?pantryCoverageMarkup(r,cv):'')+'<button type="button" class="primary" onclick="openRecipe('+r.id+')">Открыть рецепт <span aria-hidden="true">→</span></button>'+(choices.length===1?'<small class="muted">Это единственный вариант по выбранным условиям.</small>':'')+'</article>';
 button.querySelector('span').textContent=choices.length===1?'Других вариантов нет':'Предложить другое';
 button.disabled=choices.length===1;
 result.scrollIntoView({block:'nearest',behavior:'auto'});
}

function home(){
 surpriseSeen.clear();surpriseLast=null;
 $('#view').innerHTML=`<section class="homehero"><form class="homesearch" onsubmit="event.preventDefault();homeSearch()"><label class="home-search-field">${uiIcon('search')}<input id="homeq" placeholder="Рецепт, продукт или кухня" aria-label="Поиск"></label><button type="submit">Найти</button></form></section>
 <p class="home-catalog-count">${recipes.length} рецептов · ${countries.length} кухонь Азии</p>
 ${surpriseMarkup()}
 <div class="home-shortcuts"><button onclick="quick('fast')">${uiIcon('clock')}<span>До 30 минут</span></button><button onclick="quick('Избранное')">${uiIcon('heart')}<span>Избранное</span></button><button onclick="openPantryRecipes()">${uiIcon('pantry')}<span>Из кладовой</span></button></div>
 <div class="featured-heading"><h2 class="sectiontitle">Кухни Азии</h2><button onclick="resetFilters();go('Рецепты')">Все рецепты ›</button></div><div class="countrygrid" aria-label="Все кухни Азии">${countries.map((c,i)=>`<button class="countrytile" data-cuisine="${i}" data-cuisine-theme="${cuisineTheme(c)}" onclick="homeCountry(${i})"><span class="cuisine-tile-art">${countryFlag(c,"homeflag")}</span><strong>${esc(c)}</strong><small>${recipes.filter(r=>r.c===c).length} блюд</small></button>`).join('')}</div>
 ${featuredRecipesMarkup()}
 ${collectionHomeMarkup()}
 <h2 class="sectiontitle">Моя кухня</h2><div class="home-tools"><button onclick="go('Меню')">${uiIcon('menu')}<span>Моё меню</span><small id="home-menu-count" aria-hidden="true">${menu.length}</small></button><button onclick="go('Моя книга')">${uiIcon('history')}<span>Моя кулинарная книга</span></button><button onclick="quick('Покупки')">${uiIcon('bag')}<span>Список покупок</span><small id="home-shopping-count">${shopping.filter(x=>!x.done).length}</small></button><button onclick="quick('Справочник')">${uiIcon('info')}<span>Справочник продуктов</span></button><button onclick="openEncyclopedia()">${uiIcon('school')}<span>Кулинарная школа</span></button><button onclick="resetFilters();kind='Соусы и заготовки';go('Рецепты')">${uiIcon('book')}<span>Соусы и заготовки</span></button></div>
 <div class="home-settings"><button onclick="go('Мои данные')">${uiIcon('transfer')}<span>Перенос между устройствами →</span></button></div>`;
}
filters=function(){
 const extra=region||kind||sortMode!=='default'||productFilter||heatFilter||effortFilter;
 const active=q||country||maxTime||extra;
 return `<div class="filters recipe-filters"><input type="search" id="q" aria-label="Поиск рецептов" placeholder="Блюдо, продукт или способ" value="${esc(q)}" oninput="setRecipeQuery(this.value)"><select aria-label="Кухня" onchange="country=this.value;region='';render()"><option value="">Все кухни</option>${options(countries,country)}</select><select aria-label="Время" onchange="maxTime=this.value;list()"><option value="">Любое время</option>${[15,30,45,60,90].map(t=>`<option value="${t}" ${String(t)===maxTime?'selected':''}>До ${t} мин</option>`).join('')}</select></div><details class="advanced recipe-filter-extra" ${extra?'open':''}><summary>Дополнительные фильтры</summary><div class="filters"><select aria-label="Регион" onchange="region=this.value;list()"><option value="">Все регионы</option>${options([...new Set(recipes.filter(r=>!country||r.c===country).flatMap(recipeRegions))].sort(),region)}</select><select aria-label="Категория" onchange="kind=this.value;list()"><option value="">Все категории</option>${options([...new Set([...recipes.map(recipeType),'Соусы и заготовки'])].sort(),kind)}</select><select aria-label="Сортировка" onchange="sortMode=this.value;list()"><option value="default" ${sortMode==='default'?'selected':''}>По умолчанию</option><option value="fast" ${sortMode==='fast'?'selected':''}>Быстрые сначала</option><option value="name" ${sortMode==='name'?'selected':''}>По названию</option></select><select aria-label="Группа продуктов" onchange="productFilter=this.value;list()"><option value="">Любой продукт</option>${options(ingredientGroups,productFilter)}</select><select aria-label="Острота" onchange="heatFilter=this.value;list()"><option value="">Любая острота</option>${options(['Есть острые продукты','Без явного чили'],heatFilter)}</select><select aria-label="Сложность" onchange="effortFilter=this.value;list()"><option value="">Любая сложность</option>${options(['Быстро и просто','Среднее','Длительное'],effortFilter)}</select></div><p class="muted">Острота и сложность — ориентировочные признаки по составу и времени. «Быстро и просто»: до 30 минут и до 10 ингредиентов.</p></details><div class="recipe-reset"><button onclick="resetFilters();render()">Сбросить фильтры</button></div><div id="results"></div>`;
};
const chips09=chips;chips=function(){chips09();if(panGroup){const e=$('#chips');for(const b of e.querySelectorAll('button'))if(ingredientGroup(allIng[Number(b.getAttribute('onclick').match(/togglePan\((\d+)\)/)?.[1])]||b.textContent.slice(2).trim())!==panGroup)b.hidden=true}};
const guide09=guide;guide=function(term){guide09(term);if(guideGroup){for(const e of $('#guide').querySelectorAll('.guideitem'))if(ingredientGroup(e.dataset.ingredient||e.querySelector('b').textContent)!==guideGroup)e.hidden=true}};
const render09=render;render=function(){if(tab==='Главная'){home();return}render09();if(tab==='Мои продукты'||tab==='Справочник'){let e=document.createElement('select');e.setAttribute('aria-label','Категория ингредиентов');let isPan=tab==='Мои продукты';e.innerHTML='<option value="">Все группы продуктов</option>'+options(ingredientGroups,isPan?panGroup:guideGroup);let input=isPan?$('#panq'):$('#view input');input.insertAdjacentElement('afterend',e);e.onchange=()=>{if(isPan){panGroup=e.value;chips()}else{guideGroup=e.value;guide(input.value)}};if(isPan)chips();else guide(input.value)}};


function openEncyclopedia(){tab='Энциклопедия';nav();render();window.scrollTo(0,0)}
function showArticle(i){const a=encyclopedia[i];if(!a)return;$('#view').innerHTML=`<button onclick="openEncyclopedia()">← Все статьи</button><article class="panel" style="margin-top:12px"><span class="tag">${esc(a.category)}</span><h2>${esc(a.title)}</h2>${a.sections.map(s=>`<h3>${esc(s[0])}</h3><p style="line-height:1.6">${esc(s[1])}</p>`).join('')}</article>`}

const render10=render;render=function(){if(tab==='Энциклопедия'){$('#view').innerHTML=`<h2 class="sectiontitle">Кулинарная энциклопедия</h2><p class="muted">Практические ориентиры для домашней кухни.</p><div class="quickgrid">${encyclopedia.map((a,i)=>`<button onclick="showArticle(${i})"><small>${esc(a.category)}</small><br><strong>${esc(a.title)}</strong></button>`).join('')}</div>`;return}render10();if(tab==='Справочник')$('#view').insertAdjacentHTML('afterbegin','<button style="margin-bottom:12px" onclick="openEncyclopedia()">Кулинарная школа →</button>')};

let menu=load('menu',[]),history=load('history',[]),ratings=load('ratings',{});
if(!Array.isArray(menu))menu=[];menu=menu.filter(x=>x&&Number.isInteger(x.id)&&Number.isFinite(x.p)&&x.p>0);if(!Array.isArray(history))history=[];history=history.filter(x=>x&&Number.isInteger(x.id)&&Number.isFinite(x.p)&&typeof x.date==='string');if(!ratings||typeof ratings!=='object'||Array.isArray(ratings))ratings={};
function menuPortions(r,p){const n=Number(p);return Math.max(1,Math.min(20,Math.round(Number.isFinite(n)?n:(r?.baseP||2))))}
function normalizeMenu(){let changed=false;for(const x of menu){let r=recipes.find(r=>r.id===x?.id);if(!r)continue;let p=menuPortions(r,x.p);if(p!==x.p){x.p=p;changed=true}}if(changed){save('menu',menu);menuNotice='Некоторые количества в старом меню приведены к диапазону 1–20 целых порций. Проверьте меню.'}}
let menuNotice='';
function menuAdd(){let x=menu.find(x=>x.id===current.id);if(x)x.p=menuPortions(current,x.p+portions);else menu.push({id:current.id,p:menuPortions(current,portions)});save('menu',menu);detail()}
function menuChange(id,p){let x=menu.find(x=>x.id===id);if(!x)return;let r=recipes.find(r=>r.id===id);if(!r)return;x.p=menuPortions(r,p);save('menu',menu);render()}
function menuRemove(id){menu=menu.filter(x=>x.id!==id);save('menu',menu);render()}
function menuIngredients(){let m=new Map();for(const x of menu){let r=recipes.find(r=>r.id===x.id);if(!r)continue;for(const i of r.ing){let n=ingredientKey(i.n),u=ingredientUnit(i.u),k=JSON.stringify([n,u]);let a=m.get(k)||{...i,n,u,q:0};a.q+=i.q*x.p/(r.baseP||2);m.set(k,a)}}return [...m.values()].sort((a,b)=>a.n.localeCompare(b.n,'ru'))}
function menuShop(){if(shoppingItems(menuIngredients()))go('Покупки');else alert('Нет выбранных недостающих продуктов. Проверьте количества дома.');}
function cooked(){history.unshift({id:current.id,date:new Date().toISOString(),p:portions});save('history',history);step=-1;detail()}
function rateRecipe(n){if(n===0)delete ratings[current.id];else ratings[current.id]=n;save('ratings',ratings);detail()}
function menuPage(){let items=menuIngredients();$('#view').innerHTML=`<h2 class="sectiontitle">Моё меню</h2><p class="muted">Соберите несколько блюд. Количество продуктов суммируется по названию и единице измерения. Количество порций можно менять от 1 до 20.</p>${menuNotice?`<p class="muted">${esc(menuNotice)}</p>`:''}<div class="panel">${menu.length?menu.map(x=>{let r=recipes.find(r=>r.id===x.id);return r?`<div class="menurow"><button class="linklike" onclick="openRecipe(${r.id})">${recipeNameMarkup(r,true)}</button><div class="line"><button onclick="menuChange(${r.id},${x.p-1})">−</button><b>${x.p} порц.</b><button onclick="menuChange(${r.id},${x.p+1})">+</button><button aria-label="Удалить" onclick="menuRemove(${r.id})">×</button></div></div>`:''}).join(''):'Пока пусто. Откройте рецепт и добавьте его в меню.'}<div class="line"><button onclick="resetFilters();go('Рецепты')">Добавить блюда</button><button onclick="if(confirm('Очистить меню?')){menu=[];save('menu',menu);render()}">Очистить</button></div></div>${items.length?`<div class="panel"><h3>Общие ингредиенты</h3><ul class="ingredients">${items.map(i=>{let a=available(i);return `<li class="line"><span>${esc(ingredientLabel(i.n))} <small class="muted">${a.type===2?'есть в кладовой':a.type===1?'замена: '+esc(ingredientLabel(a.alt)):'нужно купить'}</small></span><b>${fmt(i.q)} ${esc(i.u)}</b></li>`}).join('')}</ul><p class="muted">Кладовая отмечает наличие, но не учитывает остатки по весу.</p><button class="primary" onclick="menuShop()">Добавить недостающее в покупки</button></div>`:''}`}
function historyPage(){$('#view').innerHTML=`<h2 class="sectiontitle">История приготовления</h2><div class="panel">${history.length?history.map((x,j)=>{let r=recipes.find(r=>r.id===x.id);return r?`<div class="menurow"><button class="linklike" onclick="openRecipe(${r.id})">${recipeNameMarkup(r,true)}</button><div class="line"><small>${esc(new Date(x.date).toLocaleDateString('ru-RU'))} · ${x.p} порц. · ${ratings[x.id]?'★ '+ratings[x.id]+'/5':'без оценки'}</small><button aria-label="Удалить запись" onclick="history.splice(${j},1);save('history',history);render()">×</button></div></div>`:''}).join(''):'Приготовленные блюда появятся здесь после отметки в рецепте.'}</div>`}
const detail11=detail;detail=function(){detail11();if(step>=0)return;let r=current;let e=document.createElement('section');e.className='panel personal';e.innerHTML=`<h3>Моя кухня</h3><div class="line"><button onclick="menuAdd()">＋ В меню (${portions} порц.)</button><button onclick="cooked()">✓ Приготовил</button></div><p class="muted">В меню: ${menu.find(x=>x.id===r.id)?.p||0} порц. · приготовлений: ${history.filter(x=>x.id===r.id).length}</p><div class="stars" aria-label="Личная оценка">${[1,2,3,4,5].map(n=>`<button aria-label="Оценка ${n} из 5" aria-pressed="${ratings[r.id]===n}" onclick="rateRecipe(${n})">${n<=(ratings[r.id]||0)?'★':'☆'}</button>`).join('')}<button onclick="rateRecipe(0)">Сбросить</button></div>`;$('#detail').append(e)};

const render11=render;render=function(){if(tab==='Меню'){menuPage();return}if(tab==='История'){historyPage();return}render11()};
$('#modal').addEventListener('close',()=>{if(tab==='Главная'){const n=$('#home-menu-count');if(n)n.textContent=String(menu.length);updateShoppingBadge(shopping)}else if(['Меню','История'].includes(tab))render()});


const ingredientAliases={"варёный рис":"рис варёный","вода горячая":"вода","вода для бульона":"вода","вода для сиропа":"вода","вода ледяная":"вода","кипяток":"вода","лук шалот":"шалот","лук":"репчатый лук","помидор":"помидоры","куриное бедро":"куриные бёдра","капуста":"капуста белокочанная","салат":"салат листовой","пшеничная яичная лапша":"яичная лапша","кимчхи":"кимчи","гочуджан":"кочуджан","гочуджанг":"кочуджан","gochujang":"кочуджан","gochugaru":"кочугару","гочугару":"кочугару","твенджан":"твендян","doenjang":"твендян","лемонграс":"лемонграсс","лимонная трава":"лемонграсс","lemongrass":"лемонграсс","галангал":"галангал","galangal":"галангал","пак чой":"пак-чой","бок-чой":"пак-чой","bok choy":"пак-чой","fish sauce":"рыбный соус","oyster sauce":"устричный соус","kecap manis":"кечап манис","belacan":"белачан","prahok":"прахок","padaek":"падек","ngapi":"нгапи","tamarind":"тамариндовая паста","daikon":"дайкон","tempeh":"темпе","wakame":"сушёная вакаме"};
Object.assign(ingredientAliases,{"кочукару":"кочугару","кочукарy":"кочугару","перец для кимчи":"кочугару","перец для кимчхи":"кочугару","корейский перец для кимчи":"кочугару","перец кочукару":"кочугару","кочудян":"кочуджан","кочуджян":"кочуджан","кочуджянг":"кочуджан","кочхуджан":"кочуджан","дендян":"твендян","денджянг":"твендян","тендян":"твендян","листья кафрского лайма":"листья макрут-лайма","листья каффир-лайма":"листья макрут-лайма","листья кафир-лайма":"листья макрут-лайма","листья макрута":"листья макрут-лайма","кек ап манис":"кечап манис","кекап манис":"кечап манис","кетджап манис":"кечап манис","кетяп манис":"кечап манис","белакан":"белачан","belachan":"белачан","данмён":"бататная лапша танмён","танмьон":"бататная лапша танмён","фунчоза из батата":"бататная лапша танмён","стеклянная лапша из батата":"бататная лапша танмён"});
const ingredientRetailTerms={"кочугару":["перец","красный перец","корейский красный перец","молотый красный перец","хлопья чили","корейский чили"],"кочуджан":["перцовая паста","перечная паста","острая корейская паста","соевая перцовая паста"],"твендян":["соевая паста","ферментированная соевая паста","тяй"],"кечап манис":["сладкий соевый соус","густой сладкий соевый соус"],"белачан":["креветочная паста"],"креветочная паста":["тераси","капи","мам том","shrimp paste"],"багунг аламанг":["креветочная паста"],"бататная лапша танмён":["фунчоза","крахмальная лапша","стеклянная лапша"],"стеклянная лапша из маша":["фунчоза","крахмальная лапша"],"листья макрут-лайма":["листья лайма","каффир лайм","кафрский лайм"],"ссамджан":["самдян","самджянг","соево-перцовая паста"],"лемонграсс":["лимонное сорго","цимбопогон"]};
const ingredientLabels={"кочугару":"Корейский красный перец (кочукару)","кочуджан":"Корейская перцовая паста (кочудян)","твендян":"Корейская соевая паста (дендян)","кечап манис":"Индонезийский сладкий соевый соус (кечап манис)","листья макрут-лайма":"Листья кафрского лайма (макрут)","бататная лапша танмён":"Стеклянная лапша из батата (танмён)","белачан":"Малайзийская креветочная паста (белачан)"};
Object.assign(ingredientLabels,{"падек":"Лаосская ферментированная рыбная приправа (падек)","прахок":"Камбоджийская ферментированная рыбная паста (прахок)","нгапи":"Бирманская ферментированная паста (нгапи)","багунг аламанг":"Филиппинская креветочная паста (багунг аламанг)","нам прик пао":"Тайская жареная паста чили (нам прик пао)","ныок чам":"Вьетнамский кисло-сладкий рыбный соус (ныок чам)","крёынг жёлтый":"Камбоджийская жёлтая пряная паста (крёынг)","до чуа":"Маринованные морковь и редька (до чуа)","кая":"Кокосово-яичный крем (кая)","лонтонг готовый":"Готовый прессованный рис (лонтонг)","келуак пищевой обработанный":"Обработанные пищевые семена келуака","галангал":"Корень галангала","лемонграсс":"Лимонное сорго (лемонграсс)","дайкон":"Белая редька (дайкон)","пак-чой":"Китайская листовая капуста (пак-чой)","китайская брокколи":"Китайская брокколи (гайлан)","водяной шпинат":"Водяной шпинат (кангконг)","вьетнамская мята":"Вьетнамская мята (рау рам)","горькая дыня":"Горькая дыня (момордика)","таро":"Клубни таро (колоказия)","батат":"Сладкий картофель (батат)","чайот":"Мексиканский огурец (чайот)","бамия":"Бамия (окра)","темпе":"Ферментированные соевые бобы (темпе)","сушёная вакаме":"Сушёные водоросли вакаме (миок)","бататная лапша нэнмён":"Крахмальная лапша для холодного супа (нэнмён)","гречневая лапша нэнмён":"Гречневая лапша для холодного супа (нэнмён)","рисовые клецки тток":"Рисовые клёцки (тток)","рисовые клецки чорэнъи":"Фигурные рисовые клёцки (чорэнъи)","рыбные лепёшки омок":"Рыбные лепёшки (омок)","маш":"Бобы мунг (маш)","маш очищенный":"Очищенные бобы мунг (маш)","крахмал маша":"Крахмал бобов мунг (маш)","ферментированные чайные листья":"Ферментированные чайные листья (лапхет)","сушёные цветки анчана пищевые":"Пищевые сушёные цветки клитории (анчан)","сушёный зизифус":"Сушёные китайские финики (зизифус)","белый древесный гриб":"Белый древесный гриб (тремелла)","шиитаке":"Грибы шиитаке","зира":"Кумин (зира)","аннато":"Семена аннато (ачоте)","сок каламанси":"Сок цитруса каламанси","самбал":"Острая паста чили (самбал)","паста массаман":"Паста для тайского карри массаман","панэнг карри-паста":"Паста для тайского карри панэнг","кимчи":"Корейские ферментированные овощи (кимчи)","хойсин":"Китайский густой сладковатый соус (хойсин)","ссамджан":"Корейская соево-перцовая паста (ссамджан)","листья периллы":"Листья периллы (ккэннип)","молотые семена периллы":"Молотые семена периллы (тыльккэ-кару)"});
Object.assign(ingredientLabels,{"светлый соевый соус":"Светлый соевый соус (шэнчоу)","тёмный соевый соус":"Тёмный соевый соус (лаочоу)","соевый соус для супа":"Корейский соевый соус для супов (кук-канджан)"});
function ingredientLabel(n){let k=ingredientKey(n),label=ingredientLabels[k]||k;return label.charAt(0).toUpperCase()+label.slice(1)}
function normalizeText(s){return String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[‐‑–—]/g,'-').trim().replace(/\s+/g,' ')}
Object.assign(ingredientAliases,{"поваренная соль":"соль","вода питьевая":"вода","рафинированное растительное масло":"растительное масло рафинированное","нейтральное растительное масло":"растительное масло рафинированное","светлый соевый соус 生抽":"светлый соевый соус","тёмный соевый соус 老抽":"тёмный соевый соус","шаосинское рисовое вино":"шаосинское вино","хуацзяо":"сычуаньский перец","звёздчатый анис":"бадьян","анис звёздчатый":"бадьян","адзуки":"фасоль адзуки сухая","тонкая сухая крахмальная лапша из маша":"стеклянная лапша из маша"});
Object.assign(ingredientAliases,{"соевый соус светлый":"светлый соевый соус","соевый соус тёмный":"тёмный соевый соус","соевый соус темный":"тёмный соевый соус","шэнчоу":"светлый соевый соус","лаочоу":"тёмный соевый соус","生抽":"светлый соевый соус","老抽":"тёмный соевый соус","light soy sauce":"светлый соевый соус","dark soy sauce":"тёмный соевый соус","кук-канджан":"соевый соус для супа","국간장":"соевый соус для супа"});
Object.assign(ingredientAliases,{"соус хойсин":"хойсин","хой син":"хойсин","доу бань цзян":"паста доубаньцзян","doubanjiang":"паста доубаньцзян","доубаньцзян":"паста доубаньцзян","豆瓣酱":"паста доубаньцзян","郫县豆瓣":"острая паста писянь доубаньцзян","тяньмяньцзян":"сладкая мучная паста тяньмяньцзян","хуандоуцзян":"жёлтая соевая паста хуандоуцзян","доучи":"ферментированные чёрные соевые бобы","豆豉":"ферментированные чёрные соевые бобы","фучжу":"сушёная соевая спаржа","фучжу сушёная":"сушёная соевая спаржа","муэр":"чёрный древесный гриб","белый древесный гриб":"белый древесный гриб","чжэньцзянский уксус":"чёрный рисовый уксус","чинкянг":"чёрный рисовый уксус","чжимацзян":"кунжутная паста","звёздчатый анис":"бадьян","цаого":"чёрный кардамон цаого","усянфэнь":"смесь пяти специй","чэньпи":"сушёная мандариновая кожура","чжацай":"маринованные стебли горчицы чжацай","яцай":"ферментированная зелень яцай","плотный тофу":"тофу плотный","фунчоза из маша":"стеклянная лапша из маша","стрелки чеснока":"чесночные стрелки"});
Object.assign(ingredientAliases,{"древесные грибы сушёные":"чёрный древесный гриб","сушёные древесные грибы":"чёрный древесный гриб","ферментированная горчица яцай":"ферментированная зелень яцай","яйцо":"яйца","семена кунжута":"кунжут","джусай":"чесночный лук","свежие шиитаке":"шиитаке","свежий имбирь":"имбирь","горькая тыква момордика":"горькая дыня","момордика":"горькая дыня","свежая мята":"мята","кокосовая вода без сахара":"кокосовая вода","баклажан":"баклажаны","зелёная стручковая фасоль":"стручковая фасоль"});
Object.assign(ingredientAliases,{"удон":"лапша удон","абураагэ":"тофу жареные кармашки абураагэ","якисоба":"лапша якисоба","кулинарное саке":"саке кулинарное","вакаме":"сушёная вакаме","стружка бонито":"стружка тунца кацуобуси","тайваньское рисовое вино":"тайваньское несолёное рисовое вино","соус унаги":"японский соус унаги","шарики тапиоки":"жемчужины тапиоки"});
const ingredientCanonicalIndex=new Map();
for(const n of [...allIng,...Object.keys(descriptions),...Object.keys(ingredientLabels),...Object.values(ingredientAliases),...chinesePantry.map(p=>p.n)]){const k=normalizeText(n),v=String(n).trim().toLowerCase(),old=ingredientCanonicalIndex.get(k);if(!old||v.includes('ё')&&!old.includes('ё'))ingredientCanonicalIndex.set(k,v)}
const ingredientAliasIndex=new Map(Object.entries(ingredientAliases).map(([a,k])=>[normalizeText(a),normalizeText(k)]));
function ingredientKey(n){let k=normalizeText(n),seen=new Set();while(ingredientAliasIndex.has(k)&&!seen.has(k)){seen.add(k);const next=ingredientAliasIndex.get(k);if(next===k)break;k=next}return ingredientCanonicalIndex.get(k)||k}
function ingredientUnit(u){return /^(шт\.?|штук[аи]?)$/i.test(String(u).trim())?'шт.':String(u).trim()}
function ingredientDescription(n){return descriptions[ingredientKey(n)]||descriptions[n]||''}
function ingredientSub(n){return subs[ingredientKey(n)]||subs[n]||''}
const ingredientSearchCache=new Map(),recipeSearchCache=new Map();
function ingredientSearch(n){if(ingredientSearchCache.has(n))return ingredientSearchCache.get(n);let k=ingredientKey(n),p=chinesePantry.find(x=>ingredientKey(x.n)===k);let value=normalizeText([n,k,ingredientLabel(k),p?.zh,p?.search,...(ingredientRetailTerms[k]||[]),...Object.keys(ingredientAliases).filter(a=>ingredientKey(ingredientAliases[a])===k)].join(' '));ingredientSearchCache.set(n,value);return value}
// 0.32: search by names, actual products, cooking technique and time.
function searchWords(s){return normalizeText(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ')}
const searchForms=[[/^(курица|курицы|курицей|курицу|куриный|куриное)$/,'куриц'],[/^(свинина|свинины|свининой|свинину)$/,'свинин'],[/^(говядина|говядины|говядиной|говядину)$/,'говядин'],[/^(креветки|креветок|креветками|креветка)$/,'кревет'],[/^(лапша|лапши|лапшой|лапшу)$/,'лапш'],[/^(рис|риса|рисом)$/,'рис'],[/^(грибы|грибов|грибами|гриб)$/,'гриб'],[/^(кисло|кислый|кислым)$/,'кисл'],[/^(сладкий|сладкая|сладкое|сладким)$/,'сладк']];
function searchToken(t){for(const [re,v] of searchForms)if(re.test(t))return v;return t}
let lastSearch=null;
function recipeQuery(term){
 if(lastSearch?.raw===term)return lastSearch;
 let text=normalizeText(term),max=Infinity;
 text=text.replace(/(?:^|\s)до\s+(\d{1,4})\s*(минут(?:ы|у)?|мин\.?|час(?:а|ов)?|ч\.?)(?=\s|$|[,;!?])/g,(_,n,u)=>{max=Math.min(max,Number(n)*(/^(час|ч)/.test(u)?60:1));return ' '});
 const words=searchWords(text).split(' ').filter(t=>t&&!['с','со','из','в','во','на','и'].includes(t));
 return lastSearch={raw:term,max,phrase:words.join(' '),tokens:words.map(searchToken)};
}
function recipeSearchIndex(r){
 let cached=recipeSearchCache.get(r.id);if(cached)return cached;
 const title=searchWords([recipeLabel(r),r.n,...Object.values(recipeNameParts(r))].join(' ')),steps=normalizeText(r.steps.join(' ')),technique=[];
 const primary=recipeTechnique(r);
 if(primary==='steam'||/готовьте на пару|варите на пару|паровар/.test(steps))technique.push('на пару паровой паровые');
 if(primary==='deep')technique.push('фритюр во фритюре');
 if(primary==='stew')technique.push('тушение тушеный тушеная тушеное');
 if(primary==='fry'||/обжарьте|жарьте/.test(steps))technique.push('жарка жареный жареная жареное');
 if(/вок/.test(steps))technique.push('вок');
 if(/запекайте|запеките|в духовке/.test(steps))technique.push('духовка духовке запекание запеченный');
 const index={title,text:searchWords([title,r.c,...recipeRegions(r),recipeType(r),...r.ing.map(i=>ingredientSearch(i.n)),...technique].join(' '))};
 recipeSearchCache.set(r.id,index);return index;
}
function matchesRecipe(r,term){const p=recipeQuery(term);return r.m<=p.max&&(!p.tokens.length||p.tokens.every(t=>recipeSearchIndex(r).text.includes(t)))}
function recipeSearchRank(r,term){const p=recipeQuery(term),title=recipeSearchIndex(r).title;if(!p.tokens.length)return 0;return (p.phrase&&title.includes(p.phrase)?100:0)+p.tokens.filter(t=>title.includes(t)).length*5;}
function normalizeUserIngredients(){fav=[...new Set((Array.isArray(fav)?fav:[]).filter(Number.isInteger))];pantry=[...new Set((Array.isArray(pantry)?pantry:[]).filter(x=>typeof x==='string'&&x.trim()).map(ingredientKey))];let merged=new Map();for(let i of (Array.isArray(shopping)?shopping:[])){if(!i||typeof i.n!=='string'||typeof i.u!=='string'||!Number.isFinite(i.q)||i.q<0)continue;let n=ingredientKey(i.n),u=ingredientUnit(i.u),k=JSON.stringify([n,u,!!i.done]);let parts=validRecipeParts(i,n,u);if(merged.has(k)){let x=merged.get(k);x.q+=i.q;for(const [key,q] of Object.entries(parts))x.recipeParts[key]=(x.recipeParts[key]||0)+q}else merged.set(k,{...i,n,u,done:!!i.done,recipeParts:parts})}shopping=[...merged.values()];save('pantry',pantry);save('shopping',shopping)}
for(const [a,k] of Object.entries(ingredientAliases)){if(descriptions[a]&&!descriptions[ingredientKey(k)])descriptions[ingredientKey(k)]=descriptions[a];if(subs[a]&&!subs[ingredientKey(k)])subs[ingredientKey(k)]=subs[a];if(equivalents[a]&&!equivalents[ingredientKey(k)])equivalents[ingredientKey(k)]=equivalents[a]}
for(const data of [descriptions,subs,equivalents,ingredientLabels,ingredientRetailTerms])for(const [n,v] of Object.entries(data)){const k=ingredientKey(n);if(!(k in data))data[k]=v}
allIng.splice(0,allIng.length,...[...new Set(allIng.map(ingredientKey))].sort((a,b)=>a.localeCompare(b,'ru')));normalizeUserIngredients();


const recipeLabels={"1":"Жареная рисовая лапша (Пад тай)","2":"Мясо со священным базиликом (Пад кра пао)","3":"Остро-кислый суп с креветками (Том ям кунг)","4":"Кокосовый суп с яичной лапшой и курицей (Кхао сой гай)","5":"Салат из зелёной папайи (Сом там тай)","6":"Кокосовый суп с курицей и галангалом (Том кха гай)","7":"Клейкий рис с манго","8":"Рисовая лапша с жареной свининой (Бун ча)","9":"Свежие рисовые рулетики (Гой куон)","10":"Свинина в карамельном соусе (Тхит кхо)","11":"Хрустящие рисовые блины (Бань сео)","12":"Индонезийский жареный рис (Наси горенг)","13":"Говядина в пряном кокосовом соусе (Ренданг из говядины)","14":"Овощной салат с арахисовым соусом (Гадо-гадо)","15":"Куриные шашлычки (Сате аям)","16":"Кокосовый рис с добавками (Наси лемак)","17":"Жареная широкая рисовая лапша (Чар квей теоу)","18":"Курица в соево-уксусном соусе (Адобо из курицы)","19":"Кислый суп со свининой (Синиганг со свининой)","20":"Куриный суп с имбирём (Тинола)","21":"Курица с рисом по-хайнаньски","22":"Салат из рубленой курицы (Ларб гай)","23":"Клейкий рис на пару (Кхао ниао)","24":"Рыба на пару с кокосовой пастой (Амок трей)","25":"Рыбный суп с рисовой лапшой (Мохинга)","26":"Жареная широкая рисовая лапша с соевым соусом (Пад си ю)","27":"Тайский жареный омлет (Кай джиао)","28":"Кислый рыбный суп (Кань чуа ка)","29":"Дроблёный рис со свиной отбивной (Ком там сыон ныонг)","30":"Жареные ферментированные соевые бобы (Темпе орек)","31":"Картофельные котлеты (Перке́дель кентанг)","32":"Кокосово-яичный крем (Кая)","33":"Тушёные бобы маш (Гинисанг мунгго)","34":"Баклажановый омлет (Тортанг талонг)","35":"Тосты с кокосово-яичным кремом (Кая тост)","36":"Томатная приправа (Джеу мак лен)","37":"Жареный рис по-камбоджийски (Бай ча)","38":"Рис с овощами и добавками (Пибимпап, 비빔밥)","39":"Маринованная жареная говядина (Пулькоги, 불고기)","40":"Суп с кимчи (Кимчхи-ччигэ, 김치찌개)","41":"Рисовые клёцки в остром соусе (Ттокпокки, 떡볶이)","42":"Жареная стеклянная лапша с овощами (Чапчхэ, 잡채)","43":"Хрустящая курица в глазури (Такканчжон, 닭강정)","44":"Жареные блины с кимчи (Кимчхи-чон, 김치전)","45":"Суп с ферментированной соевой пастой (Твенджан-ччигэ, 된장찌개)","46":"Холодная гречневая лапша в бульоне (Пхеньянский нэнмён, 평양랭면)","47":"Рис с курицей в горячем бульоне (Пхеньянский онбан, 평양온반)","48":"Лепёшки из маша (Ноктуджиджим, 록두지짐)","49":"Холодная крахмальная лапша без сырой рыбы (Хамхынский нэнмён без сырой рыбы, 함흥랭면)","50":"Суп с фигурными рисовыми клёцками (Чорэнъи-ттоккук, 조랭이떡국)","51":"Говядина и овощи в общем горячем бульоне (Обок-чэнбан, 어복쟁반)","52":"Зелёное карри с курицей (Гэнг кьяо ван гай)","53":"Салат из стеклянной лапши (Ям вун сен)","54":"Салат с жареной свининой (Нам ток му)","55":"Жареная говядина кубиками (Бо лук лак)","56":"Тушёная курица с имбирём (Га кхо гынг)","57":"Рыба в карамельном соусе (Ка кхо то)","58":"Жареная курица с куркумой (Аям горенг куньит)","59":"Овощи в кокосовом молоке (Саюр лодех)","60":"Креветки с ферментированной креветочной пастой и чили (Самбал уданг белачан)","61":"Говядина с луком в соевом соусе (Бистек тагалог)","62":"Жареная рисовая вермишель (Пансит бихон)","63":"Суп со свиными рёбрами (Бак кут те)","64":"Острая паста из чили (Джеу бонг)","65":"Жареная говядина с перечным соусом (Лок лак)","66":"Салат из ферментированных чайных листьев (Лапхет тхоук)","67":"Острый суп с мягким тофу (Сундубу-ччигэ, 순두부찌개)","68":"Острый салат из огурцов (Ои мучим, 오이무침)","69":"Жареная курица с овощами в остром соусе (Таккальби, 닭갈비)","70":"Пхеньянский суп с пельменями (Пхеньянский мандугук, 만두국)","71":"Жареная паста чили (Нам прик пао)","72":"Карри панэнг с говядиной (Гэнг панэнг ныа)","73":"Жареный рис с креветками (Кхао пад кунг)","74":"Кисло-сладкий рыбный соус (Ныок чам)","75":"Тофу в томатном соусе (Дау ху сот ка чуа)","76":"Куриный салат (Гой га)","77":"Паста из чили и соли (Самбал оелек)","78":"Острая томатная приправа (Самбал томат)","79":"Жареная лапша (Ми горенг)","80":"Острый соус с креветочной пастой (Самбал билачан)","81":"Курица в остром томатном соусе (Аям масак мерах)","82":"Пряный уксус с чили и чесноком (Сука с чили и чесноком)","83":"Рисовая каша с курицей (Аррос кальдо)","84":"Сингапурский имбирно-луковый соус","85":"Острый соус из перца (Джеу мак пхет)","86":"Жёлтая пряная паста (Крёынг жёлтый)","87":"Соус из ферментированной рыбной пасты (Нгапи йе)","88":"Соево-перцовая паста для листовых обёрток (Ссамджан, 쌈장)","89":"Кисло-сладкая острая перцовая паста (Чогосочуджан, 초고추장)","90":"Суп с морскими водорослями (Миоккук, 미역국)","91":"Яичный омлет на пару (Керан-ччим, 계란찜)","105":"Красная паста карри (нам прик гэнг пхет)","106":"Рыбный соус с чили и лаймом (Нам пла прик)","107":"Жареный рис с курицей (Кхао пад гай)","108":"Морковь и дайкон (До чуа)","109":"Жареный водяной шпинат с чесноком (Рау муонг сао той)","110":"Острая приправа с креветочной пастой (Самбал тераси)","111":"Арахисовый соус (Бумбу качанг)","112":"Яйца в остром томатном соусе (Телур баладо)","113":"Острый соус для кокосового риса (Самбал для наси лемак)","114":"Свинина и жареный тофу (Токват бабой)","115":"Свинина со стручковой фасолью в пасте карри (Пад прик кинг му)","116":"Карри с говядиной и картофелем (Массаман с говядиной)","117":"Курица на гриле (Кай янг)","118":"Жареный водяной шпинат с чесноком (Пад пак бунг фай дэнг)","119":"Рисовый суп со свининой (Кхао том му)","120":"Салат из крылатых бобов (Ям туа пху)","121":"Домашний говяжий суп (Фо бо)","122":"Рисовые рулетики (Бань куон)","123":"Рисовая вермишель с жареной свининой (Бун тхит ныонг)","124":"Рисовая лапша с курицей по-куангски (Ми куанг с курицей)","125":"Багет с жареной свининой (Бань ми с жареной свининой)","126":"Карамельный крем (Бань флан)","127":"Куриный суп с куркумой (Сото аям)","128":"Рыба в банановых листьях (Пепес икан)","129":"Домашний суп из говядины (Чото Макассар)","130":"Суп с келуаком (Равон)","131":"Овощные оладьи (Бакван сайур)","132":"Рыбное карри (Гулай икан)","133":"Малайзийское куриное карри (Кари аям)","134":"Кокосовая лапша (Ньонья лакса)","135":"Кружевные блины (Роти джала)","136":"Кальмар с чили (Сотонг самбал)","137":"Кокосовый десерт с бататом и таро (Бубур ча ча)","138":"Овощная закуска (Ачар авак)","139":"Говядина в арахисовом соусе (Каре-каре с говядиной)","140":"Жареные рулетики с мясом (Лумпия шанхай)","141":"Тушёные овощи со свининой (Пинакбет)","142":"Свинина с печенью и овощами (Менудо из свинины)","143":"Жареная пшеничная лапша (Пансит кантон)","144":"Домашний десерт из таро (Бинагол)","145":"Краб в остром томатном соусе (Чили-краб)","146":"Жареная лапша с морепродуктами (Хоккиен ми)","147":"Жареный редечный пирог (Чай тау квей)","148":"Суп с домашней лапшой (Бан мянь)","149":"Слоёные жареные лепёшки (Роти прата)","150":"Сладкий суп (Ченг тнг)","151":"Густое рагу (Ор лам)","152":"Рыба на пару (Мок па)","153":"Салат из зелёной папайи (Там мак хунг)","154":"Салат из хрустящего риса (Нам кхао)","155":"Куриный суп с рисовой лапшой (Кхао пиак сен)","156":"Лапша с кокосовым карри (Кхао пун нам катхи)","157":"Свинина с рисом (Бай сач чрук)","158":"Кислый рыбный суп (Самлор мачу юон)","159":"Густой овощной суп (Самлор корко)","160":"Свиной суп с рисовой лапшой (Куй тиев)","161":"Баклажаны со свининой (Ча троп)","162":"Рис с бананом в листьях (Нум анк сом чек)","163":"Куриная лапша с кокосовым молоком (Он но кхао свэ)","164":"Рисовая лапша с курицей (Шан кхао свэ)","165":"Бирманское карри со свининой","166":"Тофу из нутовой муки по-шански (Шанский тофу из нутовой муки)","167":"Имбирный салат (Гьин тхоук)","168":"Кокосовый десерт с рисовыми полосками (Мон лет саун)","169":"Кимчи из пекинской капусты (배추김치)","170":"Кимчхи из редьки (Кактуги, 깍두기)","171":"Суп из говяжьих костей (Соллонтхан, 설렁탕)","172":"Куриный суп с женьшенем (Самгетхан, 삼계탕)","173":"Суп со свиными костями (Камджатан, 감자탕)","174":"Тушёные говяжьи рёбра (Кальбиччим, 갈비찜)","175":"Свинина с рисом в бульоне (Тэджи-кукпап, 돼지국밥)","176":"Блин с зелёным луком (Пхаджон, 파전)","177":"Сушёный кальмар в соусе (Чжинмичхэ-поккым, 진미채볶음)","178":"Салат из соевых ростков (Кхоннамуль-мучим, 콩나물무침)","179":"Тушёный тофу (Тубу-чорим, 두부조림)","180":"Сладкие жареные лепёшки (Хотток, 호떡)","181":"Сладкий рисовый напиток (Сикхе, 식혜)","182":"Желе из маша (Пхеньянский нокту-мук)","183":"Северный вариант с тыквой (Хобак-кимчхи)","184":"Картофельные клёцки в бульоне (Камджа-сонджи)","185":"Летние пельмени (Кэсонский пхёнсу)","186":"Сладкие жареные рисовые изделия (Кэсонский чуапква)","187":"Водяное кимчхи из редьки (Тонъчхими, 동치미)","188":"Картофельные оладьи (Пукханский картофельный чон)","189":"Креветки с жареной пастой чили (Пад прик пао кунг)","190":"Сухое карри со свининой (Куа клинг му)","191":"Острый суп с говядиной (Бун бо Хюэ)","192":"Жареные рисовые рулетики (Ча зо)","193":"Тофу и лапша с арахисовым соусом (Кетопрак)","194":"Рыбные шашлычки (Сате лилит икан)","195":"Кислая рыбная лапша (Ассам лакса)","196":"Рис с травами (Наси керабу)","197":"Домашняя версия (Сисиг из свиной грудинки)","198":"Сладкий клейкий рис (Бико)","199":"Рисовая лапша в арахисовом соусе (Сатай би хун)","200":"Суп с рыбными шариками и лапшой","201":"Десерт с ледяной стружкой (Айс качанг)","202":"Сладковатая жареная говядина (Син саван)","203":"Салат из капусты с мясом (Суа пхакад)","204":"Свинина с яйцами в карамели (Том кхем)","205":"Рисовая лапша с рыбной подливой (Нум бань чок)","206":"Краб с кампотским перцем (Ча кдам мерич)","207":"Жареные бананы (Чек чхтынг)","208":"Рыбное карри с томатами (Нга хин)","209":"Бирманский салат (Атхоук из лапши)","210":"Бирманские самосы (Самуса)","211":"Кокосовое желе (Кьяук чо)","212":"Говядина в соевом соусе (Чанчжорим, 장조림)","213":"Пельмени на пару со свининой и тофу (Манду-чжим, 만두찜)"};
function recipeLabel(r){return recipeLabels[r.id]||r.n}
function recipeNameParts(r){
 const full=String(recipeLabel(r)||'').trim(), raw=String(r.n||'').trim();
 const foreign=/[\u3400-\u9fff\uac00-\ud7af\u0f00-\u0fff]/;
 const cap=x=>x?x[0].toUpperCase()+x.slice(1):'';
 const clean=x=>x.replace(/\s*\([^)]*\)/g,'').trim();
 const notes=/^(?:домашн|безопасн|северн|южн|тайваньск|ганьсуск|юньнаньск|цзяннаньск|чунцинск|цинхайск|нинсяск|хэнаньск|миньнаньск|уханьск|супов|шанхайск|северо-западн|сладкое яичное|креветочные димсамы|рисовые шарики)/i;
 const script=[], qualifiers=[], native=[];
 function readGroup(g){for(const x of g.split(/,\s*/)){const t=x.trim();if(!t)continue;if(foreign.test(t))script.push(t);else if(notes.test(t))qualifiers.push(t);else native.push(t)}}
 const dash=full.indexOf(' — ');
 if(dash>=0){const left=full.slice(0,dash),right=full.slice(dash+3);for(const m of left.matchAll(/\(([^()]*)\)/g))readGroup(m[1]);return {main:cap(clean(left)),ru:right,script:[...new Set(script)].join(' · ')}}
 const base=clean(full);for(const m of full.matchAll(/\(([^()]*)\)/g))readGroup(m[1]);
 if(recipeLabels[r.id]){
   const candidate=native[0]||(!foreign.test(raw)&&raw!==base&&raw!==full&&!raw.includes('(')?raw:'');
   if(candidate&&candidate.toLowerCase()!==base.toLowerCase())return {main:cap(candidate),ru:base+(qualifiers.length?' · '+qualifiers.join(', '):''),script:[...new Set(script)].join(' · ')};
 }
 if(native.length&&script.length&&r.c==='Китай')return {main:cap(native[0]),ru:base+(qualifiers.length?' · '+qualifiers.join(', '):''),script:[...new Set(script)].join(' · ')};
 if(script.length){
   // A national name already embedded in the base is retained where explicitly known.
   const known=recipeNationalTitles[r.id];
   if(known)return {main:known,ru:base+(qualifiers.length?' · '+qualifiers.join(', '):''),script:[...new Set(script)].join(' · ')};
   return {main:script[0],ru:base+(qualifiers.length?' · '+qualifiers.join(', '):''),script:script.slice(1).join(' · ')};
 }
 if(recipeNationalTitles[r.id]&&recipeNationalTitles[r.id]!==base)return {main:recipeNationalTitles[r.id],ru:base,script:''};
 return {main:base||full,ru:native.length?native.join(', '):'',script:''};
}
const recipeNationalTitles={7:'Кхао ниао мамуанг',21:'Хайнаньский куриный рис',1003:'Юйсян жоусы',1004:'Чар сиу',1005:'Даньданьмянь',1007:'Шуйчжуюй',1009:'Байцецзи',1015:'Саньбучжань',1016:'Бэйцзин каоъя',1018:'Ланьчжоу нюжоумянь',1019:'Сяолунбао',1020:'Хар гау',1022:'Хуншаожоу',1025:'Танъюань',1040:'Саньбэйцзи',1051:'Юйсян цецзы',1062:'Суаньлафэнь',1066:'Сиу юк',1067:'Сиу май',1068:'Баоцзайфань',1069:'Ганьчао нюхэ',1093:'Бянбян-мянь',1099:'Янъюйба',1101:'Гуйлинь мифэнь',1102:'Цинбулян',1112:'Маодоуфу',1123:'Мао эрдо',1126:'Гокуй',1127:'Хуацзюань',1130:'Суаньтанъюй',1136:'Жушань',1137:'Сывава',1141:'Чар сиу бао',1146:'Усянцзюань',1147:'Янчжоу чаофань',1164:'Чунцин сяомянь',1165:'Доухуа',1170:'Чаедань',1173:'Юсюань',1180:'Латяоцзы',1189:'Сыхи каофу',1191:'Лосыфэнь',1196:'Аймиго',1205:'Гадатан',1210:'Саньцзы',1211:'Цзяньбин гоцзы',1212:'Гоубули баоцзы',1215:'Гэчжа',1219:'Юсян',1222:'Цампа',1225:'Баолофэнь',1230:'Суаньла тудоусы',1231:'Маишаншу',1236:'Мусюйжоу',1249:'Хэйчжима ху',1250:'Ютяо'};
function recipeNameMarkup(r,compact=false){const n=recipeNameParts(r);return '<span class="dish-name-main">'+esc(n.main)+'</span>'+(n.ru&&n.ru!==n.main?'<small class="dish-name-ru">'+esc(n.ru)+'</small>':'')+(!compact&&n.script?'<small class="dish-name-native">'+esc(n.script)+'</small>':'')}


recipeLabels[197]='Рубленая жареная свинина (сисиг, домашняя версия)';
recipeLabels[209]='Бирманский салат из лапши (атхоук)';
const techniqueAdvice={
 'fry':['Подготовьте всё до нагрева сковороды. Жарьте небольшими порциями, не перегружая посуду.','Переполненная сковорода остывает: продукты выделяют сок и тушатся вместо жарки.'],
 'deep':['Обсушите поверхность продуктов, контролируйте температуру масла термометром и жарьте небольшими порциями.','Не кладите влажные продукты в горячее масло. Не переполняйте посуду и не накрывайте горячую корочку.'],
 'soup':['Соблюдайте указанную последовательность закладки. Пробуйте бульон перед окончательной заправкой.','Не добавляйте всю соль заранее: при уваривании концентрация увеличивается.'],
 'steam':['Дождитесь устойчивого образования пара, оставьте промежутки между порциями.','Не открывайте крышку без необходимости: это снижает температуру и увеличивает время приготовления.'],
 'salad':['Подготовьте и обсушите продукты; смешивайте с заправкой ближе к подаче, если рецепт не предусматривает выдержку.','Избыток воды на овощах разбавляет заправку. Добавляйте солёные компоненты постепенно.'],
 'sauce':['Отмерьте компоненты заранее. Пробуйте вкус после смешивания, а густоту оценивайте с учётом остывания.','Не компенсируйте недостаток вкуса сразу большим количеством соли или сахара.'],
 'dough':['Взвешивайте муку и жидкость; учитывайте указанную выдержку теста.','Не добавляйте много муки только ради удобства раскатывания: текстура может стать плотной.'],
 'stew':['Нарезайте продукты примерно одинаковыми кусками; поддерживайте умеренное кипение, если рецепт не требует другого.','Не ориентируйтесь только на минуты: размер кусков и посуда влияют на готовность.'],
 'general':['Прочитайте рецепт целиком и отмерьте продукты до начала приготовления.','Не меняйте одновременно несколько ингредиентов: будет трудно понять причину изменения вкуса.']
};
function recipeTechnique(r){let s=normalizeText(r.steps.join(' '));if(r.t==='Салат')return 'salad';if(r.t==='Соусы'||r.t==='Соусы и заготовки')return 'sauce';if(/фритюр|при 1[5678][05]\s*°c/.test(s))return 'deep';if(/на пару/.test(s)&&!/подайте.*на пару/.test(s))return 'steam';if(r.t==='Суп')return 'soup';if(/замесите|раскатайте тесто/.test(s))return 'dough';if(/тушите|томите/.test(s))return 'stew';if(/обжарьте|жарьте/.test(s))return 'fry';return 'general'}
function preparationNotes(r){let result=[];for(const s of r.steps){for(const sentence of s.split(/(?<=[.!?])\s+/)){if(/замоч|марину|выдерж|оставьте.*(?:минут|час)|охладите.*застыв|уберите.*застыв|дайте.*застыв|ферментац|вкус будет развиваться/i.test(sentence))result.push(sentence.trim())}}return [...new Set(result)]}
function groupIngredient(i,r){if(typeof i.group==='string'&&i.group.trim())return i.group;let n=ingredientKey(i.n);if(/^(?:вода|соль|сахар|масло|сок лайма|рыбный соус|соевый соус|уксус|чеснок|имбирь|чили|кунжутное масло|пальмовый сахар|коричневый сахар)$/.test(n)||/соус|паста|перец|карри|кочугару|куркума|кориандр|зира|сироп|белачан|прахок|падек|нгапи/.test(n))return 'Приправы и жидкости';return 'Основные продукты'}
function prepChecklist(r){return r.ing.map((i,j)=>`<p><label class="ingredient-check"><input type="checkbox" ${prepared.has(j)?'checked':''} onchange="checkIngredient(${j},this.checked)">${esc(ingredientLabel(i.n))} — ${fmt(i.q*portions/(r.baseP||2))} ${esc(i.u)}${i.group?' · '+esc(i.group):''}</label></p>`).join('')}
function recipeIntro(r){let title=recipeLabel(r).split(' (')[0];return title+'. '+(r.r&&r.r!=='Общенациональный'&&r.r!=='Общекорейское'?r.c+' · '+r.r:r.c)+'. Домашняя рецептура на '+portions+' порц.'}
const detail12=detail;detail=function(){detail12();if(step>=0)return;let r=current,p=$('#detail'),ul=p.querySelector('.ingredients');if(!ul)return;
let heading=p.querySelector('h1');let intro=document.createElement('section');intro.className='recipe-overview';let prep=preparationNotes(r);intro.innerHTML=((prep.length||r.timeNote)?'<details class="prep-notes"><summary>Подготовка и выдержка — проверьте заранее</summary>'+(prep.length?'<ul>'+prep.map(s=>'<li>'+esc(scaledStep(s))+'</li>').join('')+'</ul>':'')+'<p class="muted">Время ориентировочное. Прочитайте все шаги перед началом.</p></details>':'')+(r.intro?'<details class="recipe-about"><summary>О блюде</summary><p class="recipe-intro">'+esc(r.intro)+'</p></details>':'');
let start=p.querySelector('.recipe-start');if(intro.childElementCount)ul.previousElementSibling.before(intro);if(start)ul.previousElementSibling.before(start);let disclaimer=p.querySelector('.recipe-disclaimer'),scaling=p.querySelector('.recipe-scaling-note'),allergens=p.querySelector('.recipe-allergens');let info=document.createElement('details');info.className='panel recipe-extra recipe-info';let label=document.createElement('summary');label.textContent='О рецептуре и безопасности';info.append(label);for(const node of [disclaimer,scaling,allergens])if(node)info.append(node);p.append(info);
let rows=[...ul.children];let groups=new Map();for(let j=0;j<r.ing.length;j++){let g=groupIngredient(r.ing[j],r);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(rows[j])}
ul.replaceChildren();for(const [g,items] of groups){let h=document.createElement('li');h.className='ingredient-group-title';h.textContent=g;ul.append(h,...items)}
let a=techniqueAdvice[recipeTechnique(r)],advice=document.createElement('details');advice.className='recipe-advice recipe-extra';advice.innerHTML=`<summary>Советы повара</summary><p>${esc(a[0])}</p><h3>Типичная ошибка</h3><p>${esc(a[1])}</p><small class="muted">Общие рекомендации по способу приготовления.</small>`;let ol=p.querySelector('ol');if(ol)ol.after(advice);else p.append(advice);
};


let cookingSession=load('cooking-session',null), kitchenTimers=load('kitchen-timers',[]), wakeLock=null, wakeWanted=true, wakeStatus='', wakePending=false, kitchenAudio=null;
if(!Array.isArray(kitchenTimers))kitchenTimers=[];
if(cookingSession){const r=recipes.find(r=>r.id===cookingSession?.id);if(!r||!Number.isInteger(cookingSession.step)||cookingSession.step<0||cookingSession.step>=r.steps.length){cookingSession=null;save('cooking-session',null)}else{cookingSession={id:r.id,p:(Number.isInteger(cookingSession.p)&&cookingSession.p>=1&&cookingSession.p<=20?cookingSession.p:(r.baseP||2)),step:cookingSession.step,prepared:[...new Set((Array.isArray(cookingSession.prepared)?cookingSession.prepared:[]).filter(j=>Number.isInteger(j)&&j>=0&&j<r.ing.length))]};save('cooking-session',cookingSession)}}
kitchenTimers=kitchenTimers.filter(t=>t&&typeof t.id==='string'&&typeof t.label==='string'&&Number.isFinite(t.end));
function saveCooking(){if(current&&step>=0){cookingSession={id:current.id,p:portions,step,prepared:[...prepared]};save('cooking-session',cookingSession)}}
function clearCooking(){cookingSession=null;save('cooking-session',null)}
function cookingOpen(){return $('#modal').open&&step>=0}
async function keepScreen(){if(wakePending||wakeLock||!wakeWanted||!cookingOpen()||document.visibilityState!=='visible')return;if(!navigator.wakeLock){wakeStatus='Браузер не поддерживает удержание экрана';showWakeStatus();return}wakePending=true;try{let lock=await navigator.wakeLock.request('screen');if(!wakeWanted||!cookingOpen()||document.visibilityState!=='visible'){await lock.release();return}wakeLock=lock;wakeStatus='Экран остаётся включённым';lock.addEventListener('release',()=>{if(wakeLock===lock){wakeLock=null;wakeStatus='Удержание экрана приостановлено';showWakeStatus()}})}catch{wakeStatus='Не удалось удержать экран — проверьте настройки устройства'}finally{wakePending=false;showWakeStatus()}}
function showWakeStatus(){let e=$('#wake-status');if(e)e.textContent=wakeStatus||'Удержание экрана';let b=$('#wake-toggle');if(b)b.textContent=wakeWanted?'Выключить':'Включить'}
function releaseScreen(){let lock=wakeLock;wakeLock=null;if(lock)lock.release().catch(()=>{});wakeStatus='Удержание экрана приостановлено'}
function toggleWake(){wakeWanted=!wakeWanted;if(wakeWanted)keepScreen();else releaseScreen();showWakeStatus()}
function suggestedTimes(s){let out=[];let re=/(\d+(?:[.,]\d+)?)\s*(?:[–—-]\s*(\d+(?:[.,]\d+)?))?\s*(секунд(?:ы|у)?|сек\.?|минут(?:ы|у)?|мин\.?|час(?:а|ов)?|ч\.?)(?![а-яё])/gi;for(const m of s.matchAll(re)){let low=Number(m[1].replace(',','.')),high=m[2]?Number(m[2].replace(',','.')):low,unit=m[3].toLowerCase(),mul=unit.startsWith('сек')?1:unit.startsWith('м')?60:3600;if(low>0&&high>=low&&high*mul<=86400){let label=m[0];if(!out.some(x=>x.seconds===high*mul))out.push({seconds:high*mul,label})}}return out}
function unlockKitchenAudio(){try{let C=window.AudioContext||window.webkitAudioContext;if(C){if(!kitchenAudio)kitchenAudio=new C();if(kitchenAudio.state==='suspended')kitchenAudio.resume().catch(()=>{})}}catch{}}
function kitchenSignal(){try{if(navigator.vibrate)navigator.vibrate([200,100,200]);if(kitchenAudio?.state==='running'){for(let i=0;i<3;i++){let o=kitchenAudio.createOscillator(),g=kitchenAudio.createGain(),t=kitchenAudio.currentTime+i*.24;o.frequency.value=880;g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(kitchenAudio.destination);o.start(t);o.stop(t+.2)}}}catch{}}
function addKitchenTimer(seconds,label){if(!Number.isFinite(seconds)||seconds<=0||seconds>86400)return;unlockKitchenAudio();kitchenTimers.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),label:String(label).slice(0,120),end:Date.now()+seconds*1000,notified:false});save('kitchen-timers',kitchenTimers);renderKitchenTimers()}
function customKitchenTimer(){let n=Number($('#kitchen-minutes').value);if(!Number.isFinite(n)||n<1||n>1440){alert('Введите от 1 до 1440 минут.');return}addKitchenTimer(n*60,$('#kitchen-label').value.trim()||recipeLabel(current).split(' (')[0]+' · шаг '+(step+1))}
function deleteKitchenTimer(id){kitchenTimers=kitchenTimers.filter(t=>t.id!==id);save('kitchen-timers',kitchenTimers);renderKitchenTimers()}
function kitchenClock(t){let n=Math.max(0,Math.ceil((t.end-Date.now())/1000));if(!n)return 'Время вышло!';let h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?String(h)+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function renderKitchenTimers(){let e=$('#kitchen-timers');if(!e)return;e.replaceChildren();if(!kitchenTimers.length){e.textContent='Нет запущенных таймеров';return}for(let t of kitchenTimers){let row=document.createElement('div');row.className='kitchen-timer-row';let info=document.createElement('div'),label=document.createElement('small'),clock=document.createElement('strong'),b=document.createElement('button');label.textContent=t.label;clock.textContent=kitchenClock(t);clock.dataset.timerId=t.id;info.append(label,clock);b.textContent='×';b.setAttribute('aria-label','Удалить таймер');b.onclick=()=>deleteKitchenTimer(t.id);row.append(info,b);e.append(row)}}
function tickKitchenTimers(){let changed=false;for(let t of kitchenTimers){let e=[...document.querySelectorAll('[data-timer-id]')].find(x=>x.dataset.timerId===t.id);if(e){e.textContent=kitchenClock(t);e.classList.toggle('timer-finished',t.end<=Date.now())}if(t.end<=Date.now()&&!t.notified){t.notified=true;changed=true;kitchenSignal()}}if(changed)save('kitchen-timers',kitchenTimers)}
function resumeCooking(){unlockKitchenAudio();let s=cookingSession,r=recipes.find(r=>r.id===s?.id);if(!r||!Number.isInteger(s.step)||s.step<0||s.step>=r.steps.length){clearCooking();return}current=r;portions=Number.isInteger(s.p)&&s.p>=1&&s.p<=20?s.p:(r.baseP||2);prepared=new Set(Array.isArray(s.prepared)?s.prepared:[]);step=s.step;if(!$('#modal').open){recipeReturn={tab,y:window.scrollY||0};$('#modal').showModal()}detail();$('#modal').scrollTop=0;keepScreen()}
function beginCooking(){if(cookingSession&&cookingSession.id===current.id){resumeCooking();return}if(cookingSession&&cookingSession.id!==current.id&&!confirm('Заменить незавершённое приготовление другого блюда?'))return;unlockKitchenAudio();step=0;detail();$('#modal').scrollTop=0}
function leaveCooking(){saveCooking();step=-1;$('#modal').close();releaseScreen();renderResumeBanner()}
function cookingBack(){if(step>0){step--;detail();$('#modal').scrollTop=0}else leaveCooking()}
function cookingNext(){if(step+1>=current.steps.length){if(confirm('Завершить приготовление?'))cooked()}else{step++;detail();$('#modal').scrollTop=0}}
function renderResumeBanner(){let old=$('#resume-cooking');if(old)old.remove();if(!cookingSession)return;let r=recipes.find(r=>r.id===cookingSession.id);if(!r)return;let e=document.createElement('section');e.id='resume-cooking';e.className='panel resume-cooking';let p=document.createElement('p');p.textContent='Продолжить: '+recipeLabel(r)+' · шаг '+(cookingSession.step+1)+' из '+r.steps.length;let b=document.createElement('button');b.className='primary';b.textContent='Продолжить готовить';b.onclick=resumeCooking;e.append(p,b);$('#view').prepend(e)}
const render13=render;render=function(){render13();renderResumeBanner()};
const cooked13=cooked;cooked=function(){if(cookingSession?.id===current.id)clearCooking();releaseScreen();cooked13();renderResumeBanner()};
// 0.31: quick quantities beside the instruction; never infer how much a step consumes.
function cookingIngredientReference(r){
 const groups=new Map();
 for(const i of r.ing){const g=groupIngredient(i,r);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(i)}
 return '<details class="cooking-ingredients"><summary>Ингредиенты · '+portions+' порц.</summary><p class="muted">Количество на выбранные порции, не на отдельный шаг. Если продукт используется несколько раз, следуйте инструкции.</p>'+[...groups].map(([g,items])=>'<h4>'+esc(g)+'</h4><ul>'+items.map(i=>'<li><span>'+esc(ingredientLabel(i.n))+'</span><b>'+fmt(i.q*portions/(r.baseP||2))+' '+esc(i.u)+'</b></li>').join('')+'</ul>').join('')+'</details>';
}
const detail13=detail;detail=function(){if(step<0)detail13();let p=$('#detail');if(step<0){releaseScreen();for(const b of p.querySelectorAll('button'))if(b.textContent.trim()==='Начать готовить'){b.removeAttribute('onclick');b.onclick=beginCooking}if(cookingSession?.id===current.id){let b=document.createElement('button');b.className='primary';b.textContent='Продолжить с шага '+(cookingSession.step+1);b.onclick=resumeCooking;p.querySelector('h1').after(b)}return}
saveCooking();let r=current;let times=suggestedTimes(r.steps[step]);p.innerHTML=`<section class="cooking-mode"><div class="cooking-top"><div class="line"><small class="cooking-eyebrow">ГОТОВИМ ВМЕСТЕ</small><button onclick="leaveCooking()">Сохранить и выйти</button></div><h2>${recipeNameMarkup(r)}</h2><div class="cooking-step-number"><strong>Шаг ${step+1}</strong><span>из ${r.steps.length}</span></div><progress max="${r.steps.length}" value="${step+1}" aria-label="Шаг ${step+1} из ${r.steps.length}"></progress></div><div class="cooking-step-card"><p class="cooking-instruction">${esc(scaledStep(r.steps[step]))}</p>${portions!==(r.baseP||2)?`<small class="muted">${esc(portionNote(r))}</small>`:""}</div>${cookingIngredientReference(r)}<section class="panel cooking-timers"><h3>${uiIcon('clock')} Таймеры</h3><div id="suggested-timers" class="line"></div><div class="kitchen-custom"><input id="kitchen-label" placeholder="Название таймера" maxlength="120"><input id="kitchen-minutes" type="number" min="1" max="1440" value="5" aria-label="Минуты"><button onclick="customKitchenTimer()">Старт</button></div><div id="kitchen-timers"></div><p class="muted">Таймеры сохраняются, но звук и вибрация зависят от браузера. При закрытом приложении сигнал не гарантирован.</p></section><details class="panel" ${step===0&&prepared.size<r.ing.length?'open':''}><summary>Подготовка продуктов · <span id="preparedCount">${prepared.size} / ${r.ing.length}</span></summary>${step===0?'<p class="muted">Проверьте нарезку, отмерьте продукты и смешайте заправки по рецепту. Не смешивайте сырые и готовые продукты.</p>':''}${prepChecklist(r)}</details><div class="line"><small id="wake-status"></small><button id="wake-toggle" onclick="toggleWake()">Выключить</button></div><div class="cooking-nav"><button onclick="cookingBack()">← Назад</button><button class="primary" onclick="cookingNext()">${step+1===r.steps.length?'Завершить':'Далее →'}</button></div></section>`;let e=$('#suggested-timers');for(let t of times){let b=document.createElement('button');b.textContent='▶ '+t.label;b.onclick=()=>addKitchenTimer(t.seconds,recipeLabel(r).split(' (')[0]+' · шаг '+(step+1)+' · '+t.label);e.append(b)}if(times.length){let small=document.createElement('small');small.textContent='Для диапазона используется верхняя граница. Проверяйте готовность по рецепту.';e.append(small)}renderKitchenTimers();keepScreen();showWakeStatus()};
$('#modal').addEventListener('close',()=>{if(step>=0){saveCooking();step=-1}releaseScreen();renderResumeBanner();const prev=recipeReturn;recipeReturn=null;if(prev?.tab===tab)window.scrollTo(0,prev.y)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){tickKitchenTimers();keepScreen()}});
setInterval(tickKitchenTimers,500);


const nav15=nav;nav=function(){nav15();for(const b of $('#nav').querySelectorAll('button')){if(b.classList.contains('active'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}};
const uiPages={'Рецепты':['Каталог рецептов','Выберите кухню, блюдо или продукты.'],'Мои продукты':['Моя кладовая','Отметьте продукты дома и найдите подходящие блюда.'],'Избранное':['Избранное','Ваши сохранённые рецепты.'],'Покупки':['Покупки','Соберите всё необходимое для готовки.'],'Справочник':['Справочник продуктов','Названия, особенности и возможные замены.']};

const render15=render;render=function(){render15();let v=$('#view');v.dataset.page=tab;if(tab==='Рецепты'&&cuisineTheme(country)){v.insertAdjacentHTML('afterbegin',cuisineHeading(country))}else if(uiPages[tab]){let h=document.createElement('section');h.className='page-heading';let title=document.createElement('h2'),desc=document.createElement('p');title.textContent=uiPages[tab][0];desc.textContent=uiPages[tab][1];h.append(title,desc);v.prepend(h)}if(tab==='Рецепты'){let s=v.querySelector('.stats');if(s)s.remove()}if(tab==='Мои продукты'){let panel=v.querySelector('#panq')?.closest('.panel');if(panel){let label=document.createElement('p');label.className='pantry-count';label.id='pantry-count';panel.querySelector('#selected').before(label);updatePantryCount()}}};
function updatePantryCount(){let e=$('#pantry-count');if(e)e.textContent='Выбрано продуктов: '+pantry.length}
const chips15=chips;chips=function(){chips15();updatePantryCount();let e=$('#chips');if(e&&!e.children.length)e.textContent='Нет подходящих продуктов. Попробуйте другое название.'};
const list15=list;list=function(){list15();let e=$('#results');if(!e)return;let p=e.querySelector(':scope > p');if(p)p.setAttribute('role','status');for(const tile of e.querySelectorAll('.tile')){let h=tile.querySelector('h2');if(h){let name=h.textContent,idx=name.lastIndexOf(' (');if(idx>0&&name.endsWith(')')){h.textContent=name.slice(0,idx);let alt=document.createElement('span');alt.className='dish-original';alt.textContent=name.slice(idx+2,-1);h.append(alt)}}let favorite=tile.querySelector('button[aria-label="Избранное"]');if(favorite){favorite.setAttribute('aria-pressed',String(favorite.textContent.trim()==='♥'))}}};
const guide15=guide;guide=function(term){guide15(term);for(const item of $('#guide').querySelectorAll('.guideitem')){let category=document.createElement('span');category.className='guide-category';category.textContent=ingredientGroup(item.dataset.ingredient);item.prepend(category)}};


function recipeType(r){return ({'Соус':'Соусы','Закуски':'Закуска'})[r.t]||r.t}
function recipeRegions(r){return Array.isArray(r.regions)&&r.regions.length?r.regions:[r.r]}
function fixedRecipeInfo(r){return portionNote(r)}
const detailChina=detail;detail=function(){detailChina();if(step>=0||!current?.fixedPortions)return;let r=current,p=$('#detail');let intro=p.querySelector('.recipe-intro');if(intro&&r.intro)intro.textContent=r.intro;let note=p.querySelector('.prep-notes');if(note&&r.timeNote){let e=document.createElement('p');e.textContent='Исходная рецептура: '+r.timeNote.replace(/\*\*/g,'');note.prepend(e)}for(const e of p.querySelectorAll('p.muted'))if(e.classList.contains('recipe-scaling-note'))e.textContent=fixedRecipeInfo(r);let section=document.createElement('details');section.className='panel recipe-extra';let title=document.createElement('summary');title.textContent='Исходные количества и источники';let details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Оригинальная разбивка ингредиентов';pre.style.whiteSpace='pre-wrap';pre.textContent=r.originalIngredients;details.append(summary,pre);section.append(title,details);let status=document.createElement('p');status.className='muted';status.textContent=r.sourceStatus||'Статус проверки источников не указан.';section.append(status);for(const u of r.sources||[]){if(!/^https:\/\//.test(u))continue;let a=document.createElement('a');a.href=u;a.textContent=u;a.target='_blank';a.rel='noopener noreferrer';a.style.display='block';a.style.overflowWrap='anywhere';section.append(a)}p.append(section)};

const detailChinaNotes=detail;detail=function(){detailChinaNotes();if(step>=0||!current?.fixedPortions)return;let r=current,p=$('#detail');let advice=p.querySelector('.recipe-advice');if(r.recipeAdvice&&advice){advice.replaceChildren();let h=document.createElement('summary'),t=document.createElement('p');h.textContent='Ошибки и замены';t.textContent=r.recipeAdvice.replace(/^Ошибки и замены\.\s*/,'');advice.append(h,t)}for(const [title,value] of [['Оборудование',r.equipment],['Подача и хранение',r.storage]]){if(!value)continue;let section=document.createElement('details');section.className='panel';let summary=document.createElement('summary'),text=document.createElement('p');summary.textContent=title;text.textContent=value.replace(/^(Оборудование|Хранение|Подача и хранение)\.\s*/,'');section.append(summary,text);p.append(section)}};

// 0.21 — stock first: categories, separate product picker and separate recipe matching.
let pantryScreen='stock',pantryStockGroup='',pantryStockQuery='',pantryEditorQuery='',pantryEditorGroup='',pantryNotice='',pantryRecipeLimit=24,pantryRecipeSignature='';
const pantryGroupOrder=['Соусы и пасты','Специи и приправы','Мясо и птица','Овощи и зелень','Рис, лапша и мука','Рыба и морепродукты','Соевые продукты','Прочее'];
const pantryGroupIcons=['bottle','leaf','meat','carrot','grain','fish','bean','box'];
const pantryGroupPaths={bottle:'M9 3h6v5l3 4v8H6v-8l3-4z M6 14h12 M6 18h12',leaf:'M20 4C8 3 3 9 5 16c7 5 14 0 15-12z M4 21l10-10',meat:'M7 16c-4-1-4-6-1-9 4-5 11-5 14-1 3 5-2 10-7 11l-2 3H7l-2-2z M13 8c2-2 5 0 3 2-1 2-5 1-3-2z',carrot:'M15 5l4-3 M16 6l6-1 M17 8l5 3 M16 8c-3-3-7 0-8 3L3 22l12-6c4-2 5-5 1-8z M8 14l3 2 M12 9l3 2',grain:'M12 22V3 M12 8C7 8 5 5 5 3c5 0 7 3 7 5z M12 12c5 0 7-3 7-5-5 0-7 3-7 5z M12 16c-5 0-7-3-7-5 5 0 7 3 7 5z M12 20c5 0 7-3 7-5-5 0-7 3-7 5z',fish:'M3 12c5-7 11-7 15-2l4-3v10l-4-3c-4 5-10 5-15-2z M8 11h.01',bean:'M8 3c6-1 4 5 8 6 6 1 7 6 3 10-5 5-12 1-15-4C1 9 3 4 8 3z M9 5c-1 4 1 6 4 8',box:'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 5 9-5 M12 12v10'};
function pantryGroupIcon(i){return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+pantryGroupPaths[pantryGroupIcons[i]]+'"/></svg>'}
const pantryPopularity=new Map();
for(const r of recipes)for(const n of new Set(r.ing.map(i=>ingredientKey(i.n))))pantryPopularity.set(n,(pantryPopularity.get(n)||0)+1);
function pantryCandidates(mode,term='',group=''){
 const words=normalizeText(term).split(' ').filter(Boolean);
 let source=mode==='manage'?pantry:allIng.filter(n=>!basic.includes(n)&&!pantry.includes(n));
 let result=source.filter(n=>(!group||ingredientGroup(n)===group)&&words.every(w=>ingredientSearch(n).includes(w)));
 return [...result].sort((a,b)=>{if(mode==='add'&&!words.length){let d=(pantryPopularity.get(b)||0)-(pantryPopularity.get(a)||0);if(d)return d}if(words.length){let prefix=n=>Number(normalizeText(n).startsWith(normalizeText(term))||normalizeText(ingredientLabel(n)).startsWith(normalizeText(term)));let d=prefix(b)-prefix(a);if(d)return d}return ingredientLabel(a).localeCompare(ingredientLabel(b),'ru')});
}
function pantryMatchButtons(counts){return [['exact','Всё есть'],['ready','С заменами'],['near','Не хватает 1–2'],['smart','Только приправы'],['all','Все блюда']].map(([k,label])=>'<button type="button" class="'+(matchMode===k?'active':'')+'" aria-pressed="'+(matchMode===k)+'" onclick="setPantryMatch(\''+k+'\')"><b>'+counts[k]+'</b><span>'+label+'</span></button>').join('')}
function setPantryMatch(mode){if(!['all','exact','ready','near','smart'].includes(mode))return;matchMode=mode;list()}
function pantryProductRows(items,mode){
 return items.map(n=>'<button type="button" class="pantry-product-row" '+(mode==='manage'?'data-pantry-remove="'+pantry.indexOf(n)+'"':'data-pantry-add="'+allIng.indexOf(n)+'"')+' aria-label="'+esc((mode==='manage'?'Убрать: ':'Добавить: ')+ingredientLabel(n))+'"><span class="pantry-item-icon" aria-hidden="true">'+pantryGroupIcon(Math.max(0,pantryGroupOrder.indexOf(ingredientGroup(n))))+'</span><span class="pantry-item-name">'+esc(ingredientLabel(n))+'</span><b aria-hidden="true">'+(mode==='manage'?'−':'＋')+'</b></button>').join('');
}

function pantryIdeasMarkup(){
 if(pantryScreen!=='stock'||pantryStockGroup||pantryStockQuery.trim())return '';
 const list=recipes.filter(r=>!['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r))).map(r=>({r,c:coverage(r)})).filter(({c})=>c.total>0&&c.exact+c.alt>0&&(c.missing.length<=2||pantryMatch(c,'smart'))&&coveragePercent(c)>=50).sort((a,b)=>compareCoverage(a.c,b.c)||b.c.exact-a.c.exact||a.r.m-b.r.m).slice(0,3);
 if(!list.length)return '<p class="pantry-ideas-empty muted">'+(pantry.length?'Добавьте ещё продукты, чтобы увидеть близкие к готовности блюда.':'Отметьте продукты дома — здесь появятся подходящие блюда.')+'</p>';
 return '<section class="pantry-ideas"><div class="featured-heading"><h2 class="sectiontitle">Из ваших запасов</h2><button type="button" onclick="openPantryRecipes()">Все блюда ›</button></div><div class="pantry-idea-list">'+list.map(({r,c})=>'<article class="pantry-idea" data-cuisine-theme="'+cuisineTheme(r.c)+'"><div class="pantry-idea-art" aria-hidden="true">'+(recipePhoto(r,'pantry-idea-photo')||countryFlag(r.c,'pantry-idea-flag'))+'</div><div class="pantry-idea-content"><button type="button" class="pantry-idea-title" onclick="openRecipe('+r.id+')">'+recipeNameMarkup(r,true)+'</button><small class="pantry-idea-meta">'+esc(r.c)+' · '+r.m+' мин</small>'+pantryCoverageMarkup(r,c)+'</div><button type="button" class="pantry-idea-open" aria-label="Открыть рецепт: '+esc(recipeLabel(r))+'" onclick="openRecipe('+r.id+')">›</button></article>').join('')+'</div></section>';
}

function pantryStockMarkup(){
 const items=pantryCandidates('manage',pantryStockQuery,pantryStockGroup);
 if(pantryStockGroup||pantryStockQuery.trim()){
  const availableItems=pantryCandidates('add',pantryStockQuery,pantryStockGroup),shown=availableItems;
  return '<div class="pantry-section-label">В кладовой · '+items.length+'</div><div class="pantry-product-list pantry-stock-items">'+(items.length?pantryProductRows(items,'manage'):'<p class="muted pantry-empty">Пока ничего нет. Добавьте продукты ниже.</p>')+'</div><div class="pantry-section-label">Добавить продукты · '+availableItems.length+'</div><div class="pantry-product-list pantry-stock-items">'+(shown.length?pantryProductRows(shown,'add'):'<p class="muted pantry-empty">'+(pantryStockQuery?'Других продуктов не найдено.':'Все доступные продукты этой категории добавлены.')+'</p>')+'</div>';
 }
 const catalog=allIng.filter(n=>!basic.includes(n));return '<div class="pantry-categories">'+pantryGroupOrder.map((g,i)=>{const owned=items.filter(n=>ingredientGroup(n)===g).length,total=catalog.filter(n=>ingredientGroup(n)===g).length;return '<button type="button" class="pantry-category" data-pantry-group="'+i+'">'+pantryGroupIcon(i)+'<span>'+esc(g)+'</span><b aria-label="В кладовой: '+owned+' из '+total+'">'+owned+' / '+total+'</b><span class="pantry-chevron" aria-hidden="true">›</span></button>'}).join('')+'</div>'+(items.length?'<div class="pantry-preview"><div class="pantry-section-label">Мои продукты · '+items.length+'</div><div class="pantry-preview-grid">'+items.slice(0,8).map(n=>'<button type="button" class="pantry-preview-item" data-pantry-group="'+Math.max(0,pantryGroupOrder.indexOf(ingredientGroup(n)))+'">'+pantryGroupIcon(Math.max(0,pantryGroupOrder.indexOf(ingredientGroup(n))))+'<span>'+esc(ingredientLabel(n))+'</span><small>✓ Есть</small></button>').join('')+'</div>'+(items.length>8?'<p class="muted pantry-preview-note">Остальные продукты — в категориях выше.</p>':'')+'</div>':'');
}
function refreshPantryStock(){let e=$('#pantry-stock-content');if(e)e.innerHTML=pantryStockMarkup();let c=$('#pantry-count');if(c)c.textContent=String(pantry.length);let ideas=$('#pantry-ideas');if(ideas)ideas.innerHTML=pantryIdeasMarkup()}
function openPantryGroup(i){if(!pantryGroupOrder[i])return;pantryScreen='stock';pantryStockGroup=pantryGroupOrder[i];pantryStockQuery='';render();window.scrollTo(0,0)}
function pantryBack(){pantryScreen='stock';pantryStockGroup='';pantryStockQuery='';render();window.scrollTo(0,0)}
function openPantryAdd(){pantryScreen='add';pantryEditorQuery=pantryStockQuery;pantryEditorGroup=pantryStockGroup;pantryNotice='';render();window.scrollTo(0,0)}
function finishPantryAdd(){pantryScreen='stock';pantryStockQuery='';render();window.scrollTo(0,0)}
function openPantryRecipes(){resetFilters();if(tab!=='Мои продукты'){go('Мои продукты')}pantryScreen='recipes';pantryRecipeLimit=24;pantryRecipeSignature='';render();window.scrollTo(0,0)}
function pantryPage(){
 let v=$('#view');v.dataset.page=tab;
 if(pantryScreen==='recipes'){
  let filtersMarkup=filters().replace('<div id="results"></div>','');
  v.innerHTML='<button class="pantry-back" onclick="pantryBack()">← Кладовая</button><section class="page-heading pantry-heading"><h2>Что приготовить?</h2><p>По вашим запасам · '+pantry.length+' продуктов</p></section>'+filtersMarkup+'<div id="results"></div>';
  list();renderResumeBanner();return;
 }
 if(pantryScreen==='add'){
  v.innerHTML='<button class="pantry-back" data-pantry-action="done">← Кладовая</button><section class="page-heading pantry-heading"><h2>Добавить продукты</h2><p><span id="pantry-count">'+pantry.length+'</span> продуктов в кладовой</p></section><section class="panel pantry-picker"><div class="pantry-search"><input type="search" id="panq" placeholder="Найти продукт" aria-label="Найти продукт" value="'+esc(pantryEditorQuery)+'" data-pantry-search="add"><select aria-label="Группа продуктов" id="pantry-group" data-pantry-select="group"><option value="">Все группы</option>'+options(pantryGroupOrder,pantryEditorGroup)+'</select></div><p id="pantry-notice" class="pantry-notice" role="status" aria-live="polite"></p><p id="pantry-available-count" class="pantry-available-count"></p><div id="chips" class="pantry-product-list"></div><div class="pantry-picker-done"><button class="primary" data-pantry-action="done">Готово ✓</button></div></section>';
  chips();return;
 }
 v.innerHTML=(pantryStockGroup?'<button class="pantry-back" onclick="pantryBack()">← Кладовая</button>':'')+'<section class="page-heading pantry-heading pantry-stock-heading"><div><h2>'+esc(pantryStockGroup||'Моя кладовая')+'</h2><p><span id="pantry-count">'+pantry.length+'</span> продуктов дома</p></div><button class="primary pantry-add-main" data-pantry-action="add">＋ Добавить</button></section><input class="pantry-stock-search" type="search" aria-label="Поиск в моих запасах" placeholder="Найти продукт" value="'+esc(pantryStockQuery)+'" data-pantry-search="stock"><p class="pantry-stock-label">'+(pantryStockGroup?'МОИ ПРОДУКТЫ':'МОИ ЗАПАСЫ · '+allIng.filter(n=>!basic.includes(n)).length+' В КАТАЛОГЕ')+'</p><div class="panel pantry-stock-panel" id="pantry-stock-content">'+pantryStockMarkup()+'</div><button class="primary pantry-cook" onclick="openPantryRecipes()">Что приготовить из моих продуктов?</button><div id="pantry-ideas">'+pantryIdeasMarkup()+'</div>';
}
chips=function(){
 if(pantryScreen!=='add')return;
 const items=pantryCandidates('add',pantryEditorQuery,pantryEditorGroup),shown=items;
 $('#pantry-count').textContent=String(pantry.length);$('#pantry-notice').textContent=pantryNotice||'';$('#pantry-available-count').textContent=(pantryEditorQuery?'Найдено: ':'Доступно для добавления: ')+items.length+' · полный список';
 $('#chips').innerHTML=shown.length?pantryProductRows(shown,'add'):'<p class="muted pantry-empty">Нет доступных продуктов по этому запросу. Измените поиск или группу.</p>';

};
function pantryAdd(i){const n=allIng[i];if(typeof n!=='string'||basic.includes(n)||pantry.includes(n))return;pantry.push(n);save('pantry',pantry);pantryNotice='Добавлено: '+ingredientLabel(n);if(pantryScreen==='add')chips();else refreshPantryStock()}
removePan=function(j){if(!Number.isInteger(j)||j<0||j>=pantry.length)return;pantry.splice(j,1);save('pantry',pantry);refreshPantryStock()};
const render19=render;render=function(){if(tab==='Мои продукты'){pantryPage();return}render19()};


// Delegate pantry interactions to the permanent view instead of inline handlers on replaced rows.
function pantryClick(event){
 const b=event.target.closest('button');if(!b||tab!=='Мои продукты')return;
 const d=b.dataset;
 if(d.pantryAdd!==undefined){pantryAdd(Number(d.pantryAdd));return}
 if(d.pantryRemove!==undefined){removePan(Number(d.pantryRemove));return}
 if(d.pantryGroup!==undefined){openPantryGroup(Number(d.pantryGroup));return}

 if(d.pantryAction==='add'){openPantryAdd();return}
 if(d.pantryAction==='done')finishPantryAdd();
}
function pantryInput(event){
 const e=event.target;if(tab!=='Мои продукты')return;
 if(e.dataset.pantrySearch==='stock'){pantryStockQuery=e.value;refreshPantryStock()}
 if(e.dataset.pantrySearch==='add'){pantryEditorQuery=e.value;pantryNotice='';chips()}
}
function pantryChange(event){
 const e=event.target;if(tab==='Мои продукты'&&e.dataset.pantrySelect==='group'){pantryEditorGroup=e.value;pantryNotice='';chips()}
}
$('#view').addEventListener('click',pantryClick);
$('#view').addEventListener('input',pantryInput);
$('#view').addEventListener('change',pantryChange);

// 0.23: recipe-origin quantities are stored on the shopping row, alongside its total.
function purchasePartKey(r,j){return r.id+':'+j}
function validRecipeParts(row,n,u){
 const parts={};if(row.done||!row.recipeParts||typeof row.recipeParts!=='object'||Array.isArray(row.recipeParts))return parts;
 let total=0;for(const [key,q] of Object.entries(row.recipeParts)){
  if(!/^\d+:\d+$/.test(key)||!Number.isFinite(q)||q<=0)continue;
  const [id,j]=key.split(':').map(Number),r=recipes.find(r=>r.id===id),i=r?.ing[j];
  if(!i||key!==purchasePartKey(r,j)||ingredientKey(i.n)!==n||ingredientUnit(i.u)!==u)continue;
  parts[key]=q;total+=q;
 }
 return total<=row.q+1e-8?parts:{};
}
function recipePurchaseAmount(r,j){
 const i=r?.ing[j];if(!i)return 0;const key=purchasePartKey(r,j),n=ingredientKey(i.n),u=ingredientUnit(i.u);
 return shopping.reduce((q,x)=>q+(!x.done&&ingredientKey(x.n)===n&&ingredientUnit(x.u)===u?(Number(x.recipeParts?.[key])||0):0),0);
}
function setRecipePurchase(r,j,p,on){
 if(!r||!Number.isInteger(j)||!r.ing[j])return false;
 const i=r.ing[j],n=ingredientKey(i.n),u=ingredientUnit(i.u),key=purchasePartKey(r,j);
 if(basic.includes(n))return false;
 if(on){
  if(recipePurchaseAmount(r,j)>0)return false;
  const q=i.q*p/(r.baseP||2);if(!Number.isFinite(q)||q<=0)return false;
  let x=shopping.find(x=>!x.done&&ingredientKey(x.n)===n&&ingredientUnit(x.u)===u);
  if(!x){x={n,u,q:0,done:false,recipeParts:{}};shopping.push(x)}
  x.recipeParts={...(x.recipeParts||{}),[key]:q};x.q+=q;
 }else{
  if(!recipePurchaseAmount(r,j))return false;
  const emptied=new Set();for(const x of shopping){if(x.done||ingredientKey(x.n)!==n||ingredientUnit(x.u)!==u||!x.recipeParts?.[key])continue;x.q=Math.max(0,x.q-x.recipeParts[key]);delete x.recipeParts[key];if(x.q<=1e-8)emptied.add(x)}
  shopping=shopping.filter(x=>!emptied.has(x));
 }
 save('shopping',shopping);refreshPantryPurchaseButtons(r);return true;
}
function setShoppingDone(j,done){const x=shopping[j];if(!x)return;x.done=!!done;if(done)delete x.recipeParts;save('shopping',shopping)}
function recipePurchaseStatus(r,j){
 const i=r.ing[j],a=available(i),purchased=recipePurchaseAmount(r,j),target=i.q*portions/(r.baseP||2);
 const status=a.type===2?'<small class="good">Есть дома</small>':a.type===1?'<small class="good">Есть замена: '+esc(ingredientLabel(a.alt))+'</small>':'<small class="warn">Нет в кладовой</small>';
 return status+(purchased?'<small class="recipe-purchase-added">В покупках: '+fmt(purchased)+' '+esc(i.u)+(Math.abs(purchased-target)>1e-8?' · другое количество':'')+'</small>':'');
}
function recipePurchaseRow(r,i,j){
 const disabled=basic.includes(ingredientKey(i.n)),q=recipePurchaseAmount(r,j);
 return '<li><div class="recipe-ingredient-row"><input type="checkbox" data-recipe-purchase="'+j+'" aria-label="В покупки: '+esc(ingredientLabel(i.n))+'" '+(q?'checked ':'')+(disabled?'disabled ':'')+'onchange="toggleRecipePurchase('+j+',this.checked)"><button type="button" class="recipe-ingredient-link" onclick="openIngredientInfo('+j+')"><span>'+esc(ingredientLabel(i.n))+'</span><span class="recipe-info-icon" aria-hidden="true">ⓘ</span></button><span class="recipe-ingredient-amount">'+fmt(i.q*portions/(r.baseP||2))+' '+esc(i.u)+'</span></div><div class="recipe-ingredient-status" data-purchase-status="'+j+'">'+recipePurchaseStatus(r,j)+'</div></li>';
}
function recipePurchaseCount(r){return r.ing.reduce((n,i,j)=>n+Number(recipePurchaseAmount(r,j)>0),0)}
function refreshRecipePurchaseRows(){
 if(!current||step>=0)return;
 const root=$('#detail');if(!root)return;
 for(const e of root.querySelectorAll('[data-recipe-purchase]'))e.checked=recipePurchaseAmount(current,Number(e.dataset.recipePurchase))>0;
 for(const e of root.querySelectorAll('[data-purchase-status]'))e.innerHTML=recipePurchaseStatus(current,Number(e.dataset.purchaseStatus));
 const count=$('#recipePurchaseCount');if(count)count.textContent='В покупках: '+recipePurchaseCount(current);
}
function toggleRecipePurchase(j,on){if(!current||step>=0)return;setRecipePurchase(current,j,portions,on);refreshRecipePurchaseRows()}
function bulkRecipePurchases(r,p){
 const rows=r.ing.map((i,j)=>({i,j,a:available(i)})).filter(x=>x.a.type!==2&&!recipePurchaseAmount(r,x.j));
 const originals=rows.some(x=>x.a.type===1)&&confirm('Есть приближённые замены. Добавить в покупки также оригинальные продукты?');
 let count=0;for(const {j,a} of rows)if(a.type===0||originals)count+=Number(setRecipePurchase(r,j,p,true));return count;
}
function ingredientGuideBody(n,full=false){
 const k=ingredientKey(n),p=chinesePantry.find(x=>ingredientKey(x.n)===k),desc=ingredientDescription(k)||p?.description||'Описание этого продукта пока не добавлено в справочник.',sub=ingredientSub(k)||'Специальная замена пока не описана.';
 const aliases=[...new Set([p?.zh,p?.search,...Object.keys(ingredientAliases).filter(a=>ingredientKey(ingredientAliases[a])===k&&a!==k)].filter(Boolean))];
 const profile=ingredientProfiles[k]||ingredientProfiles[n];const extra=profile?'<div class="ingredient-profile">'+(full?'<p class="muted">'+esc(profile.original)+'</p>':'')+'<p><b>Вкус:</b> '+esc(profile.taste)+'</p><p><b>Применение:</b> '+esc(profile.use)+'</p>'+(full?'<p><b>Не перепутать:</b> '+esc(profile.distinction)+'</p><p><b>Хранение:</b> '+esc(profile.storage)+'</p>'+(profile.reference?'<a href="'+esc(profile.reference)+'" target="_blank" rel="noopener noreferrer">Справочный материал</a>':''):'')+'</div>':'';
 return (full&&aliases.length?'<p class="muted">'+esc(aliases.join(' · '))+'</p>':'')+'<p>'+esc(desc)+'</p><small>'+esc('Замена: '+sub)+'</small>'+extra;
}
function ingredientGuideCard(n,modal=false){
 const k=ingredientKey(n),i=allIng.indexOf(k);
 return '<div class="guideitem" data-ingredient="'+esc(k)+'"><b class="guide-name">'+esc(ingredientLabel(k))+'</b>'+ingredientGuideBody(k,true)+(modal?'':'<div class="line guide-actions"><button onclick="resetFilters();q='+esc(JSON.stringify(k))+';go(\'Рецепты\')">Найти блюда</button><button class="guide-stock '+(pantry.includes(k)?'guide-owned':'')+'" aria-pressed="'+pantry.includes(k)+'" '+(basic.includes(k)?'disabled ':'')+'onclick="guidePan('+i+',this)">'+(basic.includes(k)?'Вода доступна':pantry.includes(k)?'✓ Есть дома':'＋ В кладовую')+'</button></div>')+'</div>';
}
let ingredientInfoIndex=-1,ingredientInfoFull=false;
function renderIngredientInfo(){
 const i=current?.ing[ingredientInfoIndex];if(!i)return;
 const n=ingredientKey(i.n),p=chinesePantry.find(x=>ingredientKey(x.n)===n),q=recipePurchaseAmount(current,ingredientInfoIndex),isBasic=basic.includes(n);
 const stock=pantry.includes(n),title=ingredientLabel(n);
 $('#ingredient-detail').innerHTML='<div class="line"><small class="muted">'+(ingredientInfoFull?'Справочник продуктов':esc(ingredientGroup(n)))+'</small><button type="button" onclick="closeIngredientInfo()">Закрыть ×</button></div><h2 id="ingredient-info-title">'+esc(ingredientInfoFull?'Справочник: '+title:title)+'</h2>'+(ingredientInfoFull?ingredientGuideCard(n,true):'<p class="muted">'+esc([p?.zh,p?.search].filter(Boolean).join(' · '))+'</p><div class="ingredient-info-body">'+ingredientGuideBody(n,false)+'</div>')+'<p class="muted">В рецепте: '+fmt(i.q*portions/(current.baseP||2))+' '+esc(i.u)+(q?' · в покупках: '+fmt(q)+' '+esc(i.u):'')+'</p><div class="ingredient-info-actions"><button type="button" onclick="toggleInfoStock()" '+(isBasic?'disabled':'')+'>'+(isBasic?'Вода доступна':stock?'Убрать из кладовой':'＋ В кладовую')+'</button><button type="button" onclick="toggleInfoPurchase()" '+(isBasic?'disabled':'')+'>'+(q?'Убрать из покупок':'＋ В покупки')+'</button></div><button type="button" class="primary ingredient-info-primary" onclick="'+(ingredientInfoFull?'closeIngredientInfo()':'showIngredientGuide()')+'">'+(ingredientInfoFull?'Вернуться к рецепту':'Открыть в справочнике')+'</button>'+(ingredientInfoFull?'<button class="ingredient-info-primary" onclick="ingredientInfoFull=false;renderIngredientInfo()">← К краткой справке</button>':'');
}
function openIngredientInfo(j){if(!current||step>=0||!Number.isInteger(j)||!current.ing[j])return;ingredientInfoIndex=j;ingredientInfoFull=false;renderIngredientInfo();const d=$('#ingredient-modal');if(d&&!d.open)d.showModal()}
function showIngredientGuide(){if(ingredientInfoIndex<0)return;ingredientInfoFull=true;renderIngredientInfo()}
function closeIngredientInfo(){const d=$('#ingredient-modal');if(d?.open)d.close();ingredientInfoIndex=-1;ingredientInfoFull=false}
function toggleInfoStock(){
 const i=current?.ing[ingredientInfoIndex];if(!i)return;const n=ingredientKey(i.n);if(basic.includes(n))return;
 pantry=pantry.includes(n)?pantry.filter(x=>x!==n):[...pantry,n];save('pantry',pantry);refreshRecipePurchaseRows();renderIngredientInfo();
 if(tab==='Мои продукты'){if(pantryScreen==='recipes')list();else if(pantryScreen==='stock')refreshPantryStock();else chips()}
}
function toggleInfoPurchase(){if(!current||ingredientInfoIndex<0)return;toggleRecipePurchase(ingredientInfoIndex,!recipePurchaseAmount(current,ingredientInfoIndex));renderIngredientInfo()}

$('#ingredient-modal')?.addEventListener('close',()=>{ingredientInfoIndex=-1;ingredientInfoFull=false});
$('#modal').addEventListener('close',closeIngredientInfo);

// 0.24: grocery workflow — grouped shopping and explicit transfer of checked items.
function shoppingGroups(done=false){
 const groups=new Map(pantryGroupOrder.map(g=>[g,[]]));
 shopping.forEach((x,j)=>{if(!!x.done!==done)return;const g=ingredientGroup(x.n);(groups.get(g)||groups.get('Прочее')).push({x,j})});
 return [...groups].filter(([,rows])=>rows.length).map(([g,rows])=>[g,rows.sort((a,b)=>ingredientLabel(a.x.n).localeCompare(ingredientLabel(b.x.n),'ru'))]);
}
function transferPurchased(){
 const done=shopping.filter(x=>x.done);if(!done.length)return 0;
 const known=new Set(allIng),added=new Set(pantry);for(const x of done){const n=ingredientKey(x.n);if(known.has(n)&&!basic.includes(n))added.add(n)}
 const moved=done.filter(x=>known.has(ingredientKey(x.n))||basic.includes(ingredientKey(x.n)));
 pantry=[...added];shopping=shopping.filter(x=>!moved.includes(x));save('pantry',pantry);save('shopping',shopping);return moved.length;
}
function transferPurchasedUI(){const count=transferPurchased();render();if(count)alert('Перенесено позиций в кладовую: '+count+'. Количество запасов не учитывается.')}
function shoppingRow(x,j){return '<div class="shopping-row'+(x.done?' shopping-row-done':'')+'"><label><input type="checkbox" '+(x.done?'checked ':'')+'onchange="setShoppingDone('+j+',this.checked);render()"><span>'+esc(ingredientLabel(x.n))+'</span></label><b>'+fmt(x.q)+' '+esc(x.u)+'</b><button aria-label="Удалить '+esc(ingredientLabel(x.n))+'" onclick="shopping.splice('+j+',1);save(\'shopping\',shopping);render()">×</button></div>'}
function shoppingSection(done){return shoppingGroups(done).map(([g,rows])=>'<section class="panel shopping-group"><h3>'+pantryGroupIcon(Math.max(0,pantryGroupOrder.indexOf(g)))+'<span>'+esc(g)+'</span><small>'+rows.length+'</small></h3>'+rows.map(({x,j})=>shoppingRow(x,j)).join('')+'</section>').join('')}
function shoppingPage(){
 const done=shopping.filter(x=>x.done).length,pending=shopping.length-done,total=shopping.length;
 $('#view').innerHTML='<section class="page-heading shopping-heading"><div><h2>Покупки</h2><p>Всё необходимое для готовки</p></div><span class="shopping-heading-icon" aria-hidden="true">'+uiIcon('bag')+'</span></section>'+(total?'<section class="shopping-summary"><div class="shopping-summary-counts"><div><small>Осталось купить</small><strong>'+pending+'</strong></div><div><small>Уже куплено</small><strong>'+done+' <span>/ '+total+'</span></strong></div></div><progress max="'+total+'" value="'+done+'" aria-label="Куплено '+done+' из '+total+' позиций"></progress></section>':'')+
 (done?'<div class="panel shopping-transfer"><button class="primary" onclick="transferPurchasedUI()">Перенести купленное в кладовую</button><small class="muted">Отмеченные позиции уйдут из покупок. Неотмеченные останутся.</small></div>':'')+
 (pending?shoppingSection(false):'<div class="panel shopping-empty">'+uiIcon('bag')+'<strong>'+(done?'Всё куплено!':'Список пока пуст')+'</strong><p class="muted">'+(done?'Перенесите купленные продукты в кладовую.':'Добавьте продукты из рецепта или меню.')+'</p></div>')+
 (done?'<details class="advanced shopping-completed" open><summary>Куплено · '+done+'</summary>'+shoppingSection(true)+'</details>':'')+
 '<div class="line"><button onclick="resetFilters();go(\'Рецепты\')">К рецептам</button>'+(shopping.length?'<button onclick="if(confirm(\'Очистить весь список покупок?\')){shopping=[];save(\'shopping\',shopping);render()}">Очистить список</button>':'')+'</div><div class="panel shopping-backup"><button onclick="go(\'Мои данные\')">Перенос данных между устройствами →</button></div>';
 $('#view').dataset.page=tab;renderResumeBanner();
}
const render23=render;render=function(){if(tab==='Покупки'){shoppingPage();return}render23()};


// 0.26: a multi-dish menu with a consolidated grocery plan.
function menuCourse(r){const t=recipeType(r);if(/Суп/i.test(t))return 'Супы';if(/Салат|Закуска/i.test(t))return 'Закуски и салаты';if(/Десерт|Напиток/i.test(t))return 'Десерты и напитки';if(/Соус|Заготовк/i.test(t))return 'Соусы и заготовки';return 'Основные блюда и гарниры'}
function menuCourses(){const groups=new Map(['Закуски и салаты','Супы','Основные блюда и гарниры','Соусы и заготовки','Десерты и напитки'].map(n=>[n,[]]));for(const x of menu){const r=recipes.find(r=>r.id===x.id);if(r)groups.get(menuCourse(r)).push({r,p:x.p})}return [...groups].filter(([,rows])=>rows.length)}
function menuPurchasePlan(){
 const result=[];for(const x of menu){const r=recipes.find(r=>r.id===x.id);if(!r)continue;for(let j=0;j<r.ing.length;j++){const i=r.ing[j],a=available(i),target=i.q*x.p/(r.baseP||2),have=recipePurchaseAmount(r,j);if(a.type!==2&&target>have+1e-8)result.push({r,j,p:x.p,target,have,a})}}return result;
}
function addMenuPurchases(includeAlternatives){
 let count=0;for(const x of menuPurchasePlan()){if(x.a.type===1&&!includeAlternatives)continue;
 if(x.have>0)setRecipePurchase(x.r,x.j,x.p,false);
 if(setRecipePurchase(x.r,x.j,x.p,true))count++;
 }return count;
}
menuShop=function(){const plan=menuPurchasePlan();if(!plan.length){alert('Новых недостающих продуктов нет. Проверьте количества дома.');return}const originals=plan.some(x=>x.a.type===1)&&confirm('Есть приближённые замены. Добавить также оригинальные продукты?');if(addMenuPurchases(originals))go('Покупки');else alert('Новых продуктов для добавления нет.')};
function menuSummary(){const items=menuIngredients().filter(i=>!basic.includes(ingredientKey(i.n))),names=new Map();for(const i of items)names.set(ingredientKey(i.n),available(i).type);return {dishes:menuCourses().reduce((n,[,rows])=>n+rows.length,0),products:names.size,missing:[...names.values()].filter(v=>v===0).length,alternatives:[...names.values()].filter(v=>v===1).length}}
menuPage=function(){
 const items=menuIngredients(),stats=menuSummary(),groups=menuCourses(),plan=menuPurchasePlan();
 $('#view').innerHTML='<section class="page-heading"><h2>Моё меню</h2><p>Соберите обед или ужин из нескольких блюд.</p></section>'+
 '<div class="stats"><div class="stat"><b>'+stats.dishes+'</b>блюд</div><div class="stat"><b>'+stats.products+'</b>продуктов</div><div class="stat"><b>'+stats.missing+'</b>не хватает</div></div>'+
 (menuNotice?'<p class="muted">'+esc(menuNotice)+'</p>':'')+
 (groups.length?groups.map(([g,rows])=>'<section class="panel menu-course"><h3>'+esc(g)+'</h3>'+rows.map(({r,p})=>'<div class="menurow"><button class="linklike" onclick="openRecipe('+r.id+')">'+recipeNameMarkup(r,true)+'</button><div class="line"><button aria-label="Уменьшить порции" onclick="menuChange('+r.id+','+(p-1)+')">−</button><b>'+p+' порц.</b><button aria-label="Увеличить порции" onclick="menuChange('+r.id+','+(p+1)+')">+</button><button aria-label="Удалить блюдо" onclick="menuRemove('+r.id+')">×</button></div></div>').join('')+'</section>').join(''):'<div class="panel muted">Пока пусто. Откройте рецепт и добавьте его в меню.</div>')+
 '<div class="line"><button class="primary" onclick="resetFilters();go(\'Рецепты\')">＋ Добавить блюда</button>'+(groups.length?'<button onclick="if(confirm(\'Очистить меню? Покупки останутся.\')){menu=[];save(\'menu\',menu);render()}">Очистить меню</button>':'')+'</div>'+
 (items.length?'<section class="panel menu-groceries"><h3>Общие ингредиенты</h3><p class="muted">Наличие без учёта веса. В покупках уже добавленные количества сохраняются; увеличение порций добавляет только недостающий вклад рецепта.</p><button class="primary" onclick="menuShop()">Добавить недостающее в покупки</button><details open><summary>Продукты · '+stats.products+' · замен: '+stats.alternatives+'</summary><ul class="ingredients">'+items.filter(i=>!basic.includes(ingredientKey(i.n))).map(i=>{let a=available(i);return '<li class="line"><span>'+esc(ingredientLabel(i.n))+' <small class="'+(a.type===0?'warn':'muted')+'">'+(a.type===2?'есть дома':a.type===1?'замена: '+esc(ingredientLabel(a.alt)):'нужно купить')+'</small></span><b>'+fmt(i.q)+' '+esc(i.u)+'</b></li>'}).join('')+'</ul></details><small class="muted">При уменьшении меню ранее добавленные покупки автоматически не удаляются. Проверьте список покупок.</small></section>':'');
};


// 0.27: practical school linked directly from recipes.
function schoolLinks(r){
 const stepText=normalizeText(r.steps.join(' ')),names=new Set(),ing=r.ing.map(i=>ingredientKey(i.n)).join(' ');
 if(/вок|обжар|жарь|жарьте/.test(stepText))names.add('Жарка в воке');
 if(/фритюр|двойн.*обжар/.test(stepText))names.add('Хрустящая курица во фритюре');
 if(/фритюр/.test(stepText)&&/куриц|курин/.test(ing))names.add('Как сохранить хруст после глазирования');
 if(/крахмал/.test(ing))names.add('Крахмал: панировка, маринад и загущение');
 if(/марин/.test(stepText)&&/говядин|свин|куриц|курин/.test(ing))names.add('Подготовка мяса для быстрой жарки');
 if(/замес|раскат|тесто/.test(stepText))names.add('Тесто для лапши, пельменей и лепёшек');
 if(/лапша|вермишель/.test(ing))names.add('Рисовая, яичная и крахмальная лапша');
 if(/рис жасмин|клейкий рис/.test(ing))names.add('Рис жасмин и клейкий рис');
 return [...names].map(n=>encyclopedia.findIndex(a=>a.title===n)).filter(i=>i>=0).slice(0,4);
}
function schoolArticleMarkup(a){return '<span class="tag">'+esc(a.category)+'</span><h2>'+esc(a.title)+'</h2>'+a.sections.map(s=>'<h3>'+esc(s[0])+'</h3><p style="line-height:1.6">'+esc(s[1])+'</p>').join('')+(a.sources?.length?'<h3>Материалы для чтения</h3>'+a.sources.map(u=>'<p><a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(u)+'</a></p>').join(''):'')}
showArticle=function(i){const a=encyclopedia[i];if(!a)return;$('#view').innerHTML='<button onclick="openEncyclopedia()">← Все статьи</button><article class="panel" style="margin-top:12px;overflow-wrap:anywhere">'+schoolArticleMarkup(a)+'</article>'};
function showRecipeSchool(i){const a=encyclopedia[i];if(!a)return;ingredientInfoIndex=-1;ingredientInfoFull=false;$('#ingredient-detail').innerHTML='<div class="line"><small class="muted">Кулинарная школа</small><button onclick="closeIngredientInfo()">Закрыть ×</button></div><div style="overflow-wrap:anywhere">'+schoolArticleMarkup(a)+'</div><button class="primary ingredient-info-primary" onclick="closeIngredientInfo()">Вернуться к рецепту</button>';if(!$('#ingredient-modal').open)$('#ingredient-modal').showModal()}
function schoolButtons(r){return schoolLinks(r).map(i=>'<button class="linklike" onclick="showRecipeSchool('+i+')">'+esc(encyclopedia[i].title)+' →</button>').join('')}
const detail26=detail;detail=function(){detail26();if(step>=0||!current)return;const links=schoolButtons(current);if(!links)return;const e=document.createElement('details');e.className='panel recipe-extra';e.innerHTML='<summary>Кулинарная школа</summary><div class="quickgrid">'+links+'</div>';$('#detail').append(e)};



// 0.29: user-controlled device transfer, not automatic cloud sync.
let pendingDeviceCopy=null,deviceCopyError='';
function deviceSnapshot(){return {format:'vkus-azii-backup',schema:1,createdAt:new Date().toISOString(),fav,shopping,pantry,notes,menu,history,ratings,cookingSession,kitchenTimers}}
function deviceCopySummary(d){return {pantry:new Set(d.pantry.map(ingredientKey)).size,fav:new Set(d.fav).size,shopping:d.shopping.length,notes:Object.keys(d.notes).length,menu:Array.isArray(d.menu)?d.menu.length:0,history:Array.isArray(d.history)?d.history.length:0}}
function validateDeviceCopy(d){
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Неверный формат файла.');
 if(d.format!==undefined&&(d.format!=='vkus-azii-backup'||d.schema!==1))throw Error('Этот формат копии не поддерживается.');
 if(!Array.isArray(d.fav)||!d.fav.every(Number.isInteger)||!Array.isArray(d.pantry)||!d.pantry.every(x=>typeof x==='string')||!Array.isArray(d.shopping)||!d.shopping.every(x=>x&&typeof x.n==='string'&&typeof x.u==='string'&&Number.isFinite(x.q)&&x.q>=0)||!d.notes||typeof d.notes!=='object'||Array.isArray(d.notes)||!Object.values(d.notes).every(x=>typeof x==='string'))throw Error('В файле отсутствуют корректные данные кладовой, избранного, покупок или заметок.');
 return d;
}
function deviceFilename(){return 'vkus-azii-'+new Date().toISOString().slice(0,10)+'.json'}
function deviceText(){return JSON.stringify(deviceSnapshot(),null,2)}
backup=function(){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([deviceText()],{type:'application/json'}));a.href=url;a.download=deviceFilename();a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
async function shareDeviceCopy(){
 if(typeof File==='undefined'||!navigator.share||!navigator.canShare){backup();return}
 const file=new File([deviceText()],deviceFilename(),{type:'application/json'});
 if(!navigator.canShare({files:[file]})){backup();return}
 try{await navigator.share({files:[file],title:'Копия данных «Вкус Азии»'})}catch(e){if(e.name!=='AbortError')alert('Не удалось поделиться файлом. Используйте «Скачать копию».')}
}
async function previewDeviceCopy(file){
 pendingDeviceCopy=null;deviceCopyError='';
 if(!file){render();return}
 try{if(file.size>10*1024*1024)throw Error('Файл слишком большой (более 10 МБ).');pendingDeviceCopy=validateDeviceCopy(JSON.parse(await file.text()))}
 catch(e){deviceCopyError=e instanceof SyntaxError?'Не удалось прочитать JSON-файл.':String(e.message||'Не удалось прочитать копию.')}
 if(tab==='Мои данные')render();
}
function cancelDeviceCopy(){pendingDeviceCopy=null;deviceCopyError='';render()}
async function applyDeviceCopy(){
 if(!pendingDeviceCopy)return;
 const d=pendingDeviceCopy;const accepted=await restore({text:async()=>JSON.stringify(d)});
 if(accepted){pendingDeviceCopy=null;deviceCopyError='';render();alert('Данные восстановлены из копии.')}
}
function devicePage(){
 const here=deviceCopySummary(deviceSnapshot()),incoming=pendingDeviceCopy?deviceCopySummary(pendingDeviceCopy):null;
 const labels={pantry:'Продукты в кладовой',fav:'Избранное',shopping:'Позиции покупок',notes:'Заметки',menu:'Блюда в меню',history:'Приготовления'};
 const date=pendingDeviceCopy?.createdAt&&Number.isFinite(Date.parse(pendingDeviceCopy.createdAt))?new Date(pendingDeviceCopy.createdAt).toLocaleString('ru-RU'):'Дата не указана';
 $('#view').innerHTML='<section class="page-heading"><h2>Мои данные</h2><p>Перенос между телефоном и компьютером</p></section><section class="panel"><h3>1. Сохранить на этом устройстве</h3><p class="muted">Файл содержит кладовую, покупки, избранное, меню, оценки, заметки и историю. Храните его в личном месте.</p><div class="line"><button class="primary" onclick="backup()">Скачать копию</button><button onclick="shareDeviceCopy()">Поделиться файлом</button></div></section><section class="panel"><h3>2. Загрузить на другом устройстве</h3><p class="muted">Сначала сохраните копию текущих данных. Выберите полученный JSON-файл и сравните содержимое перед восстановлением.</p><label class="importlabel">Выбрать файл<input type="file" accept=".json,application/json" onchange="previewDeviceCopy(this.files[0])"></label>'+(deviceCopyError?'<p role="alert" class="warn">'+esc(deviceCopyError)+'</p>':'')+(incoming?'<div class="device-preview"><p><b>Копия:</b> '+esc(date)+'</p><table><thead><tr><th>Данные</th><th>Сейчас</th><th>В файле</th></tr></thead><tbody>'+Object.keys(labels).map(k=>'<tr><td>'+labels[k]+'</td><td>'+here[k]+'</td><td>'+incoming[k]+'</td></tr>').join('')+'</tbody></table><p class="warn">Восстановление заменит текущие данные, а не объединит их. Автоматическая синхронизация не выполняется.</p><div class="line"><button class="primary" onclick="applyDeviceCopy()">Восстановить из файла</button><button onclick="cancelDeviceCopy()">Отмена</button></div></div>':'')+'</section><p class="muted">Данные остаются в браузере или в выбранном вами файле. Приложение не отправляет их на сервер. Для обновления другого устройства нужно повторить перенос.</p>';
}

const render28=render;render=function(){if(tab==='Мои данные'){devicePage();return}render28()};

const detailCuisine=detail;detail=function(){const panel=$('#detail');if(panel)panel.dataset.cuisineTheme=cuisineTheme(current?.c);detailCuisine()};


/* 0.34: collections and personal book reuse existing recipes and local data. */
function isMinorSeasoning(i){
 const n=ingredientKey(i.n);
 return /^(соль|сахар|пальмовый сахар|коричневый сахар|ч[её]рный перец|белый перец|перец ч[её]рный молотый|перец белый молотый|ч[её]рный перец молотый|белый перец молотый|кунжут|кунжут белый|кунжут ч[её]рный|лавровый лист)$/.test(n)
 && ((i.u==='г'&&i.q<=10)||(i.u==='шт'&&i.q<=3));
}
function essentialMissing(c){return c.missing.filter(i=>!isMinorSeasoning(i)).length}
const thematicCollections=[
 {n:'Ужин за 20 минут',d:'Быстрые основные блюда',test:r=>r.m<=20&&['Мясо','Рыба','Рис','Лапша','Овощи','Яйца','Бобовые','Карри'].includes(recipeType(r))},
 {n:'Готовим в воке',d:'Жарка на сильном огне',test:r=>r.steps.some(s=>/вок|сильном огне|сильный огонь/.test(s.toLowerCase()))},
 {n:'Любителям острого',d:'Блюда с чили и острыми пастами',test:r=>heatLevel(r)==='Есть острые продукты'},
 {n:'Супы Азии',d:'Бульоны, супы и наваристые блюда',test:r=>recipeType(r)==='Суп'},
 {n:'Без мяса и рыбы в составе',d:'По списку продуктов, включая соусы',test:r=>!r.ing.some(i=>/мяс|кур|свин|говяж|говядин|баран|рыб|анчоус|кревет|устрич|краб|кальмар|прахок|бульон|бекон|ветчин|сал[оа]|желатин|морепродукт|самбал|карри.паста|крёынг|кр[её]веточ|белачан|нгапи|омок|колбас|утк|гусь|фарш|вустер|нам прик/.test(ingredientKey(i.n)))},
 {n:'Сладкая Азия',d:'Десерты разных стран',test:r=>recipeType(r)==='Десерт'}
];
let collectionIndex=0,collectionLimit=24,bookMode='all';
function collectionHomeMarkup(){return '<section><h2 class="sectiontitle">Подборки</h2><div class="home-tools">'+thematicCollections.map((c,i)=>'<button onclick="openCollection('+i+')"><span>'+esc(c.n)+'</span><small>'+recipes.filter(c.test).length+' блюд</small></button>').join('')+'</div></section>'}
function openCollection(i){if(!thematicCollections[i])return;collectionIndex=i;collectionLimit=24;go('Подборка')}
function simpleRecipeCard(r,extra=''){return '<article class="tile" data-cuisine-theme="'+cuisineTheme(r.c)+'">'+recipePhoto(r,'tile-photo')+'<div class="tilebody"><div class="line"><span class="tile-country">'+countryFlag(r.c,'country-flag')+' '+esc(r.c)+'</span></div><h2>'+recipeNameMarkup(r)+'</h2><div class="meta">'+r.m+' мин · '+esc(recipeType(r))+'</div>'+extra+'<button onclick="openRecipe('+r.id+')">Открыть рецепт</button></div></article>'}
function collectionPage(){const c=thematicCollections[collectionIndex],a=recipes.filter(c.test);$('#view').innerHTML='<button onclick="go(\'Главная\')">← Главная</button><section class="page-heading"><h2>'+esc(c.n)+'</h2><p>'+esc(c.d)+' · '+a.length+' блюд. Автоматический подбор по составу и инструкциям.</p></section><div class="grid">'+a.slice(0,collectionLimit).map(r=>simpleRecipeCard(r)).join('')+'</div>'+(a.length>collectionLimit?'<button onclick="collectionLimit+=24;render()">Показать ещё</button>':'')}
function personalBookPage(){
 const cookedIds=new Set(history.map(x=>x.id)),hasNote=r=>typeof notes[r.id]==='string'&&!!notes[r.id].trim(),hasRating=r=>Number(ratings[r.id])>=1;
 const modes={all:r=>fav.includes(r.id)||cookedIds.has(r.id)||hasNote(r)||hasRating(r),fav:r=>fav.includes(r.id),notes:hasNote,cooked:r=>cookedIds.has(r.id),rated:hasRating};
 const a=recipes.filter(modes[bookMode]||modes.all).sort((a,b)=>(ratings[b.id]||0)-(ratings[a.id]||0)||recipeNameParts(a).main.localeCompare(recipeNameParts(b).main,'ru'));
 $('#view').innerHTML='<button onclick="go(\'Главная\')">← Главная</button><section class="page-heading"><h2>Моя кулинарная книга</h2><p>Любимые блюда, заметки и опыт приготовления</p></section><div class="stats"><div class="stat"><b>'+fav.length+'</b>избранных</div><div class="stat"><b>'+cookedIds.size+'</b>приготовлено блюд</div><div class="stat"><b>'+recipes.filter(hasNote).length+'</b>с заметками</div></div><div class="filters">'+[['all','Все'],['fav','Избранное'],['notes','С заметками'],['cooked','Готовил'],['rated','С оценкой']].map(([k,n])=>'<button aria-pressed="'+(bookMode===k)+'" class="'+(bookMode===k?'active':'')+'" onclick="bookMode=\''+k+'\';render()">'+n+'</button>').join('')+'<button onclick="go(\'История\')">История по датам</button></div><div class="grid">'+a.map(r=>simpleRecipeCard(r,(hasRating(r)?'<p>Оценка: '+ratings[r.id]+'/5</p>':'')+(cookedIds.has(r.id)?'<small>Приготовлений: '+history.filter(x=>x.id===r.id).length+'</small>':'')+(hasNote(r)?'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(notes[r.id])+'</p>':''))).join('')+'</div>'+(a.length?'':'<p class="panel muted">Здесь появятся блюда, которые вы добавите в избранное, оцените, приготовите или дополните заметкой.</p>');
}
const render34=render;render=function(){if(tab==='Подборка'){collectionPage();return}if(tab==='Моя книга'){personalBookPage();return}render34()};


 // 0.36.0 — exact ingredient-to-recipe navigation.
 let guideRecipeKey='',guideRecipeLimit=24;
 function recipesUsingIngredient(n){const k=ingredientKey(n);return recipes.filter(r=>r.ing.some(i=>ingredientKey(i.n)===k))}
 function openIngredientRecipes(i){const n=allIng[i];if(typeof n!=='string')return;closeIngredientInfo();if($('#modal').open)$('#modal').close();guideRecipeKey=n;guideRecipeLimit=24;go('Блюда с продуктом')}
 function ingredientRecipePage(){const rows=recipesUsingIngredient(guideRecipeKey);$('#view').innerHTML='<button onclick="go(\'Справочник\')">← Справочник</button><section class="page-heading"><h2>'+esc(ingredientLabel(guideRecipeKey))+'</h2><p>Блюда с этим продуктом · '+rows.length+'</p></section><div class="grid">'+rows.slice(0,guideRecipeLimit).map(r=>simpleRecipeCard(r)).join('')+'</div>'+(rows.length>guideRecipeLimit?'<button onclick="guideRecipeLimit+=24;render()">Показать ещё</button>':'')}
 const guideCard36=ingredientGuideCard;
 ingredientGuideCard=function(n,modal=false){const k=ingredientKey(n),i=allIng.indexOf(k),rows=recipesUsingIngredient(k),sample=rows.filter(r=>!modal||r.id!==current?.id).slice(0,3);let html=guideCard36(n,modal);
 if(!modal)html=html.replace(/<button onclick="resetFilters\(\);q=.*?Найти блюда<\/button>/,'');
 if(!rows.length)return html;
 const links='<details class="recipe-extra"><summary>Блюда с продуктом ('+rows.length+')</summary>'+sample.map(r=>'<p><b>'+recipeNameMarkup(r,true)+'</b><small> · '+esc(r.c)+' · '+r.m+' мин</small></p>').join('')+'<button type="button" onclick="openIngredientRecipes('+i+')">Все блюда ('+rows.length+') →</button></details>';
 return html.slice(0,-6)+links+'</div>';
 };
 const render36=render;render=function(){if(tab==='Блюда с продуктом'){ingredientRecipePage();return}render36()};

normalizeMenu();nav();render();
