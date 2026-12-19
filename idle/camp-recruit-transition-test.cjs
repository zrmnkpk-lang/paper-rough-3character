'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const P=require('./engine.js'),key='paper-dawn/party-v1';
function runBeforeFifth(){
 const r=P.startSquad('cleric',['cleric','paladin','ember'],['cleric','paladin','ember','frostmage','swordsman','captain']);
 r.stage=7;r.wins=7;
 assert(P.win(r,{stage:7,result:'win',units:r.party.map(x=>({hp:x.hp}))},()=>.4));
 assert(P.choose(r,0,()=>.2));
 assert.equal(r.phase,'recruit');
 assert(P.join(r,r.offer[0]));
 r.stage=P.chapterSize+5;r.wins=r.stage;
 return r;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const saved=runBeforeFifth();
   await page.addInitScript(({key,saved})=>{
    if(sessionStorage.getItem('campTransitionSeed'))return;
    sessionStorage.setItem('campTransitionSeed','1');
    localStorage.setItem(key,JSON.stringify(saved));
   },{key,saved});
   const target=process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
   const url=new URL(target);url.searchParams.set('balance','official');
   await page.goto(url.href);
   const command=cmd=>page.locator('[data-cmd="'+cmd+'"]').click();
   const slot=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   await command('continue-game');
   await page.locator('.scene.ch1:not(.battle)').waitFor();
   assert.match(await page.locator('.scene .game-header').innerText(),/第 6 \/ 16 关/);
   // Use the battle's own outcome and real reward rendering; finish foes
   // deterministically before the first combat tick rather than spend a match.
   await command('fight');await page.locator('.scene.battle').waitFor();
   await page.evaluate(()=>{for(const u of b.units)if(!u.ally)u.hp=0;});
   await page.locator('.cards.reward-page [data-cmd="choose:0"]').waitFor();
   assert.equal((await slot()).phase,'reward');
   assert.equal(await page.locator('.reward-camp-next').innerText(),'选完赐福后，前往篝火招募第五位同行者。');
   await command('choose:0');
   await page.locator('.camp-recruit').waitFor();
   assert.equal(await page.locator('.camp-ally').count(),4);
   assert.equal(await page.locator('.camp-candidate').count(),3);
   assert.equal(await page.locator('.cards').count(),0);
   const queued=await slot(),candidate=queued.offer[1];
   assert.equal(queued.stage,P.chapterSize+6);assert.equal(queued.wins,P.chapterSize+6);
   assert.equal(queued.phase,'recruit');assert.deepEqual(queued.excluded,saved.excluded);
   for(const id of queued.offer)assert(!queued.excluded.includes(id)&&!queued.party.some(hero=>hero.id===id));
   // Also model an older client's queued three-card recruitment save: a save
   // has no UI marker, so reopening this state on the new app must use camp.
   await page.evaluate(({key,queued})=>{
    const prev={...queued};delete prev.captainRedesignVersion;delete prev.healthVersion;
    localStorage.setItem(key,JSON.stringify(prev));
   },{key,queued});
   await page.reload();
   await command('continue-game');
   await page.locator('.camp-recruit').waitFor();
   assert.deepEqual(await page.locator('.camp-candidate').evaluateAll(els=>els.map(el=>el.dataset.campHero)),queued.offer);
   await command('join:'+candidate);
   await page.locator('.scene.ch1:not(.battle)').waitFor();
   const joined=await slot();
   assert.equal(joined.phase,'deploy');assert.equal(joined.stage,queued.stage);
   assert.deepEqual(joined.party.map(q=>q.id),[...queued.party.map(q=>q.id),candidate]);
   assert.deepEqual(joined.party.at(-1).skills,[1,1,1]);assert.equal(joined.lead,saved.lead);
   assert.deepEqual(errors,[]);
   console.log(width,'chapter 2 battle → reward click → camp → resume queued recruit → fifth hero Lv.1 and next deployment');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
