'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const near=(x,y,e=1e-7)=>A.ok(Math.abs(x-y)<=e,`${x} != ${y}`);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function scene(roster=['ember','bard','cleric'],init=null){
 const r=P.startSquad(roster[0],roster);r.stage=19;r.enemySeed=19;r.bossChoices=['ch1-boss-3',null,null];
 const b=P.battle(r,{skipCaptainOpening:true}),boss=b.units.find(q=>q.id==='demon-assassin'),party=b.units.filter(q=>q.ally),adds=b.units.filter(q=>!q.ally&&q!==boss);
 for(const q of b.units){Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,rage:0,x:2.61,y:q.ally?4:1});if(q!==boss)q.reach=100}
 boss.power=100;party.forEach((q,i)=>{q.y=2.5+i*1.1});
 function step(dt,tick=.05){
  const end=b.time+dt,log=[];
  while(b.time<end-1e-8&&!b.result){b.step(Math.min(tick,end-b.time));log.push(...b.events);}
  return log;
 }
 if(init)init({boss,party,adds,b});
 const first=step(.05);
 // Opening is asserted separately; subsequent casts exercise the same engine logic.
 function park(){
  if(b.time<.31)step(.31-b.time);
  for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,rage:0,immune:0});
  boss.x=2.61;boss.y=2;boss.power=100;boss.demonStacks=0;boss.until=0;boss.pose='idle';
  party.forEach((q,i)=>Object.assign(q,{x:2.61,y:2.7+i*1.25}));adds.forEach(q=>{q.x=4;q.y=.5});
 }
 function cast(kind){
  Object.assign(boss,{cd:0,skill:kind==='skill'?0:1000,rage:kind==='ult'?100:0});
  const log=step(.05);A.ok(log.some(e=>e.u===boss.key&&e.kind===kind),kind+' at '+b.time);
  if(kind==='skill')near(boss.skill,7);
  boss.cd=1000;return log;
 }
 return {b,r,boss,party,adds,first,step,park,cast};
}
{
 const r=P.startSquad('ember',['ember','cleric','paladin']);r.bossChoices=['ch1-boss-3',null,null];r.stage=19;
 const preview=P.battle(r,{preview:true}),d=preview.units.find(q=>q.big);
 near(d.hp,1575);near(d.power,70);near(d.reach,1.2);near(d.delay,1.17);A.equal(d.ambushed,undefined);
 const oldPos={x:d.x,y:d.y};A.equal(preview.units.filter(q=>!q.ally).length,r.party.length);
 const real=P.battle(JSON.parse(JSON.stringify(r))),actual=real.units.find(q=>q.big);
 A.deepEqual({x:actual.x,y:actual.y},oldPos);
 A.equal(real.bossSlotId,preview.bossSlotId);
}
// Lowest absolute current HP, not HP percentage. Opening strike is real
// and uses pre-stack value. The ordinary lock prevents a second opening hit.
{
 const {boss,party,first,step,r,b}=scene(['ember','bard','cleric'],({party})=>{
  party[0].hp=600;party[0].max=600;
  party[1].hp=700;party[1].max=10000;
  party[2].hp=900;party[2].max=1000;
 });
 const jump=first.find(e=>e.kind==='demonAmbush');A.equal(jump.v,party[0].key);A.equal(jump.at,0);
 near(dist(jump.dst,jump.target),.8);A.ok(P.insideArena(jump.dst.x,jump.dst.y));
 const delta={x:jump.target.x-jump.src.x,y:jump.target.y-jump.src.y},rear={x:jump.dst.x-jump.target.x,y:jump.dst.y-jump.target.y};
 A.ok(delta.x*rear.x+delta.y*rear.y>0);
 const basic=first.filter(e=>e.kind==='basic'&&e.u===boss.key);A.equal(basic.length,1);
 A.ok(!first.some(e=>e.kind==='hit'&&e.u===boss.key));A.equal(boss.demonStacks,undefined);near(boss.cd,1.17-.05);
 const released=step(.25),hit=released.find(e=>e.kind==='hit'&&e.u===boss.key);
 near(hit.at,.30);near(hit.amount,100);A.equal(hit.v,jump.v);A.equal(boss.demonStacks,1);near(boss.power,103);near(boss.rage,3+.30*4.5);
 A.ok(!step(.7).some(e=>e.kind==='basic'&&e.u===boss.key));
 const restart=P.battle(JSON.parse(JSON.stringify(r)));A.equal(restart.bossSlotId,b.bossSlotId);A.equal(restart.units.find(q=>q.big).demonStacks,undefined);
}
// Back step remains valid near the arena boundary. Exercise every edge
// tile with a wounded victim (including corners).
for(const c of P.cells.filter(c=>c.ally)){
 const {first}=scene(['ember','bard','cleric'],({party})=>{Object.assign(party[0],{x:c.x,y:c.y,hp:100});});
 const e=first.find(q=>q.kind==='demonAmbush');A.ok(P.insideArena(e.dst.x,e.dst.y));A.ok(dist(e.target,e.dst)>.2&&dist(e.target,e.dst)<=1.2);
}
// One stack per basic only, not per damage/skill, no retroactive amplification.
{
 const {boss,party,step,cast,park}=scene();park();const hp=party[0].hp;
 for(let i=0;i<12;i++){
  cast('basic');const hits=step(.30).filter(e=>e.kind==='hit'&&e.u===boss.key);A.equal(hits.length,1);
  near(hits[0].amount,100*(1+Math.min(10,i)*.03),.01);near(boss.power,100*(1+Math.min(10,i+1)*.03));
 }
 A.equal(boss.demonStacks,10);
 near(hp-party[0].hp,100*(12+.03*(45+20)));
 cast('skill');step(.53);near(boss.demonStacks,10);
}
// Silence: blocked only skilled actions, still permits basic and rage. On
// expiry (not a duration rounded to steps) existing rage is immediately usable.
{
 const {boss,party,b,step,cast,park}=scene();park();const v=party[0];
 const start=cast('skill');A.ok(start.some(e=>e.kind==='skill'));A.equal(v.silenced,undefined);
 const ev=step(.53),effect=ev.find(e=>e.kind==='demonSilence');
 A.equal(effect.v,v.key);near(effect.until-effect.at,4);near(v.hp,1e5-280);near(boss.skill,7-.53);
 const old=v.rage;v.cd=0;v.skill=0;v.rage=99;boss.cd=1000;
 const e=step(.05);A.ok(e.some(e=>e.kind==='basic'&&e.u===v.key));A.ok(!e.some(e=>['skill','ult'].includes(e.kind)&&e.u===v.key));near(v.rage,100);
 v.cd=1000;v.reach=.1;const y=v.y;step(.9);A.ok(v.y!==y);A.equal(v.silenced,effect.until);
 v.reach=100;const log=step(effect.until-b.time,.17);A.ok(log.some(e=>e.kind==='demonSilenceEnd'&&e.reason==='expired'));near(v.silenced,0);
 v.cd=0;A.ok(step(.05).some(e=>e.kind==='ult'&&e.u===v.key));
}
{
 // Skill must not choose a hero beyond actual melee reach. An immune
 // target can be struck safely without being silenced or granting stacks.
 const {boss,party,b,step,cast,park}=scene();park();
 party.forEach((v,i)=>v.y=4+i*.4);boss.cd=0;boss.skill=0;
 A.ok(!step(.05).some(e=>e.kind==='skill'&&e.u===boss.key));
 party[0].y=2.5;party[0].immune=20;cast('skill');step(.53);A.ok(!party[0].silenced);near(party[0].hp,1e5);
}
{
 // A real Ember windup begins while the assassin's earlier windup is
 // active. A cleanse before its intended release doesn't restore it.
 const {party,boss,cast,step,park}=scene();park();const v=party[0],cleric=party[2];
 cast('skill');step(.20);v.cd=0;v.skill=0;
 A.ok(step(.05).some(e=>e.kind==='skill'&&e.u===v.key));
 const e=step(.28).find(e=>e.kind==='demonSilence');A.ok(e);near(v.silenced,e.at+4);
 cleric.skills=[1,5,1];cleric.cd=0;cleric.skill=0;v.hp=1000;
 const cleaned=step(.05);A.ok(cleaned.some(e=>e.kind==='demonSilenceEnd'&&e.reason==='cleansed'));
 A.ok(!step(.7).some(e=>e.kind==='fireball'&&e.u===v.key));
}
{
 // An already active sustained channel ends on hit and never ticks again.
 const {boss,party,b,cast,step,park}=scene(['frostmage','bard','cleric']);park();const ice=party[0];
 ice.rage=100;ice.cd=0;step(.05);A.ok(step(.62).some(e=>e.kind==='ice-field'));
 cast('skill');const impact=step(.53);A.ok(impact.some(e=>e.kind==='ice-field-end'));A.ok(!ice.iceChannel);
 A.ok(!step(2).some(e=>e.kind==='ice-field-tick'&&e.u===ice.key));
}
for(const tick of [1/60,.05,.17]){
 const {boss,party,b,cast,step,park}=scene();park();
 party[0].y=3.6;party[1].y=4.8;party[2].y=5.7;
 cast('ult');const log=step(.62,tick),shots=log.filter(e=>e.kind==='demonDart');
 A.deepEqual(shots.map(q=>q.v),party.slice(0,2).map(q=>q.key));
 A.equal(b.demonDarts.length,2);
 const d=b.demonDarts[0];near(d.y,d.startY);
 const move=step(.1,tick);near(d.y-d.startY,1.2,.001);A.ok(d.y<party[0].y);
 // Target rage is changed after flight launch, and the second target
 // moves. The already-launched projectile must chase that same unit.
 party[0].rage=100;party[1].rage=20;party[1].y=5.8;
 const hits=step(.7,tick).filter(e=>e.kind==='demonDartHit');
 A.equal(hits.length,2);
 for(const e of hits){const v=b.units[e.v],value=5+.015*e.rageSnapshot;near(e.multiplier,value);near(1e5-v.hp,100*value);}
 A.equal(hits[0].rageSnapshot,100);near(hits[0].multiplier,6.5);
 A.ok(hits[1].rageSnapshot>20);
 near(hits[1].multiplier,5+.015*hits[1].rageSnapshot);
 A.equal(b.demonDarts.length,0);near(party[2].hp,1e5);
}
// A dead locked target is never replaced with a third, and a battle ending
// in flight clears its queue. Reopening starts with empty dart state.
{
 const {boss,party,b,cast,step,park,r}=scene();park();party[0].y=3.8;party[1].y=4.5;
 cast('ult');step(.62);party[0].hp=0;
 const ev=step(.4);
 A.ok(ev.some(e=>e.kind==='demonDartEnd'&&e.v===party[0].key&&e.reason==='target-dead'));
 A.ok(!ev.some(e=>e.kind==='demonDartHit'&&e.v===party[0].key));near(party[2].hp,1e5);
 const restart=P.battle(JSON.parse(JSON.stringify(r)));A.equal(restart.demonDarts.length,0);
}
console.log('Demon Assassin: lowest-current-HP ambush, legal boundary and real strike, 30% cap, 7s/4s silence, active windup/channel interruption, tracked 12 world-unit darts, impact rage and target death verified.');
