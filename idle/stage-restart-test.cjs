'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME,args:pack?pack.args:['--no-sandbox']});
 try{for(const [entry,width,height] of [['index.html',1440,900],['en.html',390,844]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.GAME_URL||'http://localhost:8273/idle/';
 if(process.env.STAGED_RESTART_TEST)await page.route(base+'**',async route=>{
  const fs=require('fs'),path=require('path'),rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
  if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
 });
 await page.goto(base+entry+'?balance=official');
 await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
 const checkpoint=await page.evaluate(()=>{r=P.startSquad('cleric',['cleric','paladin','druid']);r.stage=5;r.wins=5;r.enemySeed=23;r.party[0].hp=Math.floor(r.party[0].hp*.61);render();return JSON.stringify(r)});
 const click=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible').first().click(), ask=async()=>{await click('settings');await click('restart-stage')};
 await page.evaluate(()=>{window.restartObservations=[];document.addEventListener('click',e=>{if(e.target.closest('[data-cmd="confirm-stage-restart"]'))restartObservations.push({time:b.time,hp:b.units.map(u=>u.hp),ids:b.units.map(u=>u.id),run:JSON.stringify(r)})})});
 await ask();await click('confirm-stage-restart');await page.locator('[data-cmd="fight"]').waitFor();
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.scene.battle').count(),0);
 assert.equal(await page.evaluate(()=>b.time),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(r)),checkpoint);
 await click('fight');await page.waitForFunction(()=>b.time>0);
 await page.evaluate(()=>{window.attempt=b;b.units[0].hp=1});
 await ask();await click('close');await page.waitForFunction(()=>b===attempt&&!paused);
 await click('pause');await ask();await click('close');await page.waitForFunction(()=>b===attempt&&paused);
 await ask();await click('confirm-stage-restart');await page.waitForFunction(()=>b!==attempt&&!paused&&b.time===0&&!A.querySelector('.battle'));
 await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>b.time),0);
 assert.equal(await page.locator('.scene.battle').count(),0);
 assert.equal(await page.locator('.cell.ally').count(),15);
 assert.equal(await page.locator('[data-cmd="fight"]').count(),1);
 const obs=await page.evaluate(()=>restartObservations);assert.equal(obs.length,2);assert.deepEqual(obs[0],obs[1]);assert.equal(obs[0].time,0);assert.equal(obs[0].run,checkpoint);
 const move=await page.evaluate(()=>({hero:r.party[0].id,from:r.party[0].cell,to:P.cells.find(c=>c.ally&&!r.party.some(p=>p.cell===c.id)).id}));
 await click('field-hero:'+move.hero);await click('cell:'+move.to);
 assert.equal(await page.evaluate(id=>r.party.find(p=>p.id===id).cell,move.hero),move.to);
 const redeployed=await page.evaluate(()=>JSON.stringify(r));assert.notEqual(redeployed,checkpoint);
 assert.equal(await page.evaluate(()=>b.time),0);
 await click('fight');await page.waitForFunction(()=>!!A.querySelector('.battle')&&b.time>0);
 await click('settings');await click('exit-cover');await page.locator('.desk-prop-continue').click();await page.waitForFunction(()=>!!r);
 assert.equal(await page.evaluate(()=>JSON.stringify(r)),redeployed);
 assert.equal(await page.locator('.scene.battle').count(),0);
 assert.deepEqual(errors,[]);console.log(entry,width,height,'restart returns to deploy, no auto combat, formation editable, explicit fight, cancel, pause, HP/checkpoint and continue pass');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
