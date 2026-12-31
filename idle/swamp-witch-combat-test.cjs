'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const near=(x,y,e=1e-6)=>A.ok(Math.abs(x-y)<=e,`${x} != ${y}`);
function scene(seed=1,roster=['swordsman','bard','ember']){
 const r=P.startSquad(roster[0],roster);r.stage=19;r.enemySeed=seed;r.bossChoices=['ch1-boss-2',null,null];
 const b=P.battle(r,{skipCaptainOpening:true}),witch=b.units.find(q=>q.id==='swamp-witch'),party=b.units.filter(q=>q.ally),team=b.units.filter(q=>!q.ally);
 for(const q of b.units){Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,rage:0,x:2.61,y:q.ally?4:1});if(q!==witch)q.reach=100;}
 witch.power=100;witch.x=2.61;witch.y=2;
 party.forEach((q,i)=>{q.y=3+i*.5});
 // Do not let the potion-modified attack power affect our transparent base
 // damage checks unless that specific test requests it.
 const log=[];
 function step(seconds,tick=.05){
  const start=log.length,end=b.time+seconds;
  while(b.time<end-1e-8&&!b.result){b.step(Math.min(tick,end-b.time));log.push(...b.events)}
  return log.slice(start);
 }
 function cast(kind){
  Object.assign(witch,{cd:0,skill:kind==='skill'?0:1000,rage:kind==='ult'?100:0});
  const xs=step(.05);A.ok(xs.some(e=>e.u===witch.key&&e.kind===kind),kind+' at '+b.time);
  if(kind==='skill')near(witch.skill,10);
  witch.cd=1000;return xs;
 }
 function basic(){cast('basic');const xs=step(.9);A.ok(xs.some(e=>e.kind==='witchShot'));return xs;}
 return {b,r,party,team,witch,log,step,cast,basic};
}
{
 const r=P.startSquad('ember',['ember','cleric','paladin']);r.stage=19;r.bossChoices=['ch1-boss-2',null,null];
 const w=P.battle(r).units.find(q=>q.id==='swamp-witch');near(w.max,1680);near(w.power,84);near(w.delay,1.35*1.3);near(w.reach,3.5);
 for(const size of [1,2,3,4,5])for(let seed=0;seed<80;seed++){
  const picks=E.draw(P.stages[19],size,E.seeded(seed,19),'ch1-boss-2'),far=picks.filter(q=>q.far).length;
  const [lo,hi]=E.rangedBounds(picks.length,picks[0]);A.ok(far>=lo&&far<=hi);A.equal(picks[0].id,'swamp-witch');
 }
 const saved=JSON.parse(JSON.stringify(r));
 A.equal(P.battle(saved).bossSlotId,'ch1-boss-2');
}
{
 const {witch,party,step,cast,b}=scene();const [a,c,other]=party;
 cast('skill');const ev=step(.53),casts=ev.filter(e=>e.kind==='witchSnake'),at=casts[0].at;
 A.deepEqual(casts.map(e=>e.v),[a.key,c.key]);A.ok(casts.every(e=>e.until===at+8));
 A.deepEqual(party.map(q=>q.witchVenom>0),[true,true,false]);
 step(.99);A.equal(a.stats.hpLost,0);step(.01);near(a.stats.hpLost,30);
 const hitlog=step(7,.117).filter(e=>e.kind==='witchPoisonTick'&&e.v===a.key);
 A.equal(hitlog.length,7);near(a.stats.hpLost,240);near(c.stats.hpLost,240);
 near(other.stats.hpLost,0);near(a.witchVenom,0);
 near(b.time,at+8);near(witch.stats.damage,480);
}
// Refresh replaces the single venom duration, with a fresh periodic clock;
// not a fresh stack, and old expiry cannot delete the new effect.
{
 const {party,step,cast}=scene();
 cast('skill');step(2.53);near(party[0].stats.hpLost,60);
 cast('skill');step(.53);step(8);
 near(party[0].stats.hpLost,300);A.equal(party[0].witchPoisonUntil,undefined);near(party[0].witchVenom,0);
}
// Collect many real landed basics from independently seeded fights; every
// result must be created at the projectile landing, not at the launch.
let plain=0,venom=0;const animals=new Set(),seeds=[];
for(let seed=0;seed<350;seed++){
 for(const poisoned of [false,true]){
  const {b,party,witch,step,cast,basic}=scene(seed),v=party[0];
  if(poisoned){cast('skill');step(.53);}
  const ev=basic(),shot=ev.find(e=>e.kind==='witchShot'),impact=ev.find(e=>e.kind==='hit'&&e.u===witch.key&&!e.dot),poly=ev.find(e=>e.kind==='witchPolymorph');
  A.ok(impact&&shot);near(impact.at,shot.at+shot.travel);
  if(poly){near(poly.at,impact.at);near(poly.until-poly.at,3);animals.add(poly.animal);
   if(poisoned)venom++;else{plain++;seeds.push(seed);}
  }
 }
}
A.ok(plain>45&&plain<100,'plain '+plain);A.ok(venom>140&&venom<210,'venom '+venom);A.deepEqual([...animals].sort(),['frog','rabbit','sparrow']);
{
 const seed=seeds[0],{party,witch,step,cast,b,basic}=scene(seed),v=party[0];
 // Immune hit cannot cause a polymorph or use up its RNG draw.
 v.immune=20;A.ok(!basic().some(e=>e.kind==='witchPolymorph'));near(v.stats.hpLost,0);
 v.immune=0;const e=basic().find(e=>e.kind==='witchPolymorph');A.ok(e);
 const hp=v.hp,power=v.power,animal=v.animal,until=v.polymorph;
 v.rage=70;v.cd=0;v.skill=0;v.reach=.7;v.y=4;
 witch.y=2;witch.cd=1000;
 const y=v.y;const first=step(.5,.13);
 A.ok(v.y<y,'animal must still walk');A.equal(v.walk,true);
 near(v.hp,hp);near(v.power,power);near(v.rage,70);A.equal(v.animal,animal);near(v.polymorph,until);
 for(const e of first)A.ok(!['skill','ult','basic'].includes(e.kind)||e.u!==v.key);
 // Incoming hits don't award rage (the enemy has moved next to the same target).
 const add=b.units.find(q=>!q.ally&&q!==witch);
 Object.assign(add,{x:v.x,y:v.y+.001,cd:0,skill:100,reach:100,stun:0});
 const targetBefore=v.hp;step(.05);A.ok(v.hp<targetBefore);near(v.rage,70);
 // Bard rage note cannot circumvent the polymorph.
 const bard=party[1];Object.assign(bard,{hits:8,cd:0,skill:100,rage:0,reach:100});
 const note=step(.05).find(e=>e.kind==='bardNote'&&e.v===v.key&&e.tone==='rage');A.ok(note);near(v.rage,70);
 // Crossing expiry in a render step must not lose/accrue the whole frame's natural rage.
 v.cd=1000;v.skill=1000;const events=step(until-b.time+.2,.23);
 near(v.rage,70+.2*4.5);
 A.ok(events.some(e=>e.kind==='witchPolymorphEnd'&&e.reason==='expired'));A.equal(v.animal,undefined);
}
{
 // A transformed hero can't fire an already committed but unreleased windup.
 const seed=seeds[0],{party,witch,b,step,cast}=scene(seed,['ember','bard','swordsman']),v=party[0];
 cast('basic');const shot=step(.30).find(e=>e.kind==='witchShot');
 const impact=shot.at+shot.travel;
 v.cd=0;v.skill=0;const early=step((impact-b.time)/2);
 A.ok(early.some(e=>e.kind==='skill'&&e.u===v.key),'hero began a real windup before polymorph');
 const extra=step(1);A.ok(extra.some(e=>e.kind==='witchPolymorph'&&e.v===v.key));
 A.ok(!extra.some(e=>e.kind==='fireball'&&e.u===v.key));
}
{
 // Cleric's maximum-rank cleanse interrupts the transformation but does not
 // restore any windup already cancelled by it.
 const {party,basic,step,b}=scene(seeds[0],['ember','cleric','swordsman']),v=party[0],cleric=party[1];
 A.ok(basic().some(e=>e.kind==='witchPolymorph'&&e.v===v.key));
 v.cd=1000;v.hp=1000;cleric.skills=[1,5,1];cleric.cd=0;cleric.skill=0;
 const cleaned=step(.05);
 A.ok(cleaned.some(e=>e.kind==='witchPolymorphEnd'&&e.v===v.key&&e.reason==='cleansed'));
 A.equal(v.animal,undefined);near(v.polymorph,0);
 const old=v.rage;step(.2);near(v.rage,old+4.5*.2+1*.2);
}
{
 // Second successful cast refreshes all three seconds. The first expiry
 // cannot remove a newer animal, and there is only one final end event.
 let covered=false;
 for(const seed of seeds){
  const {party,basic,step,b}=scene(seed),v=party[0];
  const first=basic().find(e=>e.kind==='witchPolymorph');
  const second=basic().find(e=>e.kind==='witchPolymorph');
  if(!second)continue;
  covered=true;A.ok(second.at<first.until);near(v.polymorph,second.until);
  const early=step(first.until-b.time+.01);
  A.ok(!early.some(e=>e.kind==='witchPolymorphEnd'&&e.v===v.key));
  near(v.polymorph,second.until);A.equal(v.animal,second.animal);
  const late=step(second.until-b.time+.01);
  A.equal(late.filter(e=>e.kind==='witchPolymorphEnd'&&e.v===v.key).length,1);break;
 }
 A.ok(covered);
}
// A captain may still grant the ordinary rum buff to a transformed ally;
// the instant rage component is declined, with the healing timer left alive.
{
 const {party,basic,step}=scene(seeds[0],['swordsman','captain','bard']),v=party[0],captain=party[1];
 A.ok(basic().some(e=>e.kind==='witchPolymorph'&&e.v===v.key));v.hp=v.max*.5;v.rage=40;
 captain.cd=0;captain.skill=0;
 const applied=step(.55);A.ok(applied.some(e=>e.kind==='rumApply'&&e.v===v.key));
 A.ok(!applied.some(e=>e.kind==='rumRage'&&e.v===v.key));near(v.rage,40);
}
// Potion branch coverage and exact treatment of rage, attack bonus and healing
// even while the recipient or caster is transformed.
const branches=new Set();let selfMorph=0;
for(let seed=0;seed<60;seed++){
 const {team,witch,b,step,cast}=scene(seed);team.forEach(q=>q.hp=q.max-1000);
 cast('ult');const ev=step(.62),applied=ev.filter(e=>e.kind==='witchPotion');
 A.equal(applied.length,team.length);const at=applied[0].at;const original=team.map(q=>q.hp);
 for(const e of applied){
  const q=b.units[e.v];branches.add(e.boon);near(e.until-at,10);near(q.witchPotion,at+10);
  A.equal(Boolean(q.polymorph>at),e.boon==='polymorph');
  A.equal(Boolean(q.witchPotionAttack>at),e.boon==='attack');
  if(e.boon==='attack')near(q.power,q.basePower*1.25);else near(q.power,q.basePower);
  if(e.boon==='rage'){const gift=ev.find(x=>x.kind==='gift'&&x.v===e.v);near(gift.amount,20);}
  if(q===witch&&e.boon==='polymorph')selfMorph++;
 }
 step(3);const expected=50;
 for(let i=0;i<team.length;i++){near(team[i].hp-original[i],3*expected);A.ok(!(team[i].polymorph>b.time+1e-8));}
 step(7);for(let i=0;i<team.length;i++){
  const q=team[i];near(q.witchPotion,0);near(q.power,q.basePower);
  // All ten pulses use the attack at drug application, independent of random attack gains.
  near(q.hp-original[i],10*expected);
 }
}
A.deepEqual([...branches].sort(),['attack','polymorph','rage']);A.ok(selfMorph>0);
console.log('Swamp Witch: 3 locked boss slots, landed projectile proc rates 20% / 50% ('+plain+'/350, '+venom+'/350), 3 animals, movement, no rage, timed poison and potion branches verified.');
