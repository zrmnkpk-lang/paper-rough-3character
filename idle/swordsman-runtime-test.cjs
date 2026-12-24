'use strict';
const a=require('node:assert/strict'),P=require('./engine.js');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
function scene({rank=1,lead='swordsman',seed=23}={}){
 const r=P.startSquad(lead,['swordsman','bard','paladin']);r.enemySeed=seed;
 r.party.find(q=>q.id==='swordsman').skills=[rank,rank,rank];
 const b=P.battle(r),u=b.units.find(q=>q.id==='swordsman'),allies=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e4,max:1e4,reach:20,cd:200,skill:200,rage:0,x:2,y:2,nextGuard:200,power:100});
 Object.assign(u,{y:4.7});
 foes.forEach((q,i)=>Object.assign(q,{y:4.45-i*.45}));
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log;};
 const cast=(w,kind='basic')=>{Object.assign(w,{cd:0,skill:kind==='skill'?0:200,rage:kind==='ult'?100:0});const e=run(.05);if(!w.swordFlurry)w.cd=200;return e;};
 return {b,u,allies,foes,run,cast};
}
for(const [rank,threshold,heal] of [[1,5,562.5],[5,4,900]]){
 const {u,cast}=scene({rank});u.hp=9000;
 for(let i=1;i<=threshold;i++){
  const e=cast(u);a.equal(e.filter(x=>x.kind==='swordRenew').length,Number(i===threshold));
 }
 near(u.hp,9000+heal);
}
for(const lead of ['swordsman','bard']){
 const {u,foes,allies,cast,run}=scene({lead});allies.forEach(q=>{q.x=4.9;q.y=4.7;});
 const [e1,e2,e3]=foes;
 e1.y=u.y-1.5;e2.y=u.y-1.25;e3.y=u.y-1.51;
 a.ok(foes.some(q=>P.enemies.cards[q.id].far));
 const protectedAction=cast(u,'skill');a.equal(protectedAction.find(e=>e.kind==='skill').v,u.key);near(u.skill,12);
 const guard=run(.50).find(e=>e.kind==='swordGuard');near(guard.duration,lead==='bard'?7.5:6);near(guard.radius,1.5);
 const hitsBefore=u.hits;
 for(let i=0;i<3;i++)a.ok(!cast(e3).some(e=>e.kind==='swordCounter'),'outside 1.5');
 for(const e of [e1,e2]){
  let blocks=0;
  for(let i=0;i<25;i++){
   const hp=u.hp,oldCd=u.cd,events=cast(e),blocked=events.some(evt=>evt.kind==='swordCounter');
   near(u.cd,oldCd-.05);
   if(blocked){
    blocks++;near(u.hp,Math.min(u.max,hp+(u.hits%5===0?562.5:0)));
    a.equal(events.filter(evt=>evt.kind==='hit'&&evt.u===u.key&&evt.v===e.key&&evt.swordStrike==='counter').length,1);
    a.ok(!events.some(evt=>evt.kind==='basic'&&evt.u===u.key));
   }else a.ok(u.hp<hp);
  }
  a.ok(blocks>2&&blocks<24,'both ranged and melee rolls trigger but not always');
 }
 a.ok(u.hits>hitsBefore);
 const {until}=guard;
 const remain=until-(guard.at+2.71);
 run(Math.ceil(remain/.05)*.05+.10);
 a.ok(!cast(e1).some(e=>e.kind==='swordCounter'),'expired stance');
}
{
 const {u,foes,cast,run}=scene({rank:1,lead:'bard'});
 u.hp=9000;u.hits=3;
 const x=u.x,y=u.y;
 const initial=cast(u,'ult'),start=initial.find(e=>e.kind==='swordFlurry');
 near(start.duration,1.4);near(u.rage,0);
 const target=foes[0];target.y=4.55;
 const first=cast(target);near(u.hp,9000);a.ok(!first.some(e=>e.kind==='hit'&&e.v===u.key));
 const events=run(1.3);
 a.ok(u.swordFlurry);near(u.x,x);near(u.y,y);
 const all=[...events,...run(.05)];
 const flashes=all.filter(e=>e.kind==='swordFlash'),swings=all.filter(e=>e.kind==='hit'&&e.swordStrike==='flash');
 a.equal(flashes.length,7);a.equal(swings.length,7);a.ok(new Set(flashes.map(e=>e.v)).size>1);
 flashes.forEach((e,i)=>{near(e.at-start.at,(i+1)*.2);a.equal(e.index,i+1);a.equal(e.v,swings[i].v);near(-swings[i].delta,1.15*1.25*100);});
 a.ok(all.some(e=>e.kind==='swordFlurryEnd'));
 a.equal(u.hits,10);near(u.hp,10000);
 near(u.rage,7*P.rageBudget.attack+1.4*P.rageBudget.natural);
 const post=cast(target);a.ok(post.some(e=>e.kind==='hit'&&e.v===u.key),'immune only during the flurry');
}
console.log('Swordsman: shared 5/4-hit self healing, exact range/status duration and independent guard timer, full damage negation for ranged and melee, seven random timed basic strikes with rage and ghost-only movement.');

for(let rank=0;rank<=5;rank++){
 const {u,cast,run}=scene({rank,lead:'swordsman'});
 cast(u,'skill');near(u.skill,12);
 const guard=run(.50).find(e=>e.kind==='swordGuard');near(guard.duration,[5,6,7,8,9,9][rank]);
 const shot=scene({rank,lead:'swordsman'});const e=[...shot.cast(shot.u,'ult'),...shot.run(1.45)];
 const strikes=e.filter(x=>x.kind==='hit'&&x.swordStrike==='flash');
 a.equal(strikes.length,7);
 const factor=[1,1.25,1.5,1.75,2,2.5][rank];
 strikes.forEach(x=>near(-x.delta,115*factor));
 a.ok(shot.u.rage>=21,"seven basic attacks return at least 21 Rage");
}
console.log('Six ranks: actual counter duration and cooldown, seven strengthened basic strikes and Rage.');
for(const rank of [1,5]){
 let blocked=0,attempts=0;
 for(let seed=1;seed<=200;seed++){
  const {u,foes,cast,run}=scene({rank,seed});
  cast(u,'skill');run(.5);foes[0].y=u.y-1;foes[0].power=1;
  const events=cast(foes[0]);attempts++;if(events.some(e=>e.kind==='swordCounter'))blocked++;
 }
 const rate=blocked/attempts;
 a.ok(Math.abs(rate-(rank===5?.8:.6))<.09,`rank ${rank} actual roll rate ${rate}`);
 console.log('Rank',rank,'actual counter',blocked+'/'+attempts);
}
