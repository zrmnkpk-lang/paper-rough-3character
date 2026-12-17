'use strict';
// CHROME=/path/to/chromium node idle/duo-motion-test.cjs
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const P=require('./engine.js'),D=require('./duo-motion.js'),art=require('./character-art-catalog.js');
const coords=u=>[u.x,u.y];
for(const id of ['ember','paladin']){
 assert.deepEqual(D.times(id,'basic'),[0,.08,.15,.30,.59,.80]);
 assert.deepEqual(D.times(id,'walk'),[0,.12,.24,.36,.48,.60,.72]);
 for(const kind of ['basic','walk']){
  const times=D.times(id,kind);
  for(let i=0;i<times.length-1;i++){
   assert.equal(D.frame(id,kind,times[i]).cell,i);
   assert.equal(D.frame(id,kind,times[i+1]-.0001).cell,i);
  }
  assert.equal(art.assets('hero:'+id).find(q=>q.id==='atlas.'+kind).url,D.frame(id,kind,0).src);
 }
 assert.equal(D.frame(id,'basic',P.castTime.basic),null);
 assert.equal(D.frame(id,'walk',.72).cell,0);
 for(const kind of ['basic','skill','ult']){
  const r=P.run(id);P.join(r,id);
  const b=P.battle(r),[h,e]=b.units;
  Object.assign(h,{x:2.6,y:1.75,cd:0,skill:kind==='skill'?0:99,rage:kind==='ult'?100:0});
  Object.assign(e,{x:3,y:1.75,cd:99,stun:99,hp:1e5,max:1e5});
  const start=coords(h);
  b.step();
  assert.ok(b.events.some(q=>q.u===h.key&&q.kind===kind));
  assert.deepEqual(coords(h),start,'no overlap shove at cast start');
  e.x=2.6;e.y=5.8;
  while(b.time+.05<h.until-1e-7){
   b.step();assert.deepEqual(coords(h),start,id+' '+kind+' pursuit during cast');assert.equal(h.walk,false);
  }
  b.step();assert.equal(h.walk,true,'resume on first free tick');
  const distance=Math.hypot(h.x-start[0],h.y-start[1]);
  assert.ok(distance>0&&distance<.074,'no accumulated drift or catch-up step');
 }
}
assert.equal(D.frame('hunter','basic',0),null);
const anchor=art.assets('hero:ember').find(a=>a.id==='projectile.anchor');
assert.deepEqual([anchor.cols,anchor.cell],[5,3]);
(async()=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,mode] of [[1400,900,'no-preference'],[390,844,'no-preference'],[900,720,'reduce']]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:mode});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
   const results=await p.evaluate(async()=>{
    await Promise.all([...basicPreloaded,...walkPreloaded].map(i=>i.decode()));
    return ['ember','paladin'].map(id=>{
     r=P.run(id);P.join(r,id);field(true);cancelAnimationFrame(tick);
     const [u,e]=b.units,el=document.getElementById('u0');
     const now=t=>{visual=t;paint();sync();return el.querySelector('.motion-frame').dataset};
     Object.assign(u,{x:2.6,y:5.8,cd:0});Object.assign(e,{x:2.6,y:.3,stun:99,hp:1e5,max:1e5});
     now(0);
     const walk=[];
     for(let i=0;i<15;i++){
      b.step();b.events.forEach(feedback);
      const m=now(b.time);
      if(m.sheet==='walk'&&walk.at(-1)!==m.cell)walk.push(m.cell);
     }
     const bob=getComputedStyle(el.querySelector('.actor')).animationName;
     e.y=u.y-.9;b.step();b.events.forEach(feedback);
     const at=b.time;
     const attack=[0,.08,.15,.30,.59].map(t=>{
      const d=now(at+t);return [d.sheet,d.cell,d.motion,el.classList.contains('moving')];
     });
     const idle=now(at+.80).motion;
     return {id,walk,bob,attack,idle};
    });
   });
   for(const q of results){
    assert.deepEqual(q.walk,mode==='reduce'?[]:['0','1','2','3','4','5']);
    assert.equal(q.bob,'none');
    assert.deepEqual(q.attack,['ready','lift','windup','strike','recover'].map((pose,i)=>['basic',String(i),pose,false]));
    assert.equal(q.idle,'idle');
   }
   assert.deepEqual(errors,[]);await p.close();
   console.log(width,mode,'walk, five poses and idle verified');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
