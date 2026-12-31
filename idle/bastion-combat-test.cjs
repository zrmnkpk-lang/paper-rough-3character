'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
function scene(roster=['swordsman','gunslinger','bard']){
 const r=P.startSquad(roster[0],roster);r.stage=19;r.enemySeed=1330;r.bossChoices=['ch1-boss-1',null,null];
 const battle=P.battle(r);const party=battle.units.filter(q=>q.ally);
 const boss=battle.units.find(q=>q.id==='bastion'),adds=battle.units.filter(q=>!q.ally&&q!==boss);
 // Park actors while retaining all public AI, hit resolution, clocks and targeting.
 for(const q of battle.units){
  Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,x:2.61,y:q.ally?4:1,rage:0});
  if(q!==boss)q.reach=100;
 }
 function play(seconds,tick=.05){
  const end=battle.time+seconds,log=[];
  while(battle.time<end-1e-8&&!battle.result){battle.step(Math.min(tick,end-battle.time));log.push(...battle.events);}
  return log;
 }
 const cast=k=>{Object.assign(boss,{cd:0,skill:k==='skill'?0:1000,rage:k==='ult'?100:0});return play(.05)};
 return {r,battle,party,boss,adds,play,cast};
}
{
 const r=P.startSquad('swordsman',['swordsman','gunslinger','bard']);r.stage=19;
 const slots=new Set();
 for(let i=0;i<50;i++){const rr={...r,enemySeed:i,bossChoices:[E.bossPools[0][0].id,null,null]};const b=P.battle(rr);const c=b.units.find(q=>q.big);
  slots.add(c.bossSlotId);near(c.hp,2100);near(c.power,70);near(c.reach,1.24);
  for(const add of b.units.filter(q=>!q.ally&&!q.big))near(add.power,E.cards[add.id].power*1.234);
 }
 assert.equal(slots.size,1);
 for(const [stage,hp,attack,factor] of [[39,2625,87.5,1],[59,1776,54,1.234]]){
  const rr={...r,stage},c=P.battle(rr).units.find(q=>q.big);near(c.max,hp*factor);near(c.power,attack*factor);
 }
}
// Real basic damage: native target mitigation then guarded split then shield, including exact range.
// The transferred portion is separately absorbed/not credited a second time to either target's passives.
for(const offset of [1.999,2,2.001]){
 const {boss,adds,party,play}=scene(),attacker=party[0],mob=adds[0];
 boss.x=2.61;boss.y=1.75;boss.stun=100;boss.shield=4;
 for(const q of adds.slice(1)){q.x=1;q.y=0;}
 mob.x=boss.x;mob.y=boss.y+offset;mob.brace=100;mob.shield=30;
 attacker.x=mob.x;attacker.y=mob.y+.1;attacker.power=100;attacker.cd=0;
 const log=play(.05),inRange=offset<=2;const split=inRange?14:0;
 near(mob.stats.hpLost,70-split-30);near(mob.stats.shieldLost,30);
 near(boss.stats.hpLost,inRange?split*.8-4:0);near(boss.stats.shieldLost,inRange?4:0);
 near(attacker.stats.damage,70-split+split*.8);
 assert.equal(log.filter(e=>e.kind==='bastionGuard').length,Number(inRange));
 assert.equal(log.filter(e=>e.kind==='basic'&&e.u===attacker.key).length,1);
 near(boss.rage,4.5*.05);
}
// Direct hits use the same 20% intrinsic reduction, but never redirect to another unit.
{
 const {boss,adds,party,play}=scene();const u=party[0];u.power=100;u.y=3;u.cd=0;
 boss.y=3.1;boss.shield=25;boss.stun=100;
 for(const q of adds)q.y=1.25;
 const log=play(.05);near(boss.stats.hpLost,55);near(boss.stats.shieldLost,25);
 near(u.stats.damage,80);assert.equal(log.filter(e=>e.kind==='bastionGuard').length,0);
}
// An Ember basic against a guarded ally produces one burn on the original victim, never on the redirect.
{
 const {boss,adds,party,play}=scene(['ember','gunslinger','bard']);
 boss.y=1;boss.stun=100;const mob=adds[0];mob.y=2.5;
 for(const q of adds.slice(1))q.y=0;
 const u=party[0];u.y=2.55;u.cd=0;u.power=100;
 const log=play(.6);assert.ok(log.some(e=>e.kind==='burn'&&e.v===mob.key));
 assert.equal(boss.burns.length,0);assert.equal(mob.burns.length,1);
}
// Slam: 2.0-inclusive area, not just basic reach. Layers take corrosion, have six exact seconds;
// recasting before expiry doesn't extend the earlier layers.
{
 const {boss,party,play,cast,battle}=scene();boss.x=2.61;boss.y=2;boss.power=100;
 const [a,b,c]=party;Object.assign(a,{x:2.61,y:3.7});Object.assign(b,{x:2.61,y:4});Object.assign(c,{x:2.61,y:4.01});
 const start=cast('skill');assert.ok(start.some(e=>e.kind==='skill'));near(boss.skill,12);
 const log=play(.53);const impact=log.find(e=>e.kind==='bastionSlam');assert.ok(impact);near(impact.radius,2);
 for(const q of [a,b]){near(q.stats.hpLost,200);near(q.stun,impact.at+2);}
 near(c.stats.hpLost,0);near(c.stun,0);near(boss.shield,200);assert.equal(boss.wards.length,2);
 for(const w of boss.wards){near(w.left,100);near(w.until,impact.at+6);}
 play(1.47);c.y=6;const before=battle.time;cast('skill');play(.53);near(boss.shield,400);
 assert.equal(boss.wards.length,4);play(impact.at+6-battle.time);near(boss.shield,200);assert.equal(boss.wards.length,2);
 play(before+.05+.53+6-battle.time);near(boss.shield,0);
}
// No phantom shield on immune target and no ghost slam after caster is stunned during windup.
{
 const {boss,party,play,cast}=scene();
 boss.y=2;for(const q of party){q.y=2.3;q.immune=20;}
 cast('skill');play(.55);near(boss.shield,0);for(const q of party)near(q.stun,0);
 cast('skill');boss.stun=1;play(.55);near(boss.shield,0);
}
function rushScene(){
 const ctx=scene();const {boss,party}=ctx;
 for(const q of [...party,boss]){q.x=2.61;q.max=q.hp=1e5;}
 boss.y=.75;party[0].y=1.85;party[1].y=3.45;party[2].y=5.75;boss.power=100;
 return ctx;
}
for(const tick of [1/60,.05,.17]){
 const {boss,party,cast,play,battle}=rushScene(),[nearer,middle,far]=party;
 const all=[...cast('ult'),...play(.62,tick)];
 assert.equal(all.find(e=>e.kind==='bastionChargeStart').v,far.key);
 const startY=boss.y;all.push(...play(.2,tick));near(boss.y-startY,3*1.45*.2,.0001);
 assert.ok(boss.y<far.y,'continuous travel rather than teleport');
 // Change formation between legs. No mid-leg retarget, but the old target must not be reused at the turn.
 let moved=false;while(battle.time<10){
  const more=play(.01,tick);all.push(...more);
  if(!moved&&more.some(e=>e.kind==='bastionChargeStop'&&e.leg===1)){
   Object.assign(nearer,{y:3.2});Object.assign(middle,{y:1.75});moved=true;
  }
  if(all.some(e=>e.kind==='bastionChargeStop'&&e.leg===3))break;
 }
 const starts=all.filter(e=>e.kind==='bastionChargeStart'),stops=all.filter(e=>e.kind==='bastionChargeStop');
 assert.deepEqual(starts.map(e=>e.v),[far.key,middle.key,far.key]);assert.deepEqual(stops.map(e=>e.reason),['arrival','arrival','arrival']);
 for(let i=0;i<3;i++){
  const s=starts[i],last=stops[i];const length=dist({x:s.sx,y:s.sy},{x:s.ex,y:s.ey});
  near(last.at-s.at,length/(3*1.45));if(i>0)near(s.at-stops[i-1].at,.5);
  const hits=all.filter(e=>e.kind==='bastionChargeHit'&&e.leg===i+1);
  assert.equal(hits.length,new Set(hits.map(e=>e.v)).size);
  for(const h of hits){
   const e=all.find(e=>e.kind==='hit'&&e.v===h.v&&e.u===boss.key&&Math.abs(e.at-h.at)<1e-7);
   assert.ok(e);assert.equal(e.amount,300);assert.ok(all.some(e=>e.kind==='stun'&&e.v===h.v&&Math.abs(e.until-(e.at+3))<1e-7));
  }
 }
 assert.equal(all.filter(e=>e.kind==='bastionChargeHit'&&e.leg===1).length,3);
 assert.equal(boss.bastionRush,undefined);
}
// A target dying during the pause is not selected by the next charge.
{
 const {boss,party,play,cast}=rushScene();cast('ult');
 const log=play(1.9);assert.ok(log.some(e=>e.kind==='bastionChargeStop'&&e.leg===1));party[0].hp=0;
 const next=play(.9).find(e=>e.kind==='bastionChargeStart'&&e.leg===2);assert.equal(next.v,party[1].key);
 assert.ok(P.insideArena(boss.x,boss.y));
}
// Swept circle: exactly radius 1.6 is included, +.001 is not (large render steps must not skip it).
{
 const {boss,party,cast,play}=rushScene();
 party[0].x=boss.x-1.6;party[0].y=2.75;party[1].x=boss.x+1.601;party[1].y=2.75;
 const log=[...cast('ult'),...play(1.9,.19)];const keys=log.filter(e=>e.kind==='bastionChargeHit'&&e.leg===1).map(e=>e.v);
 assert.ok(keys.includes(party[0].key));assert.ok(keys.includes(party[2].key));assert.ok(!keys.includes(party[1].key));
}
// Interrupt, death and fresh battle have no remaining charge timers or rerolled boss.
for(const how of ['stun','death','victory']){
 const {r,battle,boss,party,cast,play}=rushScene();cast('ult');play(.8);const y=boss.y;
 if(how==='stun')boss.stun=20;else if(how==='death')boss.hp=0;else for(const q of party)q.hp=0;
 const log=play(2);assert.ok(log.some(e=>e.kind==='bastionChargeStop'&&e.reason==='interrupted'));
 near(boss.y,y);assert.equal(boss.bastionRush,undefined);
 assert.ok(!log.some(e=>e.kind==='bastionChargeStart'));
 const reset=P.battle(JSON.parse(JSON.stringify(r)));assert.equal(reset.bossSlotId,battle.bossSlotId);
 assert.equal(reset.units.find(q=>q.big).bastionRush,undefined);
}
console.log('Gate Captain: authored chapter stats, mitigation and split, exact 2-unit slam, independent shields, three swept dashes, timing, interruptions and restart verified.');
