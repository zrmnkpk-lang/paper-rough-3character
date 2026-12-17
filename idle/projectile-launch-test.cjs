'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.join(__dirname,'index.html')).href;
const manifest=require('./projectile-manifest.js');
const launchCases=Object.entries(manifest.heroes).flatMap(([id,p])=>[false,true].map(reverse=>[id,true,p.weapon,reverse]));
launchCases.push(...Object.entries(manifest.enemies).map(([id,p])=>['paladin',false,p.weapon,false,id]));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const v of [[1440,900,'no-preference'],[390,844,'no-preference'],[1024,768,'reduce']]){
   const p=await browser.newPage({viewport:{width:v[0],height:v[1]},reducedMotion:v[2]});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
   for(const [hero,side,weapon,reverse,enemyId] of launchCases){
    const q=await p.evaluate(async({hero,side,reverse,enemyId})=>{
     r=P.run(hero);r.party=[{id:hero,skills:[0,0,0],cell:29,hp:500}];r.phase='deploy';field(true);cancelAnimationFrame(tick);
     const [h,f]=b.units; const a=side?h:f, target=side?f:h;
     if(!side){
      const card=P.enemies.cards[enemyId],host=document.getElementById('u'+a.key);
      Object.assign(a,{id:enemyId,reach:card.reach,big:card.tier==='boss'});
      host.dataset.hero=enemyId;host.dataset.enemyArt=card.art;
      host.dataset.size=P.enemies.bodyClass(card);host.dataset.tier=card.tier;
      host.classList.toggle('giant',a.big);
      host.querySelector('.actor img').src=P.enemies.sprite(card);
     }
     const src=side?{x:2.6,y:3.6}:{x:2.6,y:1.4};
     const dst={x:2.6,y:src.y+(side?(reverse?1.35:-1.35):1.35)};
     Object.assign(a,src);Object.assign(target,dst);
     b.units.forEach(u=>{u.cd=100;u.pose='idle';u.until=0});
     sync();await Promise.all([...document.images].filter(i=>i.closest('.unit')).map(i=>i.decode().catch(()=>{})));
     const base={action:'basic',at:0,cast:1,src,dst,u:a.key,v:target.key,delta:0,shieldDelta:0,amount:0};
     feedback({...base,kind:'basic'});feedback({...base,kind:'hit'});
     visual=.299;paint();sync();
     const premature=!!document.querySelector('.authored-shot');
     // Sample the source at the same release paint as the projectile: a later
     // layout read can catch an enemy's rotating strike at a different pose.
     let muzzle,atRelease;
     const samplePoint=PaperNormalShot.point;
     PaperNormalShot.point=(sprite,plane,q)=>{
      muzzle=samplePoint(sprite,plane,q);
      atRelease=side?sprite.dataset.motion:sprite.closest('.unit').dataset.enemyBeat;
      return muzzle;
     };
     try{visual=.3;paint()}finally{PaperNormalShot.point=samplePoint}
     sync();present.forEach(z=>z.follow?.());
     const el=document.querySelector('#u'+a.key),sprite=el.querySelector(side?'.motion-frame':'.actor > img'),board=el.parentNode;
     const n=document.querySelector('.authored-shot'),img=n.querySelector('img');
     await img.decode();
     const def=PaperProjectiles.types[n.dataset.weapon],prior=n.cloneNode(false);
     prior.style.setProperty('--size','clamp('+Math.round(def.width*.7)+'px,'+(def.width*.2)+'cqh,'+def.width+'px)');
     board.appendChild(prior);
     const ratio=parseFloat(getComputedStyle(n).width)/parseFloat(getComputedStyle(prior).width);
     prior.remove();
     const start=[parseFloat(n.style.left),parseFloat(n.style.top)];
     const anim=n.getAnimations()[0],duration=anim.effect.getTiming().duration;
     const mir=side?sprite.dataset.facing:null;
     const flight=present.find(t=>t.node===n);anim.currentTime=duration*.5;flight.follow();const midpoint=[parseFloat(n.style.left),parseFloat(n.style.top)];
     const [mx,my]=xy(target),height=board.getBoundingClientRect().height;
     const lift=(lessMotion.matches?0:def.arc)*Math.min(1,height/500);
     const midpointExpected=[(start[0]+mx)/2,(start[1]+my-13*(target.ally?(bodySize[target.id]||1):1))/2-lift*100/height];
     target.y+=.25;anim.currentTime=duration;flight.follow();const end=[parseFloat(n.style.left),parseFloat(n.style.top)];
     const [x,y]=xy(target),viewY=y-13*(target.ally?(bodySize[target.id]||1):1);
     const seconds=PaperProjectileSpeed.flight(n.dataset.weapon,src,dst,{
      cast:base.cast,source:(side?'hero:':'enemy:')+a.id+':'+a.key,reduced:lessMotion.matches
     });
     const body=n.querySelector('img').getBoundingClientRect();
     return {premature,start,muzzle,midpoint,midpointExpected,end,expected:[x,viewY],atRelease,mir,duration,want:1000*seconds,weapon:n.dataset.weapon,reduced:n.querySelector('.material-trail').hidden,longAxis:Math.max(body.width,body.height),ratio,material:n.dataset.material,width:img.naturalWidth,height:img.naturalHeight};
    },{hero,side,reverse,enemyId});
    assert.equal(q.weapon,weapon);assert.equal(q.material,'raster');assert.deepEqual([q.width,q.height],[256,128]);
    assert.ok(Math.abs(q.ratio-(weapon==='shot'?1:weapon==='tool'?1.96:['arrow','bolt','thorn','vial'].includes(weapon)? .98 : 1.04))<.001,JSON.stringify({weapon,v,ratio:q.ratio}));assert.equal(q.atRelease,'strike');assert.equal(q.premature,false);
    assert.ok(Math.abs(q.duration-q.want)<1e-7,JSON.stringify(q));assert.equal(q.reduced,v[2]==='reduce');assert.ok(q.longAxis>(q.weapon==='shot'?12:16),JSON.stringify(q));
    assert.ok(q.start.every((v,i)=>Math.abs(v-q.muzzle[i])<(side?.12:.7)),JSON.stringify(q));
    assert.ok(q.end.every((v,i)=>Math.abs(v-q.expected[i])<.02),JSON.stringify(q));
    assert.ok(q.midpoint.every((v,i)=>Math.abs(v-q.midpointExpected[i])<.02),JSON.stringify({hero,enemyId,weapon,q}));
    if(side)assert.equal(q.mir,reverse?'-1':'1');
   }
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('Projectile browser: 12 mirrored hero and 26 enemy launch anchors; raster dimensions, responsive ratio, intercept and timing verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
