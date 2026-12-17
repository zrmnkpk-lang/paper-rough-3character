'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href);
   await page.locator('.book-cover').waitFor();
   await page.evaluate(()=>{
    r=P.startSquad('paladin',['paladin','hunter','cleric']);r.phase='reward';r.wins=1;
    // Render the seven descriptors together to exhaustively check styling and
    // copy. Actual generated offers remain three choices.
    r.boost=[0,0,0,0,0,2,0];
    r.offer=P.pool(r).filter(x=>x.id==='team');selected=r.lead;render();
   });
   const picks=page.locator('.picks .pick');
   assert.equal(await picks.count(),7);
   const markup=await picks.allInnerTexts();
   const expected=['全队最大生命 +3.5%','全队攻击力 +3%','全队怒气获取 +3%','远程英雄攻击力 +3.4%','近战英雄攻击力 +3.6%','近战英雄最大生命 +4.5%','远程英雄攻速 +3.4%'];
   expected.forEach((msg,i)=>assert.ok(markup[i].includes(msg),markup[i]));
   assert.match(markup[5],/Lv\.3 \/ 5[\s\S]*累计 \+13.5%/);
   await picks.nth(5).click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>r.boost[5]),3);
   await page.evaluate(()=>guide());
   const help=await page.locator('dialog').innerText();
   assert.match(help,/近战英雄最大生命 \+13.5%/);
   assert.doesNotMatch(help,/NaN%/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width,'reward labels, selected scope and cumulative help validated');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
