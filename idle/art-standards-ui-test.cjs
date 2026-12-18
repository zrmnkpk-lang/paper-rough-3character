'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390,320]){
   const p=await browser.newPage({viewport:{width,height:940}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())});
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href+'?character=hero:ember';
   await p.goto(url);const dlg=p.locator('#art-standards'), sample=dlg.locator('img');
   assert.equal(await sample.getAttribute('src'),null);
   await p.locator('#note-text').fill('尚未提交的技能批注');
   await p.locator('#art-open-standards').click();
   assert.ok(await dlg.isVisible());assert.equal(await dlg.locator('section').count(),4);
   const picture=await sample.evaluate(async e=>{await e.decode();return {width:e.naturalWidth,height:e.naturalHeight}});
   assert.deepEqual(picture,{width:1586,height:992});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.equal(await dlg.evaluate(d=>d.scrollWidth),await dlg.evaluate(d=>d.clientWidth));
   assert.match(await dlg.locator('.standards-figure a').getAttribute('href'),/ember-art-standard\.webp$/);
   if(width===1440||width===390)await p.screenshot({path:'/tmp/通用出图标准-'+width+'.png'});
   await p.keyboard.press('Escape');assert.equal(await dlg.isVisible(),false);
   assert.equal(await p.locator('#note-text').inputValue(),'尚未提交的技能批注');
   await p.locator('[data-standards]').click();assert.ok(await dlg.isVisible());
   await p.locator('#art-standards-close').click();assert.equal(await dlg.isVisible(),false);
   await p.goto(url+'&asset=skill.ult.overview&view=standards');assert.ok(await dlg.isVisible());
   await p.locator('#art-standards-close').click();assert.equal(await dlg.isVisible(),false);
   await p.waitForURL(u=>!u.searchParams.has('view'));assert.equal(await p.locator('#target').inputValue(),'skill.ult.overview');
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('Standards modal: top and skill entries, lazy sample, draft retention, deep link and desktop/mobile layout verified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
