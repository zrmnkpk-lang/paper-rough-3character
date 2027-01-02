'use strict';
// CHROME=/path/to/chromium node idle/combat-budget-ui-test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const size of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width:size[0],height:size[1]},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href);
   await page.locator('.book-cover').waitFor();
   await page.evaluate(()=>{
    // Place a legitimate party in a saved reward state so the fixture can
    // exercise three upgrade levels without waiting through three battles.
    r=P.startSquad('paladin',['paladin','ember','cleric']);
    r.party[0].skills=[3,4,0];
    r.phase='reward';
    r.wins=1;
    r.offer=[{id:'paladin',i:0,lv:4},{id:'paladin',i:1,lv:5},{id:'team',i:2,lv:1}];
    selected=r.party[0].id;
    render();
   });
   const reward=page.locator('.picks .pick');
   assert.equal(await reward.count(),3);
   const stale=/等效|预算|普攻等效收益/;
   assert.match(await reward.nth(0).innerText(),/Lv\.4 \/ 5/);
   assert.doesNotMatch(await reward.nth(0).innerText(),/质变/);
   assert.doesNotMatch(await reward.nth(0).locator('p').innerText(),stale);
   assert.match(await reward.nth(0).locator('p').innerText(),/\d+(?:\.\d+)?%/);
   assert.equal(await reward.nth(0).locator('p').innerText(),await page.evaluate(()=>P.heroBudget.describe('paladin',0,4).mechanic));
   assert.equal(await reward.nth(0).evaluate(el=>el.classList.contains('capstone')),false);
   assert.match(await reward.nth(1).innerText(),/Lv\.5 \/ 5/);
   assert.doesNotMatch(await reward.nth(1).innerText(),/质变/);
   assert.equal(await reward.nth(0).locator('.reward-tier').textContent(),'普通');
   assert.equal(await reward.nth(1).locator('.reward-tier').textContent(),'罕见');
   assert.doesNotMatch(await reward.nth(1).locator('p').innerText(),stale);
   assert.match(await reward.nth(1).locator('p').innerText(),/护盾.*8 秒.*另一名友军/);
   assert.equal(await reward.nth(1).locator('p').innerText(),await page.evaluate(()=>P.heroBudget.describe('paladin',1,5).mechanic));
   assert.equal(await reward.nth(1).evaluate(el=>el.classList.contains('capstone')),true);
   assert.match(await reward.nth(2).innerText(),/累计 \+3%[\s\S]+怒气获取/);
   assert.equal(await page.evaluate(()=>P.pool(r).some(q=>q.id==='paladin'&&q.i===1&&q.lv===5)),true,'Lv.5 appears in the real upgrade pool');
   await reward.nth(1).click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>r.party[0].skills[1]),5);
   assert.equal(await page.evaluate(()=>P.pool(r).some(q=>q.id==='paladin'&&q.i===1)),false,'No Lv.6 hero upgrade after capstone');
   await page.evaluate(()=>popup(info('paladin',r.party[0].skills)));
   const notes=page.locator('dialog .hero-skill-card[data-skill-slot]');
   assert.equal(await notes.count(),3);
   assert.match(await notes.nth(0).locator('.hero-skill-head').innerText(),/被动[\s\S]*近身壁垒[\s\S]*Lv\.3 \/ 5/);
   assert.match(await notes.nth(1).locator('.hero-skill-head').innerText(),/技能[\s\S]*坚守[\s\S]*Lv\.5 \/ 5/);
   assert.match(await notes.nth(2).locator('.hero-skill-head').innerText(),/终结技[\s\S]*群光庇护[\s\S]*Lv\.0 \/ 5/);
   assert.match(await notes.nth(1).locator('p').innerText(),/护盾.*8 秒.*另一名友军/);
   assert.equal(await notes.nth(1).locator('p').innerText(),await page.evaluate(()=>P.heroBudget.describe('paladin',1,5).mechanic));
   assert.match(await page.locator('dialog').innerText(),/100% ?攻击力/);
   assert.doesNotMatch(await notes.nth(1).locator('p').innerText(),/Ⅲ|每级 \+25%/);
   await page.locator('[data-cmd="close"]').click();
   await page.evaluate(()=>{
    field(true);cancelAnimationFrame(tick);
    b.units[0].weakness=b.time+1;
    b.units[0].marked=b.time+1;
    sync();
   });
   assert.deepEqual(await page.locator('#u0 em img').evaluateAll(es=>es.map(el=>el.alt)),['易伤','虚弱']);
   await page.evaluate(()=>{b.units[0].weakness=0;sync()});
   assert.deepEqual(await page.locator('#u0 em img').evaluateAll(es=>es.map(el=>el.alt)),['易伤']);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(size[0],'hero Lv.5 upgrade without extra label, uncapped team bonus display and weakness HUD verified');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
