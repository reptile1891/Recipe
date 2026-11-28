// Static application smoke test, no external dependencies.
// Run from repository: node tests/smoke.cjs
// A minimal DOM double verifies JS/data logic only, not browser layout/events.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const files=['data/recipes.js',...['thailand','vietnam','indonesia','malaysia','philippines','singapore','laos','cambodia','myanmar','south-korea','north-korea','china'].map(n=>'data/recipes/'+n+'.js'),'data/ingredients.js','data/encyclopedia.js','app.js'];
function element(){return {innerHTML:'',textContent:'',value:'',dataset:{},style:{},children:[],classList:{contains:()=>false,toggle:()=>false,add(){},remove(){}},querySelector:()=>element(),querySelectorAll:()=>[],addEventListener(){},insertAdjacentHTML(){},insertAdjacentElement(){},prepend(){},append(){},after(){},before(){},replaceChildren(){},remove(){},setAttribute(){},getAttribute(){return null},closest(){return element()},showModal(){this.open=true},close(){this.open=false}}}
async function runSmoke(codes){
 const elements=new Map(),storage=new Map([
 ['asia-pantry',JSON.stringify(['темный соевый соус','лаочоу','яйцо','яйца'])],
 ['asia-shopping',JSON.stringify([{n:'яйцо',u:'шт',q:2},{n:'яйца',u:'шт.',q:3}])],
 ['asia-menu',JSON.stringify([{id:1211,p:3},{id:1001,p:7}])],
 ['asia-cooking-session',JSON.stringify({id:1211,p:3,step:1,prepared:[0,0,-1,999]})],
 ['asia-kitchen-timers',JSON.stringify([{id:'timer',label:'test',end:Date.now()+60000}])]]);
 const document={querySelector:s=>{if(s==='#resume-cooking')return null;if(!elements.has(s))elements.set(s,element());return elements.get(s)},querySelectorAll:()=>[],createElement:()=>element(),documentElement:element(),body:element(),addEventListener(){},visibilityState:'hidden'};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 const window={scrollTo(){},matchMedia:()=>({matches:false})},navigator={};
 const notices=[];
 const checks = [
 "const check=(ok,label)=>{if(!ok)throw Error(label);passed.push(label)};let passed=[];",
 "check(recipes.length===450&&new Set(recipes.map(r=>r.id)).size===450,'450 unique recipe IDs');",
 "check(recipes.every(r=>r.n&&r.c&&r.r&&r.t&&Number.isFinite(r.m)&&r.m>0&&r.ing.length&&r.steps.length&&r.steps.every(s=>typeof s==='string'&&s.trim())&&r.ing.every(i=>i.n&&i.u&&Number.isFinite(i.q)&&i.q>0)),'core fields and positive amounts');",
 "check(recipes.filter(r=>r.c==='Китай').length===250&&countries.length===12,'250 Chinese recipes, 12 cuisines');",
 "check(new Set(recipes.filter(r=>r.c==='Китай').map(r=>r.r)).size===30&&new Set(recipes.filter(r=>r.c==='Китай').flatMap(recipeRegions)).size===33,'30 primary and 33 filter region labels');",
 "check($('#view').innerHTML.includes('450'),'startup renders home');",
 "check(chinesePantry.length===106&&new Set(chinesePantry.map(p=>ingredientKey(p.n))).size===106,'106 distinct specialist pantry entries');",
 "check(allIng.every(n=>ingredientKey(n)===n)&&new Set(allIng).size===allIng.length,'canonical ingredient keys are idempotent and unique');",
 "check(ingredientKey('лаочоу')===ingredientKey('темный соевый соус')&&ingredientKey('тёмный соевый соус')==='тёмный соевый соус'&&!!descriptions[ingredientKey('лаочоу')],'dark soy aliases and description');",
 "check(new Set(['светлый соевый соус','тёмный соевый соус','соевый соус','соевый соус для супа','кечап манис'].map(ingredientKey)).size===5,'soy sauce types remain distinct');",
 "check(new Set(['стеклянная лапша из маша','бататная крахмальная лапша','картофельная крахмальная лапша','рисовая лапша','широкая рисовая лапша готовая'].map(ingredientKey)).size===5,'no unsafe merging of noodle types');",
 "check(pantry.length===2&&pantry.includes('тёмный соевый соус')&&pantry.includes('яйца')&&shopping.length===1&&shopping[0].q===5&&shopping[0].u==='шт.','pantry and shopping migration');",
 "check(menu[0].p===4&&menu[1].p===8&&menuPortions(recipes.find(r=>r.id===1211),5)===8,'fixed-size recipe batches');",
 "check(cookingSession.p===4&&cookingSession.prepared.length===1&&cookingSession.prepared[0]===0,'cooking session migration');",
 "check(matchesRecipe(recipes.find(r=>r.id===1001),'麻婆豆腐')&&matchesRecipe(recipes.find(r=>r.id===1049),'хакка')&&matchesRecipe(recipes.find(r=>r.id===1001),'мапо тофу'),'Chinese name and secondary region search');",
 "tab='Рецепты';country='Китай';region='Хакка';q='';kind='';list();check($('#results').innerHTML.includes('Найдено: 2 из 450'),'secondary region filter');",
 "country='Китай';region='Тяньцзинь';list();check($('#results').innerHTML.includes('Найдено: 3 из 450'),'new region filter');",
 "resetFilters();kind='Соусы и заготовки';list();check($('#results').innerHTML.includes('Найдено: '+recipes.filter(r=>['Соусы','Заготовки','Соусы и заготовки'].includes(recipeType(r))).length+' из 450'),'combined sauce filter');",
 "check(recipeType({t:'Закуски'})==='Закуска'&&recipeType({t:'Соус'})==='Соусы','category aliases');",
 "resetFilters();tab='Главная';render();",
 "check(suggestedTimes('Варите 5–7 минут, затем 1 час.').map(t=>t.seconds).join(',')==='420,3600','timer suggestions');",
 "addKitchenTimer(60,'test 2');check(kitchenTimers.length===2&&kitchenTimers.every(t=>Number.isFinite(t.end)),'parallel timers');",
 "const testBackup={fav:[1001],pantry:['лаочоу','темный соевый соус'],shopping:[{n:'яйцо',u:'шт',q:1},{n:'яйца',u:'шт.',q:2}],notes:{1001:'test'},menu:[{id:1211,p:3}],history:[{id:1001,p:4,date:'2026-11-28T00:00:00Z'}],ratings:{1001:5},cookingSession:{id:1211,p:3,step:1,prepared:[0,-1]},kitchenTimers:[{id:'restored',label:'timer',end:Date.now()+60000}]};",
 "await restore({text:async()=>JSON.stringify(testBackup)});check(fav[0]===1001&&pantry.length===1&&shopping[0].q===3&&menu[0].p===4&&cookingSession.p===4&&cookingSession.step===1&&cookingSession.prepared.length===1&&kitchenTimers.length===1&&kitchenTimers[0].id==='restored'&&ratings[1001]===5&&history.length===1,'backup restore schema and fixed portions');",
 "check(recipes.filter(r=>r.id>=1061&&r.id<=1070).every(r=>r.intro&&r.recipeAdvice&&r.storage&&r.equipment),'ten completed cards');",
 "pantry=['соль','масло','темный соевый соус'].map(ingredientKey);const testR={ing:[{n:'вода',q:100,u:'мл'},{n:'соль',q:1,u:'г'},{n:'поваренная соль',q:2,u:'г'},{n:'лаочоу',q:1,u:'мл'},{n:'галангал',q:5,u:'г'},{n:'галангал',q:2,u:'г'}]};",
 "check(coverage(testR).total===3&&coverage(testR).exact===2&&coverage(testR).missing.length===1&&coveragePercent(coverage(testR))===67,'pantry unique ingredients, water excluded');",
 "pantry.push(ingredientKey('имбирь'));check(coverage(testR).alt===1&&coverage(testR).alternatives[0].alt==='имбирь'&&pantryMatch(coverage(testR),'ready')&&!pantryMatch(coverage(testR),'exact')&&!pantryMatch(coverage(testR),'near'),'alternative is distinct from exact and near');",
 "pantry.push(ingredientKey('галангал'));check(pantryMatch(coverage(testR),'exact')&&!pantryMatch(coverage(testR),'ready'),'exact matches separate from substitutes');",
 "check(ingredientKey('сушёные древесные грибы')===ingredientKey('чёрный древесный гриб')&&ingredientKey('белый древесный гриб')!==ingredientKey('чёрный древесный гриб')&&ingredientKey('ферментированная горчица яцай')===ingredientKey('ферментированная зелень яцай'),'fungus and yacai aliases preserve distinct products');",
 "pantry=[];shopping=[];check(shoppingItems(testR.ing)===5&&shopping.find(i=>i.n==='соль').q===3&&shopping.find(i=>i.n==='галангал').q===7&&!shopping.some(i=>i.n==='вода'),'shopping sums duplicate ingredients by unit and excludes water');",
 "pantry=['имбирь'];shopping=[];check(shoppingItems([{n:'галангал',q:5,u:'г'}])===1&&shopping[0].n==='галангал','shopping can explicitly include original despite substitute');",
 "tab='Мои продукты';resetFilters();matchMode='near';list();check($('#results').innerHTML.includes('не хватает 1–2:')&&$('#results').innerHTML.includes('Найдено:'),'pantry counts and filter render');",
 "current=recipes.find(r=>r.id===1001);portions=current.baseP;step=0;prepared=new Set();checkIngredient(0,true);checkIngredient(1,true);checkIngredient(1,false);check(cookingSession.prepared.length===1&&cookingSession.prepared[0]===0&&JSON.parse(localStorage.getItem('asia-cooking-session')).prepared[0]===0,'preparation persists during cooking');",
 "check(prepChecklist(current).includes('checked')&&prepChecklist(current).includes('checkIngredient(1,this.checked)'),'step checklist renders prepared rows');",
 "check(groupIngredient({n:'соль',group:'Маринад'},current)==='Маринад','recipe ingredient group retained');",
 "check(compareCoverage({total:6,exact:5,alt:0,missing:[{}]},{total:3,exact:2,alt:0,missing:[{}]})<0,'near-match coverage tie-break');",
 "step=-1;checkIngredient(2,true);check(cookingSession.step===0&&cookingSession.prepared.includes(2)&&JSON.parse(localStorage.getItem('asia-cooking-session')).prepared.includes(2),'preparation updates existing session from recipe card');",
 "pantry=['светлый соевый соус','тёмный соевый соус','соевый соус'];tab='Мои продукты';pantryScreen='stock';pantryStockGroup='';pantryStockQuery='';resetFilters();render();check($('#view').innerHTML.includes('МОИ ЗАПАСЫ')&&!$('#view').innerHTML.includes('id=\"results\"')&&!$('#view').innerHTML.includes('id=\"chips\"'),'stock home has categories and no recipes or picker');",
 "check((pantryStockMarkup().match(/class=\"pantry-category\"/g)||[]).length===8&&pantryStockMarkup().includes('Соусы и пасты</span><b>3</b>'),'eight categories with actual stock counts');",
 "check(!pantryCandidates('add','соевый соус').some(n=>pantry.includes(n))&&pantryCandidates('manage','соевый соус').length===3,'added products excluded from add search and present in stock');",
 "check(!pantryCandidates('add','').includes('вода')&&pantryCandidates('add','соль').includes('соль'),'water excluded from add catalog');",
 "openPantryGroup(0);check(pantryStockGroup==='Соусы и пасты'&&pantryStockMarkup().includes('data-pantry-remove=\"0\"')&&pantryStockMarkup().includes('data-pantry-add='),'category opens own and available products');openPantryAdd();check(pantryScreen==='add'&&pantryEditorGroup==='Соусы и пасты'&&$('#view').innerHTML.includes('Добавить продукты'),'add starts in selected category');",
 "pantryEditorGroup='';pantryEditorQuery='чеснок';chips();const garlicIndex=allIng.indexOf('чеснок');check(garlicIndex>=0&&$('#chips').innerHTML.includes('data-pantry-add=\"'+garlicIndex+'\"'),'search row has add action');",
 "pantryClick({target:{closest:()=>({dataset:{pantryAdd:String(garlicIndex)}})}});check(pantry.includes('чеснок')&&!pantryCandidates('add','чеснок').includes('чеснок')&&!$('#chips').innerHTML.includes('data-pantry-add=\"'+garlicIndex+'\"')&&JSON.parse(localStorage.getItem('asia-pantry')).includes('чеснок'),'delegated add immediately removes row and persists');",
 "const size=pantry.length;pantryAdd(garlicIndex);check(pantry.length===size,'repeated add cannot remove or duplicate a product');",
 "finishPantryAdd();check(pantryScreen==='stock'&&pantryStockGroup==='Соусы и пасты'&&!$('#view').innerHTML.includes('id=\"chips\"'),'done returns to source category');",
 "pantryBack();pantryStockQuery='чеснок';check(pantryStockMarkup().includes('data-pantry-remove=\"'+pantry.indexOf('чеснок')+'\"'),'search across own stock');removePan(pantry.indexOf('чеснок'));check(!pantry.includes('чеснок')&&pantryCandidates('add','чеснок').includes('чеснок'),'removed product returns to catalog');",
 "pantryStockQuery='имбирь';openPantryAdd();check(pantryEditorQuery==='имбирь'&&pantryScreen==='add','stock search transfers to add screen');finishPantryAdd();pantryBack();",
 "openPantryRecipes();check(pantryScreen==='recipes'&&$('#view').innerHTML.includes('id=\"results\"')&&!$('#view').innerHTML.includes('МОИ ЗАПАСЫ'),'recipe matching opens separately');",
 "setPantryMatch('all');check(($('#results').innerHTML.match(/<article class=\"tile\">/g)||[]).length===24&&$('#results').innerHTML.includes('Показать ещё'),'pantry recipes limited to first page');pantryRecipeLimit+=24;list();check(($('#results').innerHTML.match(/<article class=\"tile\">/g)||[]).length===48,'more recipes extends current page');",
 "setPantryMatch('near');check(pantryRecipeLimit===24&&$('#results').innerHTML.includes('aria-pressed=\"true\" onclick=\"setPantryMatch(\\'near\\')\"'),'filter changes reset page and selected match state');",
 "pantryBack();check(pantryScreen==='stock'&&!$('#view').innerHTML.includes('id=\"results\"'),'back returns to stocks');openPantryRecipes();go('Мои продукты');check(pantryScreen==='stock','pantry nav always opens stocks');",
 "check(countries.every(c=>countryFlag(c,'homeflag').includes('<svg')&&flagArtwork[c])&&Object.keys(flagArtwork).length===12,'all twelve cuisines have local SVG flags');",
 "tab='Главная';render();check(($('#view').innerHTML.match(/class=\"homeflag\" role=\"img\"/g)||[]).length===12,'home renders twelve non-emoji flags');",
 "go('Мои продукты');pantry=[];openPantryGroup(0);check(pantryStockMarkup().includes('Добавить продукты')&&pantryStockMarkup().includes('data-pantry-add='),'empty stock category has available ingredients directly');",
 "const soyIndex=allIng.indexOf('светлый соевый соус');pantryClick({target:{closest:()=>({dataset:{pantryAdd:String(soyIndex)}})}});check(pantry.includes('светлый соевый соус')&&pantryStockMarkup().includes('data-pantry-remove=\"0\"')&&!pantryStockMarkup().includes('data-pantry-add=\"'+soyIndex+'\"'),'direct category add moves product into stock');",
 "pantryBack();pantryInput({target:{dataset:{pantrySearch:'stock'},value:'имбирь'}});check(pantryStockMarkup().includes('data-pantry-add=')&&pantryStockQuery==='имбирь','main search offers unowned ingredients directly');",
 "pantryClick({target:{closest:()=>({dataset:{pantryAction:'add'}})}});check(pantryScreen==='add'&&$('#chips').innerHTML.includes('data-pantry-add='),'global add button opens populated picker');",
 "current=recipes.find(r=>r.id===1001);portions=current.baseP;step=-1;pantry=[];shopping=[];const j0=current.ing.findIndex(i=>!basic.includes(ingredientKey(i.n)));const i0=current.ing[j0],n0=ingredientKey(i0.n),u0=ingredientUnit(i0.u),q0=i0.q;shopping=[{n:n0,u:u0,q:7,done:false}];",
 "check(setRecipePurchase(current,j0,portions,true)&&shopping.length===1&&Math.abs(shopping[0].q-(7+q0))<1e-8&&recipePurchaseAmount(current,j0)===q0,'recipe checkbox adds scaled amount beside existing shopping');",
 "check(!setRecipePurchase(current,j0,portions,true)&&Math.abs(shopping[0].q-(7+q0))<1e-8,'checking twice is idempotent');",
 "check(setRecipePurchase(current,j0,portions,false)&&shopping[0].q===7&&!recipePurchaseAmount(current,j0),'uncheck preserves unrelated amount');",
 "setRecipePurchase(current,j0,portions,true);const snap=JSON.parse(localStorage.getItem('asia-shopping'));shopping=snap;normalizeUserIngredients();check(recipePurchaseAmount(current,j0)===q0&&shopping[0].q===7+q0,'recipe contribution survives storage migration');",
 "check(recipePurchaseRow(current,i0,j0).includes('data-recipe-purchase=')&&recipePurchaseRow(current,i0,j0).includes('openIngredientInfo(')&&recipePurchaseRow(current,i0,j0).includes('checked'),'independent checkbox and ingredient info button');",
 "const savedAmount=recipePurchaseAmount(current,j0);portions=current.baseP*2;check(recipePurchaseAmount(current,j0)===savedAmount&&recipePurchaseStatus(current,j0).includes('другое количество'),'changing viewed portions does not silently alter purchases');portions=current.baseP;",
 "const countBefore=shopping[0].q;bulkRecipePurchases(current,portions);const firstBulk=shopping.reduce((v,x)=>v+x.q,0);check(bulkRecipePurchases(current,portions)===0&&shopping.reduce((v,x)=>v+x.q,0)===firstBulk&&recipePurchaseAmount(current,j0)===q0,'bulk add does not repeat individually selected or previously bulk-added rows');",
 "check(setRecipePurchase(current,j0,portions,false)&&shopping.find(x=>x.n===n0&&x.u===u0).q>=7,'bulk and individual undo preserve original purchase');",
 "setRecipePurchase(current,j0,portions,true);const jShop=shopping.findIndex(x=>x.n===n0&&x.u===u0);setShoppingDone(jShop,true);check(!recipePurchaseAmount(current,j0)&&shopping[jShop].done&&shopping[jShop].q>0,'completed purchases release recipe checkbox without deleting purchased quantity');",
 "shopping=[];prepared=new Set();step=0;checkIngredient(j0,true);check(prepared.has(j0)&&!shopping.length,'cooking preparation never creates shopping entries');step=-1;",
 "openIngredientInfo(j0);check($('#ingredient-modal').open&&$('#ingredient-detail').innerHTML.includes('Открыть в справочнике')&&ingredientInfoIndex===j0,'ingredient opens independent dialog');",
 "const currentId=current.id,savedPortions=portions;showIngredientGuide();check(ingredientInfoFull&&$('#ingredient-detail').innerHTML.includes('Справочник:')&&$('#ingredient-detail').innerHTML.includes(ingredientGuideBody(i0.n,true)),'full reference uses same guide body');",
 "toggleInfoStock();check(pantry.includes(n0)&&$('#ingredient-detail').innerHTML.includes('Убрать из кладовой'),'reference can add to pantry');toggleInfoPurchase();check(recipePurchaseAmount(current,j0)===q0,'reference purchase uses same checkbox contribution');toggleInfoPurchase();check(!recipePurchaseAmount(current,j0),'reference can undo its purchase');",
 "closeIngredientInfo();check(!$('#ingredient-modal').open&&current.id===currentId&&portions===savedPortions&&step===-1,'closing reference retains recipe and portions');",
 "const validBackup={fav:[],pantry:[],shopping:[{n:n0,u:u0,q:q0+7,recipeParts:{[purchasePartKey(current,j0)]:q0}}],notes:{}};await restore({text:async()=>JSON.stringify(validBackup)});check(recipePurchaseAmount(current,j0)===q0&&shopping[0].q===q0+7,'backup preserves recipe contributions');",
 "shopping=[{n:n0,u:u0,q:7,recipeParts:{[purchasePartKey(current,j0)]:999999}}];normalizeUserIngredients();check(!recipePurchaseAmount(current,j0)&&shopping[0].q===7,'invalid backup contribution discarded without losing total');",
 "shopping=[];const other=recipes.find(r=>r.id!==current.id&&r.ing.some(i=>ingredientKey(i.n)===n0&&ingredientUnit(i.u)===u0));const oj=other.ing.findIndex(i=>ingredientKey(i.n)===n0&&ingredientUnit(i.u)===u0),oq=other.ing[oj].q;setRecipePurchase(current,j0,current.baseP,true);setRecipePurchase(other,oj,other.baseP||2,true);check(shopping.length===1&&Math.abs(shopping[0].q-q0-oq)<1e-8,'same product from two recipes is summed');",
 "setRecipePurchase(current,j0,current.baseP,false);check(shopping.length===1&&Math.abs(shopping[0].q-oq)<1e-8&&recipePurchaseAmount(other,oj)===oq,'undo first recipe leaves second recipe contribution intact');",
 "shopping=[];const scalable=recipes.find(r=>!r.fixedPortions&&r.ing.some(i=>!basic.includes(ingredientKey(i.n))));const sj=scalable.ing.findIndex(i=>!basic.includes(ingredientKey(i.n)));setRecipePurchase(scalable,sj,(scalable.baseP||2)*2,true);check(recipePurchaseAmount(scalable,sj)===scalable.ing[sj].q*2,'scaled portions use requested amount');",
 "shopping=[];const repeated=recipes.find(r=>r.ing.some((i,j)=>!basic.includes(ingredientKey(i.n))&&r.ing.slice(j+1).some(x=>ingredientKey(x.n)===ingredientKey(i.n)&&ingredientUnit(x.u)===ingredientUnit(i.u))));const rj=repeated.ing.findIndex((i,j)=>!basic.includes(ingredientKey(i.n))&&repeated.ing.slice(j+1).some(x=>ingredientKey(x.n)===ingredientKey(i.n)&&ingredientUnit(x.u)===ingredientUnit(i.u)));const rk=repeated.ing.findIndex((i,j)=>j>rj&&ingredientKey(i.n)===ingredientKey(repeated.ing[rj].n)&&ingredientUnit(i.u)===ingredientUnit(repeated.ing[rj].u));setRecipePurchase(repeated,rj,repeated.baseP||2,true);setRecipePurchase(repeated,rk,repeated.baseP||2,true);setRecipePurchase(repeated,rj,repeated.baseP||2,false);check(shopping.length===1&&recipePurchaseAmount(repeated,rk)===repeated.ing[rk].q&&shopping[0].q===repeated.ing[rk].q,'same ingredient in separate recipe groups is independently reversible');",
 "pantry=['соль'];shopping=[{n:'соль',u:'г',q:20,done:true},{n:'чеснок',u:'г',q:30,done:true},{n:'светлый соевый соус',u:'мл',q:40,done:false}];check(shoppingGroups(true).flatMap(x=>x[1]).length===2&&shoppingGroups(false).flatMap(x=>x[1]).length===1,'shopping grouped by category and completion');",
 "tab='Покупки';render();check($('#view').innerHTML.includes('Перенести купленное в кладовую')&&$('#view').innerHTML.includes('Куплено · 2'),'shopping page shows transfer and checked section');",
 "check(transferPurchased()===2&&pantry.length===2&&pantry.includes('чеснок')&&shopping.length===1&&!shopping[0].done,'transfer preserves pending purchases and deduplicates stock');",
 "check(transferPurchased()===0&&JSON.parse(localStorage.getItem('asia-pantry')).includes('чеснок'),'transfer is idempotent and persisted');",
 "shopping=[{n:'неизвестный продукт тест',u:'г',q:1,done:true}];check(transferPurchased()===0&&shopping.length===1,'unknown purchased product not silently lost');",
 "check(Object.keys(ingredientProfiles).length===28&&Object.values(ingredientProfiles).every(p=>p.original&&p.taste&&p.use&&p.distinction&&p.storage),'28 complete priority ingredient profiles');",
 "check(ingredientGuideBody('лаочоу',true).includes('Хранение:')&&ingredientGuideBody('лаочоу',true).includes('Не перепутать:')&&!ingredientGuideBody('лаочоу',false).includes('Хранение:'),'shared guide full and compact profiles');",
 "check(Object.keys(ingredientProfiles).every(n=>allIng.includes(ingredientKey(n))),'profiles refer to existing canonical ingredients');",
 "return {passed,recipeCount:recipes.length,ingredientCount:allIng.length,notices:[]};"
 ].join('\n');
 const run=new Function('document','localStorage','window','navigator','setInterval','clearInterval','alert','confirm',codes.join('\n')+'\nreturn (async()=>{'+checks+'})()');
 const result=await run(document,localStorage,window,navigator,()=>0,()=>{},m=>notices.push(m),()=>true);
 result.notices=notices;return result;
}
if(require.main===module)runSmoke(files.map(f=>fs.readFileSync(path.join(root,f),'utf8'))).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1});
module.exports={runSmoke,files};
