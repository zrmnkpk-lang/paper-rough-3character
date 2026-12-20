'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href);
   await page.locator('.book-cover').waitFor();
   await page.evaluate(()=>popup(info('frostmage',[0,0,0])));
   const dialog=page.locator('dialog');
   for(const summary of (await dialog.locator('summary').all()).slice(1))await summary.click();
   assert.match(await dialog.innerText(),/75%.*56\.25%/s);
   assert.match(await dialog.innerText(),/200%.*150%.*133\.33%/s);
   await page.locator('dialog [data-cmd="close"]').click();
   await page.evaluate(()=>{
    r=P.startSquad('frostmage',['frostmage','paladin','cleric']);
    r.party[0].skills=[0,0,0];r.phase='reward';r.wins=1;
    r.offer=[{id:'frostmage',i:2,lv:1},{id:'frostmage',i:1,lv:1},{id:'team',i:4,rarity:'common'}];
    render();
   });
   const cards=page.locator('.picks .pick');
   assert.match(await cards.nth(0).innerText(),/200% → 250%.*150% → 187\.5%.*133\.33% → 166\.67%/s);
   assert.match(await cards.nth(1).innerText(),/75% → 93\.75%.*56\.25% → 70\.31%/s);
   for(const p of await cards.locator('aside p').all()){
    assert.ok(await p.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.getBoundingClientRect().bottom<el.closest('.pick').getBoundingClientRect().bottom+1));
   }
   assert.deepEqual(errors,[]);console.log(width,'Frost Mage detail and upgrade cards show all target tiers');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
