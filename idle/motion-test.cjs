'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try {
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()));
  await p.goto(url);
  const good=await p.evaluate(async()=>{
   const atlases=Paper.ids.map(id=>motionSheet(atlas(id)));
   await Promise.all(atlases.map(i=>i.decode()));
   return [P.ids.length,atlases.length,P.stages.length];
  });
  assert.deepEqual(good,[18,18,60]);
  const stage=async (party,mode='ult',spacing=1.03)=>p.evaluate(({ids,mode,spacing})=>{
   r=P.run(ids[0]); r.party=ids.map((id,i)=>{const u={id,skills:[3,3,3],cell:P.cells.filter(c=>c.ally)[i*3].id};u.hp=P.maxHP(r,u)-30;return u});
   r.phase='deploy';r.stage=21; r.wins=21; field(true);
   // Fixture: bring a foe into range so the real auto-combat step emits a cast.
   const u=b.units[0],v=b.units.find(q=>!q.ally);v.x=u.x;v.y=u.y-spacing;
   b.units.forEach(z=>{z.cd=z===u?.05:5;z.walk=false});
   u.rage=mode==='ult'?100:0;u.delay=5;u.skill=mode==='skill'?0:9;
   globalThis.poseTrace=[];globalThis.castTrace=[];globalThis.shotTrace=[];globalThis.glowTrace=[];globalThis.hitTrace=[];
   const advance=b.step;
   b.step=(...args)=>{advance(...args);hitTrace.push(...b.events.filter(e=>e.kind==='hit'))};
   const card=document.querySelector(".slot");
   new MutationObserver(()=>{const on=card.classList.contains("ulting");if(on!==glowTrace.at(-1)?.on)glowTrace.push({on,t:visual})}).observe(card,{attributes:true,attributeFilter:["class"]});
   const actor=document.querySelector('#u0 .actor');
   new MutationObserver(()=>{
    const pose=actor.querySelector('.motion-frame')?.dataset.motion;
    if(pose&&pose!==poseTrace.at(-1)?.pose)poseTrace.push({pose,t:visual});
   }).observe(actor,{attributes:true,attributeFilter:['data-motion'],subtree:true,childList:true});
   new MutationObserver(records=>{
    for(const r of records)for(const n of r.addedNodes)if(n instanceof Element){
     if(n.matches('.cast-name[data-actor="0"]'))castTrace.push({name:n.textContent,t:visual,phase:actor.querySelector('.motion-frame')?.dataset.motion});
     if(n.matches('[data-fx=projectile][data-source="0"]')){
      const id=+n.dataset.target;shotTrace.push({id,needed:shown[id].hp-b.units[id].hp});
      if(ids[0]==='hunter'&&mode==='basic'&&n.classList.contains('authored-shot'))paused=true;
     }
    }
   }).observe(document.querySelector('.board'),{childList:true});
   return {u:u.key,v:v.key};
  },{ids:party,mode,spacing});
  const sameCards=await p.evaluate(()=>{
   r=P.run('warden');r.party=['warden','hunter','ember','frostmage'].map((id,i)=>{const p={id,skills:[0,0,0],cell:P.cells.filter(c=>c.ally)[i*3].id};p.hp=P.maxHP(r,p);return p});
   r.phase='deploy';field(false);
   return [...document.querySelectorAll('.slot')].map(s=>['.card-front','.card-back'].map(sel=>{const q=s.querySelector(sel);return [q.offsetWidth,q.offsetHeight]}));
  });
  assert.equal(new Set(sameCards.flat().map(size=>JSON.stringify(size))).size,1);
  assert.ok(sameCards[0][0][0]>110&&sameCards[0][0][1]>210,JSON.stringify(sameCards));
  // Real battle and renderer: same box throughout phases; ice grows on enemy side, not mage.
  await stage(['frostmage','swordsman','hunter','paladin','cleric']);
  await p.waitForSelector('#u0 [data-motion="charge"]');const art=p.locator('#u0 .motion-frame');
  const measure=()=>art.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el),anchor=parseFloat(s.transformOrigin.split(' ')[1])/el.offsetHeight;return {height:r.height,width:r.width,base:el.offsetHeight,foot:r.top+r.height*anchor}});
  const a=await measure();
  const ultSlot=p.locator('.slot[data-hero="frostmage"]');
  await ultSlot.waitFor();assert.equal(await ultSlot.evaluate(e=>e.classList.contains('ulting')),true);
  const startGlow=await p.evaluate(()=>ultCards.get(0));
  assert.match(await ultSlot.locator('.card-front img').getAttribute('src'),/-normal\.webp/);
  assert.equal(await ultSlot.locator('.card-back img').getAttribute('src'),'assets/battle-portraits/frostmage-ultimate.webp');
  await ultSlot.locator('.card-back img').evaluate(img=>img.decode());
  await p.waitForFunction(()=>document.querySelector('.slot[data-hero="frostmage"]').style.getPropertyValue('--card-flip')==='180deg');
  assert.ok(await ultSlot.evaluate(e=>e.classList.contains('glass-up')));
  const cardSides=await ultSlot.evaluate(e=>['.card-front','.card-back'].map(cls=>{const b=e.querySelector(cls);return [b.offsetWidth,b.offsetHeight]}));
  assert.deepEqual(cardSides[0],cardSides[1]);
  assert.ok(Math.abs(cardSides[0][1]-((900*.16-22)*1.3*1.22*1.10))<1);
  await p.waitForFunction(()=>Math.abs(document.querySelector('.slot[data-hero="frostmage"]').getBoundingClientRect().height/document.querySelector('.slot[data-hero="frostmage"]').offsetHeight-1.5)<.01);
  assert.equal(await p.locator('.cast-name.ult').count(),0);
  await p.waitForSelector('#u0 [data-motion="cast"]');
  const c=await measure();
  const badge=p.locator('.cast-name.ult[data-actor="0"]');await badge.waitFor();
  assert.equal(await badge.textContent(),'永冬');
  const head=await p.locator('#u0 .life').boundingBox(),name=await badge.boundingBox();assert.ok(name.y+name.height<head.y);
  assert.ok(Math.abs(c.height/a.base-1.15)<.015&&Math.abs(a.base-c.base)<1,c);
  assert.ok(Math.abs(c.foot-a.foot)<2,JSON.stringify({c,a}));
  const ice=p.locator('.paper-fx.ground[data-fx="hit"]');await ice.first().waitFor();
  assert.ok(await ice.count()>=2);
  const actual=await p.evaluate(()=>[...document.querySelectorAll('.paper-fx.ground[data-fx=hit]')].every(n=>[...b.units.filter(q=>!q.ally)].some(q=>Math.abs(parseFloat(n.style.left)-xy(q)[0])<2)));
  assert.ok(actual);
  // Pause holds VFX at its present animation time.
  await p.locator('[data-cmd=pause]').click();const t=await ice.first().evaluate(e=>e.getAnimations()[0].currentTime);
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'ice-cast.png')});
  await p.waitForTimeout(160);assert.equal(await ice.first().evaluate(e=>e.getAnimations()[0].currentTime),t);
  await p.locator('[data-cmd=pause]').click();
  await p.waitForFunction(()=>poseTrace.some(x=>x.pose==='settle')&&poseTrace.at(-1)?.pose==='idle'&&glowTrace.some(x=>x.on)&&glowTrace.at(-1)?.on===false,null,{timeout:4000});
  assert.equal(await ultSlot.evaluate(e=>e.classList.contains('glass-up')||!!e.style.getPropertyValue('--card-flip')),false);
  const glow=await p.evaluate(()=>glowTrace);
  assert.ok(Math.abs(glow.at(-1).t-startGlow-2)<.12,JSON.stringify(glow));
  const q=await measure();assert.ok(Math.abs(1-q.height/q.base)<.012);
  // New allies: buff is independently drawn on every member.
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['bard','nightwatch','captain']);
  await p.waitForFunction(()=>poseTrace.some(p=>p.pose==='cast')&&document.querySelectorAll('.paper-fx[data-fx=anthem]').length===3, null,{timeout:3000});
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'bard-cast.png')});
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['stormcaller','blossom','witchdoctor','alchemist','tinkerer']);
  await p.waitForFunction(()=>document.querySelectorAll('.paper-fx.ground[data-fx=hit]').length>=2);
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['tinkerer','blossom','witchdoctor','alchemist','stormcaller']);
  await p.waitForFunction(()=>document.querySelectorAll('.paper-fx.ground[data-fx=shield]').length===5);
  const times=await p.evaluate(()=>Object.fromEntries(['basic','skill','ult'].map(k=>[k,[PaperMotion.duration(k),PaperMotion.pose(k,PaperMotion.duration(k)-.00001),PaperMotion.pose(k,PaperMotion.duration(k))]])));
  assert.deepEqual(times,{basic:[.8,'strike','idle'],skill:[1.2,'skill-settle','idle'],ult:[1.5,'settle','idle']});
  for(const [mode,start,windup,release,recovery] of [['basic','ready','windup','strike','recover'],['skill','skill-ready','skill-windup','skill-cast','skill-settle']]){
   await p.evaluate(()=>cancelAnimationFrame(tick));await stage(['frostmage','tinkerer','cleric'],mode);
   if(mode==='skill'){
    const name=p.locator('.cast-name.skill[data-actor="0"]');await name.waitFor();
    const stageInfo=await p.evaluate(()=>({name:Paper.heroes.frostmage.moves[1][0],entry:castTrace[0],start:poseTrace.find(p=>p.pose==='skill-ready')?.t}));
    assert.equal(await name.textContent(),stageInfo.name);assert.equal(stageInfo.entry.phase,'skill-cast');
    assert.ok(Math.abs(stageInfo.entry.t-stageInfo.start-.53)<.060,JSON.stringify(stageInfo));
    if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'skill-name.png')});
   }
   await p.waitForFunction(()=>poseTrace.at(-1)?.pose==='idle'&&poseTrace.length>=4,null,{timeout:3500});
   const trace=await p.evaluate(()=>poseTrace);
   assert.deepEqual(trace.map(p=>p.pose).filter((p,i)=>i||p!=='idle'),[start,mode==='basic'?'lift':null,windup,release,mode==='basic'&&await p.evaluate(()=>PaperDuo.isNatural('frostmage','basic'))?'follow-through':null,recovery,'idle'].filter(Boolean));
   if(mode==='basic'){
    const rel=pose=>trace.find(p=>p.pose===pose).t-trace.find(p=>p.pose===start).t;
    assert.ok(Math.abs(rel(windup)-.15)<.07&&Math.abs(rel(release)-.30)<.07&&Math.abs(rel(recovery)-.67)<.07,JSON.stringify(trace));
   }
   const elapsed=trace.at(-1).t-trace.find(p=>p.pose===start).t;
   assert.ok(Math.abs(elapsed-times[mode][0])<.07,JSON.stringify(trace));
  }
  await p.evaluate(()=>{
   cancelAnimationFrame(tick);r=P.run('paladin');r.phase='reward';
   r.offer=[{id:'blossom',i:2,lv:1},{id:'paladin',i:2,lv:2},{id:'alchemist',i:0,lv:1}];render();
  });
  await p.waitForSelector('.pick img.hero-art.flying');
  const boxes=await p.locator('.pick img.hero-art').evaluateAll(imgs=>imgs.map(i=>i.getBoundingClientRect().height));
  assert.ok(Math.abs(boxes[2]/boxes[1]-.8)<.025&&Math.abs(boxes[0]/boxes[1]-.8)<.025,JSON.stringify(boxes));
  if(process.env.SHOTS){await p.waitForTimeout(360);await p.screenshot({path:path.join(process.env.SHOTS,'card-scale.png')})}
  await stage(['paladin','blossom','alchemist'],'basic');
  await p.waitForSelector('.battle .airborne .motion-frame');
  const wind=await p.evaluate(()=>{
   const pal=document.querySelector('[data-hero=paladin] .motion-frame'), fair=document.querySelector('.airborne .motion-frame');
   return [pal.offsetHeight/PaperNeutralRatio.paladin,fair.offsetHeight/PaperNeutralRatio.blossom,parseFloat(getComputedStyle(fair).bottom),parseFloat(getComputedStyle(pal).bottom)];
  });
  assert.ok(Math.abs(wind[1]/wind[0]-.8)<.025&&wind[2]>wind[3]+10,JSON.stringify(wind));
  const blade=p.locator('.paper-fx[data-fx=blade]');await blade.first().waitFor();
  await p.evaluate(()=>cancelAnimationFrame(tick));await stage(['hunter','paladin','cleric'],'basic',3.21);
  const bolt=p.locator('.authored-shot[data-fx=projectile][data-source="0"]').first();await bolt.waitFor();
  const flight=await bolt.evaluate(e=>e.getAnimations()[0].effect.getTiming().duration);
  const actualFlight=await bolt.evaluate(el=>{
   const hit=hitTrace.find(e=>String(e.u)===el.dataset.source&&String(e.v)===el.dataset.target&&e.action==='basic');
   return Math.hypot(hit.src.x-hit.dst.x,hit.src.y-hit.dst.y)/15*1000;
  });
  assert.ok(Math.abs(flight-actualFlight)<1e-7,JSON.stringify({flight,actualFlight}));
  assert.equal(await bolt.getAttribute('data-weapon'),'arrow');
  assert.match(await bolt.locator('img').getAttribute('src'),/assets\/projectiles\/arrow-real\.webp(?:\?|$)/);
  const anchorGeometry=await p.evaluate(()=>{
   const b0=document.querySelector('.board'),el=document.querySelector('#u0 .motion-frame');
   const anchor=PaperProjectiles.heroes.hunter;
   const [x,y]=PaperNormalShot.point(el,b0,anchor);
   const board=b0.getBoundingClientRect(),box=el.getBoundingClientRect();
   return [x,y,(box.left+box.width*(el.dataset.facing==='-1'?1-anchor.x:anchor.x)-board.left)*100/board.width,
       (box.top+box.height*anchor.y-board.top)*100/board.height,el.dataset.motion,el.dataset.facing];
  });
  assert.equal(anchorGeometry[4],'strike');
  const [x0,y0,x1,y1]=anchorGeometry;assert.ok(Math.abs(x0-x1)<.1&&Math.abs(y0-y1)<.1,JSON.stringify(anchorGeometry));
  assert.ok(await p.evaluate(()=>shotTrace[0]?.needed>0),'simulation hits first; health display waits for this projectile');
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'ranged-line.png')});
  await p.evaluate(()=>{paused=false;last=performance.now()});
  await p.waitForFunction(()=>{const id=shotTrace[0]?.id;return id!==undefined&&Math.abs(b.units[id].hp-shown[id].hp)<.01});
  if(process.env.SHOTS){
   await p.evaluate(()=>{
    cancelAnimationFrame(tick);r=P.run('paladin');r.phase='deploy';r.stage=21;r.wins=21;
    r.party=[['paladin',3,2],['nightwatch',3,4],['alchemist',5,2],['blossom',5,4],['axeman',5,5]].map(([id,dep,row])=>{
     const p={id,skills:[2,2,2],cell:P.cells.find(c=>c.depth===dep&&c.row===row).id};p.hp=P.maxHP(r,p);return p
    });field();
   });
   await p.mouse.move(10,10);await p.waitForTimeout(200);
   await p.screenshot({path:path.join(process.env.SHOTS,'stagger-and-units.png')});
  }
  const shieldCheck=await p.evaluate(()=>{
   cancelAnimationFrame(tick);
   r=P.run('paladin');P.join(r,'paladin');P.join(r,r.offer[0]);P.join(r,r.offer[0]);
   field(true);cancelAnimationFrame(tick);
   const u=b.units[0],foe=b.units.find(q=>!q.ally),unit=document.querySelector('#u0');
   const life=unit.querySelector('.life').getBoundingClientRect(),m=unit.querySelector('.shield-meter');
   const first={width:m.getBoundingClientRect().width,lifeWidth:life.width,above:m.getBoundingClientRect().bottom<life.top,pct:m.querySelector('i').style.width};
   function advances(){b.step();b.events.forEach(feedback);visual=b.time+1.1;paint();sync()}
   for(const q of b.units)q.cd=100;
   foe.x=u.x;foe.y=u.y-1;foe.cd=0;foe.power=12;
   advances();
   const depleted=parseFloat(m.querySelector('i').style.width);
   foe.cd=100;u.cd=0;u.rage=100;
   advances();
   const filled=parseFloat(m.querySelector('i').style.width),max=+m.getAttribute('aria-valuemax');
   u.cd=100;foe.cd=0;foe.power=10000;
   advances();
   return {first,depleted,filled,max,removed:m.hidden,peak:Math.ceil(shown[0].shieldPeak)};
  });
  assert.ok(Math.abs(shieldCheck.first.width-shieldCheck.first.lifeWidth)<1&&shieldCheck.first.above,JSON.stringify(shieldCheck));
  assert.equal(shieldCheck.first.pct,'100%');assert.ok(shieldCheck.depleted>0&&shieldCheck.depleted<100,JSON.stringify(shieldCheck));
  assert.equal(shieldCheck.filled,100);assert.equal(shieldCheck.max,shieldCheck.peak);assert.equal(shieldCheck.removed,true);
  assert.deepEqual(errors,[]);
  console.log('18 atlases, 60 pages; basic .8s, skill 1.2s, ult 1.5s; cast names and half-speed readable FX; blade arc; normalized height and hover; foot fixed');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
