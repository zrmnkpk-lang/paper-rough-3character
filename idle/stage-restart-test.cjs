'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{for(const [entry,width,height] of [['index.html',1440,900],['en.html',390,844]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.GAME_URL||'http://localhost:8273/idle/')+entry+'?balance=official');
 await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
 const checkpoint=await page.evaluate(()=>{r=P.startSquad('cleric',['cleric','paladin','druid']);r.stage=5;r.wins=5;r.enemySeed=23;r.party[0].hp=Math.floor(r.party[0].hp*.61);render();return JSON.stringify(r)});
 const click=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible').first().click(), ask=async()=>{await click('settings');await click('restart-stage')};
 await page.evaluate(()=>{window.restartObservations=[];document.addEventListener('click',e=>{if(e.target.closest('[data-cmd="confirm-stage-restart"]'))restartObservations.push({time:b.time,hp:b.units.map(u=>u.hp),ids:b.units.map(u=>u.id),run:JSON.stringify(r)})})});
 await ask();await click('confirm-stage-restart');await page.waitForFunction(()=>b.time>0);
 await page.evaluate(()=>{window.attempt=b;b.units[0].hp=1});
 await ask();await click('close');await page.waitForFunction(()=>b===attempt&&!paused);
 await click('pause');await ask();await click('close');await page.waitForFunction(()=>b===attempt&&paused);
 await ask();await click('confirm-stage-restart');await page.waitForFunction(()=>b!==attempt&&!paused&&b.time>0);
 const obs=await page.evaluate(()=>restartObservations);assert.equal(obs.length,2);assert.deepEqual(obs[0],obs[1]);assert.equal(obs[0].time,0);assert.equal(obs[0].run,checkpoint);
 await click('settings');await click('exit-cover');await page.locator('.desk-prop-continue').click();await page.waitForFunction(()=>!!r);assert.equal(await page.evaluate(()=>JSON.stringify(r)),checkpoint);
 assert.deepEqual(errors,[]);console.log(entry,width,height,'same-stage restart, cancel, pause, HP/campaign checkpoint, enemy roster and continue pass');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
