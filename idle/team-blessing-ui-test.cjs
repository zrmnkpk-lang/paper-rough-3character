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
    r.attributeBoost[5]=90000;
    r.offer=P.pool(r).filter(x=>x.id==='team'&&x.rarity==='common');selected=r.lead;render();
   });
   const picks=page.locator('.picks .pick');
   assert.equal(await picks.count(),7);
   const markup=await picks.allInnerTexts();
   const expected=['全队最大生命 +3%','全队攻击力 +3%','全队怒气获取 +3%','远程英雄攻击力 +3.4%','近战英雄攻击力 +3.6%','近战英雄最大生命 +4.5%','远程英雄攻速 +3.4%'];
   expected.forEach((msg,i)=>assert.ok(markup[i].includes(msg),markup[i]));
   assert.match(markup[5],/累计 \+13.5%/);
   assert.doesNotMatch(markup.join(''),/Lv\./);
   await picks.nth(5).click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>P.boostValue(r,5)),.135);
   await page.evaluate(()=>guide());
   const help=await page.locator('dialog').innerText();
   assert.match(help,/近战英雄最大生命 \+13.5%/);
   assert.doesNotMatch(help,/NaN%/);
   await page.locator('[data-cmd="close"]').click();
   await page.evaluate(()=>{
    r.stage=15;r.wins=16;r.phase='reward';
    r.party.forEach((p,i)=>p.skills[2]=i===0?4:5);
    r.offer=P.drawRewards(r,()=>0);render();
   });
   assert.equal(await picks.count(),1);
   assert.equal(await picks.locator('.reward-tier').textContent(),'稀有');
   assert.match(await picks.innerText(),/Lv\.5 \/ 5 · 质变/);
   await picks.click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>r.stage),16);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width,'reward labels, selected scope and cumulative help validated');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
