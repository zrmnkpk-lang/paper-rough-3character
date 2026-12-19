'use strict';
// CHROME=/path/to/chromium [SHOTS=/path/to/screens] node idle/battle-report-test.cjs
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const P=require('./engine.js'),portraits=require('./enemy-portraits.js');
const link=f=>require('node:url').pathToFileURL(path.join(__dirname,f)).href;
assert.equal(Object.keys(portraits.map).length,51);
assert.equal(new Set(Object.values(P.enemies.cards).filter(c=>c.tier==='boss').map(c=>c.id)).size,3);
for(const card of Object.values(P.enemies.cards)){
 assert.equal(Object.hasOwn(portraits.map,card.id),true,card.id);
 assert.ok(fs.existsSync(path.join(__dirname,P.enemies.sprite(card).split('?')[0])),card.id);
 assert.ok(portraits.map[card.id].every(a=>a>0&&a<1),card.id);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1344,756],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',q=>{if(q.failure()?.errorText!=='net::ERR_ABORTED')errors.push(q.url())});
   await p.goto(link('index.html')+'?balance=official');
   await p.evaluate(()=>{
    const row=(id,ally,damage,healing,hpLost,shieldLost,alive=true)=>({id,ally,damage,healing,hpLost,shieldLost,alive});
    r=P.startSquad('nightwatch',['blossom','bard','nightwatch']);r.stage=5;r.phase='reward';r.wins=6;
    r.offer=[{id:'team',i:0,lv:1,rarity:'common'}];
    r.reports=[
     {stage:47, result:'loss',time:34.2,rows:[row('blossom',true,10000,0,2000,0,false),row('regent',false,25000,0,10000,0)]},
     {stage:5,lead:'nightwatch',result:'win',time:12.3,rows:[
      row('blossom',true,271.4,0,0,0),row('bard',true,259.2,89.3,0,0),
      row('nightwatch',true,783,186.2,400,14.9),
      row('moonwing',false,222.1,0,350.1,0,false),row('lantern-guard',false,53.9,0,500,67.2,false),row('rootstalker',false,139,0,396.2,0,false)]}
    ];render();
   });
   const other=await p.locator('dialog').count();assert.equal(other,1);
   await p.locator('[data-cmd=report]').first().click();
   const dialog=p.locator('dialog[open]');
   assert.equal(await dialog.locator('h2').innerText(),'战斗数据');
   assert.equal(await dialog.getByAltText('胜利').count(),1);
   assert.equal(await dialog.locator('table').count(),2);
   assert.equal(await dialog.locator('.report-captain').count(),1);
   assert.deepEqual(await dialog.locator('tbody img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{await img.decode();return img.getAttribute('src').split('?')[0]}))),
    ['assets/heroes/blossom-idle.webp','assets/heroes/bard-idle.webp','assets/heroes/nightwatch-idle.webp','assets/enemies/moonwing.webp','assets/enemies/lantern-guard.webp','assets/enemies/rootstalker.webp']);
   assert.deepEqual(await dialog.locator('.report-metric-damage i').evaluateAll(els=>els.map(el=>parseFloat(el.style.getPropertyValue('--report-fill')))),
    [34.66,33.1,100,28.37,6.88,17.75]);
   assert.equal(await dialog.locator('.report-metric-heal i').first().evaluate(el=>el.style.getPropertyValue('--report-fill')),'0.00%');
   assert.equal(await dialog.locator('.report-metric-taken b').nth(2).innerText(),'414.9');
   const fit=await dialog.evaluate(d=>({w:d.clientWidth,scroll:d.scrollWidth,height:d.clientHeight,body:d.scrollHeight}));
   assert.ok(fit.w<=width&&fit.scroll<=fit.w+1&&fit.height<=height&&fit.body<=fit.height+1,JSON.stringify(fit));
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'report-'+width+'.png')});
   await dialog.getByRole('combobox',{name:'选择战斗'}).selectOption('0');
   assert.equal(await dialog.getByAltText('胜利').count(),0);
   assert.equal(await dialog.locator('.report-defeat').innerText(),'败');
   assert.equal(await dialog.locator('.enemy-mini-boss').count(),1);
   assert.equal(await dialog.locator('tbody img').last().getAttribute('src'),'assets/regent.webp?enemyart4');
   await dialog.getByRole('button',{name:'返回',exact:true}).click();
   assert.equal(await dialog.count(),0);
   assert.equal(await p.locator('.reward-page').count(),1);
   await p.goto(link('enemy-portrait-review.html'));
   assert.equal(await p.locator('figure[data-enemy]').count(),51);
   assert.equal(await p.locator('figure[data-tier=boss]').count(),3);
   assert.equal(await p.locator('figure img').evaluateAll(async imgs=>(await Promise.all(imgs.map(async img=>{await img.decode();return img.naturalWidth>0}))).every(Boolean)),true);
   assert.deepEqual(errors,[]);
   if(process.env.SHOTS&&width===1344)await p.screenshot({path:path.join(process.env.SHOTS,'enemy-avatars.png'),fullPage:true});
   await p.close();console.log(width,'report layout, result/history, shared scales and all 51 enemy portraits verified');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
