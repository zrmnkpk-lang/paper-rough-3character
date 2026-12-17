'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.join(__dirname,'index.html')).href;
const launchCases=Object.entries(require('./projectile-manifest.js').heroes).flatMap(([id,p])=>[false,true].map(reverse=>[id,true,p.weapon,reverse]));
launchCases.push(['paladin',false,'arrow',false]);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const v of [[1440,900,'no-preference'],[390,844,'no-preference'],[1024,768,'reduce']]){
   const p=await browser.newPage({viewport:{width:v[0],height:v[1]},reducedMotion:v[2]});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
   for(const [hero,side,weapon,reverse] of launchCases){
    const q=await p.evaluate(async({hero,side,reverse})=>{
     r=P.run(hero);r.party=[{id:hero,skills:[0,0,0],cell:29,hp:500}];r.phase='deploy';field(true);cancelAnimationFrame(tick);
     const [h,f]=b.units; const a=side?h:f, target=side?f:h;
     if(!side){a.id='archer';a.reach=3.4}
     const src=side?{x:2.6,y:3.6}:{x:2.6,y:1.4};
     const dst={x:2.6,y:src.y+(side?(reverse?1.35:-1.35):1.35)};
     Object.assign(a,src);Object.assign(target,dst);
     b.units.forEach(u=>{u.cd=100;u.pose='idle';u.until=0});
     sync();await Promise.all([...document.images].filter(i=>i.closest('.unit')).map(i=>i.decode().catch(()=>{})));
     const base={action:'basic',at:0,cast:1,src,dst,u:a.key,v:target.key,delta:0,shieldDelta:0,amount:0};
     feedback({...base,kind:'basic'});feedback({...base,kind:'hit'});
     visual=.299;paint();sync();
     const premature=!!document.querySelector('.authored-shot');
     visual=.3;paint();sync();present.forEach(z=>z.follow?.());
     const el=document.querySelector('#u'+a.key),sprite=el.querySelector(side?'.motion-frame':'.actor > img'),board=el.parentNode;
     const n=document.querySelector('.authored-shot');await n.querySelector('img').decode();
     const start=[parseFloat(n.style.left),parseFloat(n.style.top)];
     const muzzle=PaperNormalShot.point(sprite,board,PaperNormalShot.source(a));
     const anim=n.getAnimations()[0],duration=anim.effect.getTiming().duration;
     const atRelease=side?sprite.dataset.motion:el.dataset.enemyBeat;
     const mir=side?sprite.dataset.facing:null;
     const flight=present.find(t=>t.node===n);anim.currentTime=duration*.5;flight.follow();const midpoint=[parseFloat(n.style.left),parseFloat(n.style.top)];
     target.y+=.25;anim.currentTime=duration;flight.follow();const end=[parseFloat(n.style.left),parseFloat(n.style.top)];
     const [x,y]=xy(target),viewY=y-13*(target.ally?(bodySize[target.id]||1):1);
     const seconds=PaperProjectileSpeed.flight(n.dataset.weapon,src,dst,{
      cast:base.cast,source:(side?'hero:':'enemy:')+a.id+':'+a.key,reduced:lessMotion.matches
     });
     const body=n.querySelector('img').getBoundingClientRect();
     return {premature,start,muzzle,midpoint,end,expected:[x,viewY],atRelease,mir,duration,want:1000*seconds,weapon:n.dataset.weapon,reduced:n.querySelector('.material-trail').hidden,longAxis:Math.max(body.width,body.height)};
    },{hero,side,reverse});
    assert.equal(q.weapon,weapon);assert.equal(q.atRelease,'strike');assert.equal(q.premature,false);
    assert.ok(Math.abs(q.duration-q.want)<1e-7,JSON.stringify(q));assert.equal(q.reduced,v[2]==='reduce');assert.ok(q.longAxis>(q.weapon==='shot'?12:16),JSON.stringify(q));
    assert.ok(q.start.every((v,i)=>Math.abs(v-q.muzzle[i])<(side?.12:.7)),JSON.stringify(q));
    assert.ok(q.end.every((v,i)=>Math.abs(v-q.expected[i])<.02),JSON.stringify(q));
    assert.ok(q.midpoint.some((v,i)=>Math.abs(v-q.start[i])>1));
    if(side)assert.equal(q.mir,reverse?'-1':'1');
   }
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('Projectile browser: mirrored sprite anchors, airborne wand, enemy standee, moving intercept, desktop/mobile/reduced-motion.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
