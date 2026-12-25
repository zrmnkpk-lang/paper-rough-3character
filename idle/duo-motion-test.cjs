'use strict';
// CHROME=/path/to/chromium node idle/duo-motion-test.cjs
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const P=require('./engine.js'),D=require('./duo-motion.js'),art=require('./character-art-catalog.js');
const coords=u=>[u.x,u.y];
assert.deepEqual([...D.ids].sort(),[...P.ids].sort());
assert.deepEqual(D.times('ember','walk'),[0,.12,.24,.36,.48,.60,.72]);
assert.deepEqual(D.times('paladin','walk'),[0,.19,.34,.45,.64,.79,.90]);
assert.equal(D.travel('blossom'),'hover');
assert.equal(new Set(D.ids.map(id=>D.times(id,'walk').join(','))).size,18,'each role has its own walk timing');
for(const id of D.ids){
 if(D.isRedrawn(id,'basic')){assert.equal(D.times(id,'basic').length,6);assert.equal(D.times(id,'basic').at(-1),.8);assert.equal(D.frame(id,'basic',.30).pose,'strike');}else assert.deepEqual(D.times(id,'basic'),D.isNatural(id,'basic')?[0,.08,.15,.30,.55,.67,.80]:[0,.08,.15,.30,.67,.80]);
 for(const kind of ['basic','walk']){
  const times=D.times(id,kind);
  for(let i=0;i<times.length-1;i++){
   assert.equal(D.frame(id,kind,times[i]).cell,i);
   assert.equal(D.frame(id,kind,times[i+1]-.0001).cell,i);
   assert.equal(typeof D.phaseLabels(id,kind)[i],'string');
  }
  assert.equal(art.assets('hero:'+id).find(q=>q.id==='atlas.'+kind).url,D.frame(id,kind,0).src);
 }
 assert.equal(D.frame(id,'basic',P.castTime.basic),null);
 assert.equal(D.frame(id,'walk',D.times(id,'walk').at(-1)).cell,0);
 for(const kind of ['basic','skill','ult']){
  const r=P.run(id);P.join(r,id);
  const b=P.battle(r,{skipCaptainOpening:true}),[h,e]=b.units;
  Object.assign(h,{x:2.6,y:1.75,hp:h.max*.5,cd:0,skill:kind==='skill'?0:99,rage:kind==='ult'?100:0});
  Object.assign(e,{x:3,y:1.75,cd:99,stun:99,hp:1e5,max:1e5});
  const start=coords(h);
  b.step();
  assert.ok(b.events.some(q=>q.u===h.key&&q.kind===kind),id+' '+kind+' casts');
  assert.deepEqual(coords(h),start,'no overlap shove at cast start');
  // Isolate pursuit rather than the character's normal attack radius. Full-field
  // gunslingers correctly stand still when their target merely moves a few tiles.
  h.reach=1;h.boardReach=false;h.cd=99;h.skill=99;h.rage=0;e.x=2.6;e.y=7.1;e.stun=99;
  // Channel, spin and invulnerable flurry own movement/release until their
  // individual end condition; cast578-test covers those actual event clocks.
  if(kind==='ult'&&['frostmage','bard','axeman','swordsman'].includes(id))continue;
  while(b.time+.05<h.until-1e-7){
   b.step();assert.deepEqual(coords(h),start,id+' '+kind+' pursuit during cast');assert.equal(h.walk,false);
  }
  b.step();assert.equal(h.walk,true,id+' '+kind+' resumes on first free tick');
  const distance=Math.hypot(h.x-start[0],h.y-start[1]);
  assert.ok(distance>0&&distance<.074,'no accumulated drift or catch-up step');
 }
}
for(const id of Object.keys(require('./projectile-manifest.js').heroes)){
 const anchor=art.assets('hero:'+id).find(a=>a.id==='projectile.anchor');
 const f=D.frame(id,'basic',.30);assert.deepEqual([anchor.cols,anchor.cell],[f.cols,f.cell]);
}
(async()=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,mode] of [[1400,900,'no-preference'],[390,844,'no-preference'],[900,720,'reduce']]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:mode});
   const errors=[],asked=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>asked.push(r.url()));
   await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
   assert.equal(await p.evaluate(()=>motionImages.size),0,'cover does not warm hero sheets');
   assert.ok(!asked.some(u=>/heroes\/[^/]+-duo-/.test(u)));
   const results=await p.evaluate(async()=>{
    const trio=['nightwatch','hunter','blossom'];
    let tavern=[];
    if(!lessMotion.matches){
     leadOffer=[...trio,'ember','warden','paladin'];squadPicks=trio;squadLeader=trio[0];book();
     const warm=[...motionImages.keys()];
     if(warm.length!==3||warm.some(s=>!s.includes('-duo-walk')))throw Error('Unexpected tavern prefetch '+warm);
     await Promise.all([...motionImages.values()].map(i=>i.decode()));
     departFromTavern();
     tavern=[...document.querySelectorAll('.depart-steps')].map(node=>{
      const a=node.getAnimations()[0];a.pause();
      return [node.parentNode.dataset.hero,a.effect.getTiming().duration,node.classList.contains('is-waiting')];
     });
     finishDeparture();cancelAnimationFrame(tick);
    }
    const traces=[];
    for(const id of PaperDuo.ids){
     r=P.run(id);P.join(r,id);field(true);cancelAnimationFrame(tick);
     await Promise.all(warmParty([id]).map(img=>img.decode().catch(()=>{throw Error('Undecodable test source: '+img.src)})));
     const [u,e]=b.units,el=document.getElementById('u0');
     const now=t=>{visual=t;paint();sync();return el.querySelector('.motion-frame').dataset};
     Object.assign(u,{x:2.6,y:5.8,cd:0,skill:99,rage:0,reach:1,boardReach:false});Object.assign(e,{x:2.6,y:-.85,stun:99,hp:1e5,max:1e5});
     now(0);
     const walk=[];
     for(let i=0;i<21;i++){
      b.step();b.events.forEach(feedback);
      const m=now(b.time);
      if(m.sheet==='walk'&&walk.at(-1)!==m.cell)walk.push(m.cell);
     }
     const bob=getComputedStyle(el.querySelector('.actor')).animationName;
     const flight=getComputedStyle(el.querySelector('.motion-frame')).animationName;
     e.x=u.x;e.y=u.y-.9;u.cd=0;u.skill=99;u.rage=0;b.step();b.events.forEach(feedback);
     const at=b.time;
     const attack=[0,.08,.15,.30,.669,.67].map(t=>{
      const d=now(at+t);
      return [d.sheet,d.cell,d.motion,el.classList.contains('moving'),el.querySelector('.motion-frame').classList.contains('sheet-pending')];
     });
     const idle=now(at+.80).motion;
     traces.push({id,walk,bob,flight,attack,idle});
    }
    return {tavern,traces};
   });
   if(mode!=='reduce')assert.deepEqual(results.tavern,[['nightwatch',940,false],['hunter',700,false],['blossom',640,false],['nightwatch',940,false],['hunter',700,false],['blossom',640,false]]);
   assert.equal(results.traces.length,18);
   for(const q of results.traces){
    const wc=D.times(q.id,'walk').length-1;assert.deepEqual(q.walk.slice(0,wc),mode==='reduce'?[]:Array.from({length:wc},(_,i)=>String(i)),q.id+' walk frames');
    assert.equal(q.bob,'none');
    if(mode!=='reduce')assert.equal(q.flight,'none',q.id+' should not add CSS bounce to the 6 drawn frames');
    assert.deepEqual(q.attack,[0,.08,.15,.30,.669,.67].map(t=>{const f=D.frame(q.id,'basic',t);return ['basic',String(f.cell),f.pose,false,false]}),q.id+' attack frames');
    assert.equal(q.idle,'idle');
   }
   assert.deepEqual(errors,[]);await p.close();
   console.log(width,mode,'18 heroes: separate walk/flight profiles, authored combat poses, stationary ordinary casts, lazy prefetch and game exit verified');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

