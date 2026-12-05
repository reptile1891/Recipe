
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
function searchRelatedIngredient(value){q=value;const input=$('#q');if(input)input.value=value;list()}
function filters(){return `<div class="filters"><input id="q" placeholder="Блюдо, продукт или способ" value="${esc(q)}" oninput="setRecipeQuery(this.value)"><select onchange="country=this.value;region='';render()"><option value="">Все страны</option>${options(countries,country)}</select><select onchange="region=this.value;list()"><option value="">Все регионы</option>${options([...new Set(recipes.filter(r=>!country||r.c===country).flatMap(recipeRegions))].sort(),region)}</select><select onchange="kind=this.value;list()"><option value="">Все категории</option>${options([...new Set([...recipes.map(recipeType),'Соусы и заготовки'])].sort(),kind)}</select></div><div id="results"></div>`}
function render(){let v=$('#view');if(['Рецепты','Избранное','Мои продукты'].includes(tab)){v.innerHTML=(tab==='Мои продукты'?`<div class="panel"><b>Что есть дома?</b><div class="filters"><input id="panq" placeholder="Найти продукт" oninput="chips()"></div><div class="chips" id="selected"></div><div class="chips" id="chips"></div></div>`:'')+filters();if(tab==='Мои продукты')chips();list()}else if(tab==='Покупки'){v.innerHTML=`<div class="panel"><div class="line"><h2>Список покупок</h2><button onclick="shopping=[];save('shopping',shopping);render()">Очистить</button></div>${shopping.length?shopping.map((x,i)=>`<div class="line"><label><input type="checkbox" ${x.done?'checked':''} onchange="setShoppingDone(${i},this.checked)"> ${esc(ingredientLabel(x.n))} — ${fmt(x.q)} ${esc(x.u)}</label><button onclick="shopping.splice(${i},1);save('shopping',shopping);render()">×</button></div>`).join(''):'Пока пусто. Добавьте ингредиенты из рецепта.'}</div>`}else if(tab==='Справочник'){if(guideSection==='cuisines')cuisineGuidePage();else ingredientGuidePage()}}
const guidePageSize=24;
let guideMatches=[],guideShown=0;
const guideSearchCache=new Map();
let guideSection='products',guideCuisine='',guideQuery='';
function guideNavigation(){
 return `<div class="guide-navigation" role="group" aria-label="Разделы справочника">
  <button type="button" aria-pressed="${guideSection==='products'}" onclick="selectGuideSection('products')">Продукты</button>
  <button type="button" aria-pressed="${guideSection==='cuisines'}" onclick="selectGuideSection('cuisines')">Кухни</button>
 </div>`;
}
function selectGuideSection(section){
 guideSection=section;
 guideCuisine='';
 if(tab==='Справочник'){
  render();
  $('#view .guide-navigation button[aria-pressed="true"]')?.focus({preventScroll:true});
  window.scrollTo(0,0);
 }else go('Справочник');
}
function openGuideCuisine(i){
 const name=countries[i];
 if(!Object.hasOwn(cuisineArticles,name))return;
 guideSection='cuisines';
 guideCuisine=name;
 go('Справочник');
 $('#cuisine-guide-title')?.focus({preventScroll:true});
}
function openGuideCuisineRecipes(i,j=-1,additional=false){
 const name=countries[i],article=cuisineArticles[name];
 if(!article)return;
 const entry=(additional?article.more:article.regions)?.[j];
 resetFilters();
 country=name;
 region=entry?.[2]||'';
 go('Рецепты');
}
function cuisineGuidePage(){
 const root=$('#view');
 if(!guideCuisine){
  root.innerHTML=guideNavigation()+`<section class="guide-cuisines" aria-labelledby="cuisine-list-title">
   <h3 id="cuisine-list-title">История и особенности кухонь</h3>
   <div class="guide-cuisine-grid">${countries.map((name,i)=>{
    const article=cuisineArticles[name];
    return `<button type="button" class="guide-cuisine-card" data-cuisine-theme="${cuisineTheme(name)}" onclick="openGuideCuisine(${i})">
     ${countryFlag(name,'country-flag')}<span>${esc(article.title)}</span><span class="guide-cuisine-arrow" aria-hidden="true">→</span>
    </button>`;
   }).join('')}</div>
  </section>`;
  return;
 }
 const name=guideCuisine,article=cuisineArticles[name],i=countries.indexOf(name);
 const regions=(title,rows,additional=false)=>`<section class="guide-region-section">
  <h3>${esc(title)}</h3><div class="guide-region-grid">${rows.map(([label,description,regionName],j)=>`<section>
   <h4>${esc(label)}</h4><p>${esc(description)}</p>
   ${regionName?`<button type="button" class="linklike" onclick="openGuideCuisineRecipes(${i},${j},${additional})">Рецепты · ${esc(regionName)} →</button>`:''}
  </section>`).join('')}</div>
 </section>`;
 root.innerHTML=guideNavigation()+`<button type="button" class="guide-cuisine-back" onclick="selectGuideSection('cuisines')">← Все кухни</button>
  <article class="cuisine-article">
   <div class="cuisine-article-heading" data-cuisine-theme="${cuisineTheme(name)}">
    ${countryFlag(name,'country-flag')}<h3 id="cuisine-guide-title" tabindex="-1">${esc(article.title)}</h3><p>${esc(article.intro)}</p>
    <button type="button" class="primary" onclick="openGuideCuisineRecipes(${i})">Все рецепты этой кухни</button>
   </div>
   <div class="cuisine-article-reading"><section><h3>Как сложилась кухня</h3><p>${esc(article.history)}</p></section>
   <section><h3>Что попробовать</h3><p>${esc(article.everyday)}</p></section></div>
   ${regions(article.regionTitle||'Регионы и местные традиции',article.regions)}
   ${article.more?regions('Другие региональные кухни',article.more,true):''}
   <section class="cuisine-article-sources"><h3>Источники и материалы</h3><ul>${article.sources.map(([label,url])=>
    `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></li>`
   ).join('')}</ul></section>
  </article>`;
}

function ingredientGuidePage(){
 $('#view').innerHTML=guideNavigation()+`<section class="panel"><div class="filters">
  <input id="guide-query" value="${esc(guideQuery)}" type="search" aria-label="Найти ингредиент" placeholder="Название или другое имя" oninput="guide(this.value)">
  <select aria-label="Категория ингредиентов" onchange="guideGroup=this.value;guide(document.getElementById('guide-query').value)">
   <option value="">Все группы продуктов</option>${options(ingredientGroups,guideGroup)}
  </select></div>
  <p id="guide-count" class="muted" role="status"></p><div id="guide"></div>
  <button type="button" class="guide-more" onclick="showMoreGuideIngredients()" hidden>Показать ещё продукты</button>
  <p class="muted">Замены могут менять вкус. Проверяйте состав на аллергены.</p>
 </section>`;
 guide(guideQuery);
}
function guide(query){
 guideQuery=query;
 const term=searchWords(query),exact=term?ingredientKey(term):'';
 guideMatches=allIng.filter(n=>{
  if(guideGroup&&ingredientGroup(n)!==guideGroup)return false;
  if(!term)return true;
  if(!guideSearchCache.has(n))guideSearchCache.set(n,searchWords([
   ingredientSearch(n),ingredientDescription(n),ingredientSub(n),ingredientProfiles[n]?.original
  ].join(' ')));
  return n===exact||guideSearchCache.get(n).includes(term);
 });
 if(exact&&guideMatches.includes(exact))guideMatches.sort((a,b)=>Number(b===exact)-Number(a===exact));
 guideShown=0;
 $('#guide').innerHTML=guideMatches.length?'':'<p>Ничего не найдено.</p>';
 showMoreGuideIngredients();
}
function showMoreGuideIngredients(){
 const cards=guideMatches.slice(guideShown,guideShown+guidePageSize);
 $('#guide').insertAdjacentHTML('beforeend',cards.map(n=>ingredientGuideCard(n)).join(''));
 guideShown+=cards.length;
 $('#guide-count').textContent=guideMatches.length?'Показано '+guideShown+' из '+guideMatches.length:'Найдено: 0';
 $('.guide-more').hidden=guideShown>=guideMatches.length;
}

function removePan(j){if(j<0||j>=pantry.length)return;pantry.splice(j,1);save('pantry',pantry);chips();list()}
function chips(){let s=$('#panq').value.toLowerCase();$('#selected').innerHTML=pantry.map((x,j)=>`<button class="active" onclick="removePan(${j})">${esc(ingredientLabel(x))} ×</button>`).join('');$('#chips').innerHTML=allIng.filter(x=>!pantry.includes(x)&&ingredientSearch(x).includes(normalizeText(s))).map(x=>`<button onclick="togglePan(${allIng.indexOf(x)})">+ ${esc(ingredientLabel(x))}</button>`).join('')}
function togglePan(i){let x=allIng[i];if(typeof x!=='string')return;pantry=pantry.includes(x)?pantry.filter(y=>y!==x):[...pantry,x];save('pantry',pantry);chips();list()}
function missing(r){return r.ing.filter(i=>!pantry.includes(i.n))}function list(){let a=recipes.filter(r=>(!q||r.n.toLowerCase().includes(q.toLowerCase()))&&(!country||r.c===country)&&(!region||recipeRegions(r).includes(region))&&(!kind||recipeType(r)===kind||kind==='Соусы и заготовки'&&['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r)))&&(tab!=='Избранное'||fav.includes(r.id)));if(tab==='Мои продукты')a.sort((x,y)=>missing(x).length/x.ing.length-missing(y).length/y.ing.length);$('#results').innerHTML=`<p class="muted">Найдено: ${a.length} · база: ${recipes.length} рабочих рецептур</p><div class="grid">${a.map(r=>`<article class="tile"><div><div class="line"><span class="tag">${esc(r.c)} · ${esc(r.r)}</span><button type="button" aria-label="Избранное" aria-pressed="${fav.includes(r.id)}" onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥':'♡'}</button></div><h2>${recipeNameMarkup(r)}</h2><div class="meta">${r.t} · ${r.m} мин</div><div class="recipe-badges">${recipeHeatMarkup(r)}<span>${effortLevel(r)}</span></div>${tab==='Мои продукты'?`<p class="muted">Не хватает: ${missing(r).length} из ${r.ing.length}</p>`:''}</div><button onclick="openRecipe(${r.id})">Открыть рецепт</button></article>`).join('')}</div>`}
function toggleFav(id){fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];save('fav',fav);if($('#results'))list();if(current&&$('#modal').open)detail()}
let recipeReturn=null,repeatCooking=false;
const recipeTrail=[];
function fmt(x){return Number(x.toFixed(2)).toLocaleString('ru-RU')}
function openRecipe(id,previousPortions){
 const recipe=recipes.find(r=>r.id===id);if(!recipe)return;
 const dialog=$('#modal');
 if(!dialog.open){
  recipeTrail.length=0;
  recipeReturn={tab,y:window.scrollY||0};
 }
 prepared=new Set(previousPortions===undefined&&cookingSession?.id===id?cookingSession.prepared:[]);
 stopTimer();
 current=recipe;
 repeatCooking=Number.isInteger(previousPortions)&&previousPortions>=1&&previousPortions<=20;
 const defaultPortions=tab==='Меню'?(menu.find(x=>x.id===id)?.p||recipe.baseP||2):(recipe.baseP||2);
 portions=repeatCooking?previousPortions:cookingSession?.id===id?cookingSession.p:defaultPortions;
 step=-1;detail();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function detail(){let r=current;$('#detail').innerHTML=`<div class="line recipe-toolbar"><span class="tag recipe-origin">${countryFlag(r.c,'country-flag')} ${esc(r.c)} · ${esc(r.r)}</span><button class="recipe-close" onclick="document.querySelector('dialog').close()">← Закрыть</button></div>${step<0?recipeHeroPhoto(r):''}<h1>${recipeNameMarkup(r)}</h1><p class="recipe-meta">${recipeTimeMarkup(r)} <span class="recipe-meta-kind">${esc(r.t)} ${recipeHeatMarkup(r)}</span></p><p class="muted recipe-disclaimer">Рабочая домашняя рецептура; граммовки не проверены практической апробацией. Остроту и солёность корректируйте по вкусу.</p><div class="line recipe-controls"><button onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥ В избранном':'♡ В избранное'}</button><div class="recipe-portions">Порции: <button aria-label="Уменьшить порции" onclick="changeRecipePortions(-1)">−</button> <b>${portions}</b> <button aria-label="Увеличить порции" onclick="changeRecipePortions(1)">+</button></div></div>${step<0?`<h2>Ингредиенты</h2><ul class="ingredients">${r.ing.map(i=>`<li><div class="line"><b>${esc(ingredientLabel(i.n))}</b><span>${fmt(i.q*portions/(current.baseP||2))} ${i.u}</span></div>${ingredientSub(i.n)?`<span class="muted">Замена: ${esc(ingredientSub(i.n))}</span>`:''}</li>`).join('')}</ul><div class="line recipe-shopping-actions"><button onclick="addShopping()">Добавить недостающее</button><button class="primary recipe-start" onclick="step=0;detail()">Начать готовить</button></div><h2>Приготовление</h2><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:`<h2>Шаг ${step+1} из ${r.steps.length}</h2><progress max="${r.steps.length}" value="${step+1}" style="width:100%"></progress><p class="step">${esc(r.steps[step])}</p><div class="line"><button onclick="step--;detail()">Назад</button><button class="primary" onclick="if(step+1>=current.steps.length){cooked()}else{step++;detail()}">${step+1===r.steps.length?'Завершить':'Далее'}</button></div>`}<p class="muted recipe-allergens">Проверяйте аллергены по упаковке: рыба, ракообразные, соя, яйца, арахис и пшеница могут присутствовать в соусах.</p>`}
function addShopping(){for(let i of current.ing){if(basic.includes(ingredientKey(i.n))||pantry.includes(ingredientKey(i.n)))continue;let x=shopping.find(x=>ingredientKey(x.n)===ingredientKey(i.n)&&ingredientUnit(x.u)===ingredientUnit(i.u)&&!x.done);if(x)x.q+=i.q*portions/(current.baseP||2);else shopping.push({...i,n:ingredientKey(i.n),u:ingredientUnit(i.u),q:i.q*portions/(current.baseP||2),done:false})}save('shopping',shopping);alert('Ингредиенты добавлены в список покупок (кроме имеющихся дома).')}

let maxTime='',sortMode='default',matchMode='all',prepared=new Set(),timerEnd=0,timerHandle=null;
let photosOnly=false;

for(const n of Object.values(equivalents).flat())if(!allIng.includes(n))allIng.push(n);allIng.sort((a,b)=>a.localeCompare(b,'ru'));
const basic=['вода'];
function pantryPreparation(n){
 switch(ingredientKey(n)){
  case 'рис варёный': return {source:'рис',instruction:'Сварить рис',yield:3};
  case 'рис жасмин варёный': return {source:'рис жасмин',instruction:'Сварить рис жасмин',yield:3};
  case 'клейкий рис варёный': return {source:'клейкий рис',instruction:'Сварить клейкий рис',yield:2.5};
  case 'нут варёный': return {source:'нут сухой',instruction:'Замочить и сварить нут',yield:2.5};
  default: return null;
 }
}
function available(i){
 const key=ingredientKey(i.n);
 if(basic.includes(key)||pantry.includes(key))return {type:2};
 const prep=pantryPreparation(key);
 if(prep&&pantry.includes(ingredientKey(prep.source)))return {type:2,prep:prep.instruction};
 const alt=(equivalents[key]||equivalents[i.n]||[]).map(ingredientKey).find(n=>pantry.includes(n));
 return alt?{type:1,alt}:{type:0};
}
function ingredientRole(i){
 if(i.role==='optional')return 'Необязательно';
 if(i.role==='serving'||i.group==='Для подачи')return 'Для подачи';
 return 'Для блюда';
}
function coverage(r,stock=null){
 const unique=new Map();
 for(const i of r.ing){
  const key=ingredientKey(i.n);
  if(i.role!=='optional'&&!basic.includes(key)&&!unique.has(key))unique.set(key,i);
 }
 let exact=0,alt=0;
 const missing=[],alternatives=[],preparation=[];
 for(const i of unique.values()){
  const result=stock?.n===ingredientKey(i.n)?{type:2}:available(i);
  if(result.type===2){exact++;if(result.prep)preparation.push(result.prep)}
  else if(result.type===1){alt++;alternatives.push({n:i.n,alt:result.alt})}
  else missing.push(i);
 }
 return {total:unique.size,exact,alt,missing,alternatives,preparation};
}
function coveragePercent(c){return c.total?Math.round((c.exact+c.alt)/c.total*100):100}
function pantryMatch(c,mode){return mode==='all'||mode==='smart'&&c.total>0&&c.exact+c.alt>0&&essentialMissing(c)===0&&c.missing.length>0&&coveragePercent(c)>=50||mode==='exact'&&!c.missing.length&&!c.alt||mode==='ready'&&!c.missing.length&&c.alt>0||mode==='near'&&c.missing.length>=1&&c.missing.length<=2}
function compareCoverage(x,y){return Number(!!x.missing.length)-Number(!!y.missing.length)||essentialMissing(x)-essentialMissing(y)||x.missing.length-y.missing.length||x.alt-y.alt||coveragePercent(y)-coveragePercent(x)}
function pantrySummary(a){const cs=a.map(coverage);return 'Всё есть: '+cs.filter(c=>pantryMatch(c,'exact')).length+' · с заменами: '+cs.filter(c=>pantryMatch(c,'ready')).length+' · не хватает 1–2: '+cs.filter(c=>pantryMatch(c,'near')).length}
function shoppingItems(items,factor=1){let candidates=items.filter(i=>available(i).type!==2),alts=candidates.filter(i=>available(i).type===1);let originals=alts.length&&confirm('Для некоторых продуктов есть приближённые замены. Добавить в покупки также оригинальные продукты?');let count=0;for(let i of candidates){if(!originals&&available(i).type===1)continue;let {n,u,yield:ratio}=purchaseProduct(i),q=i.q*factor/ratio;if(!(q>0))continue;let x=shopping.find(x=>ingredientKey(x.n)===n&&ingredientUnit(x.u)===u&&!x.done);if(x)x.q+=q;else shopping.push({...i,n,u,q,done:false});count++}save('shopping',shopping);return count}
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
 return '<section class="page-heading cuisine-heading" data-cuisine-theme="'+cuisineTheme(c)+'"><div><small class="cuisine-kicker">КУХНИ АЗИИ</small><h2>'+esc(c)+'</h2><p>Рецептов в коллекции: '+count+'</p><button type="button" class="cuisine-heading-guide" onclick="openGuideCuisine('+countries.indexOf(c)+')">История и особенности кухни</button></div><div class="cuisine-heading-flag">'+countryFlag(c,'homeflag')+'</div></section>';
}

const hues=['#a14b34','#38684d','#916e36','#526c7c','#785a79'];const symbol={Суп:'♨',Лапша:'〰',Мясо:'◈',Рыба:'◉',Десерт:'✿',Салат:'❋',Закуска:'✧'};

function selectedRecipeFilters(){
 return [['q',q.trim()?'Поиск: '+q.trim():''],['country',country],['region',region],['kind',kind],['maxTime',maxTime?'До '+maxTime+' мин':''],['productFilter',productFilter],['heatFilter',heatFilterLabels[heatFilter]||''],['effortFilter',effortFilter],['sortMode',sortMode==='fast'?'Быстрые сначала':sortMode==='name'?'По названию':'']].filter(([,label])=>label);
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
 const missing=c.missing.map(i=>ingredientLabel(pantryPreparation(i.n)?.source||i.n));
 const replacements=c.alternatives.map(({n,alt})=>ingredientLabel(n)+' → '+ingredientLabel(alt));
 const status=missing.length===1?'Не хватает: '+missing[0]:missing.length?'Нужно докупить: '+missing.length:replacements.length?'Можно приготовить с заменами':c.preparation.length?'Есть продукты для подготовки':'Всё есть дома';
 const extra=(items,shown)=>items.length>shown
  ? '<details class="coverage-extra"><summary>Ещё '+(items.length-shown)+'</summary><small>'+esc(items.slice(shown).join('; '))+'</small></details>'
  : '';
 const missingMarkup=missing.length>1
  ? '<div class="coverage-missing">'+esc(missing.slice(0,2).join(', '))+extra(missing,2)+'</div>'
  : '';
 const replacementMarkup=replacements.length
  ? '<div class="coverage-replacements">Замена из кладовой: '+esc(replacements[0])+extra(replacements,1)+'</div>'
  : '';
 const pending=missing.length&&pendingPantryPurchases(r).length;
 const action=missing.length
  ? '<button type="button" class="coverage-shopping" data-pantry-purchase="'+r.id+'" aria-disabled="'+!pending+'" onclick="addPantryPurchases('+r.id+')">'+(pending?'Недостающее в покупки':'Уже в покупках')+'</button><span class="coverage-feedback" role="status"></span>'
  : '';
 return '<div class="tile-coverage"><strong class="'+(missing.length?'warn':'good')+' coverage-title">'+esc(status)+'</strong>' +missingMarkup+replacementMarkup+(c.preparation.length?'<div class="coverage-replacements">'+esc(c.preparation.join('; '))+'</div>':'')+action+'</div>';
}

function pendingPantryPurchases(r){
 return r.ing.flatMap((item,index)=>item.role!=='optional'&&available(item).type===0&&!recipePurchaseAmount(r,index)?[index]:[]);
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

list=function(){let a=recipes.filter(r=>(!q||matchesRecipe(r,q))&&(!country||r.c===country)&&(!region||recipeRegions(r).includes(region))&&(!kind||recipeType(r)===kind||kind==='Соусы и заготовки'&&['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r)))&&(!maxTime||recipeTotalMinutes(r)<=Number(maxTime))&&(!productFilter||r.ing.some(i=>ingredientGroup(ingredientKey(i.n))===productFilter))&&(!heatFilter||(heatFilter==='spicy'?heatLevel(r)>0:heatLevel(r)===Number(heatFilter)))&&(!effortFilter||effortLevel(r)===effortFilter)&&(tab!=='Избранное'||fav.includes(r.id))&&(tab!=='Рецепты'||!photosOnly||recipePhotos[r.id]));let pantryStats='',pantryCounts=null;if(tab==='Мои продукты'){const cached=new Map(a.map(r=>[r.id,coverage(r)]));pantryStats=pantrySummary(a);pantryCounts={all:a.length,exact:0,ready:0,near:0,smart:0};for(const c of cached.values())for(const k of ['exact','ready','near','smart'])if(pantryMatch(c,k))pantryCounts[k]++;a=a.filter(r=>pantryMatch(cached.get(r.id),matchMode));a.sort((x,y)=>compareCoverage(cached.get(x.id),cached.get(y.id))||x.m-y.m)}if(q&&tab!=='Мои продукты'&&sortMode==='default')a.sort((x,y)=>recipeSearchRank(y,q)-recipeSearchRank(x,q));if(sortMode==='fast')a.sort((x,y)=>recipeTotalMinutes(x)-recipeTotalMinutes(y));if(sortMode==='name')a.sort((x,y)=>recipeNameParts(x).main.localeCompare(recipeNameParts(y).main,'ru'));let total=a.length;if(tab==='Мои продукты'){let signature=JSON.stringify([q,country,region,kind,maxTime,sortMode,matchMode,productFilter,heatFilter,effortFilter,pantry]);if(signature!==pantryRecipeSignature){pantryRecipeSignature=signature;pantryRecipeLimit=24}a=a.slice(0,pantryRecipeLimit)}$('#results').innerHTML=`<p class="muted">Найдено: ${total} из ${recipes.length} · домашние рецептуры</p>${activeRecipeFiltersMarkup()}${tab==='Рецепты'&&q&&recipeQuery(q).tokens.length===1&&recipeQuery(q).tokens[0]==='кальмар'&&total<=20?'<div class="related-search"><span>Другие морепродукты:</span> <button type="button" onclick="searchRelatedIngredient(\'креветки\')">Креветки</button> <button type="button" onclick="searchRelatedIngredient(\'рыба\')">Рыба</button></div>':''}${q&&recipeQuery(q).withoutMeat?'<p class="recipe-search-note">«Без мяса» проверяется по названиям ингредиентов, включая мясные бульоны. Рыба и морепродукты могут присутствовать; проверяйте состав соусов и упаковку.</p>':''}${q&&recipeQuery(q).spicy?'<p class="recipe-search-note">Острота оценена по составу и количеству на порцию.</p>':''}${tab==='Мои продукты'?`<div class="pantry-matches" aria-label="${esc(pantryStats)}">${pantryMatchButtons(pantryCounts)}</div>${!pantry.length?'<p class="muted">Добавьте продукты, чтобы получить персональный подбор.</p>':''}`:''}${a.length?'':'<div class="panel">Нет подходящих блюд. Измените фильтры.</div>'}<div class="grid">${a.map(r=>{let c=tab==='Мои продукты'?coverage(r):null;return `<article class="tile recipe-catalog-card" data-cuisine-theme="${cuisineTheme(r.c)}">${recipeCardArt(r)}<div class="tilebody"><div class="line tile-top"><span class="tile-country">${countryFlag(r.c,"country-flag")}<span>${esc(r.c)}</span></span><button type="button" aria-label="Избранное" aria-pressed="${fav.includes(r.id)}" onclick="toggleFav(${r.id})">${fav.includes(r.id)?'♥':'♡'}</button></div><h2>${recipeNameMarkup(r)}</h2>${recipeCardFacts(r,c)}${c?pantryCoverageMarkup(r,c):''}<button onclick="openRecipe(${r.id})">Открыть рецепт</button></div></article>`}).join('')}</div>${tab==='Мои продукты'&&total>a.length?`<button class="pantry-more-recipes" onclick="pantryRecipeLimit+=24;list()">Показать ещё · ${a.length} из ${total}</button>`:''}`};
const oldRender=render;render=function(){oldRender();if(tab==='Рецепты'){let el=document.createElement('div');el.className='stats';el.innerHTML=`<div class="stat"><b>${recipes.length}</b>рецептов</div><div class="stat"><b>${countries.length}</b>кухонь</div><div class="stat"><b>${fav.length}</b>избранных</div>`;$('#view').prepend(el)}if(tab==='Мои продукты'){let el=document.createElement('p');el.className='muted';el.textContent='Отметьте наличие продуктов. Одинаковые позиции считаются один раз, вода не учитывается. Кладовая не проверяет вес, срок годности и аллергены; замены меняют вкус.';$('#view').prepend(el)}};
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
const oldDetail=detail;detail=function(){oldDetail();let r=current;let p=$('#detail');if(step<0){let ul=p.querySelector('.ingredients');let h=ul.previousElementSibling;h.innerHTML='Ингредиенты <small id="recipePurchaseCount" class="muted">В покупках: '+recipePurchaseCount(r)+'</small><small class="recipe-ingredient-hint">Галочка — в покупки. Название — справка.</small>';ul.innerHTML=r.ing.map((i,j)=>recipePurchaseRow(r,i,j)).join('');p.querySelectorAll('ol li').forEach((el,j)=>{
 el.textContent=scaledStep(r.steps[j]);
 el.insertAdjacentHTML('beforeend',recipeFeedbackNote(r,j));
});let note=document.createElement('p');note.className='muted recipe-scaling-note';note.textContent=portionNote(r);ul.after(note)}else{p.querySelector('.step').textContent=scaledStep(r.steps[step]);let panel=document.createElement('div');panel.className='panel';panel.innerHTML=`<b>Кухонный таймер</b><div id="clock" class="timer">00:00</div><div class="line"><input id="minutes" type="number" min="1" max="240" value="5" aria-label="Минуты" style="width:90px"><button onclick="startTimer()">Старт</button><button onclick="stopTimer()">Сброс</button></div><details><summary>Ингредиенты на ${portions} порции</summary>${r.ing.map(i=>`<p>${esc(ingredientLabel(i.n))} — ${fmt(i.q*portions/(current.baseP||2))} ${i.u}</p>`).join('')}</details>`;p.querySelector('.step').after(panel);if(timerEnd)tick()}};
$('#modal').addEventListener('close',stopTimer);



function guidePan(i,b){let x=allIng[i];if(typeof x!=='string'||basic.includes(x)||!pantryEligible(x))return;pantry=pantry.includes(x)?pantry.filter(y=>y!==x):[...pantry,x];save('pantry',pantry);const have=pantry.includes(x);b.textContent=have?'✓ Есть дома':'＋ В кладовую';b.setAttribute('aria-pressed',String(have));b.classList.toggle('guide-owned',have)}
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
 n=ingredientKey(n);const chinese=chinesePantryByKey.get(n);if(chinese)return chinese.group;if(Object.hasOwn(pantrySupplementGroups,n))return pantrySupplementGroups[n];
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
const pantryDurableProduce=new Set([
 'чеснок','репчатый лук','шалот','картофель','морковь','батат',
 'чёрный древесный гриб','белый древесный гриб'
]);
function pantryCategory(n){
 const key=ingredientKey(n);
 return pantryCategoryByIngredient.get(key)||ingredientGroup(key);
}
function pantryEligible(n){
 const key=ingredientKey(n),group=pantryCategory(key);
 if(pantryPerishable.has(key))return false;
 if(group==='Мясо и птица'||pantryPreparation(key)||['рисовый уксус с чесноком и чили','бульон даси','готовое пищевое желудевое желе'].includes(key))return false;
 if(/(?:^|\s)(?:(?:отвар|вар)[её]н(?:ный|ная|ное|ные|ый|ая|ое|ые)|(?:размоченн|бланшированн|запеч[её]нн|приготовленн|свеж)[а-яё]*)(?=\s|$)/.test(key)||key==='широкая рисовая лапша готовая')return false;
 const preserved=/(?:^|\s)(?:суш[её]н|сух|вялен|консервир|маринован|квашен|ферментирован|сгущ[её]н)[а-яё]*(?=\s|$)/.test(key);
 if(group==='Рыба и морепродукты'){
  return /суш[её]н|(?:^|\s)сух[а-яё]*(?=\s|$)|консервир|кацуобуси/.test(key);
 }
 if(group==='Овощи и зелень')return pantryDurableProduce.has(key)||pantryPreservedVegetables.has(key)||preserved;
 if(/^(?:яйц[аое]|молоко|сливки|сметана|йогурт|кефир|творог|сыр|тофу|эдамаме)(?=\s|$)/.test(key))return preserved;
 return true;
}
const heatFilterLabels={
 spicy:'Все острые',
 1:'Слегка остро',
 2:'Остро',
 3:'Очень остро',
 0:'Без чили и острых паст'
};
const recipeHeatCache=new WeakMap();
function heatLevel(r){
 if(recipeHeatCache.has(r))return recipeHeatCache.get(r);
 let heat=0;
 for(const i of r.ing){
  if(i.role==='optional')continue;
  const name=normalizeText(ingredientKey(i.n)),unit=ingredientUnit(i.u);
  let strength=0;
  if(/сладк.*соус.*чили|уксус с чесноком и чили|массаман|желтая карри-паста|нам прик пао/.test(name))strength=.04;
  else if(/болгарск.*перец|сладк.*перец/.test(name))continue;
  else if(/перец умеренной остроты/.test(name))strength=.07;
  else if(/масло чили/.test(name))strength=.12;
  else if(/кочугару|кайенск|(?:сух|сушен).*чили|чили молот|хлопья.*чили/.test(name))strength=1;
  else if(/чили|остр.*перец|перец.*острот/.test(name))strength=unit==='шт.'?2:.3;
  else if(/кочуджан|карри[ -]паста|паста карри|самбал|доубаньцзян|доцзяо|шрирача|ттокпокки|курицы яннем/.test(name))strength=.15;
  heat+=strength*i.q;
 }
 const perPortion=heat/(r.baseP||2);
 const level=perPortion>=3.5?3:perPortion>=1.2?2:perPortion>0?1:0;
 recipeHeatCache.set(r,level);
 return level;
}
function recipeHeatMarkup(r){
 const heat=heatLevel(r);
 if(!heat)return '';
 const label=heatFilterLabels[heat]+' · '+heat+' из 3';
 return '<span class="recipe-heat" role="img" aria-label="'+label+'" title="'+label+'"><span aria-hidden="true">'+'🌶️'.repeat(heat)+'</span></span>';
}
function effortLevel(r){return recipeTotalMinutes(r)<=30&&r.ing.length<=10?'Быстро и просто':recipeTotalMinutes(r)>60?'Длительное':'Среднее'}
function resetFilters(){q='';country='';region='';kind='';maxTime='';sortMode='default';matchMode='all';productFilter='';heatFilter='';effortFilter='';photosOnly=false}
function togglePhotoFilter(button){
 photosOnly=!photosOnly;
 button.setAttribute('aria-pressed',String(photosOnly));
 list();
}
function homeCountry(i){resetFilters();country=countries[i];go('Рецепты')}
function homeSearch(){let v=$('#homeq').value;resetFilters();q=v;go('Рецепты')}
function quick(mode){resetFilters();if(mode==='fast'){maxTime='30';go('Рецепты')}else if(mode==='random'){openRecipe(recipes[Math.floor(Math.random()*recipes.length)].id)}else if(mode==='Мои продукты'){openPantryRecipes()}else go(mode)}

let surpriseSeen=new Set(),surpriseLast=null;

function recipePhoto(r,cls='',lazy=true){
 const photo=recipePhotos[r.id];
 if(!photo)return '';
 return '<img class="'+cls+'" src="'+esc(photo.src)+'" alt="Вариант подачи: '+esc(recipeLabel(r))+
  '" width="'+photo.width+'" height="'+photo.height+'" '+(lazy?'loading="lazy" ':'')+'decoding="async">';
}
function recipeHeroPhoto(r){
 const photo=recipePhotos[r.id];
 if(!photo)return '';
 const rel='target="_blank" rel="noopener noreferrer"';
 return '<figure class="recipe-photo-credit">'+recipePhoto(r,'recipe-hero-photo',false)+
  '<figcaption>Вариант подачи. Фото <a href="'+esc(photo.source)+'" '+rel+'>'+esc(photo.author)+'</a> · '+
  '<a href="'+esc(photo.licenseUrl)+'" '+rel+'>'+esc(photo.license)+'</a> · Уменьшено для приложения</figcaption></figure>';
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
 return '<div class="featured-heading"><h2 class="sectiontitle">Откройте для себя</h2><button onclick="resetFilters();go(\'Рецепты\')">Все рецепты</button></div><div class="featured-grid">'+chosen.map(r=>'<button class="featured-recipe" data-cuisine-theme="'+cuisineTheme(r.c)+'" onclick="openRecipe('+r.id+')">'+(recipePhoto(r,'featured-photo')||'<span class="featured-art featured-cuisine-art" aria-hidden="true">'+countryFlag(r.c,'featured-flag')+'</span>')+'<span class="featured-content"><strong>'+recipeNameMarkup(r,true)+'</strong><small>'+countryFlag(r.c,'country-flag')+' '+esc(r.c)+' · '+r.m+' мин</small></span></button>').join('')+'</div>';
}

function surpriseMarkup(){
 return `<section class="surprise-card home-actions-panel" aria-label="Выбрать блюдо">
 <div class="home-quick-choices">
  <button type="button" class="home-pantry-action" onclick="openPantryRecipes()">${uiIcon('pantry')}<span>Из кладовой</span></button>
  <button type="button" class="surprise-pick" id="surprise-pick" onclick="pickSurprise()">${uiIcon('shuffle')}<span>Удиви меня!</span></button>
 </div>
 <details class="surprise-options"><summary>Настроить «Удиви меня»</summary><div class="surprise-controls"><label>Кухня<select id="surprise-country" onchange="resetSurprise()"><option value="">Любая — удиви меня</option>${options(countries,'')}</select></label><label>Время<select id="surprise-time" onchange="resetSurprise()"><option value="">Не тороплюсь</option><option value="30">До 30 минут</option><option value="60">До часа</option><option value="90">До 1,5 часа</option></select></label></div>
 <label class="surprise-stock"><input type="checkbox" id="surprise-stock" onchange="resetSurprise()"><span>Учитывать мою кладовую<small>Только блюда, для которых всё есть, в том числе с заменами</small></span></label></details>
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
 const choices=recipes.filter(r=>(!c||r.c===c)&&(!time||recipeTotalMinutes(r)<=time)&&!['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r))&&(!stock||!coverage(r).missing.length));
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

function homeSpicy(){
 resetFilters();
 heatFilter='spicy';
 go('Рецепты');
}
function recentCookingMarkup(){
 const seen=new Set(),recent=[];
 for(const [index,item] of history.entries()){
  const r=recipes.find(recipe=>recipe.id===item.id);
  if(r&&!seen.has(r.id)){seen.add(r.id);recent.push({r,index,p:item.p})}
  if(recent.length===4)break;
 }
 return recent.length?`<section class="home-recent"><div class="featured-heading"><h2 class="sectiontitle">Недавно готовили</h2><button type="button" onclick="go('История')">Вся история</button></div><div class="home-recent-list">${recent.map(({r,index,p})=>`<button type="button" onclick="repeatFromHistory(${index})"><span>${recipeNameMarkup(r,true)}</span><small>Повторить · ${menuPortions(r,p)} порц.</small></button>`).join('')}</div></section>`:'';
}
function home(){
 surpriseSeen.clear();surpriseLast=null;
 $('#view').innerHTML=`<section class="homehero home-discover"><h2 class="sectiontitle">Что приготовить?</h2><form class="homesearch" onsubmit="event.preventDefault();homeSearch()"><label class="home-search-field">${uiIcon('search')}<input id="homeq" placeholder="Блюдо или продукт" aria-label="Поиск"></label><button type="submit">Найти</button></form>
  <form class="leftover-form home-recipe-picker" onsubmit="event.preventDefault();applyIngredientPickerFilters(this,true)">
   ${ingredientPickerFilters()}
   <button type="submit" class="primary">Подобрать блюда</button>
  </form>
  <div class="home-mood-buttons">
   <button type="button" onclick="homeSpicy()">Острое</button>
   <button type="button" onclick="openMultiIngredientPicker()">По нескольким продуктам</button>
  </div>
 </section>
 <div id="home-resume-slot"></div>
 ${recentCookingMarkup()}
 <div class="featured-heading home-cuisine-heading"><div><h2 class="sectiontitle">Кухни Азии</h2><p class="home-catalog-count">${recipes.length} рецептов · ${countries.length} кухонь</p></div><button onclick="resetFilters();go('Рецепты')">Все рецепты</button></div><div class="countrygrid" aria-label="Все кухни Азии">${countries.map((c,i)=>`<button class="countrytile" data-cuisine="${i}" data-cuisine-theme="${cuisineTheme(c)}" onclick="homeCountry(${i})"><span class="cuisine-tile-art">${countryFlag(c,"homeflag")}</span><strong>${esc(c)}</strong><small>${recipes.filter(r=>r.c===c).length} блюд</small></button>`).join('')}</div>
 ${surpriseMarkup()}
 ${featuredRecipesMarkup()}
 ${collectionHomeMarkup()}
 <h2 class="sectiontitle">Моя кухня</h2><div class="home-tools"><button onclick="go('Меню')">${uiIcon('menu')}<span>Моё меню</span><small id="home-menu-count" aria-hidden="true">${menu.length}</small></button><button onclick="go('Моя книга')">${uiIcon('history')}<span>Моя кулинарная книга</span></button><button onclick="quick('Покупки')">${uiIcon('bag')}<span>Список покупок</span><small id="home-shopping-count">${shopping.filter(x=>!x.done).length}</small></button><button onclick="selectGuideSection('products')">${uiIcon('info')}<span>Справочник продуктов</span></button><button onclick="openEncyclopedia()">${uiIcon('school')}<span>Кулинарная школа</span></button><button onclick="resetFilters();kind='Соусы и заготовки';go('Рецепты')">${uiIcon('book')}<span>Соусы и заготовки</span></button></div>
 <div class="home-settings"><button onclick="go('Мои данные')">${uiIcon('transfer')}<span>Перенос между устройствами →</span></button></div>`;
}
filters=function(){
 const extra=region||kind||sortMode!=='default'||productFilter||heatFilter||effortFilter;
 const active=q||country||maxTime||extra;
 return `<div class="filters recipe-filters"><input type="search" id="q" aria-label="Поиск рецептов" placeholder="Блюдо, продукт или способ" value="${esc(q)}" oninput="setRecipeQuery(this.value)"><select aria-label="Кухня" onchange="country=this.value;region='';render()"><option value="">Все кухни</option>${options(countries,country)}</select><select aria-label="Время" onchange="maxTime=this.value;list()"><option value="">Любое время</option>${[15,30,45,60,90].map(t=>`<option value="${t}" ${String(t)===maxTime?'selected':''}>До ${t} мин</option>`).join('')}</select></div><details class="advanced recipe-filter-extra" ${extra?'open':''}><summary>Дополнительные фильтры</summary><div class="filters"><select aria-label="Регион" onchange="region=this.value;list()"><option value="">Все регионы</option>${options([...new Set(recipes.filter(r=>!country||r.c===country).flatMap(recipeRegions))].sort(),region)}</select><select aria-label="Категория" onchange="kind=this.value;list()"><option value="">Все категории</option>${options([...new Set([...recipes.map(recipeType),'Соусы и заготовки'])].sort(),kind)}</select><select aria-label="Сортировка" onchange="sortMode=this.value;list()"><option value="default" ${sortMode==='default'?'selected':''}>По умолчанию</option><option value="fast" ${sortMode==='fast'?'selected':''}>Быстрые сначала</option><option value="name" ${sortMode==='name'?'selected':''}>По названию</option></select><select aria-label="Группа продуктов" onchange="productFilter=this.value;list()"><option value="">Любой продукт</option>${options(ingredientGroups,productFilter)}</select><select aria-label="Острота" onchange="heatFilter=this.value;list()"><option value="">Любая острота</option>${['spicy','1','2','3','0'].map(level=>`<option value="${level}" ${heatFilter===level?'selected':''}>${heatFilterLabels[level]}</option>`).join('')}</select><select aria-label="Сложность" onchange="effortFilter=this.value;list()"><option value="">Любая сложность</option>${options(['Быстро и просто','Среднее','Длительное'],effortFilter)}</select></div><p class="muted">Острота и сложность — ориентировочные признаки по составу и времени. «Быстро и просто»: до 30 минут и до 10 ингредиентов.</p></details><div class="recipe-reset">${tab==='Рецепты'?`<button type="button" class="photo-filter" aria-pressed="${photosOnly}" onclick="togglePhotoFilter(this)">Только с фото</button>`:''}<button onclick="resetFilters();render()">Сбросить фильтры</button></div><div id="results"></div>`;
};
const chips09=chips;chips=function(){chips09();if(panGroup){const e=$('#chips');for(const b of e.querySelectorAll('button'))if(ingredientGroup(allIng[Number(b.getAttribute('onclick').match(/togglePan\((\d+)\)/)?.[1])]||b.textContent.slice(2).trim())!==panGroup)b.hidden=true}};
const render09=render;render=function(){if(tab==='Главная'){home();return}render09()};


function openEncyclopedia(){tab='Энциклопедия';nav();render();window.scrollTo(0,0)}
function showArticle(i){const a=encyclopedia[i];if(!a)return;$('#view').innerHTML=`<button onclick="openEncyclopedia()">← Все статьи</button><article class="panel" style="margin-top:12px"><span class="tag">${esc(a.category)}</span><h2>${esc(a.title)}</h2>${a.sections.map(s=>`<h3>${esc(s[0])}</h3><p style="line-height:1.6">${esc(s[1])}</p>`).join('')}</article>`}

const render10=render;render=function(){if(tab==='Энциклопедия'){$('#view').innerHTML=`<h2 class="sectiontitle">Кулинарная энциклопедия</h2><p class="muted">Практические ориентиры для домашней кухни.</p><div class="quickgrid">${encyclopedia.map((a,i)=>`<button onclick="showArticle(${i})"><small>${esc(a.category)}</small><br><strong>${esc(a.title)}</strong></button>`).join('')}</div>`;return}render10();if(tab==='Справочник')$('#view').insertAdjacentHTML('afterbegin','<button style="margin-bottom:12px" onclick="openEncyclopedia()">Кулинарная школа →</button>')};

let menu=load('menu',[]),history=load('history',[]),ratings=load('ratings',{});
if(!Array.isArray(menu))menu=[];menu=menu.filter(x=>x&&Number.isInteger(x.id)&&Number.isFinite(x.p)&&x.p>0);if(!Array.isArray(history))history=[];history=history.filter(x=>x&&Number.isInteger(x.id)&&Number.isFinite(x.p)&&typeof x.date==='string');if(!ratings||typeof ratings!=='object'||Array.isArray(ratings))ratings={};
function menuPortions(r,p){const n=Number(p);return Math.max(1,Math.min(20,Math.round(Number.isFinite(n)?n:(r?.baseP||2))))}
function normalizeMenu(){let changed=false;for(const x of menu){let r=recipes.find(r=>r.id===x?.id);if(!r)continue;let p=menuPortions(r,x.p);if(p!==x.p){x.p=p;changed=true}}if(changed){save('menu',menu);menuNotice='Некоторые количества в старом меню приведены к диапазону 1–20 целых порций. Проверьте меню.'}}
let menuNotice='';
function menuAdd(){
 const x=menu.find(x=>x.id===current.id);
 if(x)updateMenuPortions(x,menuPortions(current,x.p+portions));
 else {menu.push({id:current.id,p:menuPortions(current,portions)});save('menu',menu)}
 detail();
}
function updateMenuPortions(item,p){
 if(item.p===p)return;
 offerMenuShoppingUpdate(new Map([[item.id,p]]));
 item.p=p;save('menu',menu);
}
function menuChange(id,p){
 const item=menu.find(x=>x.id===id);if(!item)return;
 updateMenuPortions(item,menuPortions(null,p));render();
}
function menuRemove(id){
 offerMenuShoppingUpdate(new Map([[id,0]]));
 menu=menu.filter(x=>x.id!==id);save('menu',menu);render();
}
function clearMenu(){
 if(!confirm('Очистить меню?'))return;
 offerMenuShoppingUpdate(new Map(menu.map(x=>[x.id,0])));
 menu=[];save('menu',menu);render();
}
function menuIngredients(){let m=new Map();for(const x of menu){let r=recipes.find(r=>r.id===x.id);if(!r)continue;for(const i of r.ing){if(i.role==='optional')continue;let n=ingredientKey(i.n),u=ingredientUnit(i.u),k=JSON.stringify([n,u]);let a=m.get(k)||{...i,n,u,q:0};a.q+=i.q*x.p/(r.baseP||2);m.set(k,a)}}return [...m.values()].sort((a,b)=>a.n.localeCompare(b.n,'ru'))}
function menuShop(){if(shoppingItems(menuIngredients()))go('Покупки');else alert('Нет выбранных недостающих продуктов. Проверьте количества дома.');}
const feedbackHeat=['Мягко','В меру остро','Слишком остро'];
function recipeFeedback(entry,r){
 const f=entry?.feedback;
 if(!f||typeof f!=='object')return null;
 return {
  minutes:Number.isInteger(f.minutes)&&f.minutes>=1&&f.minutes<=10080?f.minutes:0,
  replacement:typeof f.replacement==='string'?f.replacement.trim().slice(0,240):'',
  heat:feedbackHeat.includes(f.heat)?f.heat:'',
  step:Number.isInteger(f.step)&&f.step>=0&&f.step<r.steps.length?f.step:0,
  repeat:f.repeat===true
 };
}
function feedbackText(f){
 return [f.minutes?'Готовилось '+durationLabel(f.minutes):'',f.replacement,f.heat].filter(Boolean).join(' · ');
}
function recipeFeedbackNote(r,j){
 const latest=history.filter(entry=>entry.id===r.id).map(entry=>recipeFeedback(entry,r)).find(f=>f?.repeat&&feedbackText(f));
 if(!latest||latest.step!==j)return '';
 return '<aside class="step-feedback"><b>Повторить в следующий раз</b><span>'+esc(feedbackText(latest))+'</span></aside>';
}
function feedbackForm(r,entry){
 const f=recipeFeedback(entry,r);
 return `<form class="cooking-feedback-form" onsubmit="return saveCookingFeedback(this)">
  <h3>Как получилось?</h3>
  <label>Фактическое время, мин<input name="minutes" type="number" min="1" max="10080" value="${f?.minutes||''}"></label>
  <label>Замена или изменение<input name="replacement" maxlength="240" value="${esc(f?.replacement||'')}" placeholder="Например, 1 ч. л. чили вместо 2"></label>
  <div class="feedback-selects">
   <label>Острота для меня<select name="heat"><option value="">Без оценки</option>${feedbackHeat.map(h=>'<option'+(h===f?.heat?' selected':'')+'>'+h+'</option>').join('')}</select></label>
   <label>Показать у шага<select name="step">${r.steps.map((_,j)=>'<option value="'+j+'"'+(j===(f?.step||0)?' selected':'')+'>Шаг '+(j+1)+'</option>').join('')}</select></label>
  </div>
  <label class="picker-stock-option"><input name="repeat" type="checkbox" ${f?.repeat?'checked':''}> Повторить в следующий раз</label>
  <div class="line"><button class="primary" type="submit">Сохранить результат</button><button type="button" onclick="this.closest('form').remove()">Закрыть</button></div>
  <p class="muted" role="status"></p>
 </form>`;
}
function showCookingFeedback(){
 const entry=history.find(x=>x.id===current.id),panel=$('#detail .personal');
 if(!entry||!panel)return;
 if(!panel.querySelector('.cooking-feedback-form'))panel.insertAdjacentHTML('beforeend',feedbackForm(current,entry));
 const form=panel.querySelector('.cooking-feedback-form');
 form.scrollIntoView({block:'center'});
 form.elements.minutes.focus({preventScroll:true});
}
function saveCookingFeedback(form){
 const entry=history.find(x=>x.id===current.id);
 if(!entry)return false;
 const {minutes,replacement,heat,step:linkedStep,repeat}=Object.fromEntries(new FormData(form));
 const feedback=recipeFeedback({feedback:{minutes:Number(minutes),replacement,heat,step:Number(linkedStep),repeat:repeat==='on'}},current);
 if(!feedbackText(feedback)){
  form.querySelector('[role=status]').textContent='Укажите время, изменение или остроту.';
  return false;
 }
 entry.feedback=feedback;
 save('history',history);
 if(tab==='История')render();
 const steps=$('#detail ol');
 if(steps)for(const [j,li] of [...steps.children].entries()){
  li.querySelector('.step-feedback')?.remove();
  li.insertAdjacentHTML('beforeend',recipeFeedbackNote(current,j));
 }
 form.querySelector('[role=status]').textContent='Результат сохранён.';
 return false;
}

function cooked(){history.unshift({id:current.id,date:new Date().toISOString(),p:portions});save('history',history);step=-1;detail();showCookingFeedback()}
function rateRecipe(n){if(n===0)delete ratings[current.id];else ratings[current.id]=n;save('ratings',ratings);detail()}
function menuPage(){let items=menuIngredients();$('#view').innerHTML=`<h2 class="sectiontitle">Моё меню</h2><p class="muted">Соберите несколько блюд. Количество продуктов суммируется по названию и единице измерения. Количество порций можно менять от 1 до 20.</p>${menuNotice?`<p class="muted">${esc(menuNotice)}</p>`:''}<div class="panel">${menu.length?menu.map(x=>{let r=recipes.find(r=>r.id===x.id);return r?`<div class="menurow"><button class="linklike" onclick="openRecipe(${r.id})">${recipeNameMarkup(r,true)}</button><div class="line"><button onclick="menuChange(${r.id},${x.p-1})">−</button><b>${x.p} порц.</b><button onclick="menuChange(${r.id},${x.p+1})">+</button><button aria-label="Удалить" onclick="menuRemove(${r.id})">×</button></div></div>`:''}).join(''):'Пока пусто. Откройте рецепт и добавьте его в меню.'}<div class="line"><button onclick="resetFilters();go('Рецепты')">Добавить блюда</button><button onclick="if(confirm('Очистить меню?')){menu=[];save('menu',menu);render()}">Очистить</button></div></div>${items.length?`<div class="panel"><h3>Общие ингредиенты</h3><ul class="ingredients">${items.map(i=>{let a=available(i);return `<li class="line"><span>${esc(ingredientLabel(i.n))} <small class="muted">${a.type===2?'есть в кладовой':a.type===1?'замена: '+esc(ingredientLabel(a.alt)):'нужно купить'}</small></span><b>${fmt(i.q)} ${esc(i.u)}</b></li>`}).join('')}</ul><p class="muted">Кладовая отмечает наличие, но не учитывает остатки по весу.</p><button class="primary" onclick="menuShop()">Добавить недостающее в покупки</button></div>`:''}`}
function repeatFromHistory(index){
 const entry=history[index];
 const recipe=recipes.find(r=>r.id===entry?.id);
 if(recipe)openRecipe(recipe.id,menuPortions(recipe,entry.p));
}
function historyPage(){
 const rows=history.map((entry,index)=>{
  const r=recipes.find(recipe=>recipe.id===entry.id);
  if(!r)return '';
  const note=notes[r.id]?.trim(),feedback=recipeFeedback(entry,r);
  return `<article class="menurow history-entry">
   <div><button type="button" class="linklike" onclick="openRecipe(${r.id})">${recipeNameMarkup(r,true)}</button>
   <small class="muted">${esc(new Date(entry.date).toLocaleDateString('ru-RU'))} · ${menuPortions(r,entry.p)} порц.${ratings[r.id]?' · ★ '+ratings[r.id]+'/5':''}</small>
   ${note?'<p class="history-note">'+esc(note)+'</p>':''}
   ${feedback&&feedbackText(feedback)?'<p class="history-note">'+esc(feedbackText(feedback))+'</p>':''}</div>
   <div class="history-actions"><button type="button" onclick="repeatFromHistory(${index})">Повторить</button>
   <button type="button" aria-label="Удалить запись" onclick="history.splice(${index},1);save('history',history);render()">×</button></div>
  </article>`;
 }).filter(Boolean);
 $('#view').innerHTML=`<button type="button" onclick="go('Моя книга')">← Моя кулинарная книга</button><section class="page-heading"><h2>История приготовления</h2></section><div class="panel">${rows.length?rows.join(''):'Приготовленные блюда появятся здесь после отметки в рецепте.'}</div>`;
}

const detail11=detail;detail=function(){detail11();if(step>=0)return;let r=current;let e=document.createElement('section');e.className='panel personal';e.innerHTML=`<h3>Моя кухня</h3><div class="line"><button onclick="menuAdd()">＋ В меню (${portions} порц.)</button><button onclick="cooked()">✓ Приготовил</button>${history.some(x=>x.id===r.id)?'<button type="button" onclick="showCookingFeedback()">Мой результат</button>':''}</div><p class="muted">В меню: ${menu.find(x=>x.id===r.id)?.p||0} порц. · приготовлений: ${history.filter(x=>x.id===r.id).length}</p><div class="stars" aria-label="Личная оценка">${[1,2,3,4,5].map(n=>`<button aria-label="Оценка ${n} из 5" aria-pressed="${ratings[r.id]===n}" onclick="rateRecipe(${n})">${n<=(ratings[r.id]||0)?'★':'☆'}</button>`).join('')}<button onclick="rateRecipe(0)">Сбросить</button></div>`;$('#detail').append(e)};

const render11=render;render=function(){if(tab==='Меню'){menuPage();return}if(tab==='История'){historyPage();return}render11()};
$('#modal').addEventListener('close',()=>{if(tab==='Главная'){const n=$('#home-menu-count');if(n)n.textContent=String(menu.length);updateShoppingBadge(shopping)}else if(['Меню','История'].includes(tab))render()});


const ingredientAliases={"варёный рис":"рис варёный","вода горячая":"вода","вода для бульона":"вода","вода для сиропа":"вода","вода ледяная":"вода","кипяток":"вода","лук шалот":"шалот","лук":"репчатый лук","помидор":"помидоры","куриное бедро":"куриные бёдра","капуста":"капуста белокочанная","салат":"салат листовой","пшеничная яичная лапша":"яичная лапша","кимчхи":"кимчи","гочуджан":"кочуджан","гочуджанг":"кочуджан","gochujang":"кочуджан","gochugaru":"кочугару","гочугару":"кочугару","твенджан":"твендян","doenjang":"твендян","лемонграс":"лемонграсс","лимонная трава":"лемонграсс","lemongrass":"лемонграсс","галангал":"галангал","galangal":"галангал","пак чой":"пак-чой","бок-чой":"пак-чой","bok choy":"пак-чой","fish sauce":"рыбный соус","oyster sauce":"устричный соус","kecap manis":"кечап манис","belacan":"белачан","prahok":"прахок","padaek":"падек","ngapi":"нгапи","tamarind":"тамариндовая паста","daikon":"дайкон","tempeh":"темпе","wakame":"сушёная вакаме"};
Object.assign(ingredientAliases,{"кочукару":"кочугару","кочукарy":"кочугару","перец для кимчи":"кочугару","перец для кимчхи":"кочугару","корейский перец для кимчи":"кочугару","перец кочукару":"кочугару","кочудян":"кочуджан","кочуджян":"кочуджан","кочуджянг":"кочуджан","кочхуджан":"кочуджан","дендян":"твендян","денджянг":"твендян","тендян":"твендян","листья кафрского лайма":"листья макрут-лайма","листья каффир-лайма":"листья макрут-лайма","листья кафир-лайма":"листья макрут-лайма","листья макрута":"листья макрут-лайма","кек ап манис":"кечап манис","кекап манис":"кечап манис","кетджап манис":"кечап манис","кетяп манис":"кечап манис","белакан":"белачан","belachan":"белачан","данмён":"бататная лапша танмён","танмьон":"бататная лапша танмён","фунчоза из батата":"бататная лапша танмён","стеклянная лапша из батата":"бататная лапша танмён"});
const ingredientRetailTerms={"кочугару":["перец","красный перец","корейский красный перец","молотый красный перец","хлопья чили","корейский чили"],"кочуджан":["перцовая паста","перечная паста","острая корейская паста","соевая перцовая паста"],"твендян":["соевая паста","ферментированная соевая паста","тяй"],"кечап манис":["сладкий соевый соус","густой сладкий соевый соус"],"белачан":["креветочная паста"],"креветочная паста":["тераси","капи","мам том","shrimp paste"],"багунг аламанг":["креветочная паста"],"бататная лапша танмён":["фунчоза","крахмальная лапша","стеклянная лапша"],"стеклянная лапша из маша":["фунчоза","крахмальная лапша"],"листья макрут-лайма":["листья лайма","каффир лайм","кафрский лайм"],"ссамджан":["самдян","самджянг","соево-перцовая паста"],"лемонграсс":["лимонное сорго","цимбопогон"]};
const ingredientLabels={"кочугару":"Корейский красный перец (кочукару)","кочуджан":"Корейская перцовая паста (кочудян)","твендян":"Корейская соевая паста (дендян)","кечап манис":"Индонезийский сладкий соевый соус (кечап манис)","листья макрут-лайма":"Листья кафрского лайма (макрут)","бататная лапша танмён":"Стеклянная лапша из батата (танмён)","белачан":"Малайзийская креветочная паста (белачан)"};
Object.assign(ingredientLabels,{"падек":"Лаосская ферментированная рыбная приправа (падек)","прахок":"Камбоджийская ферментированная рыбная паста (прахок)","нгапи":"Бирманская ферментированная паста (нгапи)","багунг аламанг":"Филиппинская креветочная паста (багунг аламанг)","нам прик пао":"Тайская жареная паста чили (нам прик пао)","ныок чам":"Вьетнамский кисло-сладкий рыбный соус (ныок чам)","крёынг жёлтый":"Камбоджийская жёлтая пряная паста (крёынг)","до чуа":"Маринованные морковь и редька (до чуа)","кая":"Кокосово-яичный крем (кая)","лонтонг готовый":"Готовый прессованный рис (лонтонг)","келуак пищевой обработанный":"Обработанные пищевые семена келуака","галангал":"Корень галангала","лемонграсс":"Лимонное сорго (лемонграсс)","дайкон":"Белая редька (дайкон)","пак-чой":"Китайская листовая капуста (пак-чой)","китайская брокколи":"Китайская брокколи (гайлан)","водяной шпинат":"Водяной шпинат (кангконг)","вьетнамская мята":"Вьетнамская мята (рау рам)","горькая дыня":"Горькая дыня (момордика)","таро":"Клубни таро (колоказия)","батат":"Сладкий картофель (батат)","чайот":"Мексиканский огурец (чайот)","бамия":"Бамия (окра)","темпе":"Ферментированные соевые бобы (темпе)","сушёная вакаме":"Сушёные водоросли вакаме (миок)","бататная лапша нэнмён":"Крахмальная лапша для холодного супа (нэнмён)","гречневая лапша нэнмён":"Гречневая лапша для холодного супа (нэнмён)","рисовые клецки тток":"Рисовые клёцки (тток)","рисовые клецки чорэнъи":"Фигурные рисовые клёцки (чорэнъи)","рыбные лепёшки омок":"Рыбные лепёшки (омок)","маш":"Бобы мунг (маш)","маш очищенный":"Очищенные бобы мунг (маш)","крахмал маша":"Крахмал бобов мунг (маш)","ферментированные чайные листья":"Ферментированные чайные листья (лапхет)","сушёные цветки анчана пищевые":"Пищевые сушёные цветки клитории (анчан)","сушёный зизифус":"Сушёные китайские финики (зизифус)","белый древесный гриб":"Белый древесный гриб (тремелла)","шиитаке":"Грибы шиитаке","зира":"Кумин (зира)","аннато":"Семена аннато (ачоте)","сок каламанси":"Сок цитруса каламанси","самбал":"Острая паста чили (самбал)","паста массаман":"Паста для тайского карри массаман","панэнг карри-паста":"Паста для тайского карри панэнг","кимчи":"Корейские ферментированные овощи (кимчи)","хойсин":"Китайский густой сладковатый соус (хойсин)","ссамджан":"Корейская соево-перцовая паста (ссамджан)","листья периллы":"Листья периллы (ккэннип)","молотые семена периллы":"Молотые семена периллы (тыльккэ-кару)"});
Object.assign(ingredientLabels,{"светлый соевый соус":"Светлый соевый соус (шэнчоу)","тёмный соевый соус":"Тёмный соевый соус (лаочоу)","соевый соус для супа":"Корейский соевый соус для супов (кук-канджан)"});
function ingredientLabel(n){let k=ingredientKey(n),label=ingredientLabels[k]||k;return label.charAt(0).toUpperCase()+label.slice(1)}
Object.assign(ingredientAliases,{
 'giấm tỏi ớt':'рисовый уксус с чесноком и чили',
 'giam toi ot':'рисовый уксус с чесноком и чили'
});
ingredientLabels['рисовый уксус с чесноком и чили']='Рисовый уксус с чесноком и чили (Giấm tỏi ớt)';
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
const chinesePantryByKey=new Map(),ingredientAliasesByKey=new Map();
for(const entry of chinesePantry){
 const key=ingredientKey(entry.n);
 if(!chinesePantryByKey.has(key))chinesePantryByKey.set(key,entry);
}
for(const [alias,name] of Object.entries(ingredientAliases)){
 const key=ingredientKey(name);
 if(!ingredientAliasesByKey.has(key))ingredientAliasesByKey.set(key,[]);
 ingredientAliasesByKey.get(key).push(alias);
}
function ingredientUnit(u){return /^(шт\.?|штук[аи]?)$/i.test(String(u).trim())?'шт.':String(u).trim()}
function ingredientDescription(n){return descriptions[ingredientKey(n)]||descriptions[n]||''}
function ingredientSub(n){const k=ingredientKey(n);return ingredientShoppingNotes[k]?.replacement||subs[k]||subs[n]||''}
const ingredientSearchCache=new Map(),recipeSearchCache=new Map();
function ingredientSearch(n){
 if(ingredientSearchCache.has(n))return ingredientSearchCache.get(n);
 const k=ingredientKey(n),p=chinesePantryByKey.get(k);
 const aliases=ingredientAliasesByKey.get(k)||[];
 const value=normalizeText([n,k,ingredientLabel(k),p?.zh,p?.search,...(ingredientRetailTerms[k]||[]),...(ingredientShoppingNotes[k]?.labels||[]),...aliases].join(' '));
 ingredientSearchCache.set(n,value);
 return value;
}
// 0.32: search by names, actual products, cooking technique and time.
function searchWords(s){
 const text=normalizeText(s).replace(/\p{Script=Latin}\p{M}*/gu,word=>word.normalize('NFD').replace(/\p{M}/gu,'').replace('đ','d'));
 return text.replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
const searchForms=[[/^морков(?:ь|и|кой|ка|ку)$/,'морков'],[/^кальмар(?:а|у|ом|е|ы|ов|ам|ами|ах)?$/,'кальмар'],[/^(курица|курицы|курицей|курицу|куриный|куриное)$/,'куриц'],[/^(свинина|свинины|свининой|свинину)$/,'свинин'],[/^(говядина|говядины|говядиной|говядину)$/,'говядин'],[/^(креветки|креветок|креветками|креветка)$/,'кревет'],[/^(лапша|лапши|лапшой|лапшу)$/,'лапш'],[/^(рис|риса|рисом)$/,'рис'],[/^(грибы|грибов|грибами|гриб)$/,'гриб'],[/^(кисло|кислый|кислым)$/,'кисл'],[/^(сладкий|сладкая|сладкое|сладким)$/,'сладк']];
function searchToken(t){for(const [re,v] of searchForms)if(re.test(t))return v;return t}
let lastSearch=null;
function recipeQuery(term){
 if(lastSearch?.raw===term)return lastSearch;
 let text=normalizeText(term),max=Infinity,withoutMeat=false,spicy=false;
 text=text.replace(/(?:^|\s)без\s+(?:мяса|мясных\s+продуктов)(?=\s|$|[,;!?])/g,()=>{withoutMeat=true;return ' '});
 text=text.replace(/(?:^|\s)остр(?:ый|ая|ое|ые|ого|ую|ым)(?=\s|$|[,;!?])/g,()=>{spicy=true;return ' '});
 text=text.replace(/(?:^|\s)до\s+(\d{1,4})\s*(минут(?:ы|у)?|мин\.?|час(?:а|ов)?|ч\.?)(?=\s|$|[,;!?])/g,(_,n,u)=>{max=Math.min(max,Number(n)*(/^(час|ч)/.test(u)?60:1));return ' '});
 const words=searchWords(text).split(' ').filter(t=>t&&!['с','со','из','в','во','на','и'].includes(t));
 return lastSearch={raw:term,max,withoutMeat,spicy,phrase:words.join(' '),tokens:words.map(searchToken)};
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
 const index={title,text:searchWords([title,r.searchTerms,r.c,...recipeRegions(r),recipeType(r),r.banchan?'панчан панчаны банчан банчаны 반찬 banchan':'',...r.ing.map(i=>ingredientSearch(i.n)),...technique].join(' '))};
 recipeSearchCache.set(r.id,index);return index;
}
function recipeHasMeat(r){
 return r.ing.some(i=>/мяс|кур|свин|говяж|говядин|баран|бульон мяс|бульон гов|бульон кур|бекон|ветчин|сал[оа]|желатин|колбас|утк|гус|фарш|индейк|теляти|бульон(?! овощ| гриб| рыб)/.test(ingredientKey(i.n)));
}
function matchesRecipe(r,term){
 const p=recipeQuery(term);
 return recipeTotalMinutes(r)<=p.max&&(!p.withoutMeat||!recipeHasMeat(r))&&(!p.spicy||heatLevel(r)>0)&&(!p.tokens.length||p.tokens.every(t=>recipeSearchIndex(r).text.includes(t)));
}
function recipeSearchRank(r,term){const p=recipeQuery(term),title=recipeSearchIndex(r).title;if(!p.tokens.length)return 0;return (p.phrase&&title.includes(p.phrase)?100:0)+p.tokens.filter(t=>title.includes(t)).length*5;}
function normalizeUserIngredients(){fav=[...new Set((Array.isArray(fav)?fav:[]).filter(Number.isInteger))];pantry=[...new Set((Array.isArray(pantry)?pantry:[]).filter(x=>typeof x==='string'&&x.trim()).map(ingredientKey).filter(pantryEligible))];let merged=new Map();for(let i of (Array.isArray(shopping)?shopping:[])){if(!i||typeof i.n!=='string'||typeof i.u!=='string'||!Number.isFinite(i.q)||i.q<0)continue;let n=ingredientKey(i.n),u=ingredientUnit(i.u),k=JSON.stringify([n,u,!!i.done]);let parts=validRecipeParts(i,n,u),menuParts=validMenuParts(i,parts);if(merged.has(k)){let x=merged.get(k);x.q+=i.q;for(const [key,q] of Object.entries(parts))x.recipeParts[key]=(x.recipeParts[key]||0)+q;for(const [key,q] of Object.entries(menuParts))x.menuParts[key]=(x.menuParts[key]||0)+q}else merged.set(k,{...i,n,u,done:!!i.done,recipeParts:parts,menuParts})}shopping=[...merged.values()];save('pantry',pantry);save('shopping',shopping)}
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
recipeLabels[74]='Nước chấm — кисло-сладкий рыбный соус';
recipeLabels[108]='Đồ chua — маринованные морковь и дайкон';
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
const recipeTiming=new Map([
 [1,[25,55,85,'Замочите рисовую лапшу. Овощи, тофу и соус можно подготовить, пока она размягчается.',30,60]],
 [121,[40,190,190,'Поставьте говяжий бульон. Лапшу подготовьте ближе к подаче.']],
 [1309,[25,85,85,'Поставьте куриный бульон, затем подготовьте зелень и лапшу.']],
 [2459,[10,730,730,'Заранее поставьте уксус с чесноком и чили в холодильник на 12 часов.']],
 [2469,[30,415,535,'Замочите клейкий рис на 6–8 часов. Маш можно замочить параллельно.']],
 [2482,[30,415,535,'Замочите клейкий рис на 6–8 часов.']],
 [2493,[15,200,260,'Первым приготовьте желе: ему нужно 3–4 часа в холодильнике.']],
 [2516,[15,85,145,'Приготовьте морковчу и уберите в холодильник на 1–2 часа.']],
 [2517,[15,555,810,'Замочите соевые бобы в холодильнике на 8–12 часов.']],
 [2527,[20,45,45,'Приготовьте камди-ча. Поставьте в холодильник на 20 минут.']],
 [2529,[25,65,95,'Приготовьте рыбу и заправьте салат. Охладите на 30–60 минут.']],
 [2531,[25,50,50,'Оставьте заправленную фунчозу в холодильнике на 20 минут.']]
]);
const timingCache=new WeakMap();
function recipeTime(r){
 if(timingCache.has(r))return timingCache.get(r);
 const curated=recipeTiming.get(r.id);
 const text=r.timeNote||'';
 const duration=/(\d+)\s*(ч(?:ас(?:а|ов)?)?|мин(?:ут[аы]?)?)(?![а-я])(?:\s+(\d+)\s*мин)?/gi;
 const minutes=(n,u,tail)=>Number(n)*(u.startsWith('ч')?60:1)+Number(tail||0);
 let time={max:r.m,min:r.m,active:0,waiting:0};
 if(curated){
  const [active,min,max,prep,waitMin=min-active,waitMax=max-active]=curated;
  time={active,min,max,prep,waitMin,waitMax};
 }else{
  const header=text.match(/(?:всего(?: около| ориентировочно)?|^время(?: около)?|^около)\s+(?=\d)([^,;.!]+)/im)?.[1];
  const ranges=header&&[...header.matchAll(duration)].map(m=>minutes(m[1],m[2],m[3]));
  const shortRange=header?.match(/^(\d+)\s*[–—-]\s*(\d+)\s*(ч|мин)/);
  if(ranges?.length){
   time.min=shortRange?minutes(shortRange[1],shortRange[3]):ranges[0];
   time.max=ranges.at(-1);
   const active=text.match(/активн[а-я]*\s*(?:работа\s*)?(?:около\s*)?(\d+)(?:\s*[–—-]\s*(\d+))?\s*мин/i);
   if(active){
    time.active=Number(active[1]);
    time.activeMax=Number(active[2]||active[1]);
    time.waitMin=Math.max(0,time.min-time.activeMax);
    time.waitMax=Math.max(0,time.max-time.active);
   }
  }else if(!text){
   for(const sentence of preparationNotes(r)){
    const wait=sentence.match(/(?:замочите|маринуйте|выдержите|оставьте|уберите|дайте постоять)[^.!?]{0,100}?\b(\d+)\s*(?:[–—-]\s*(\d+)\s*)?(час(?:а|ов)?|минут[уы]?|суток|дня|дней)(?![а-я])/i);
    if(/по желанию|храните|подач[еи] в течение/i.test(sentence))continue;
    if(/(?:замочите|маринуйте|выдержите|оставьте|уберите)[^.!?]{0,100}на ночь/i.test(sentence)&&time.max<480){
     time={min:480,max:480,waiting:480,prep:sentence};
     continue;
    }
    if(!wait)continue;
    const factor=wait[3].startsWith('час')?60:wait[3].startsWith('мин')?1:1440;
    const minimum=Number(wait[1])*factor,maximum=Number(wait[2]||wait[1])*factor;
    if(maximum>=30&&maximum>=time.max&&maximum>time.waiting){
     time={min:Math.max(r.m,minimum),max:Math.max(r.m,maximum),waiting:maximum,prep:sentence};
    }
   }
  }
 }
 timingCache.set(r,time);
 return time;
}
function recipeTotalMinutes(r){return recipeTime(r).max}
function durationLabel(min,max=min){
 if(max<60)return (min===max?min:min+'–'+max)+' мин';
 if(min>=60&&min%60===0&&max%60===0)return (min===max?min/60:min/60+'–'+max/60)+' ч';
 const format=n=>n<60?n+' мин':Math.floor(n/60)+' ч'+(n%60?' '+n%60+' мин':'');
 return min===max?format(min):format(min)+' – '+format(max);
}
function recipeTimeMarkup(r,compact=false){
 const t=recipeTime(r);
 const total=t.waiting?'От '+durationLabel(t.min):'≈ '+durationLabel(t.min,t.max);
 const split=t.active?'Активно '+durationLabel(t.active,t.activeMax||t.active)+' · ожидание '+durationLabel(t.waitMin,t.waitMax):
  t.waiting?'Проверьте выдержку в шагах':'';
 return '<span class="recipe-time-total">'+total+'</span>'+(split?'<small class="recipe-time-split">'+split+'</small>':
  compact?'':'<small class="recipe-time-split">Время по рецептуре. Активная работа отдельно не оценена.</small>');
}

function preparationNotes(r){let result=[];for(const s of r.steps){for(const sentence of s.split(/(?<=[.!?])\s+/)){if(/замоч|марину|выдерж|оставьте.*(?:минут|час)|охладите.*застыв|уберите.*застыв|дайте.*застыв|ферментац|вкус будет развиваться/i.test(sentence))result.push(sentence.trim())}}return [...new Set(result)]}
function groupIngredient(i,r){if(typeof i.group==='string'&&i.group.trim())return i.group;let n=ingredientKey(i.n);if(/^(?:вода|соль|сахар|масло|сок лайма|рыбный соус|соевый соус|уксус|чеснок|имбирь|чили|кунжутное масло|пальмовый сахар|коричневый сахар)$/.test(n)||/соус|паста|перец|карри|кочугару|куркума|кориандр|зира|сироп|белачан|прахок|падек|нгапи/.test(n))return 'Приправы и жидкости';return 'Основные продукты'}
function prepChecklist(r){return r.ing.map((i,j)=>`<p><label class="ingredient-check"><input type="checkbox" ${prepared.has(j)?'checked':''} onchange="checkIngredient(${j},this.checked)">${esc(ingredientLabel(i.n))} — ${fmt(i.q*portions/(r.baseP||2))} ${esc(i.u)}${i.role==='optional'?' · Необязательно':i.group?' · '+esc(i.group):''}</label></p>`).join('')}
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
function resumeCooking(){repeatCooking=false;unlockKitchenAudio();let s=cookingSession,r=recipes.find(r=>r.id===s?.id);if(!r||!Number.isInteger(s.step)||s.step<0||s.step>=r.steps.length){clearCooking();return}current=r;portions=Number.isInteger(s.p)&&s.p>=1&&s.p<=20?s.p:(r.baseP||2);prepared=new Set(Array.isArray(s.prepared)?s.prepared:[]);step=s.step;if(!$('#modal').open){recipeReturn={tab,y:window.scrollY||0};$('#modal').showModal()}detail();$('#modal').scrollTop=0;keepScreen()}
function beginCooking(){
 if(cookingSession?.id===current.id&&!repeatCooking){resumeCooking();return}
 if(cookingSession){
  const message=cookingSession.id===current.id?'Начать заново с выбранным количеством порций? Незавершённое приготовление будет заменено.':'Заменить незавершённое приготовление другого блюда?';
  if(!confirm(message))return;
  clearCooking();prepared=new Set();
 }
 repeatCooking=false;unlockKitchenAudio();step=0;detail();$('#modal').scrollTop=0;
}
function leaveCooking(){saveCooking();step=-1;$('#modal').close();releaseScreen();renderResumeBanner()}
function cookingBack(){if(step>0){step--;detail();$('#modal').scrollTop=0}else leaveCooking()}
function cookingNext(){if(step+1>=current.steps.length){if(confirm('Завершить приготовление?'))cooked()}else{step++;detail();$('#modal').scrollTop=0}}
function renderResumeBanner(){let old=$('#resume-cooking');if(old)old.remove();if(!cookingSession)return;let r=recipes.find(r=>r.id===cookingSession.id);if(!r)return;let e=document.createElement('section');e.id='resume-cooking';e.className='panel resume-cooking';let p=document.createElement('p');p.textContent=recipeLabel(r)+' · шаг '+(cookingSession.step+1)+' из '+r.steps.length;let b=document.createElement('button');b.className='primary';b.textContent='Продолжить готовить';b.onclick=resumeCooking;e.append(p,b);const slot=tab==='Главная'&&$('#home-resume-slot');if(slot)slot.append(e);else $('#view').prepend(e)}
const render13=render;render=function(){render13();renderResumeBanner()};
const cooked13=cooked;cooked=function(){if(cookingSession?.id===current.id)clearCooking();releaseScreen();repeatCooking=false;cooked13();if(['Главная','История','Моя книга'].includes(tab))render();else renderResumeBanner()};
// 0.31: quick quantities beside the instruction; never infer how much a step consumes.
function cookingIngredientReference(r){
 const groups=new Map();
 for(const i of r.ing){const g=groupIngredient(i,r);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(i)}
 return '<details class="cooking-ingredients"><summary>Ингредиенты · '+portions+' порц.</summary><p class="muted">Количество на выбранные порции, не на отдельный шаг. Если продукт используется несколько раз, следуйте инструкции.</p>'+[...groups].map(([g,items])=>'<h4>'+esc(g)+'</h4><ul>'+items.map(i=>'<li><span>'+esc(ingredientLabel(i.n))+'</span><b>'+fmt(i.q*portions/(r.baseP||2))+' '+esc(i.u)+'</b></li>').join('')+'</ul>').join('')+'</details>';
}
const detail13=detail;detail=function(){if(step<0)detail13();let p=$('#detail');if(step<0){releaseScreen();for(const b of p.querySelectorAll('button'))if(b.textContent.trim()==='Начать готовить'){b.removeAttribute('onclick');b.onclick=beginCooking}if(cookingSession?.id===current.id){let b=document.createElement('button');b.className='primary';b.textContent='Продолжить с шага '+(cookingSession.step+1);b.onclick=resumeCooking;p.querySelector('h1').after(b)}return}
 saveCooking();
 const r=current;
 const times=suggestedTimes(r.steps[step]);
 p.innerHTML=`<section class="cooking-mode">
  <div class="cooking-scroll" role="region" aria-label="Текущий шаг и таймеры" tabindex="0">
   <div class="cooking-top">
    <h2>${recipeNameMarkup(r)}</h2>
    <button type="button" class="cooking-exit" onclick="leaveCooking()">Сохранить и выйти</button>
   </div>
   <div class="cooking-step-card">
    <div class="cooking-step-number"><strong>Шаг ${step+1}</strong><span>из ${r.steps.length}</span></div>
    <progress max="${r.steps.length}" value="${step+1}" aria-label="Шаг ${step+1} из ${r.steps.length}"></progress>
    <p class="cooking-instruction">${esc(scaledStep(r.steps[step]))}</p>
    ${recipeFeedbackNote(r,step)}
    ${portions!==(r.baseP||2)?`<small class="muted">${esc(portionNote(r))}</small>`:''}
    ${times.length?'<div id="suggested-timers" class="cooking-step-timers" aria-label="Таймеры этого шага"></div>':''}
   </div>
   <section class="panel cooking-timers">
    <h3>${uiIcon('clock')} Таймеры</h3>
    <div id="kitchen-timers"></div>
    <details class="cooking-custom-timer"><summary>Свой таймер</summary>
     <div class="kitchen-custom">
      <input id="kitchen-label" aria-label="Название таймера" placeholder="Название таймера" maxlength="120">
      <input id="kitchen-minutes" type="number" min="1" max="1440" value="5" aria-label="Минуты">
      <button type="button" onclick="customKitchenTimer()">Старт</button>
     </div>
     <p class="muted">Таймеры сохраняются, но звук и вибрация зависят от браузера. При закрытом приложении сигнал не гарантирован.</p>
    </details>
   </section>
   ${cookingIngredientReference(r)}
   <details class="panel" ${step===0&&prepared.size<r.ing.length?'open':''}>
    <summary>Подготовка продуктов · <span id="preparedCount">${prepared.size} / ${r.ing.length}</span></summary>
    ${step===0?'<p class="muted">Проверьте нарезку, отмерьте продукты и смешайте заправки по рецепту. Не смешивайте сырые и готовые продукты.</p>':''}
    ${prepChecklist(r)}
   </details>
   <div class="line"><small id="wake-status"></small><button type="button" id="wake-toggle" onclick="toggleWake()">Выключить</button></div>
  </div>
  <div class="cooking-nav" role="group" aria-label="Управление шагами">
   <button type="button" onclick="cookingBack()">${step===0?'← Выйти':'← Назад'}</button>
   <span class="cooking-nav-count" aria-hidden="true">${step+1} / ${r.steps.length}</span>
   <button type="button" class="primary" onclick="cookingNext()">${step+1===r.steps.length?'Завершить':'Далее →'}</button>
  </div>
 </section>`;
 if(times.length){
  const suggested=$('#suggested-timers');
  const label=recipeLabel(r).split(' (')[0]+' · шаг '+(step+1);
  for(const time of times){
   const button=document.createElement('button');
   button.type='button';
   button.textContent='⏱ '+time.label;
   button.setAttribute('aria-label','Запустить таймер: '+time.label);
   button.onclick=()=>addKitchenTimer(time.seconds,label+' · '+time.label);
   suggested.append(button);
  }
  if(times.some(time=>/[–—-]/.test(time.label))){
   const note=document.createElement('small');
   note.textContent='Для диапазона таймер ставится на верхнюю границу.';
   suggested.append(note);
  }
 }
 renderKitchenTimers();
 keepScreen();
 showWakeStatus();
};
$('#modal').addEventListener('close',()=>{if(step>=0){saveCooking();step=-1}recipeTrail.length=0;releaseScreen();renderResumeBanner();const prev=recipeReturn;recipeReturn=null;if(prev?.tab===tab)window.scrollTo(0,prev.y)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){tickKitchenTimers();keepScreen()}});
setInterval(tickKitchenTimers,500);


const nav15=nav;nav=function(){nav15();for(const b of $('#nav').querySelectorAll('button')){if(b.classList.contains('active'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}};
const uiPages={'Рецепты':['Каталог рецептов','Выберите кухню, блюдо или продукты.'],'Мои продукты':['Моя кладовая','Отметьте продукты дома и найдите подходящие блюда.'],'Избранное':['Избранное','Ваши сохранённые рецепты.'],'Покупки':['Покупки','Соберите всё необходимое для готовки.'],'Справочник':['Справочник','Ингредиенты, история и региональные кухни Азии.']};

const render15=render;render=function(){render15();let v=$('#view');v.dataset.page=tab;if(tab==='Рецепты'&&cuisineTheme(country)){v.insertAdjacentHTML('afterbegin',cuisineHeading(country))}else if(uiPages[tab]){let h=document.createElement('section');h.className='page-heading';let title=document.createElement('h2'),desc=document.createElement('p');title.textContent=uiPages[tab][0];desc.textContent=uiPages[tab][1];h.append(title,desc);v.prepend(h)}if(tab==='Рецепты'){let s=v.querySelector('.stats');if(s)s.remove()}if(tab==='Мои продукты'){let panel=v.querySelector('#panq')?.closest('.panel');if(panel){let label=document.createElement('p');label.className='pantry-count';label.id='pantry-count';panel.querySelector('#selected').before(label);updatePantryCount()}}};
function updatePantryCount(){let e=$('#pantry-count');if(e)e.textContent='Выбрано продуктов: '+pantry.length}
const chips15=chips;chips=function(){chips15();updatePantryCount();let e=$('#chips');if(e&&!e.children.length)e.textContent='Нет подходящих продуктов. Попробуйте другое название.'};
const list15=list;list=function(){list15();let e=$('#results');if(!e)return;let p=e.querySelector(':scope > p');if(p)p.setAttribute('role','status');for(const tile of e.querySelectorAll('.tile')){let h=tile.querySelector('h2');if(h){let name=h.textContent,idx=name.lastIndexOf(' (');if(idx>0&&name.endsWith(')')){h.textContent=name.slice(0,idx);let alt=document.createElement('span');alt.className='dish-original';alt.textContent=name.slice(idx+2,-1);h.append(alt)}}let favorite=tile.querySelector('button[aria-label="Избранное"]');if(favorite){favorite.setAttribute('aria-pressed',String(favorite.textContent.trim()==='♥'))}}};



function recipeType(r){return ({'Соус':'Соусы','Закуски':'Закуска'})[r.t]||r.t}
function recipeRegions(r){return Array.isArray(r.regions)&&r.regions.length?r.regions:[r.r]}
function fixedRecipeInfo(r){return portionNote(r)}
const detailChina=detail;detail=function(){detailChina();if(step>=0||!current?.fixedPortions)return;let r=current,p=$('#detail');let intro=p.querySelector('.recipe-intro');if(intro&&r.intro)intro.textContent=r.intro;let note=p.querySelector('.prep-notes');if(note&&r.timeNote){let e=document.createElement('p');e.textContent='Исходная рецептура: '+r.timeNote.replace(/\*\*/g,'');note.prepend(e)}for(const e of p.querySelectorAll('p.muted'))if(e.classList.contains('recipe-scaling-note'))e.textContent=fixedRecipeInfo(r);let section=document.createElement('details');section.className='panel recipe-extra';let title=document.createElement('summary');title.textContent='Исходные количества и источники';let details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Оригинальная разбивка ингредиентов';pre.style.whiteSpace='pre-wrap';pre.textContent=r.originalIngredients;details.append(summary,pre);section.append(title,details);let status=document.createElement('p');status.className='muted';status.textContent=r.sourceStatus||'Статус проверки источников не указан.';section.append(status);for(const u of r.sources||[]){if(!/^https:\/\//.test(u))continue;let a=document.createElement('a');a.href=u;a.textContent=u;a.target='_blank';a.rel='noopener noreferrer';a.style.display='block';a.style.overflowWrap='anywhere';section.append(a)}p.append(section)};

const detailChinaNotes=detail;detail=function(){detailChinaNotes();if(step>=0||!current?.fixedPortions)return;let r=current,p=$('#detail');let advice=p.querySelector('.recipe-advice');if(r.recipeAdvice&&advice){advice.replaceChildren();let h=document.createElement('summary'),t=document.createElement('p');h.textContent='Ошибки и замены';t.textContent=r.recipeAdvice.replace(/^Ошибки и замены\.\s*/,'');advice.append(h,t)}for(const [title,value] of [['Оборудование',r.equipment],['Подача и хранение',r.storage]]){if(!value)continue;let section=document.createElement('details');section.className='panel';let summary=document.createElement('summary'),text=document.createElement('p');summary.textContent=title;text.textContent=value.replace(/^(Оборудование|Хранение|Подача и хранение)\.\s*/,'');section.append(summary,text);p.append(section)}};

// 0.21 — stock first: categories, separate product picker and separate recipe matching.
let pantryScreen='stock',pantryStockGroup='',pantryStockQuery='',pantryEditorQuery='',pantryEditorGroup='',pantryNotice='',pantryRecipeLimit=24,pantryRecipeSignature='';
function pantryGroupLabel(group){
 if(group==='Рыба и морепродукты')return 'Сушёные морепродукты и консервы';
 if(group==='Овощи и зелень')return 'Овощные запасы';
 return group;
}
const pantryGroupOrder=['Соусы и пасты','Специи и приправы','Мясо и птица','Овощи и зелень','Рис, лапша и мука','Рыба и морепродукты','Соевые продукты','Прочее'];
const pantryStockGroupOrder=[
 'Соусы и пасты','Специи и приправы','Овощи и зелень','Рис, лапша и мука',
 'Бобовые','Соевые продукты','Рыба и морепродукты','Водоросли',
 'Орехи, семена и сухофрукты','Кокосовые и молочные запасы',
 'Для выпечки и десертов','Чай, кофе и напитки','Прочее'
];
const pantryGroupIcons={
 'Соусы и пасты':'bottle','Специи и приправы':'leaf','Мясо и птица':'meat',
 'Овощи и зелень':'carrot','Рис, лапша и мука':'grain','Рыба и морепродукты':'fish',
 'Соевые продукты':'bean','Бобовые':'bean','Водоросли':'seaweed',
 'Орехи, семена и сухофрукты':'nut','Кокосовые и молочные запасы':'bottle',
 'Для выпечки и десертов':'whisk','Чай, кофе и напитки':'cup'
};
const pantryGroupPaths={bottle:'M9 3h6v5l3 4v8H6v-8l3-4z M6 14h12 M6 18h12',leaf:'M20 4C8 3 3 9 5 16c7 5 14 0 15-12z M4 21l10-10',meat:'M7 16c-4-1-4-6-1-9 4-5 11-5 14-1 3 5-2 10-7 11l-2 3H7l-2-2z M13 8c2-2 5 0 3 2-1 2-5 1-3-2z',carrot:'M15 5l4-3 M16 6l6-1 M17 8l5 3 M16 8c-3-3-7 0-8 3L3 22l12-6c4-2 5-5 1-8z M8 14l3 2 M12 9l3 2',grain:'M12 22V3 M12 8C7 8 5 5 5 3c5 0 7 3 7 5z M12 12c5 0 7-3 7-5-5 0-7 3-7 5z M12 16c-5 0-7-3-7-5 5 0 7 3 7 5z M12 20c5 0 7-3 7-5-5 0-7 3-7 5z',fish:'M3 12c5-7 11-7 15-2l4-3v10l-4-3c-4 5-10 5-15-2z M8 11h.01',bean:'M8 3c6-1 4 5 8 6 6 1 7 6 3 10-5 5-12 1-15-4C1 9 3 4 8 3z M9 5c-1 4 1 6 4 8',box:'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 5 9-5 M12 12v10',
 seaweed:'M7 21c-6-5 5-9 0-17 M12 21c-6-5 5-11 0-19 M17 21c-6-5 5-9 0-17',
 nut:'M7 20C3 18 2 14 4 11c2-3 5-2 6-5 2-4 7-5 10-1 3 4 1 8-3 9-3 1-3 4-5 6-1 1-3 1-5 0z',
 whisk:'M3 22l7-7m0 0c-6-6 2-11 10-13 0 8-4 17-10 13zm0 0 7-9',
 cup:'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M17 10h3a2 2 0 0 1 0 4h-3 M3 22h17 M8 5V3 M13 5V2'
};
function pantryGroupIcon(group){return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+pantryGroupPaths[pantryGroupIcons[group]||'box']+'"/></svg>'}
const ingredientRecipeIndex=new Map();
for(const r of recipes){
 for(const n of new Set(r.ing.map(i=>ingredientKey(i.n)))){
  if(!ingredientRecipeIndex.has(n))ingredientRecipeIndex.set(n,[]);
  ingredientRecipeIndex.get(n).push(r);
 }
}
function pantryCandidates(mode,term='',group=''){
 const query=searchWords(term);
 const words=query.split(' ').filter(Boolean);
 const source=(mode==='manage'?pantry:allIng.filter(n=>!basic.includes(n)&&!pantry.includes(n))).filter(pantryEligible);
 const matches=source.filter(n=>(!group||pantryCategory(n)===group)&&words.every(word=>searchWords(ingredientSearch(n)).includes(word)));
 return matches.sort((a,b)=>{
  if(!words.length&&mode==='add'){
   const popularity=(ingredientRecipeIndex.get(b)?.length||0)-(ingredientRecipeIndex.get(a)?.length||0);
   if(popularity)return popularity;
  }
  if(query){
   const rank=n=>{
    const name=searchWords(ingredientLabel(n));
    const canonical=searchWords(ingredientKey(n));
    if(name===query||canonical===query)return 3;
    if(ingredientKey(query)===ingredientKey(n))return 2;
    return Number(name.startsWith(query)||canonical.startsWith(query));
   };
   const difference=rank(b)-rank(a);
   if(difference)return difference;
  }
  return ingredientLabel(a).localeCompare(ingredientLabel(b),'ru');
 });
}

function pantryMatchButtons(counts){return [['exact','Всё есть'],['ready','С заменами'],['near','Не хватает 1–2'],['smart','Только приправы'],['all','Все блюда']].map(([k,label])=>'<button type="button" class="'+(matchMode===k?'active':'')+'" aria-pressed="'+(matchMode===k)+'" onclick="setPantryMatch(\''+k+'\')"><b>'+counts[k]+'</b><span>'+label+'</span></button>').join('')}
function setPantryMatch(mode){if(!['all','exact','ready','near','smart'].includes(mode))return;matchMode=mode;list()}
function productCardButton(n){
 return '<button type="button" class="product-card-link" data-product-card="'+esc(n)+'" aria-haspopup="dialog"><span>'+esc(ingredientLabel(n))+'</span><span class="recipe-info-icon" aria-hidden="true">ⓘ</span></button>';
}
function pantryProductRows(items,mode){
 return items.map(n=>{
  const manage=mode==='manage';
  const action=manage?'Убрать: ':'Добавить: ';
  const data=manage?'data-pantry-remove="'+pantry.indexOf(n)+'"':'data-pantry-add="'+allIng.indexOf(n)+'"';
  const group=pantryCategory(n);
  return '<div class="pantry-product-row"><span class="pantry-item-icon" aria-hidden="true">'+pantryGroupIcon(group)+'</span>'+productCardButton(n)+'<button type="button" class="pantry-item-action" '+data+' aria-label="'+esc(action+ingredientLabel(n))+'">'+(manage?'−':'+')+'</button></div>';
 }).join('');
}

function pantryIdeasMarkup(){
 if(pantryScreen!=='stock'||pantryStockGroup||pantryStockQuery.trim())return '';
 const list=recipes.filter(r=>!['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r))).map(r=>({r,c:coverage(r)})).filter(({c})=>c.total>0&&c.exact+c.alt>0&&(c.missing.length<=2||pantryMatch(c,'smart'))&&coveragePercent(c)>=50).sort((a,b)=>compareCoverage(a.c,b.c)||b.c.exact-a.c.exact||recipeTotalMinutes(a.r)-recipeTotalMinutes(b.r)).slice(0,3);
 if(!list.length)return '<p class="pantry-ideas-empty muted">'+(pantry.length?'Добавьте ещё продукты, чтобы увидеть близкие к готовности блюда.':'Отметьте продукты дома — здесь появятся подходящие блюда.')+'</p>';
 return '<section class="pantry-ideas"><div class="featured-heading"><h2 class="sectiontitle">Из ваших запасов</h2><button type="button" onclick="openPantryRecipes()">Все блюда ›</button></div><div class="pantry-idea-list">'+list.map(({r,c})=>'<article class="pantry-idea" data-cuisine-theme="'+cuisineTheme(r.c)+'"><div class="pantry-idea-art" aria-hidden="true">'+(recipePhoto(r,'pantry-idea-photo')||countryFlag(r.c,'pantry-idea-flag'))+'</div><div class="pantry-idea-content"><button type="button" class="pantry-idea-title" onclick="openRecipe('+r.id+')">'+recipeNameMarkup(r,true)+'</button><small class="pantry-idea-meta">'+esc(r.c)+' · '+r.m+' мин</small>'+pantryCoverageMarkup(r,c)+'</div><button type="button" class="pantry-idea-open" aria-label="Открыть рецепт: '+esc(recipeLabel(r))+'" onclick="openRecipe('+r.id+')">›</button></article>').join('')+'</div></section>';
}

function pantryStockMarkup(){
 const items=pantryCandidates('manage',pantryStockQuery,pantryStockGroup);
 if(pantryStockGroup||pantryStockQuery.trim()){
  const availableItems=pantryCandidates('add',pantryStockQuery,pantryStockGroup),shown=availableItems;
  return '<div class="pantry-section-label">В кладовой · '+items.length+'</div><div class="pantry-product-list pantry-stock-items">'+(items.length?pantryProductRows(items,'manage'):'<p class="muted pantry-empty">Пока ничего нет. Добавьте продукты ниже.</p>')+'</div><div class="pantry-section-label">Добавить продукты · '+availableItems.length+'</div><p class="pantry-scroll-hint">Название открывает карточку. + добавляет продукт.</p><div class="pantry-product-list pantry-stock-items">'+(shown.length?pantryProductRows(shown,'add'):'<p class="muted pantry-empty">'+(pantryStockQuery?'Других продуктов не найдено.':'Все доступные продукты этой категории добавлены.')+'</p>')+'</div>';
 }
 const catalog=new Map();
 for(const n of allIng)if(!basic.includes(n)&&pantryEligible(n)){
  const group=pantryCategory(n);
  catalog.set(group,(catalog.get(group)||0)+1);
 }
 const ownedByGroup=new Map();
 for(const n of items){
  const group=pantryCategory(n);
  ownedByGroup.set(group,(ownedByGroup.get(group)||0)+1);
 }
 return '<div class="pantry-categories">'+pantryStockGroupOrder.map((g,i)=>{
  const owned=ownedByGroup.get(g)||0,total=catalog.get(g)||0;
  if(!owned&&!total)return '';
  return '<button type="button" class="pantry-category" data-pantry-group="'+i+'">'+pantryGroupIcon(g)+'<span>'+esc(pantryGroupLabel(g))+'</span><b aria-label="В кладовой: '+owned+' из '+total+'">'+owned+' / '+total+'</b><span class="pantry-chevron" aria-hidden="true">›</span></button>'}).join('')+'</div>'+(items.length?'<div class="pantry-preview"><div class="pantry-section-label">Мои продукты · '+items.length+'</div><div class="pantry-preview-grid">'+items.slice(0,8).map(n=>'<button type="button" class="pantry-preview-item" data-product-card="'+esc(n)+'" aria-haspopup="dialog">'+pantryGroupIcon(pantryCategory(n))+'<span>'+esc(ingredientLabel(n))+'</span><small>✓ Есть</small></button>').join('')+'</div>'+(items.length>8?'<p class="muted pantry-preview-note">Остальные продукты — в категориях выше.</p>':'')+'</div>':'');
}
function refreshPantryStock(){let e=$('#pantry-stock-content');if(e)e.innerHTML=pantryStockMarkup();let c=$('#pantry-count');if(c)c.textContent=String(pantry.length);let ideas=$('#pantry-ideas');if(ideas)ideas.innerHTML=pantryIdeasMarkup()}
function openPantryGroup(i){if(!pantryStockGroupOrder[i])return;pantryScreen='stock';pantryStockGroup=pantryStockGroupOrder[i];pantryStockQuery='';render();window.scrollTo(0,0)}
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
  v.innerHTML='<button class="pantry-back" data-pantry-action="done">← Кладовая</button><section class="page-heading pantry-heading"><h2>Добавить продукты</h2><p><span id="pantry-count">'+pantry.length+'</span> продуктов в кладовой</p></section><section class="panel pantry-picker"><div class="pantry-search"><input type="search" id="panq" placeholder="Название или другое имя" aria-label="Найти продукт" value="'+esc(pantryEditorQuery)+'" data-pantry-search="add"><select aria-label="Группа продуктов" id="pantry-group" data-pantry-select="group"><option value="">Все группы</option>'+pantryStockGroupOrder.filter(g=>g!=='Прочее'||pantryEditorGroup===g||pantryCandidates('add','',g).length).map(g=>'<option value="'+esc(g)+'"'+(g===pantryEditorGroup?' selected':'')+'>'+esc(pantryGroupLabel(g))+'</option>').join('')+'</select></div><p id="pantry-notice" class="pantry-notice" role="status" aria-live="polite"></p><p id="pantry-available-count" class="pantry-available-count"></p><p class="pantry-scroll-hint">Название открывает карточку. + добавляет продукт.</p><div id="chips" class="pantry-product-list"></div><div class="pantry-picker-done"><button class="primary" data-pantry-action="done">Готово ✓</button></div></section>';
  chips();return;
 }
 v.innerHTML=(pantryStockGroup?'<button class="pantry-back" onclick="pantryBack()">← Кладовая</button>':'')+'<section class="page-heading pantry-heading pantry-stock-heading"><div><h2>'+esc(pantryGroupLabel(pantryStockGroup)||'Моя кладовая')+'</h2><p><span id="pantry-count">'+pantry.length+'</span> продуктов дома</p></div><button class="primary pantry-add-main" data-pantry-action="add">＋ Добавить</button></section><input class="pantry-stock-search" type="search" aria-label="Поиск в моих запасах" placeholder="Найти продукт" value="'+esc(pantryStockQuery)+'" data-pantry-search="stock"><p class="pantry-stock-label">'+(pantryStockGroup?'МОИ ПРОДУКТЫ':'МОИ ЗАПАСЫ · '+allIng.filter(n=>!basic.includes(n)&&pantryEligible(n)).length+' В КАТАЛОГЕ')+'</p><div class="panel pantry-stock-panel" id="pantry-stock-content">'+pantryStockMarkup()+'</div><button class="primary pantry-cook" onclick="openPantryRecipes()">Что приготовить из моих продуктов?</button><div id="pantry-ideas">'+pantryIdeasMarkup()+'</div>';
}
chips=function(){
 if(pantryScreen!=='add')return;
 const items=pantryCandidates('add',pantryEditorQuery,pantryEditorGroup),shown=items;
 $('#pantry-count').textContent=String(pantry.length);$('#pantry-notice').textContent=pantryNotice||'';$('#pantry-available-count').textContent=(pantryEditorQuery.trim()?'Найдено: ':'Доступно для добавления: ')+items.length+' · полный список';
 $('#chips').innerHTML=shown.length?pantryProductRows(shown,'add'):'<p class="muted pantry-empty">Нет доступных продуктов по этому запросу. Измените поиск или группу.</p>';

};
function pantryAdd(i){const n=allIng[i];if(typeof n!=='string'||basic.includes(n)||!pantryEligible(n)||pantry.includes(n))return;pantry.push(n);save('pantry',pantry);pantryNotice='Добавлено: '+ingredientLabel(n);if(pantryScreen==='add')chips();else refreshPantryStock()}
removePan=function(j){if(!Number.isInteger(j)||j<0||j>=pantry.length)return;pantry.splice(j,1);save('pantry',pantry);refreshPantryStock()};
const render19=render;render=function(){if(tab==='Мои продукты'){pantryPage();return}render19()};


// Delegate pantry interactions to the permanent view instead of inline handlers on replaced rows.
function pantryClick(event){
 const b=event.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.productCard!==undefined){openProductCard(d.productCard);return}
 if(tab!=='Мои продукты')return;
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
function purchaseProduct(i){
 const n=ingredientKey(i.n),u=ingredientUnit(i.u),prep=pantryPreparation(n);
 return prep&&u==='г'?{n:ingredientKey(prep.source),u,yield:prep.yield}:{n,u,yield:1};
}
function purchaseYield(i,n,u){
 const product=purchaseProduct(i);
 if(product.n===n&&product.u===u)return product.yield;
 // Previous lists can still contain a linked purchase of the prepared ingredient.
 return ingredientKey(i.n)===n&&ingredientUnit(i.u)===u?1:0;
}
function validRecipeParts(row,n,u){
 const parts={};if(row.done||!row.recipeParts||typeof row.recipeParts!=='object'||Array.isArray(row.recipeParts))return parts;
 let total=0;for(const [key,q] of Object.entries(row.recipeParts)){
  if(!/^\d+:\d+$/.test(key)||!Number.isFinite(q)||q<=0)continue;
  const [id,j]=key.split(':').map(Number),r=recipes.find(r=>r.id===id),i=r?.ing[j];
  if(!i||key!==purchasePartKey(r,j)||!purchaseYield(i,n,u))continue;
  parts[key]=q;total+=q;
 }
 return total<=row.q+1e-8?parts:{};
}
// Only the portion explicitly added from the menu is eligible for menu changes.
function validMenuParts(row,recipeParts){
 return Object.fromEntries(Object.entries(recipeParts).flatMap(([key,total])=>{
  const q=row.menuParts?.[key];
  return Number.isFinite(q)&&q>0&&q<=total+1e-8?[[key,Math.min(q,total)]]:[];
 }));
}
function changeMenuPurchase(row,key,delta){
 row.recipeParts??={};row.menuParts??={};
 const linked=(row.recipeParts[key]||0)+delta;
 const fromMenu=(row.menuParts[key]||0)+delta;
 row.q=Math.max(0,row.q+delta);
 if(linked>1e-8)row.recipeParts[key]=linked;else delete row.recipeParts[key];
 if(fromMenu>1e-8)row.menuParts[key]=fromMenu;else delete row.menuParts[key];
}
function offerMenuShoppingUpdate(portionsById){
 const changes=[];
 for(const [id,p] of portionsById){
  const r=recipes.find(r=>r.id===id),previous=menu.find(item=>item.id===id)?.p;
  if(!r||previous===undefined)continue;
  const covered=menuLeftoverCoverage(menu.find(item=>item.id===id),r,p);
  for(const [j,i] of r.ing.entries()){
   const key=purchasePartKey(r,j);
   const rows=shopping.filter(row=>!row.done&&row.menuParts?.[key]>0);
   if(!rows.length)continue;
   const target=i.q*p/(r.baseP||2)-(covered.get(j)||0);
   const difference=target-recipePurchaseAmount(r,j);
   let delta=p>previous?Math.max(0,difference):Math.min(0,difference);
   for(const row of rows){
    const ratio=purchaseYield(i,ingredientKey(row.n),ingredientUnit(row.u));
    if(!ratio||Math.abs(delta)<=1e-8)continue;
    const change=Math.max(delta/ratio,-row.menuParts[key]);
    changes.push({row,key,change});delta-=change*ratio;
   }
  }
 }
 if(!changes.length||!confirm('Пересчитать покупки, добавленные из меню? Отдельно добавленные и купленные продукты сохранятся.'))return;
 for(const {row,key,change} of changes)changeMenuPurchase(row,key,change);
 const empty=new Set(changes.filter(({row})=>row.q<=1e-8).map(({row})=>row));
 shopping=shopping.filter(row=>!empty.has(row));save('shopping',shopping);
}
function recipePurchaseAmount(r,j){
 const i=r?.ing[j];if(!i)return 0;const key=purchasePartKey(r,j);
 return shopping.reduce((q,x)=>q+(!x.done?(Number(x.recipeParts?.[key])||0)*purchaseYield(i,ingredientKey(x.n),ingredientUnit(x.u)):0),0);
}
function setRecipePurchase(r,j,p,on){
 if(!r||!Number.isInteger(j)||!r.ing[j])return false;
 const i=r.ing[j],product=purchaseProduct(i),{n,u}=product,key=purchasePartKey(r,j);
 if(basic.includes(n))return false;
 if(on){
  if(recipePurchaseAmount(r,j)>0)return false;
  const q=i.q*p/(r.baseP||2)/product.yield;if(!Number.isFinite(q)||q<=0)return false;
  let x=shopping.find(x=>!x.done&&ingredientKey(x.n)===n&&ingredientUnit(x.u)===u);
  if(!x){x={n,u,q:0,done:false,recipeParts:{}};shopping.push(x)}
  x.recipeParts={...(x.recipeParts||{}),[key]:q};x.q+=q;
 }else{
  if(!recipePurchaseAmount(r,j))return false;
  const emptied=new Set();for(const x of shopping){if(x.done||!purchaseYield(i,ingredientKey(x.n),ingredientUnit(x.u))||!x.recipeParts?.[key])continue;x.q=Math.max(0,x.q-x.recipeParts[key]);delete x.recipeParts[key];if(x.menuParts)delete x.menuParts[key];if(x.q<=1e-8)emptied.add(x)}
  shopping=shopping.filter(x=>!emptied.has(x));
 }
 save('shopping',shopping);refreshPantryPurchaseButtons(r);return true;
}
function setShoppingDone(j,done){const x=shopping[j];if(!x)return;x.done=!!done;if(done){delete x.recipeParts;delete x.menuParts}save('shopping',shopping)}
function recipePurchaseStatus(r,j){
 const i=r.ing[j],a=available(i),purchased=recipePurchaseAmount(r,j),target=i.q*portions/(r.baseP||2),product=purchaseProduct(i);
 const role='<small class="ingredient-role">'+ingredientRole(i)+'</small>';
 const status=a.type===2?'<small class="good">'+esc(a.prep||'Есть дома')+'</small>':a.type===1?'<small class="good">Есть замена: '+esc(ingredientLabel(a.alt))+'</small>':'<small class="warn">'+(product.yield!==1?'Купить: '+esc(ingredientLabel(product.n)):'Нет в кладовой')+'</small>';
 return role+status+(purchased?'<small class="recipe-purchase-added">В покупках: '+fmt(purchased)+' '+esc(i.u)+(product.yield!==1?' в пересчёте на готовый продукт':'')+(Math.abs(purchased-target)>1e-8?' · другое количество':'')+'</small>':'')+(product.yield!==1?'<small class="muted">Для покупок пересчёт в сухой продукт приблизительный; количество зависит от сорта и приготовления.</small>':'');
}
function recipePurchaseRow(r,i,j){
 const disabled=basic.includes(ingredientKey(i.n)),q=recipePurchaseAmount(r,j),sub=ingredientSub(i.n);
 return '<li><div class="recipe-ingredient-row"><input type="checkbox" data-recipe-purchase="'+j+'" aria-label="В покупки: '+esc(ingredientLabel(purchaseProduct(i).n))+'" '+(q?'checked ':'')+(disabled?'disabled ':'')+'onchange="toggleRecipePurchase('+j+',this.checked)"><button type="button" class="recipe-ingredient-link" onclick="openIngredientInfo('+j+')"><span>'+esc(ingredientLabel(i.n))+'</span><span class="recipe-info-icon" aria-hidden="true">ⓘ</span></button><span class="recipe-ingredient-amount">'+fmt(i.q*portions/(r.baseP||2))+' '+esc(i.u)+'</span></div><div class="recipe-ingredient-status" data-purchase-status="'+j+'">'+recipePurchaseStatus(r,j)+'</div>'+(sub?'<details class="recipe-substitution"><summary>Возможная замена</summary><small>'+esc(sub)+'</small></details>':'')+'</li>';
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
 const rows=r.ing.map((i,j)=>({i,j,a:available(i)})).filter(x=>x.i.role!=='optional'&&x.a.type!==2&&!recipePurchaseAmount(r,x.j));
 const originals=rows.some(x=>x.a.type===1)&&confirm('Есть приближённые замены. Добавить в покупки также оригинальные продукты?');
 let count=0;for(const {j,a} of rows)if(a.type===0||originals)count+=Number(setRecipePurchase(r,j,p,true));return count;
}
function ingredientPhotoMarkup(key,[file,author,license,imageUrl,licenseUrl,packaged=false,sourceUrl,originalUrl]){
 const name=encodeURIComponent(file.replaceAll(' ','_'));
 const source=sourceUrl||'https://commons.wikimedia.org/wiki/File:'+name;
 const original=originalUrl||'https://commons.wikimedia.org/wiki/Special:FilePath/'+name;
 const rel='target="_blank" rel="noopener noreferrer"';
 const credit=licenseUrl?'<a href="'+esc(licenseUrl)+'" '+rel+'>'+esc(license)+'</a>':esc(license);
 const label=ingredientLabel(key),caption=packaged?'Пример упаковки. Фото: ':'Фото: ';
 return '<figure class="ingredient-photo"><button type="button" class="ingredient-photo-zoom" data-image-file="'+esc(name)+'" data-image-original="'+esc(original)+'" aria-label="Увеличить фото: '+esc(label)+'" onclick="openIngredientPhoto(this)"><img loading="lazy" decoding="async" src="'+esc(imageUrl)+'" alt="'+esc(label)+'"></button><figcaption>'+caption+'<a href="'+esc(source)+'" '+rel+'>'+esc(author)+'</a>, '+credit+'</figcaption></figure>';
}
function openIngredientPhoto(button){
 const dialog=$('#ingredient-photo-modal'),preview=button.querySelector('img');
 const image=dialog.querySelector('img'),status=dialog.querySelector('[role="status"]');
 dialog.querySelector('h2').textContent=preview.alt;
 dialog.querySelector('a').href=button.dataset.imageOriginal;
 image.alt=preview.alt;
 image.hidden=false;
 status.textContent='';
 image.onerror=()=>{image.hidden=true;status.textContent='Не удалось загрузить фото.'};
 image.src=preview.src;
 if(!dialog.open)dialog.showModal();
}
function ingredientGuideBody(n,full=false){
 const k=ingredientKey(n),p=chinesePantryByKey.get(k),desc=ingredientDescription(k)||p?.description||'Описание этого продукта пока не добавлено в справочник.',sub=ingredientSub(k)||'Специальная замена пока не описана.';
 const aliases=[...new Set([p?.zh,p?.search,...(ingredientAliasesByKey.get(k)||[]).filter(a=>a!==k)].filter(Boolean))];
 const profile=ingredientProfiles[k]||ingredientProfiles[n];const extra=profile?'<div class="ingredient-profile">'+(full?'<p class="muted">'+esc(profile.original)+'</p>':'')+'<p><b>Вкус:</b> '+esc(profile.taste)+'</p><p><b>Применение:</b> '+esc(profile.use)+'</p>'+(full?'<p><b>Не перепутать:</b> '+esc(profile.distinction)+'</p><p><b>Хранение:</b> '+esc(profile.storage)+'</p>'+(profile.reference?'<a href="'+esc(profile.reference)+'" target="_blank" rel="noopener noreferrer">Справочный материал</a>':''):'')+'</div>':'';
 const photoData=ingredientPhotoSources[k];
 const photo=photoData?ingredientPhotoMarkup(k,photoData):'';
 const preparation=preparationRecipes.find(r=>r.preparationIngredient===k);
 const make=preparation?'<p class="ingredient-preparation">'+linkedRecipeButton(preparation,'Приготовить дома: ')+'</p>':'';
 const shoppingNote=ingredientShoppingNotes[k];
 const shopping=shoppingNote?`<section class="ingredient-shopping" aria-label="Что искать в магазине">
  <h3>Что искать в магазине</h3>
  <p class="ingredient-shopping-labels">${shoppingNote.labels.map(esc).join(' · ')}</p>
  <p>${esc(shoppingNote.choose)}</p>
  <p><b>Замена</b> ${esc(sub)}</p>
  ${photo}
 </section>`:'<small>'+esc('Замена: '+sub)+'</small>';
 return (shoppingNote?'':photo)+(full&&aliases.length?'<p class="muted">'+esc(aliases.join(' · '))+'</p>':'')+'<p>'+esc(desc)+'</p>'+make+shopping+extra;
}
function ingredientGuideCard(n,modal=false){
 const k=ingredientKey(n),i=allIng.indexOf(k);
 return '<div class="guideitem" data-ingredient="'+esc(k)+'">'+(modal?'':'<span class="guide-category">'+esc(ingredientGroup(k))+'</span>')+'<b class="guide-name">'+esc(ingredientLabel(k))+'</b>'+ingredientGuideBody(k,true)+(modal?'':'<div class="line guide-actions"><button onclick="resetFilters();q='+esc(JSON.stringify(k))+';go(\'Рецепты\')">Найти блюда</button><button class="guide-stock '+(pantry.includes(k)?'guide-owned':'')+'" aria-pressed="'+pantry.includes(k)+'" '+(basic.includes(k)||!pantryEligible(k)?'disabled ':'')+'onclick="guidePan('+i+',this)">'+(basic.includes(k)?'Вода доступна':!pantryEligible(k)?'Не добавляется в кладовую':pantry.includes(k)?'✓ Есть дома':'＋ В кладовую')+'</button></div>')+'</div>';
}
let ingredientInfoIndex=-1,ingredientInfoFull=false;
function openProductCard(n){
 const k=ingredientKey(n);
 if(!k)return;
 ingredientInfoIndex=-1;
 ingredientInfoFull=false;
 $('#ingredient-detail').innerHTML='<div class="line"><small class="muted">'+esc(ingredientGroup(k))+'</small><button type="button" onclick="closeIngredientInfo()">Закрыть ×</button></div>'
  +'<h2 id="ingredient-info-title">'+esc(ingredientLabel(k))+'</h2><div class="ingredient-info-body">'+ingredientGuideBody(k,true)+'</div>';
 const dialog=$('#ingredient-modal');
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function renderIngredientInfo(){
 const i=current?.ing[ingredientInfoIndex];if(!i)return;
 const n=ingredientKey(i.n),p=chinesePantry.find(x=>ingredientKey(x.n)===n),q=recipePurchaseAmount(current,ingredientInfoIndex),isBasic=basic.includes(n);
 const stock=pantry.includes(n),title=ingredientLabel(n),stockBlocked=!pantryEligible(n);
 $('#ingredient-detail').innerHTML='<div class="line"><small class="muted">'+(ingredientInfoFull?'Справочник продуктов':esc(ingredientGroup(n)))+'</small><button type="button" onclick="closeIngredientInfo()">Закрыть ×</button></div><h2 id="ingredient-info-title">'+esc(ingredientInfoFull?'Справочник: '+title:title)+'</h2>'+(ingredientInfoFull?ingredientGuideCard(n,true):'<p class="muted">'+esc([p?.zh,p?.search].filter(Boolean).join(' · '))+'</p><div class="ingredient-info-body">'+ingredientGuideBody(n,false)+'</div>')+'<p class="muted">В рецепте: '+fmt(i.q*portions/(current.baseP||2))+' '+esc(i.u)+(q?' · в покупках: '+fmt(q)+' '+esc(i.u):'')+'</p><div class="ingredient-info-actions"><button type="button" onclick="toggleInfoStock()" '+(isBasic||stockBlocked?'disabled':'')+'>'+(isBasic?'Вода доступна':stockBlocked?'Не добавляется в кладовую':stock?'Убрать из кладовой':'＋ В кладовую')+'</button><button type="button" onclick="toggleInfoPurchase()" '+(isBasic?'disabled':'')+'>'+(q?'Убрать из покупок':'＋ В покупки')+'</button></div><button type="button" class="primary ingredient-info-primary" onclick="'+(ingredientInfoFull?'closeIngredientInfo()':'showIngredientGuide()')+'">'+(ingredientInfoFull?'Вернуться к рецепту':'Открыть в справочнике')+'</button>'+(ingredientInfoFull?'<button class="ingredient-info-primary" onclick="ingredientInfoFull=false;renderIngredientInfo()">← К краткой справке</button>':'');
}
function openIngredientInfo(j){if(!current||step>=0||!Number.isInteger(j)||!current.ing[j])return;ingredientInfoIndex=j;ingredientInfoFull=false;renderIngredientInfo();const d=$('#ingredient-modal');if(d&&!d.open)d.showModal()}
function showIngredientGuide(){if(ingredientInfoIndex<0)return;ingredientInfoFull=true;renderIngredientInfo()}
function closeIngredientInfo(){const d=$('#ingredient-modal');if(d?.open)d.close();ingredientInfoIndex=-1;ingredientInfoFull=false}
function toggleInfoStock(){
 const i=current?.ing[ingredientInfoIndex];if(!i)return;const n=ingredientKey(i.n);if(basic.includes(n)||!pantryEligible(n))return;
 pantry=pantry.includes(n)?pantry.filter(x=>x!==n):[...pantry,n];save('pantry',pantry);refreshRecipePurchaseRows();renderIngredientInfo();
 refreshRecipeStockSummary();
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
 const known=new Set(allIng),added=new Set(pantry);for(const x of done){const n=ingredientKey(x.n);if(known.has(n)&&!basic.includes(n)&&pantryEligible(n))added.add(n)}
 const moved=done.filter(x=>basic.includes(ingredientKey(x.n))||(known.has(ingredientKey(x.n))&&pantryEligible(x.n)));
 pantry=[...added];shopping=shopping.filter(x=>!moved.includes(x));save('pantry',pantry);save('shopping',shopping);return moved.length;
}
function transferPurchasedUI(){const count=transferPurchased();const freshLeft=shopping.some(x=>x.done&&!pantryEligible(x.n));render();alert((count?'Перенесено позиций в кладовую: '+count+'.':'Нет продуктов для переноса в кладовую.')+(freshLeft?' Позиции, которые не хранятся в кладовой, остались в покупках.':''))}
function shoppingHasEstimatedAmount(row){
 return Object.keys(row.recipeParts||{}).some(key=>{
  const [id,index]=key.split(':').map(Number);
  const ingredient=recipes.find(r=>r.id===id)?.ing[index];
  return ingredient&&purchaseYield(ingredient,ingredientKey(row.n),ingredientUnit(row.u))>1;
 });
}
function shoppingRecipeBreakdown(row){
 const amounts=new Map();
 for(const [key,q] of Object.entries(row.recipeParts||{})){
  const [id,index]=key.split(':').map(Number),r=recipes.find(r=>r.id===id);
  if(!r)continue;
  const entry=amounts.get(id)||{name:recipeNameParts(r).main,q:0,estimated:false,roles:new Set()};
  entry.q+=q;
  entry.roles.add(ingredientRole(r.ing[index]||{}));
  entry.estimated ||= purchaseYield(r.ing[index],ingredientKey(row.n),ingredientUnit(row.u))>1;
  amounts.set(id,entry);
 }
 const entries=[...amounts.values()];
 if(!entries.length)return '';
 const remainder=row.q-entries.reduce((sum,entry)=>sum+entry.q,0);
 if(remainder>1e-8)entries.push({name:'Добавлено отдельно',q:remainder});
 return '<small>'+entries.map(entry=>esc(entry.name)+(entry.roles?.size===1&&!entry.roles.has('Для блюда')?' · '+esc([...entry.roles][0].toLowerCase()):'')+' — '+(entry.estimated?'≈ ':'')+fmt(entry.q)+' '+esc(row.u)).join('<br>')+'</small>';
}
function addManualShopping(form){
 const data=new FormData(form),name=String(data.get('name')||'').trim(),amount=Number(String(data.get('amount')||'').replace(',','.')),unit=ingredientUnit(String(data.get('unit')||'').trim());
 if(!name||!Number.isFinite(amount)||amount<=0||!unit){alert('Укажите название, количество больше нуля и единицу измерения.');return false}
 const n=ingredientKey(name),existing=shopping.find(x=>!x.done&&ingredientKey(x.n)===n&&ingredientUnit(x.u)===unit);
 if(existing)existing.q+=amount;else shopping.push({n,u:unit,q:amount,done:false});
 save('shopping',shopping);render();return false;
}
function editShoppingAmount(j){
 const x=shopping[j];if(!x)return;const value=prompt('Количество: '+ingredientLabel(x.n)+' ('+x.u+')',String(Number(x.q.toFixed(2))));if(value===null)return;
 const amount=Number(value.trim().replace(',','.'));if(!value.trim()||!Number.isFinite(amount)||amount<=0){alert('Укажите количество больше нуля.');return}
 const parts=x.recipeParts||{},linked=Object.values(parts).reduce((sum,q)=>sum+q,0);
 // Keep the links consistent when the edited total falls below the linked amount.
 if(linked>amount)for(const key of Object.keys(parts)){
  parts[key]*=amount/linked;
  if(x.menuParts?.[key])x.menuParts[key]*=amount/linked;
 }
 x.q=amount;save('shopping',shopping);render();
}
function shoppingRow(x,j){
 const name=esc(ingredientLabel(x.n));
 return '<div class="shopping-row'+(x.done?' shopping-row-done':'')+'"><div class="shopping-row-info"><div class="shopping-row-main"><input type="checkbox" aria-label="Куплено: '+name+'" '+(x.done?'checked ':'')+'onchange="setShoppingDone('+j+',this.checked);render()">'+productCardButton(x.n)+'</div>'+shoppingRecipeBreakdown(x)+'</div><button type="button" class="shopping-amount" aria-label="Изменить количество: '+name+'" onclick="editShoppingAmount('+j+')">'+(shoppingHasEstimatedAmount(x)?'≈ ':'')+fmt(x.q)+' '+esc(x.u)+' ✎</button><button aria-label="Удалить '+name+'" onclick="shopping.splice('+j+',1);save(\'shopping\',shopping);render()">×</button></div>';
}
function shoppingSection(done){return shoppingGroups(done).map(([g,rows])=>'<section class="panel shopping-group"><h3>'+pantryGroupIcon(g)+'<span>'+esc(g)+'</span><small>'+rows.length+'</small></h3>'+rows.map(({x,j})=>shoppingRow(x,j)).join('')+'</section>').join('')}
function shoppingPage(){
 const done=shopping.filter(x=>x.done).length,pending=shopping.length-done,total=shopping.length;
 $('#view').innerHTML='<section class="page-heading shopping-heading"><div><h2>Покупки</h2><p>Всё необходимое для готовки</p></div><span class="shopping-heading-icon" aria-hidden="true">'+uiIcon('bag')+'</span></section>'+(total?'<section class="shopping-summary"><div class="shopping-summary-counts"><div><small>Осталось купить</small><strong>'+pending+'</strong></div><div><small>Уже куплено</small><strong>'+done+' <span>/ '+total+'</span></strong></div></div><progress max="'+total+'" value="'+done+'" aria-label="Куплено '+done+' из '+total+' позиций"></progress></section>':'')+
 (done?'<div class="panel shopping-transfer"><button class="primary" onclick="transferPurchasedUI()">Перенести купленное в кладовую</button><small class="muted">Купленные запасы перейдут в кладовую. Свежие продукты останутся в покупках.</small></div>':'')+
 '<details class="panel shopping-add"><summary>＋ Добавить продукт вручную</summary><form onsubmit="return addManualShopping(this)"><label>Продукт<input name="name" required maxlength="120" placeholder="Например, яйца"></label><label>Количество<input name="amount" type="number" min="0.01" step="any" value="1" required></label><label>Единица<input name="unit" value="шт." maxlength="30" required></label><button class="primary" type="submit">Добавить</button></form></details>'+
 (pending?shoppingSection(false):'<div class="panel shopping-empty">'+uiIcon('bag')+'<strong>'+(done?'Всё куплено!':'Список пока пуст')+'</strong><p class="muted">'+(done?'Перенесите купленные продукты в кладовую.':'Добавьте продукты вручную, из рецепта или меню.')+'</p></div>')+
 (done?'<details class="advanced shopping-completed" open><summary>Куплено · '+done+'</summary>'+shoppingSection(true)+'</details>':'')+
 '<div class="line"><button onclick="resetFilters();go(\'Рецепты\')">К рецептам</button>'+(shopping.length?'<button onclick="if(confirm(\'Очистить весь список покупок?\')){shopping=[];save(\'shopping\',shopping);render()}">Очистить список</button>':'')+'</div><div class="panel shopping-backup"><button onclick="go(\'Мои данные\')">Перенос данных между устройствами →</button></div>';
 $('#view').dataset.page=tab;renderResumeBanner();
}
const render23=render;render=function(){if(tab==='Покупки'){shoppingPage();return}render23()};


// 0.26: a multi-dish menu with a consolidated grocery plan.
function menuCourse(r){const t=recipeType(r);if(/Суп/i.test(t))return 'Супы';if(/Салат|Закуска/i.test(t))return 'Закуски и салаты';if(/Десерт|Напиток/i.test(t))return 'Десерты и напитки';if(/Соус|Заготовк/i.test(t))return 'Соусы и заготовки';return 'Основные блюда и гарниры'}
function menuCourses(){const groups=new Map(['Закуски и салаты','Супы','Основные блюда и гарниры','Соусы и заготовки','Десерты и напитки'].map(n=>[n,[]]));for(const x of menu){const r=recipes.find(r=>r.id===x.id);if(r)groups.get(menuCourse(r)).push({r,p:x.p})}return [...groups].filter(([,rows])=>rows.length)}
function menuLeftoverCoverage(item,r,p=item?.p){
 const stock=item?.leftover;
 if(!stock||!Number.isFinite(stock.q)||stock.q<=0)return new Map();
 let remaining=stock.q;
 const covered=new Map();
 for(const [j,i] of r.ing.entries()){
  if(ingredientKey(i.n)!==stock.n||ingredientUnit(i.u)!==stock.u)continue;
  const amount=Math.min(remaining,i.q*p/(r.baseP||2));
  if(amount>0){covered.set(j,amount);remaining-=amount}
 }
 return covered;
}
function menuPurchasePlan(){
 const result=[];
 for(const x of menu){
  const r=recipes.find(r=>r.id===x.id);if(!r)continue;
  const covered=menuLeftoverCoverage(x,r);
  for(const [j,i] of r.ing.entries()){
   if(i.role==='optional')continue;
   const a=available(i),target=i.q*x.p/(r.baseP||2)-(covered.get(j)||0),have=recipePurchaseAmount(r,j);
   if(a.type!==2&&target>have+1e-8)result.push({r,j,p:x.p,target,have,a});
  }
 }
 return result;
}
function addMenuPurchases(includeAlternatives){
 let count=0;
 for(const x of menuPurchasePlan()){
  if(x.a.type===1&&!includeAlternatives)continue;
  const i=x.r.ing[x.j],{n,u,yield:ratio}=purchaseProduct(i),key=purchasePartKey(x.r,x.j);
  let row=shopping.find(row=>!row.done&&ingredientKey(row.n)===n&&ingredientUnit(row.u)===u);
  if(!row){row={n,u,q:0,done:false};shopping.push(row)}
  changeMenuPurchase(row,key,(x.target-x.have)/ratio);
  count++;
 }
 if(count)save('shopping',shopping);
 return count;
}
menuShop=function(){const plan=menuPurchasePlan();if(!plan.length){alert('Новых недостающих продуктов нет. Проверьте количества дома.');return}const originals=plan.some(x=>x.a.type===1)&&confirm('Есть приближённые замены. Добавить также оригинальные продукты?');if(addMenuPurchases(originals))go('Покупки');else alert('Новых продуктов для добавления нет.')};
function menuSummary(){const items=menuIngredients().filter(i=>!basic.includes(ingredientKey(i.n))),names=new Map();for(const i of items)names.set(ingredientKey(i.n),available(i).type);return {dishes:menuCourses().reduce((n,[,rows])=>n+rows.length,0),products:names.size,missing:[...names.values()].filter(v=>v===0).length,alternatives:[...names.values()].filter(v=>v===1).length}}
let leftoverDraft=null;
let leftoverCatalog=null;
function leftoverProducts(){
 if(leftoverCatalog)return leftoverCatalog;
 const pairs=new Map();
 for(const r of recipes)for(const i of r.ing){
  const n=ingredientKey(i.n),u=ingredientUnit(i.u);
  if(!basic.includes(n))pairs.set(JSON.stringify([n,u]),{n,u});
 }
 leftoverCatalog=[...pairs.values()].sort((a,b)=>ingredientLabel(a.n).localeCompare(ingredientLabel(b.n),'ru')||a.u.localeCompare(b.u));
 return leftoverCatalog;
}
function filterLeftoverProducts(value){
 const select=$('#leftover-product'),previous=select.value||leftoverDraft?.key;
 const tokens=searchWords(value).split(' ').filter(Boolean).map(searchToken);
 const products=leftoverProducts().filter(i=>tokens.every(t=>ingredientSearch(i.n).includes(t)));
 select.innerHTML='<option value="">'+(products.length?'Выберите продукт и единицу':'Ничего не найдено')+'</option>'+products.map(i=>{
  const key=JSON.stringify([i.n,i.u]);
  return '<option value="'+esc(key)+'">'+esc(ingredientLabel(i.n)+' · '+i.u)+'</option>';
 }).join('');
 if(previous&&products.some(i=>JSON.stringify([i.n,i.u])===previous))select.value=previous;
 $('#leftover-results').innerHTML='';
}
function portionsFromStock(r,stock){
 const matching=r.ing.filter(i=>i.role!=='optional'&&ingredientKey(i.n)===stock.n);
 if(!matching.length||matching.some(i=>ingredientUnit(i.u)!==stock.u))return null;
 const perPortion=matching.reduce((sum,i)=>sum+i.q,0)/(r.baseP||2);
 if(!(perPortion>0))return null;
 const p=Math.min(20,Math.floor(stock.q/perPortion+1e-9));
 return p>0?{p,used:p*perPortion}:null;
}
function leftoverSuggestions(stock){
 const planned=new Set(menu.map(item=>item.id)),suggestions=[];
 for(const r of recipes){
  if(planned.has(r.id))continue;
  const amount=portionsFromStock(r,stock);
  if(!amount)continue;
  const missing=new Set();
  for(const i of r.ing){
   const key=ingredientKey(i.n);
   if(i.role!=='optional'&&key!==stock.n&&available(i).type===0)missing.add(ingredientLabel(pantryPreparation(key)?.source||key));
  }
  suggestions.push({r,...amount,missing:[...missing]});
 }
 return suggestions.sort((a,b)=>a.missing.length-b.missing.length||b.used-a.used||recipeTotalMinutes(a.r)-recipeTotalMinutes(b.r));
}
function showLeftoverSuggestions(){
 const key=$('#leftover-product').value,amount=Number($('#leftover-amount').value.trim().replace(',','.'));
 const out=$('#leftover-results');
 if(!key||!Number.isFinite(amount)||amount<=0){out.textContent='Выберите продукт и укажите количество больше нуля.';return}
 const [n,u]=JSON.parse(key);
 leftoverDraft={key,n,u,q:amount,search:$('#leftover-search').value};
 const suggestions=leftoverSuggestions(leftoverDraft);
 out.innerHTML=suggestions.length?suggestions.slice(0,12).map(({r,p,used,missing})=>`<article class="leftover-result">
  <button type="button" class="linklike" onclick="openRecipe(${r.id})">${recipeNameMarkup(r,true)}</button>
  <div>${p} порц. · ${fmt(used)} ${esc(u)} из остатков · ${durationLabel(recipeTotalMinutes(r))}</div>
  <small>${missing.length?'Проверьте или докупите: '+esc(missing.join(', ')):'Остальное есть в кладовой или можно заменить'}</small>
  <button type="button" onclick="addLeftoverDish(${r.id})">Добавить в меню · ${p} порц.</button>
 </article>`).join(''):'Нет новых блюд на одну порцию или больше для этого количества и единицы.';
}
function addLeftoverDish(id){
 if(!leftoverDraft||leftoverDraft.q<=0)return;
 const choice=leftoverSuggestions(leftoverDraft).find(({r})=>r.id===id);
 if(!choice)return;
 const {n,u,q}=leftoverDraft;
 menu.push({id,p:choice.p,leftover:{n,u,q:choice.used}});
 save('menu',menu);
 leftoverDraft.q=Math.max(0,q-choice.used);
 menuNotice='Блюдо добавлено. Из остатков учтено '+fmt(choice.used)+' '+u+'.';
 render();
}
function menuLeftoverMarkup(){
 return `<details class="panel menu-leftovers" ${leftoverDraft?'open':''}>
  <summary>Использовать остатки</summary>
  <p class="muted">Укажите, сколько продукта осталось после других блюд. Покажем, на сколько порций его хватит.</p>
  <form class="leftover-form" onsubmit="showLeftoverSuggestions();return false">
   <label>Найти продукт<input id="leftover-search" type="search" value="${esc(leftoverDraft?.search||'')}" oninput="filterLeftoverProducts(this.value)" placeholder="Например, кальмар"></label>
   <label>Продукт и единица<select id="leftover-product" required onchange="document.getElementById('leftover-results').innerHTML=''"></select></label>
   <label>Осталось<input id="leftover-amount" inputmode="decimal" value="${leftoverDraft?.q?esc(String(Number(leftoverDraft.q.toFixed(8)))):''}" oninput="document.getElementById('leftover-results').innerHTML=''" placeholder="Например, 300" required></label>
   <button type="submit" class="primary">Найти блюда</button>
  </form>
  <div id="leftover-results" aria-live="polite"></div>
 </details>`;
}
function menuLeftoverNote(r,p){
 const item=menu.find(x=>x.id===r.id),stock=item?.leftover;
 const covered=[...menuLeftoverCoverage(item,r,p).values()].reduce((sum,q)=>sum+q,0);
 return covered?'<small class="menu-recipe-meta">Из остатков: '+esc(ingredientLabel(stock.n))+' · '+fmt(covered)+' '+esc(stock.u)+'</small>':'';
}
function menuCookingPlan(groups){
 const starting=[],serving=[];
 for(const dish of groups.flatMap(([,rows])=>rows)){
  const {r}=dish,type=recipeType(r),time=recipeTime(r);
  const ahead=time.prep||preparationNotes(r).find(sentence=>/замочите|выдержите|маринуйте|уберите.*холодильник/i.test(sentence)&&/\d+\s*(?:[–—-]\s*\d+\s*)?(?:час|дн|суток)|на ночь/i.test(sentence));
  const cold=/Салат|Десерт|Соусы|Заготовки/.test(type)||r.banchan&&/холод|охлажд|остыть/.test(r.steps.at(-1));
  const fry=!cold&&(/жарьте|обжарьте|фритюр/.test(r.steps.at(-1))||
   recipeTechnique(r)==='fry'&&time.max<=45);
  const late=fry&&time.max<=55;
  const rank=cold&&time.max>=60?0:cold?2:late?3:1;
  if(ahead)starting.push({...dish,reason:ahead});
  serving.push({...dish,rank,reason:cold?'Можно приготовить заранее':late?'Готовьте ближе к подаче':
   type==='Рис'?'Поставьте рис в начале':type==='Суп'?'Сначала поставьте суп или бульон':'Начните до быстрой жарки'});
 }
 serving.sort((a,b)=>a.rank-b.rank||recipeTotalMinutes(b.r)-recipeTotalMinutes(a.r));
 const button=({r,p})=>'<button type="button" class="linklike" onclick="openRecipe('+r.id+','+p+')">'+recipeNameMarkup(r,true)+'</button>';
 return '<section class="panel menu-cooking-plan"><h3>Порядок готовки</h3>'+
  (starting.length?'<h4>Подготовьте заранее</h4><ul>'+starting.map(d=>'<li>'+button(d)+'<small>'+esc(d.reason)+'</small></li>').join('')+'</ul>':'')+
  '<h4>На кухне</h4><ol>'+serving.map(d=>'<li>'+button(d)+'<small>'+esc(d.reason)+' · '+durationLabel(recipeTotalMinutes(d.r))+'</small></li>').join('')+
  '</ol><small class="muted">Шаги разных блюд можно совмещать, пока одно блюдо варится или остывает.</small></section>';
}

menuPage=function(){
 const items=menuIngredients(),stats=menuSummary(),groups=menuCourses(),plan=menuPurchasePlan();
 const fromLeftovers=new Map();
 for(const {r,p} of groups.flatMap(([,rows])=>rows)){
  const item=menu.find(x=>x.id===r.id);
  if(!item?.leftover)continue;
  const {n,u}=item.leftover,key=JSON.stringify([n,u]);
  const amount=[...menuLeftoverCoverage(item,r,p).values()].reduce((sum,q)=>sum+q,0);
  fromLeftovers.set(key,(fromLeftovers.get(key)||0)+amount);
 }
 const missingProducts=new Set(plan.filter(x=>x.a.type===0).map(x=>purchaseProduct(x.r.ing[x.j]).n)).size;
 $('#view').innerHTML='<section class="page-heading"><h2>Моё меню</h2><p>Соберите обед или ужин из нескольких блюд.</p></section>'+
 (groups.length?'<section class="menu-overview"><div><span>Блюд в меню</span><strong>'+stats.dishes+'</strong></div><div><span>Нужно добавить в покупки</span><strong>'+missingProducts+'</strong></div><button type="button" onclick="go(\'Покупки\')">Список покупок · '+shopping.filter(x=>!x.done).length+'</button></section>':'')+
 (menuNotice?'<p class="muted" role="status">'+esc(menuNotice)+'</p>':'')+menuLeftoverMarkup()+
 (groups.length?menuCookingPlan(groups):'')+
 (groups.length?groups.map(([g,rows])=>'<section class="panel menu-course"><h3>'+esc(g)+' <span>'+rows.length+'</span></h3>'+rows.map(({r,p})=>'<div class="menurow"><button class="linklike" onclick="openRecipe('+r.id+')">'+recipeNameMarkup(r,true)+'<small class="menu-recipe-meta">'+esc(r.c)+' · '+durationLabel(recipeTotalMinutes(r))+'</small>'+menuLeftoverNote(r,p)+'</button><div class="line menu-portion-controls"><button aria-label="Уменьшить порции" onclick="menuChange('+r.id+','+(p-1)+')">−</button><b>'+p+' порц.</b><button aria-label="Увеличить порции" onclick="menuChange('+r.id+','+(p+1)+')">+</button><button aria-label="Удалить блюдо" onclick="menuRemove('+r.id+')">×</button></div></div>').join('')+'</section>').join(''):'<div class="panel muted">Пока пусто. Откройте рецепт и добавьте его в меню.</div>')+
 '<div class="line"><button class="primary" onclick="resetFilters();go(\'Рецепты\')">＋ Добавить блюда</button>'+(groups.length?'<button onclick="clearMenu()">Очистить меню</button>':'')+'</div>'+
 (items.length?'<section class="panel menu-groceries"><h3>Общие ингредиенты</h3><p class="muted">Количество продуктов рассчитано на выбранные порции. Кладовая учитывает наличие, но не вес. Сухой продукт для покупки рассчитывается приблизительно.</p><button class="primary" onclick="menuShop()">Добавить недостающее в покупки</button><button type="button" class="menu-shopping-link" onclick="go(\'Покупки\')">Открыть список покупок</button><details open><summary>Продукты · '+stats.products+' · замен: '+stats.alternatives+'</summary><ul class="ingredients">'+items.filter(i=>!basic.includes(ingredientKey(i.n))).map(i=>{const a=available(i),remaining=fromLeftovers.get(JSON.stringify([i.n,i.u]))||0;const status=remaining>0?'из остатков: '+fmt(remaining)+' '+i.u:a.type===2?(a.prep||'есть дома'):a.type===1?'замена: '+ingredientLabel(a.alt):'нужно купить';return '<li class="line"><span>'+esc(ingredientLabel(i.n))+' <small class="'+(!remaining&&a.type===0?'warn':'muted')+'">'+esc(status)+'</small></span><b>'+fmt(i.q)+' '+esc(i.u)+'</b></li>'}).join('')+'</ul></details><small class="muted">При изменении меню можно пересчитать связанные покупки. Позиции из старых списков без связи с меню сохраняются.</small></section>':'');
 filterLeftoverProducts(leftoverDraft?.search||'');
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
function recipeStockSummary(r){
 const stock=coverage(r), unique=new Map();
 for(const i of r.ing){const key=ingredientKey(i.n);if(!basic.includes(key)&&!unique.has(key))unique.set(key,i)}
 const owned=[...unique.values()].filter(i=>available(i).type===2).map(i=>ingredientLabel(i.n));
 const missing=stock.missing.map(i=>ingredientLabel(pantryPreparation(i.n)?.source||i.n));
 const substitutes=stock.alternatives.map(i=>ingredientLabel(i.n)+' → '+ingredientLabel(i.alt));
 const group=(title,items)=>items.length?'<p><b>'+title+':</b> '+esc(items.join(', '))+'</p>':'';
 return '<strong>Продукты для блюда</strong>'+group('Есть дома',owned)+group('Возможна замена',substitutes)+group('Проверьте или купите',missing)+(stock.preparation.length?'<p>'+esc(stock.preparation.join('; '))+'</p>':'')+'<small class="muted">Кладовая учитывает наличие, но не количество. Свежие продукты проверьте отдельно.</small>';
}
function refreshRecipeStockSummary(){
 const summary=document.querySelector('#detail .recipe-stock-summary');
 if(summary&&current)summary.innerHTML=recipeStockSummary(current);
}
const preparationRecipes=recipes.filter(r=>Array.isArray(r.preparationFor));
function usesPreparation(dish,preparation){
 return preparation.preparationFor.includes(dish.id)
  || !!preparation.preparationIngredient&&dish.c===preparation.c
   && dish.ing.some(i=>ingredientKey(i.n)===preparation.preparationIngredient);
}
function recipePairings(recipe){
 if(recipe.preparationFor) return recipes.filter(dish=>dish.id!==recipe.id&&usesPreparation(dish,recipe));
 return preparationRecipes.filter(preparation=>usesPreparation(recipe,preparation));
}
function linkedRecipeButton(recipe,prefix=''){
 const name=recipeNameParts(recipe);
 return '<button type="button" class="recipe-pairing-link" data-linked-recipe="'+recipe.id+'" onclick="openLinkedRecipe('+recipe.id+')">'
  +esc(prefix+name.main)+(name.ru?'<small>'+esc(name.ru)+'</small>':'')+'</button>';
}
function recipePairMenuState(sideId){
 const hasMain=menu.some(item=>item.id===current.id),hasSide=menu.some(item=>item.id===sideId);
 return {
  complete:hasMain&&hasSide,
  label:hasMain?(hasSide?'Оба в меню':'Добавить гарнир'):hasSide?'Добавить основное':'Добавить оба в меню'
 };
}
function recipeSidesMarkup(r){
 const sides=(recipeSidesByMain[r.id]||[]).map(id=>recipes.find(side=>side.id===id)).filter(Boolean);
 if(!sides.length)return '';
 const dishes=sides.map(side=>{
  const state=recipePairMenuState(side.id);
  return '<li>'+linkedRecipeButton(side)+'<button type="button" class="recipe-side-add" data-menu-pair="'+side.id
   +'" aria-disabled="'+state.complete+'" onclick="addRecipePairToMenu('+side.id+',this)">'+state.label+'</button></li>';
 }).join('');
 return '<section class="recipe-pairings recipe-sides"><h2>Что подать к блюду</h2><ul>'+dishes
  +'</ul><div class="recipe-sides-footer"><span role="status"></span><button type="button" onclick="$(\'#modal\').close();go(\'Меню\')">Моё меню →</button></div></section>';
}
function addRecipePairToMenu(sideId,button){
 if(step>=0||!current||!recipeSidesByMain[current.id]?.includes(sideId))return;
 const mainEntry=menu.find(item=>item.id===current.id);
 const pairPortions=menuPortions(current,mainEntry?.p??portions);
 const added=[current.id,sideId].filter(id=>!menu.some(item=>item.id===id));
 if(!added.length)return;
 menu.push(...added.map(id=>({id,p:pairPortions})));
 save('menu',menu);
 const section=button.closest('.recipe-sides');
 for(const action of section.querySelectorAll('[data-menu-pair]')){
  const state=recipePairMenuState(Number(action.dataset.menuPair));
  action.textContent=state.label;
  action.setAttribute('aria-disabled',String(state.complete));
 }
 section.querySelector('[role="status"]').textContent=(added.length===2?'Оба блюда добавлены':'Блюдо добавлено')+' на '+pairPortions+' порц.';
}
function openLinkedRecipe(id){
 const dialog=$('#modal');
 if(!dialog.open){closeIngredientInfo();openRecipe(id);return}
 if(step>=0||!current||current.id===id)return;
 const focus=ingredientInfoIndex>=0
  ? '.recipe-ingredient-link[onclick="openIngredientInfo('+ingredientInfoIndex+')"]'
  : '[data-linked-recipe="'+id+'"]';
 closeIngredientInfo();
 const previous=recipeTrail.findIndex(entry=>entry.recipe.id===id);
 if(previous>=0){returnToRecipe(previous);return}
 recipeTrail.push({recipe:current,portions,repeatCooking,prepared,scroll:dialog.scrollTop,focus});
 openRecipe(id);
 const heading=$('#detail h1');
 heading?.setAttribute('tabindex','-1');
 heading?.focus({preventScroll:true});
}
function returnToRecipe(index=recipeTrail.length-1){
 if(step>=0||!recipeTrail[index])return;
 const [previous]=recipeTrail.splice(index);
 current=previous.recipe;
 portions=previous.portions;
 repeatCooking=previous.repeatCooking;
 prepared=previous.prepared;
 detail();
 $('#detail').querySelector(previous.focus)?.focus({preventScroll:true});
 $('#modal').scrollTop=previous.scroll;
}
$('#modal').addEventListener('cancel',event=>{
 if(step<0&&recipeTrail.length){event.preventDefault();returnToRecipe()}
});
const detailNotebook=detail;
detail=function(){
 detailNotebook();
 if(step>=0||!current)return;
 const panel=$('#detail');
 const close=panel.querySelector('.recipe-close');
 if(close&&recipeTrail.length){
  close.textContent='← Назад к рецепту';
  close.onclick=()=>returnToRecipe();
 }
 const linked=recipePairings(current);
 if(linked.length){
  const isPreparation=!!current.preparationFor;
  const anchor=panel.querySelector(isPreparation?'ol':'.ingredients');
  anchor?.insertAdjacentHTML('afterend','<section class="recipe-pairings"><h2>'
   +(isPreparation?'Подходит к блюдам':'Соусы и заготовки к блюду')
   +'</h2><ul>'+linked.map(r=>'<li>'+linkedRecipeButton(r)+'</li>').join('')+'</ul></section>');
 }
 const sideSuggestions=recipeSidesMarkup(current);
 if(sideSuggestions)panel.querySelector('ol')?.insertAdjacentHTML('afterend',sideSuggestions);
 const controls=panel.querySelector('.recipe-controls');
 if(controls){
  const summary=document.createElement('section');
  summary.className='recipe-stock-summary';
  summary.setAttribute('aria-label','Продукты для рецепта');
  summary.innerHTML=recipeStockSummary(current);
  controls.after(summary);
 }
 const note=[...panel.querySelectorAll('details.recipe-extra')].find(el=>el.querySelector('summary')?.textContent.trim()==='Мои заметки');
 if(note&&controls){
  note.querySelector('textarea').placeholder='Например: меньше соли, добавить чили';
  if(repeatCooking){note.open=!!notes[current.id]?.trim();controls.after(note)}
  else panel.querySelector('.recipe-stock-summary')?.after(note);
 }
 const start=panel.querySelector('.recipe-start');
 if(start){
  const actions=document.createElement('div');
  actions.className='recipe-action-bar';
  actions.append(start);panel.append(actions);
 }
 const personal=panel.querySelector('.personal');
 if(note&&personal){
  const button=document.createElement('button');
  button.type='button';
  button.className='recipe-note-shortcut';
  button.textContent=notes[current.id]?.trim()?'Открыть мои заметки':'Добавить заметку';
  button.onclick=()=>{note.open=true;note.scrollIntoView({block:'center'});note.querySelector('textarea')?.focus()};
  personal.querySelector('.line')?.append(button);
 }
};



/* 0.34: collections and personal book reuse existing recipes and local data. */
function isMinorSeasoning(i){
 const n=ingredientKey(i.n);
 return /^(соль|сахар|пальмовый сахар|коричневый сахар|ч[её]рный перец|белый перец|перец ч[её]рный молотый|перец белый молотый|ч[её]рный перец молотый|белый перец молотый|кунжут|кунжут белый|кунжут ч[её]рный|лавровый лист)$/.test(n)
 && ((i.u==='г'&&i.q<=10)||(i.u==='шт'&&i.q<=3));
}
function essentialMissing(c){return c.missing.filter(i=>!isMinorSeasoning(i)).length}
const thematicCollections=[
 {n:'Ужин за 20 минут',d:'Быстрые основные блюда',test:r=>recipeTotalMinutes(r)<=20&&['Мясо','Рыба','Рис','Лапша','Овощи','Яйца','Бобовые','Карри'].includes(recipeType(r))},
 {n:'Готовим в воке',d:'Жарка на сильном огне',test:r=>r.steps.some(s=>/вок|сильном огне|сильный огонь/.test(s.toLowerCase()))},
 {n:'Любителям острого',d:'Блюда с чили и острыми пастами',test:r=>heatLevel(r)>0},
 {n:'Супы Азии',d:'Бульоны, супы и наваристые блюда',test:r=>recipeType(r)==='Суп'},
 {n:'Без мяса и рыбы в составе',d:'По списку продуктов, включая соусы',test:r=>!r.ing.some(i=>/мяс|кур|свин|говяж|говядин|баран|рыб|анчоус|кревет|устрич|краб|кальмар|прахок|бульон|бекон|ветчин|сал[оа]|желатин|морепродукт|самбал|карри.паста|крёынг|кр[её]веточ|белачан|нгапи|омок|колбас|утк|гусь|фарш|вустер|нам прик/.test(ingredientKey(i.n)))},
 {n:'Сладкая Азия',d:'Десерты разных стран',test:r=>recipeType(r)==='Десерт'}
];
let collectionIndex=0,collectionLimit=24,bookMode='all';
function collectionHomeMarkup(){return '<section><h2 class="sectiontitle">Подборки</h2><div class="home-tools">'+thematicCollections.map((c,i)=>'<button onclick="openCollection('+i+')"><span>'+esc(c.n)+'</span><small>'+recipes.filter(c.test).length+' блюд</small></button>').join('')+'</div></section>'}
function openCollection(i){if(!thematicCollections[i])return;collectionIndex=i;collectionLimit=24;go('Подборка')}
function recipeCardArt(r){
 return recipePhoto(r,'tile-photo')||'<div class="recipe-card-art" aria-hidden="true"></div>';
}
function recipeCardFacts(r,stock=null,showStock=true){
 const availability=showStock&&pantry.length?(stock||coverage(r)):null;
 const region=r.r&&r.r!==r.c&&r.r!=='Регион не указан'?' · '+esc(r.r):'';
 const missing=availability?.missing.length??null;
 return `<div class="recipe-card-facts">
  <small>${esc(recipeType(r))}${region}</small>
  <div class="meta tile-details"><span>${uiIcon('clock')} <span class="recipe-time-card">${recipeTimeMarkup(r,true)}</span></span>${recipeHeatMarkup(r)}
  ${missing===null?'':`<span>${missing?'Нет в кладовой: '+missing:'Всё есть'+(availability.alt?' с заменами':'')}</span>`}</div>
 </div>`;
}
function simpleRecipeCard(r,extra='',showStock=true,servings=null){
 return `<article class="tile recipe-catalog-card" data-cuisine-theme="${cuisineTheme(r.c)}">${recipeCardArt(r)}
  <div class="tilebody"><div class="line"><span class="tile-country">${countryFlag(r.c,'country-flag')} ${esc(r.c)}</span></div>
  <h2>${recipeNameMarkup(r)}</h2>${recipeCardFacts(r,null,showStock)}${extra}
  <button type="button" onclick="openRecipe(${r.id}${servings?','+servings:''})">${servings?'Открыть на '+servings+' порц.':'Открыть рецепт'}</button></div>
 </article>`;
}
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
 function recipesUsingIngredient(n){return ingredientRecipeIndex.get(ingredientKey(n))||[]}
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

const pickerProducts={
 'Курица':/^(?:(?:вареная |небольшая |целая (?:потрошеная )?)?курица|куриная грудка|куриное (?:филе|бедро)|куриные (?:бедра|голени|крылья)|куриный фарш)(?: |$)/,
 'Говядина':/^(?:говядина|говяжий (?:фарш|стейк)|говяжьи ребра|говяжья (?:вырезка|голяшка|грудинка|лопатка|мякоть))(?: |$)/,
 'Свинина':/^(?:свинина|свиная (?:вырезка|грудинка|корейка|лопатка|отбивная|шея)|свиной фарш|свиные ребра)(?: |$)/,
 'Рыба':/^(?:(?:белая |целая (?:потрошеная )?)?рыба|целый потрошеный карп|филе (?:белой рыбы|белого амура|испанской скумбрии|камбалы|китайского окуня|лакедры|молочной рыбы|скумбрии|сома)|лосось|скумбрия|судак|тилапия|тунец|угорь готовый)(?: |$)/,
 'Креветки':/^(?:(?:очищенные сырые |сырые очищенные |(?:крупные|мелкие) сырые )?креветки)(?: |$)/,
 'Кальмар':/^кальмар(?: |$)/,
 'Тофу':/^(?:тофу|(?:мягкий|шелковый|копченый прессованный) тофу)(?: |$)/
};
const pickerKinds=['Суп','Рис','Лапша','Салат','Карри','Закуска'];
const pickerTimes=[0,15,30,45,60];
const ingredientPicker={selected:new Set(),search:'',product:'',kind:'',maxTime:0,stockFirst:false,limits:{all:12,some:12}};
function ingredientPickerFilters(){
 const {product,kind,maxTime}=ingredientPicker;
 return `<label>Основной продукт<select name="product">
  <option value="">Любой продукт</option>${options(Object.keys(pickerProducts),product)}</select></label>
  <label>Тип блюда<select name="kind">
  <option value="">Любое блюдо</option>${options(pickerKinds,kind)}</select></label>
  <label>Время<select name="maxTime">${pickerTimes.map(time=>
   `<option value="${time}" ${time===maxTime?'selected':''}>${time?'До '+time+' минут':'Любое время'}</option>`).join('')}</select></label>`;
}
function applyIngredientPickerFilters(form,fromHome=false){
 const {product,kind,maxTime}=Object.fromEntries(new FormData(form));
 Object.assign(ingredientPicker,{product,kind,maxTime:Number(maxTime)});
 if(fromHome){
  ingredientPicker.stock=null;
  ingredientPicker.selected.clear();
  ingredientPicker.search='';
  ingredientPicker.limits={all:12,some:12};
  go('Подбор по продуктам');
  return;
 }
 resetIngredientPickerResults();
}
function pickerStockMarkup(){
 const stock=ingredientPicker.stock;
 return `<details class="picker-quantity" ${stock?'open':''}>
  <summary>Указать количество продукта</summary>
  <p class="muted">Сколько порций получится из того, что есть под рукой. Количество действует до закрытия страницы.</p>
  <form class="leftover-form" onsubmit="return applyPickerStock(this)">
   <label>Найти продукт<input type="search" name="query" value="${esc(stock?.query||'')}" oninput="filterPickerStock(this.form)" placeholder="Например, кальмар"></label>
   <label>Продукт и единица<select name="product" required></select></label>
   <label>Количество<input name="quantity" inputmode="decimal" value="${stock?.q||''}" placeholder="Например, 400" required></label>
   <button type="submit">Рассчитать порции</button>
   <button type="button" ${stock?'':'hidden'} onclick="ingredientPicker.stock=null;ingredientPickerPage()">Сбросить количество</button>
   <p class="muted" role="status" data-picker-stock-status>${stock?esc(ingredientLabel(stock.n)+' · '+fmt(stock.q)+' '+stock.u):''}</p>
  </form>
 </details>`;
}
function filterPickerStock(form,selection=''){
 const query=searchWords(form.elements.query.value).split(' ').filter(Boolean).map(searchToken);
 const products=query.length?leftoverProducts().filter(i=>query.every(t=>ingredientSearch(i.n).includes(t))):[];
 form.elements.product.innerHTML='<option value="">'+(query.length?(products.length?'Выберите продукт и единицу':'Ничего не найдено'):'Введите название продукта')+'</option>'+
  products.map(({n,u})=>'<option value="'+esc(JSON.stringify([n,u]))+'">'+esc(ingredientLabel(n)+' · '+u)+'</option>').join('');
 if(selection)form.elements.product.value=selection;
}
function applyPickerStock(form){
 const q=Number(form.elements.quantity.value.trim().replace(',','.')),status=form.querySelector('[data-picker-stock-status]');
 if(!form.elements.product.value||!Number.isFinite(q)||q<=0){
  status.textContent='Выберите продукт и укажите количество больше нуля.';
  return false;
 }
 const [n,u]=JSON.parse(form.elements.product.value);
 ingredientPicker.stock={n,u,q,query:form.elements.query.value};
 form.querySelector('button[hidden]')?.removeAttribute('hidden');
 status.textContent=ingredientLabel(n)+' · '+fmt(q)+' '+u;
 resetIngredientPickerResults();
 return false;
}

function ingredientPickerPage(){
 const {product,kind,maxTime,selected,search}=ingredientPicker;
 const showProducts=selected.size||!(product||kind||maxTime);
 $('#view').innerHTML=`<div class="page-heading ingredient-picker-heading">
  <h2>Подбор по продуктам</h2><button type="button" onclick="go('Главная')">← Главная</button>
 </div>
 <section class="panel ingredient-picker">
  <form class="leftover-form" onchange="applyIngredientPickerFilters(this)" onsubmit="event.preventDefault()">
   ${ingredientPickerFilters()}
  </form>
  <details class="ingredient-picker-products" ${showProducts?'open':''}>
   <summary>Добавить продукты</summary>
   <input type="search" id="ingredient-picker-search" aria-label="Найти продукт" placeholder="Например, кальмар или дайкон" value="${esc(search)}" oninput="ingredientPicker.search=this.value;renderIngredientPickerChoices()">
   <div id="ingredient-picker-choices"></div>
   <div id="ingredient-picker-selected" aria-label="Выбранные продукты"></div>
  </details>
  ${pickerStockMarkup()}
  <label class="picker-stock-option"><input type="checkbox" ${ingredientPicker.stockFirst?'checked':''} onchange="ingredientPicker.stockFirst=this.checked;resetIngredientPickerResults()"> Сначала меньше покупок</label>
 </section>
 <div id="ingredient-picker-results"></div>`;
 const stock=ingredientPicker.stock;
 filterPickerStock($('.picker-quantity form'),stock?JSON.stringify([stock.n,stock.u]):'');
 renderIngredientPickerChoices();renderIngredientPickerSelected();renderIngredientPickerResults();
}
function openMultiIngredientPicker(){
 go('Подбор по продуктам');
 $('.ingredient-picker-products').open=true;
}
function renderIngredientPickerChoices(){
 const query=searchWords(ingredientPicker.search);
 const tokens=query.split(' ').filter(Boolean).map(searchToken);
 const choices=$('#ingredient-picker-choices');
 if(!tokens.length){choices.innerHTML='';return}
 const exact=ingredientKey(query);
 const matches=allIng.filter(n=>{
  if(ingredientPicker.selected.has(n))return false;
  const search=searchWords(ingredientSearch(n));
  return tokens.every(token=>search.includes(token));
 });
 matches.sort((a,b)=>Number(b===exact)-Number(a===exact)||Number(searchWords(b).startsWith(query))-Number(searchWords(a).startsWith(query)));
 choices.innerHTML=matches.length?matches.slice(0,12).map(n=>`<button type="button" onclick="toggleIngredientPick(${allIng.indexOf(n)})">＋ ${esc(ingredientLabel(n))}</button>`).join(''):'<small class="muted">Других продуктов по этому запросу нет.</small>';
}
function renderIngredientPickerSelected(){
 const chosen=[...ingredientPicker.selected];
 $('#ingredient-picker-selected').innerHTML=chosen.length?chosen.map(n=>`<button type="button" aria-label="Убрать: ${esc(ingredientLabel(n))}" onclick="toggleIngredientPick(${allIng.indexOf(n)})">${esc(ingredientLabel(n))} ×</button>`).join('')+'<button type="button" onclick="clearIngredientPicker()">Очистить</button>':'';
}
function toggleIngredientPick(i){
 const n=allIng[i];if(!n)return;
 if(ingredientPicker.selected.has(n))ingredientPicker.selected.delete(n);
 else{ingredientPicker.selected.add(n);ingredientPicker.search='';$('#ingredient-picker-search').value=''}
 renderIngredientPickerChoices();renderIngredientPickerSelected();resetIngredientPickerResults();
 $('#ingredient-picker-search').focus();
}
function clearIngredientPicker(){
 ingredientPicker.selected.clear();
 ingredientPicker.search='';
 $('#ingredient-picker-search').value='';
 renderIngredientPickerChoices();renderIngredientPickerSelected();resetIngredientPickerResults();
 $('#ingredient-picker-search').focus();
}
function resetIngredientPickerResults(){
 ingredientPicker.limits={all:12,some:12};renderIngredientPickerResults();
}
function ingredientPickerMatches(){
 const {selected,product,kind,maxTime,stockFirst,stock:quantity}=ingredientPicker,all=[],some=[];
 const mainProduct=pickerProducts[product];
 for(const r of recipes){
  if(maxTime&&recipeTotalMinutes(r)>maxTime||kind&&recipeType(r)!==kind)continue;
  const fit=quantity?portionsFromStock(r,quantity):null;
  if(quantity&&!fit)continue;
  const keys=r.ing.map(i=>ingredientKey(i.n));
  const main=mainProduct?keys.find(key=>mainProduct.test(normalizeText(key))):null;
  if(mainProduct&&!main)continue;
  const found=[...selected].filter(n=>keys.includes(n));
  if(selected.size&&!found.length)continue;
  (found.length===selected.size?all:some).push({r,found,main,fit,stock:stockFirst||quantity?coverage(r,quantity):null});
 }
 some.sort((a,b)=>b.found.length-a.found.length||recipeTotalMinutes(a.r)-recipeTotalMinutes(b.r));
 if(stockFirst){
  const byStock=(a,b)=>compareCoverage(a.stock,b.stock);
  all.sort(byStock);
  some.sort(byStock);
 }
 return {all,some};
}
function pickerShoppingNote(stock){
 const {missing,alternatives}=stock;
 if(!missing.length)return '<p class="picker-shopping-note">'+(alternatives.length?'По кладовой всё есть с заменами':'По кладовой всё есть')+'</p>';
 const ordered=[...missing].sort((a,b)=>Number(isMinorSeasoning(a))-Number(isMinorSeasoning(b)));
 const names=[...new Set(ordered.map(i=>ingredientLabel(purchaseProduct(i).n)))];
 const extra=names.length>3?'<details><summary>Ещё '+(names.length-3)+'</summary><p>'+esc(names.slice(3).join(', '))+'</p></details>':'';
 return '<div class="picker-shopping-note"><p><b>Что докупить</b> '+esc(names.slice(0,3).join(', '))+'</p>'+extra+'</div>';
}
function renderIngredientPickerResults(){
 const out=$('#ingredient-picker-results');
 const {selected,product,kind,maxTime,limits,stock:quantity}=ingredientPicker;
 if(!selected.size&&!product&&!kind&&!maxTime&&!quantity){out.innerHTML='<p class="muted" role="status">Выберите продукт, тип блюда или время.</p>';return}
 const {all,some}=ingredientPickerMatches();
 const section=(items,key,title)=>items.length?`<section class="ingredient-picker-group">
  <h3>${title} <span role="status">${items.length}</span></h3>
  <div class="grid${items.length===1?' picker-grid-single':''}">${items.slice(0,limits[key]).map(({r,found,main,fit,stock})=>{
   const names=[...new Set([main,...found].filter(Boolean))].map(ingredientLabel);
   const matches=names.length?'<p class="ingredient-match-note">В рецепте: '+esc(names.join(', '))+'</p>':'';
   const fitNote=fit?'<p class="ingredient-match-note">Хватит на '+fit.p+' порц. · потребуется '+fmt(fit.used)+' '+esc(quantity.u)+'</p>':'';
   return simpleRecipeCard(r,matches+fitNote+pickerShoppingNote(stock||coverage(r)),false,fit?.p);
  }).join('')}</div>
  ${items.length>limits[key]?`<button type="button" onclick="ingredientPicker.limits.${key}+=12;renderIngredientPickerResults()">Показать ещё</button>`:''}</section>`:'';
 const status=selected.size?'Блюд со всеми выбранными продуктами нет.':'Подходящих блюд нет.';
 const note=(all.length||some.length)?'<p class="picker-pantry-source muted">'+(quantity?'С учётом указанного количества и вашей кладовой.':'По вашей кладовой. Свежие продукты проверьте дома.')+'</p>':'';
 out.innerHTML=(all.length?'':'<p class="muted" role="status">'+status+'</p>')+note+
  section(all,'all',selected.size?'Со всеми продуктами':'Подходящие блюда')+
  (all.length<6?section(some,'some','С частью продуктов'):'')+
  (!all.length&&!some.length?'<p>Попробуйте изменить фильтры.</p>':'');
}
const renderIngredientPickerPrevious=render;
render=function(){
 if(tab==='Подбор по продуктам'){ingredientPickerPage();return}
 renderIngredientPickerPrevious();
};

normalizeMenu();nav();render();
