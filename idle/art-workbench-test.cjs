'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href+'?character=hero:hunter';
   await page.goto(url);
   const count=()=>page.locator('#characters a').count();
   async function click(s){await page.locator(s).click()}
   if(width<640) await click('#roster-toggle');
   await click('[data-kind=hero]');assert.equal(await count(),18);
   await click('[data-kind=enemy]');assert.equal(await count(),69);
   await click('[data-kind=hero]');assert.equal(await count(),51);
   await click('[data-kind=all]');assert.equal(await count(),69);
   await page.locator('#search').fill('hunter');assert.equal(await count(),1);
   if(width<640) await click('#roster-toggle');
   const groups=()=>page.locator('[data-asset-group]:visible').evaluateAll(e=>e.map(x=>x.dataset.assetGroup));
   assert.deepEqual(await groups(),['portrait','motion','projectile','skill']);
   await click('[data-group=motion]'); await click('[data-group=projectile]');
   assert.deepEqual(await groups(),['motion','projectile']);
   await click('[data-group=motion]');assert.deepEqual(await groups(),['projectile']);
   await click('[data-group=all]');
   await click('[data-zoom="standing"]');assert.ok(await page.locator('#skill-zoom').isVisible());
   await click('#zoom-feedback');assert.equal(await page.locator('#target').inputValue(),'standing');
   await page.locator('#note-text').fill('站姿检查');await click('#feedback-form > button');await click('[data-note=toggle]');await page.locator('.note[data-status=done]').waitFor();
   await click('[data-asset="atlas.basic"] [data-scope]');await page.locator('#note-text').fill('出手帧检查');await click('#feedback-form > button');
   await page.locator('.note[data-status=open]').waitFor();
   await click('#scope-options summary');await click('.scope [data-scope="standing"]');
   assert.equal(await page.locator('.note').count(),2);
   await page.locator('#note-text').fill('尚未提交的草稿');
   await click('button[data-status=open]');assert.equal(await page.locator('.note').count(),1);
   await click('button[data-status=done]');assert.equal(await page.locator('.note').count(),2);
   await click('button[data-status=open]');assert.equal(await page.locator('.note[data-status=done]').count(),1);
   await click('.scope [data-scope="standing"]');assert.equal(await page.locator('.note').count(),0);
   assert.equal(await page.locator('#note-text').inputValue(),'尚未提交的草稿');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('Desktop/mobile workbench: multi-select role, asset type, status and scope; zoom-to-comment and draft retention verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
