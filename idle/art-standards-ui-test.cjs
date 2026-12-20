'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390,320]){
   const p=await browser.newPage({viewport:{width,height:940}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href+'?character=hero:ember';
   await p.goto(url);
   await p.locator('#note-text').fill('尚未提交的技能批注');
   assert.equal(await p.locator('[data-asset="frame.normal"],[data-asset="frame.ultimate"]').count(),0);
   assert.equal(await p.locator('#target option[value^="frame."]').count(),0);
   assert.equal(await p.locator('[data-asset="avatar"],[data-asset="bookmark"]').count(),2);
   const [standards]=await Promise.all([p.waitForEvent('popup'),p.locator('#art-open-standards').click()]);
   await standards.waitForLoadState();
   assert.equal(await standards.title(),'通用美术规范 · 旅者之书：戈多雷的酒馆');
   assert.equal(await standards.locator('nav a').count(),4);
   assert.equal(await standards.locator('#frames~.frame-grid article').count(),5);
   assert.equal(await standards.locator('#panels+.panel-asset img').evaluate(async im=>{await im.decode();return im.naturalWidth}),1344);
   assert.deepEqual(await standards.locator('.frame-grid img').evaluateAll(async images=>Promise.all(images.map(async im=>{await im.decode();return im.naturalWidth>0}))),[true,true,true,true,true]);
   assert.equal(await standards.locator('#ui #blessings + p + ol li').count(),7);
   for(const [selector,dimensions] of [['#rewards figure img',[1344,756]],['.reward-sheets img',[832,1248]],['#skills figure img',[1586,992]]]){
    const images=standards.locator(selector);
    assert.equal(await images.count(),selector==='.reward-sheets img'?3:1);
    for(const img of await images.all()){
     await img.scrollIntoViewIfNeeded();
     assert.deepEqual(await img.evaluate(async im=>{await im.decode();return [im.naturalWidth,im.naturalHeight]}),dimensions);
    }
   }
   assert.equal(await standards.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.equal(await p.locator('#note-text').inputValue(),'尚未提交的技能批注');
   await standards.close();
   assert.match(await p.getByRole('link',{name:'通用出图标准 ↗',exact:true}).getAttribute('href'),/art-standards\.html#skills$/);
   await p.goto(url+'&view=standards');await p.waitForURL('**/art-standards.html#skills');
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('Shared standards page: taxonomy, art downloads, role separation, draft retention, legacy route, responsive layout verified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
