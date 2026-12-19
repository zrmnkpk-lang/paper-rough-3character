'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,partySize,motion] of [[1440,900,3,'no-preference'],[390,844,4,'no-preference'],[320,700,3,'reduce']]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:motion}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   await p.evaluate(n=>{
    r=P.startSquad('cleric',['cleric','paladin','ember']);
    if(n===4){r.stage=8;r.wins=8;r.phase='recruit';r.offer=['captain','hunter','druid'];P.join(r,'captain');}
    r.stage=n===4?22:8;r.wins=r.stage;r.phase='recruit';r.offer=['gunslinger','stormcaller','druid'];
    render();
   },partySize);
   const scene=p.locator('.camp-recruit'), candidates=scene.locator('.camp-candidate');
   assert.equal(await candidates.count(),3);assert.equal(await scene.locator('.camp-ally').count(),partySize);
   assert.equal(await scene.locator('.pick,.reward-choice').count(),0);
   if(motion!=='reduce')await scene.locator('.camp-candidate[data-walking=yes]').first().waitFor({timeout:1300});
   await scene.locator('.camp-candidate[data-arrival=complete]').last().waitFor();
   const geom=await scene.evaluate(a=>{
    const fire=a.querySelector('.camp-fire').getBoundingClientRect(), b=a.getBoundingClientRect(), positions=[...a.querySelectorAll('.camp-candidate')].map(x=>x.getBoundingClientRect());
    return {hasCanvas:!!a.querySelector('canvas'),right:(fire.x+fire.width/2-b.x)/b.width,noOverflow:document.documentElement.scrollWidth===innerWidth,buttons:positions.map(r=>[r.x,r.width,r.bottom]),height:b.height};
   });
   assert(geom.hasCanvas&&geom.right>.65&&geom.noOverflow);assert(geom.buttons.every(q=>q[0]>=0&&q[1]>=44&&q[2]<geom.height));
   if(process.env.CAMP_SHOTS)await p.screenshot({path:process.env.CAMP_SHOTS+'-'+width+'.png'});
   await candidates.nth(1).focus();await p.keyboard.press('Enter');
   assert.equal(await scene.getAttribute('data-joining'),'yes');
   assert.match(await scene.locator('[role=status]').textContent(),/飓风术士加入队伍/);
   const early=await p.evaluate(()=>({phase:r.phase,party:r.party.map(o=>o.id),stage:r.stage}));
   assert.equal(early.phase,'deploy');assert.equal(early.party.length,partySize+1);assert.equal(early.party.at(-1),'stormcaller');assert.equal(early.stage,partySize===4?22:8);
   if(motion!=='reduce'){
    await scene.locator('[data-chosen=yes][data-arrival=joined]').waitFor({timeout:2000});
    assert.equal(await scene.locator('button.camp-candidate:enabled').count(),0);
   }
   await p.locator('.scene:not(.battle)').waitFor();
   if(partySize===4)assert.deepEqual(await p.evaluate(()=>r.party.at(-1).skills),[1,1,1]);
   assert.deepEqual(errors,[]);
   await p.close();console.log(width,'camp arrivals, keyboard recruitment, saved team/next deployment PASS');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
