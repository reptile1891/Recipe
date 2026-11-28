// Real Chromium acceptance checks, using a disposable browser profile.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.RECIPE_URL || 'http://127.0.0.1:8000/';
(async () => {
  const browser = await chromium.launch();
  try {
    for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
      const context = await browser.newContext({viewport, isMobile:viewport.width<500, hasTouch:viewport.width<500, deviceScaleFactor:1});
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(base);
        await page.locator('.countrytile').last().waitFor();
        assert.equal(await page.locator('.countrytile').count(),12);
        assert.equal(await page.locator('.homeflag svg, svg.homeflag').count(),12);
        await page.locator('#nav button').filter({hasText:'Кладовая'}).click();
        await page.locator('[data-pantry-action="add"]').click();
        await page.locator('[data-pantry-search="add"]').fill('чеснок');
        const garlic = page.getByRole('button',{name:'Добавить: чеснок',exact:true});
        await garlic.click();
        await garlic.waitFor({state:'detached'});
        await page.getByRole('button',{name:'Готово ✓',exact:true}).click();
        assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('asia-pantry')).includes('чеснок')));
        await page.locator('#nav button').filter({hasText:'Главная'}).click();
        await page.locator('#homeq').fill('麻婆豆腐');
        await page.locator('.homesearch button').click();
        await page.locator('button[onclick="openRecipe(1001)"]').click();
        await page.locator('#modal[open]').waitFor();
        const box = page.locator('#modal [data-recipe-purchase]:enabled').first();
        const index = await box.getAttribute('data-recipe-purchase');
        await box.check();
        assert.ok(await page.evaluate(j=>JSON.parse(localStorage.getItem('asia-shopping')).some(x=>x.recipeParts?.['1001:'+j]>0),index));
        await box.uncheck();
        assert.ok(await page.evaluate(j=>!JSON.parse(localStorage.getItem('asia-shopping')).some(x=>x.recipeParts?.['1001:'+j]),index));
        await page.locator('#modal .recipe-ingredient-link').first().click();
        await page.locator('#ingredient-modal[open]').waitFor();
        await page.locator('#ingredient-modal').getByText('Открыть в справочнике',{exact:true}).click();
        await page.locator('#ingredient-modal').getByText('Справочник:',{exact:false}).first().waitFor();
        await page.keyboard.press('Escape');
        await page.locator('#ingredient-modal').waitFor({state:'hidden'});
        assert.ok(await page.locator('#modal').evaluate(d=>d.open));
        await page.keyboard.press('Escape');
        await page.locator('#modal').waitFor({state:'hidden'});
        await page.reload();
        assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('asia-pantry')).includes('чеснок')));
        await page.evaluate(()=>navigator.serviceWorker.ready);
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await context.setOffline(true);
        await page.reload();
        await page.locator('.countrytile').last().waitFor();
        assert.equal(await page.locator('.countrytile').count(),12);
        assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('asia-pantry')).includes('чеснок')));
        assert.deepEqual(errors,[]);
        console.log('PASS desktop/mobile '+viewport.width+': startup, pantry, search, purchase, guide, persistence, offline');
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
