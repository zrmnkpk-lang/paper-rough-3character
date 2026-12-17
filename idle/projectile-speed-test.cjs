'use strict';
// CHROME=/path/to/chromium node idle/projectile-speed-test.cjs
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const Speed=require('./projectile-speed.js'),M=require('./projectile-manifest.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
const shooters={shot:20,arrow:12,bolt:12,thorn:12,vial:6,tool:6};
const dice=Array.from({length:513},(_,cast)=>Speed.speed('fire',{cast,source:'hero:ember:0'}));
assert.ok(dice.every(n=>n>=7.5&&n<=9.5)&&new Set(dice).size===dice.length);
assert.ok(Math.min(...dice)<7.54&&Math.max(...dice)>9.46);
assert.ok(Speed.speed('fire',{cast:9,source:'hero:ember:0'})!==Speed.speed('fire',{cast:9,source:'hero:ember:1'}));
assert.equal(Speed.speed('fire',{cast:9,source:'hero:ember:0'}),dice[9]);
assert.deepEqual(Speed.range('fire'),[7.5,9.5]);assert.deepEqual(Speed.range('fire',13),[12.5,14.5]);
near(Speed.speed('fire',{cast:9,source:'hero:ember:0',override:13}),dice[9]+(13-8));
for(const weapon of Object.keys(M.types)){
 const n=shooters[weapon]??8;
 assert.equal(Speed.base(weapon),n);
 const opts={cast:15,source:2},v=Speed.speed(weapon,opts);
 if(n!==8)assert.equal(v,n);
 near(Speed.flight(weapon,[0,0],[3,4],opts),5/v);
 near(Speed.flight(weapon,{x:0,y:0},{x:3,y:4},opts),5/v);
 near(Speed.flight(weapon,[0,0],[3,4],{...opts,reduced:true}),Math.min(5/v,.12));
 near(Speed.flight(weapon,[0,0],[0,0],opts),.001);
}
assert.equal(Speed.speed('shot',{override:37}),37);
const rows=[
 ['gunslinger','basic','shot',1.35,false],['gunslinger','basic','shot',3.6,false],
 ['hunter','basic','arrow',3,false],['alchemist','basic','vial',2,false],['ember','basic','fire',3.2,false],
 ['archer','basic','arrow',2.7,true],['spore-moth','basic','spore',3,true],['rime-carver','basic','vial',1.7,true],
 ['hunter','skill','arrow',2.8,false],['ember','skill','fire',2.5,false],['archer','ult','arrow',3,true],
 ['gunslinger','ult','shot',3.45,false],['alchemist','skill','vial',1.7,false],
 ['frostmage','skill',null,3.2,false],['tinkerer','skill','legacy',2.9,false],
 ['ember','basic','fire',3.2,false,13],['archer','basic','arrow',2.9,true,19]
];
const url=pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const [width,mode] of [[1440,'no-preference'],[390,'no-preference'],[390,'reduce']]){
   const p=await browser.newPage({viewport:{width,height:844},reducedMotion:mode});
   const errors=[];p.on('pageerror',error=>errors.push(error.message));await p.goto(url);
   const data=await p.evaluate(rows=>rows.map(([id,action,weapon,d,enemy,override],serial)=>{
    r=P.run(enemy?'paladin':id);r.party=[{id:enemy?'paladin':id,skills:[0,0,0],cell:29,hp:500}];r.phase='deploy';
    field(true);cancelAnimationFrame(tick);
    const [hero,foe]=b.units,a=enemy?foe:hero,q=enemy?hero:foe;
    const src={x:2.6,y:4.9},dst={x:2.6,y:4.9-d};
    Object.assign(a,src,{id});Object.assign(q,dst);
    const card=(enemy?P.enemies.cards:P.heroes)[id];
    const previous=card.projectileSpeed;
    if(override!==undefined)card.projectileSpeed=override;
    try{
     const base={u:a.key,v:q.key,cast:50+serial,action,at:0,src,dst};
     const release=PaperMotion.release(action);
     const tick=t=>{visual=t;paint();sync();for(const z of present)z.follow?.()};
     const held=shown[q.key].hp;
     feedback({...base,kind:action,delta:0,shieldDelta:0});
     feedback({...base,kind:'hit',amount:31,delta:-31,shieldDelta:0});
     const source=(enemy?'enemy:':'hero:')+id+':'+a.key;
     const still=lessMotion.matches;
     const want=weapon==='legacy'?(still?0:PaperMotion.flight(action)):weapon&&(action==='basic'||!still)
      ?PaperProjectileSpeed.flight(weapon,src,dst,{cast:base.cast,source,override,reduced:still}):0;
     tick(release-.001);
     const tooEarly=document.querySelector('[data-fx=projectile]')!==null||held!==shown[q.key].hp;
     tick(release);
     const bolt=document.querySelector('[data-fx=projectile]');
     const started=bolt?.getAnimations()[0].effect.getTiming().duration??0;
     const supplied=bolt?.dataset.speed??null,category=bolt?.dataset.category??null;
     const trail=bolt?.querySelector('.material-trail')?.hidden??null;
     const posA=bolt?getComputedStyle(bolt).left:null;
     if(want>0)tick(release+want*.5);
     q.y+=.3;
     if(want>0)tick(release+want-.0001);
     const beforeHp=shown[q.key].hp,beforeLabel=document.querySelector('.float.hit')!==null;
     const moves=bolt&&posA!==getComputedStyle(bolt).left;
     tick(release+want+.0000001);
     return {id,action,weapon,still,tooEarly,held,beforeHp,beforeLabel,moves,started,want,supplied,category,trail,afterHp:shown[q.key].hp,afterLabel:document.querySelector('.float.hit')!==null,
      impact:Number.parseFloat(document.querySelector('.float.hit')?.style.left),liveX:xy(q)[0],snapshotX:xy(dst)[0]};
    }finally{
     if(previous===undefined)delete card.projectileSpeed;else card.projectileSpeed=previous;
    }
   }),rows);
   for(const q of data){
    assert.equal(q.tooEarly,false,JSON.stringify(q));
    near(q.started/1000,q.want);
    if(q.want>0){
     assert.equal(q.beforeHp,q.held);assert.equal(q.beforeLabel,false);assert.ok(q.moves,JSON.stringify(q));
    }
    if(q.weapon&&q.weapon!=='legacy'&&(q.action==='basic'||!q.still)){
     assert.equal(q.category,Speed.category(q.weapon));assert.ok(Number(q.supplied)>0);
    }else assert.equal(q.supplied,null);
    if(q.action==='basic')assert.equal(q.trail,q.still);
    near(q.afterHp,q.held-31);assert.equal(q.afterLabel,true);
    near(q.impact,q.action==='basic'?q.liveX:q.snapshotX);
   }
   // Use a real engine step and the exact events it emitted for each side.
   const real=await p.evaluate(()=>[false,true].map(enemy=>{
    const id=enemy?'paladin':'gunslinger';
    r=P.run(id);r.party=[id,'blossom','hunter'].map((id,i)=>({id,skills:[0,0,0],cell:P.cells.filter(c=>c.ally)[i*3].id,hp:500}));r.phase='deploy';
    for(let seed=1;seed<1000;seed++)if(P.enemies.draw(P.stages[0],3,P.enemies.seeded(seed,0)).some(q=>q.id==='archer')){r.enemySeed=seed;break}
    field(true);cancelAnimationFrame(tick);
    const hero=b.units.find(u=>u.ally&&u.id===id),foe=b.units.find(u=>!u.ally&&u.id==='archer');
    if(!foe)throw Error('Expected actual archer fixture');
    const a=enemy?foe:hero,q=enemy?hero:foe;
    b.units.filter(u=>u!==a&&u!==q).forEach(u=>Object.assign(u,{x:4.0,y:0,stun:99,cd:99}));
    Object.assign(a,{x:2.6,y:5.0,cd:0,skill:99,stun:0,rage:0});
    Object.assign(q,{x:2.6,y:2.35,cd:99,stun:99,shield:5});
    shown[q.key].shield=5;
    const initial=shown[q.key].hp;
    b.step();const hit=b.events.find(e=>e.u===a.key&&e.v===q.key&&e.kind==='hit');
    b.events.forEach(feedback);
    if(!hit)throw Error('Engine did not emit projectile hit');
    visual=b.time+.3;paint();sync();
    const bolt=document.querySelector('.authored-shot'),dt=bolt?.getAnimations()[0].effect.getTiming().duration/1000;
    const shieldBefore=shown[q.key].shield,before=shown[q.key].hp;
    visual=b.time+.3+dt+.0000001;paint();sync();
    return {before,initial,engineHp:q.hp,hud:shown[q.key].hp,shieldBefore,shieldAfter:shown[q.key].shield,engineShield:q.shield,dt,
     expected:Math.min(lessMotion.matches?.12:Infinity,2.65/(enemy?12:20))};
   }));
   for(const q of real){
    near(q.before,q.initial);near(q.hud,q.engineHp);near(q.shieldBefore,5);near(q.shieldAfter,q.engineShield);near(q.dt,q.expected);
   }
   // Near vs far bullet in world units, unaffected by viewport pixels.
   if(mode!=='reduce')near(data[1].started/data[0].started,3.6/1.35);
   near(data[0].started/1000,1.35/20);
   assert.deepEqual(errors,[]);await p.close();
   console.log(width,mode,'projectile rates, role overrides, aligned animations/health/labels; ground effect preserved');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
