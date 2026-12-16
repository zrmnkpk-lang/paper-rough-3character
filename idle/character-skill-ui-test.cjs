'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())});
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href;
   await page.goto(url+'?character=hero%3Awarden&asset=skill.main.fx.release');
   assert.equal(await page.locator('.skill-panel').count(),4);
   assert.equal(await page.locator('.skill-frame').count(),12);
   const decoded=await page.evaluate(async()=>{
    const imgs=[...document.querySelectorAll('#skill-section img')];
    await Promise.all(imgs.map(i=>i.decode()));
    return {n:imgs.length,w:document.documentElement.scrollWidth,distinct:new Set(imgs.map(i=>i.src)).size,firstWidths:[...document.querySelectorAll('.skill-panel:first-of-type .skill-image')].map(i=>i.getBoundingClientRect().width)};
   });
   assert.equal(decoded.n,16);assert.equal(decoded.w,width);assert.equal(decoded.distinct,16);
   assert.ok(decoded.firstWidths.every(n=>n>260),JSON.stringify(decoded.firstWidths));
   assert.equal(await page.locator('.scope [data-scope="skill.main.fx.release"][aria-pressed=true]').count(),1);
   const t=page.locator('[data-asset="skill.main.fx.release"]');
   await t.locator('[data-zoom]').click();
   assert.ok(await page.locator('#skill-zoom').isVisible());
   assert.equal(await page.locator('#zoom-image').getAttribute('src'),await t.locator('img').getAttribute('src'));
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#skill-zoom').isVisible(),false);
   await t.locator('[data-zoom]').click();await page.locator('#zoom-feedback').click();
   await page.locator('#note-text').fill('仅修改释放帧颜色');
   await page.locator('#feedback-form > button').first().click();
   assert.match(await page.locator('#review .note').innerText(),/仅修改释放帧颜色/);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/character-art-v1')).feedback[0].assetId),'skill.main.fx.release');
   await page.locator('[data-asset="skill.passive.copy"] .skill-note').click();assert.equal(await page.locator('#target').inputValue(),'skill.passive.copy');
   await page.locator('[data-asset="skill.ult.icon"] .skill-note').click();assert.equal(await page.locator('#target').inputValue(),'skill.ult.icon');
   assert.deepEqual(errors,[]);
   await page.goto(url+'?character=enemy%3Aknight');
   assert.equal(await page.locator('.skill-panel').count(),4);
   assert.equal(await page.locator('.skill-frame').count(),12);
   await page.close();
  }
  console.log('skill cards: 4×(icon, copy, 3 decoded distinct frames), desktop/mobile, exact deep links and private review verified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
