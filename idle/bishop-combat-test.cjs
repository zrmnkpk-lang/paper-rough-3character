'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const near=(x,y,e=1e-6)=>A.ok(Math.abs(x-y)<=e,`${x} != ${y}`);
function scene({roster=['swordsman','cleric','bard'],seed=15,relics=[],bossAlive=true}={}){
 const r=P.startSquad(roster[0],roster);r.stage=39;r.enemySeed=seed;r.bossChoices=['ch1-boss-1','ch2-boss-1',null];r.relics=relics;
 const b=P.battle(r,{skipCaptainOpening:true}),boss=b.units.find(q=>q.id==='boss'),party=b.units.filter(q=>q.ally),adds=b.units.filter(q=>!q.ally&&q!==boss);
 for(const q of b.units){Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,rage:0,x:2.61,y:q.ally?4:1,power:100});if(q!==boss)q.reach=100;}
 boss.x=2.61;boss.y=.75;party.forEach((q,i)=>{q.y=3.75+i*.6});adds.forEach((q,i)=>{q.x=1+i*.5;q.y=1;});
 if(!bossAlive)boss.hp=0;
 function step(seconds,tick=.05){const end=b.time+seconds,log=[];
  while(b.time<end-1e-8&&!b.result){b.step(Math.min(tick,end-b.time));log.push(...b.events)}
  return log;
 }
 // Start with the real captain/relic/passive opening effects. No new skills
 // are injected; forced cd/rage here only isolate the ability under test.
 function cast(kind){
  Object.assign(boss,{cd:0,skill:kind==='skill'?0:1000,rage:kind==='ult'?100:0});
  const log=step(.05);A.ok(log.some(e=>e.u===boss.key&&e.kind===kind),kind+' at '+b.time);
  if(kind==='skill')near(boss.skill,7);
  if(kind!=='ult')boss.cd=1000;
  return log;
 }
 function curse(){cast('skill');return step(.53).find(e=>e.kind==='bishopCorrosion')}
 return {r,b,boss,party,adds,step,cast,curse};
}
{
 const r=P.startSquad('cleric',['cleric','ember','paladin']);r.stage=39;
 for(const slot of E.bossPools[1]){
  r.bossChoices[1]=slot.id;const b=P.battle(r,{preview:true}),u=b.units.find(q=>q.big);
  A.equal(u.id,'boss');near(u.hp,2625);near(u.power,87.5);near(u.delay,1.4*1.3);near(u.reach,3.5);
  A.equal(E.cards[u.id].skillReferenceLevel,3);
 }
}
function healingFixture(alive,relic=false){
 const {party,boss,step,adds}=scene({roster:['cleric','swordsman','paladin'],bossAlive:alive,relics:relic?['cracked_chalice']:[]}),[healer,v,tank]=party;
 const baseline=party.map(q=>q.hp),normalized=()=>party.every(q=>q.bishopTainted===alive);
 A.ok(normalized());party.forEach(q=>q.hp=q.max-10000);
 v.hp-=1000;const hp=v.hp;
 step(.05);const shield=tank.shield;A.ok(shield>0);
 if(relic){v.cd=0;v.rage=100;}else{healer.cd=0;healer.skill=0;}
 const log=step(.05);A.ok(log.some(e=>e.kind==='heal'&&e.v===v.key));
 return {amount:v.hp-hp,shield};
}
for(const relic of [false,true]){
 const baseline=healingFixture(false,relic),taint=healingFixture(true,relic);
 near(taint.amount,baseline.amount*.65);near(taint.shield,baseline.shield);
}
// A normal direct heal immediately regains its full coefficient on bishop
// death, even though minions keep the battle running.
{
 const {party,boss,step}=scene({roster:['cleric','swordsman','paladin']}),[healer,v]=party;
 v.hp=9e4;step(.05);
 healer.cd=0;healer.skill=0;const h=v.hp;step(.05);const reduced=v.hp-h;A.ok(reduced>0);
 boss.hp=0;A.equal(v.bishopTainted,false);
 healer.cd=0;healer.skill=0;const before=v.hp;step(.05);near(v.hp-before,reduced/.65);
}
// Corrosion uses actual random global targeting, not a nearest-target or
// taunt override, and only real successful damage can add the permanent layer.
const selected=new Set();
for(let seed=0;seed<36;seed++){
 const {boss,party,step,cast}=scene({seed});const e=(cast('skill'),step(.53)).find(e=>e.kind==='bishopCorrosion');
 A.ok(e);selected.add(e.v);near(e.at,.58);
 for(const q of party){near(q.stats.hpLost,e.v===q.key?200:0);A.equal(q.bishopCorrosionStacks||0,Number(q.key===e.v));}
}
A.equal(selected.size,3);
{
 const {party,step,cast}=scene();party.forEach(q=>q.immune=20);
 cast('skill');const actual=step(.53);
 A.ok(!actual.some(e=>e.kind==='bishopCorrosion'));party.forEach(v=>A.equal(v.bishopCorrosionStacks,undefined));
}
// Permanent accumulated outgoing reduction, including the complete zero
// cap and continuing effects after the bishop's own death.
{
 const {boss,party,adds,step,cast,curse}=scene({roster:['swordsman','cleric','paladin']}),v=party[0],mob=adds[0];
 party.slice(1).forEach(q=>q.hp=0);
 mob.x=v.x;mob.y=v.y-.1;v.reach=1.2;v.power=100;
 for(let i=0;i<12;i++){
  const e=curse();A.equal(e.stacks,i+1);A.equal(v.bishopCorrosionStacks,i+1);
  near(e.strength,Math.min(1,.1*(i+1)));
  const old=mob.hp;v.cd=0;v.skill=1000;v.rage=0;
  step(.05);near(old-mob.hp,100*Math.max(0,1-.1*(i+1)));v.cd=1000;
 }
 boss.hp=0;step(9);A.equal(v.bishopCorrosionStacks,12);
 const old=mob.hp;v.cd=0;step(.05);near(old,mob.hp);
}
{
 // "All damage" also includes independently resolved fixed/DOT packets.
 // Compare two actual Witch Doctor basics and all six subsequent ticks.
 function poisonDamage(n){
  const {boss,party,adds,step,curse}=scene({roster:['witchdoctor','cleric','paladin']}),v=party[0],mob=adds[0];
  party.slice(1).forEach(q=>q.hp=0);
  for(let i=0;i<n;i++)curse();
  v.x=mob.x;v.y=mob.y+.1;v.cd=0;v.skill=1000;v.rage=0;
  const before=mob.hp,log=step(.05);v.cd=1000;
  const direct=before-mob.hp;A.ok(log.some(e=>e.kind==='witchPoison'&&e.v===mob.key));
  const tickBefore=mob.hp;step(6);return {direct,dot:tickBefore-mob.hp};
 }
 const base=poisonDamage(0),debuff=poisonDamage(2);
 near(debuff.direct,base.direct*.8);near(debuff.dot,base.dot*.8);
}
{
 // Ember's burn derives from a successful hit; Corrosion must not apply
 // once in that captured damage and again to every subsequent DOT packet.
 function emberBurn(beforeStacks,afterStacks){
  const {boss,party,adds,step,curse}=scene({roster:['paladin','ember','cleric']}),u=party.find(q=>q.id==='ember'),mob=adds[0];
  party.filter(q=>q!==u).forEach(q=>q.hp=0);
  for(let i=0;i<beforeStacks;i++)A.ok(curse());
  Object.assign(u,{x:2.61,y:3.7,power:100,cd:0,skill:1000,rage:0});
  Object.assign(mob,{x:2.61,y:3.5});
  const first=step(.05);u.cd=1000;
  A.ok(first.some(e=>e.kind==='basic'&&e.u===u.key));
  let events=[...first];
  for(let i=0;i<100&&!events.some(e=>e.kind==='burn'&&e.u===u.key)&&u.hp&&mob.hp;i++){
   events.push(...step(.05));
   if(events.some(e=>e.kind==='burn'&&e.u===u.key))break;
   if(events.some(e=>e.kind==='hit'&&e.dot&&e.u===u.key))break;
  }
  const ignition=events.find(e=>e.kind==='burn'&&e.u===u.key&&e.v===mob.key);
  A.ok(ignition,'Ember must ignite the target through a real basic');
  const hit=events.find(e=>e.kind==='hit'&&!e.dot&&e.u===u.key&&e.v===mob.key);
  A.ok(hit);
  near(-hit.delta,100*(1-.1*beforeStacks));
  if(afterStacks){const c=curse();A.ok(c);A.equal(c.stacks,beforeStacks+afterStacks);}
  events.push(...step(2.1));
  // The first one-second tick must not occur during the additional cast.
  const ticks=events.filter(e=>e.kind==='hit'&&e.dot&&e.u===u.key&&e.v===mob.key);
  A.equal(ticks.length,2);
  for(const e of ticks)near(-e.delta,55*(1-.1*(beforeStacks+afterStacks)));
 }
 emberBurn(0,0);emberBurn(2,0);emberBurn(1,1);emberBurn(0,1);
}
{
 // Corrosion is not part of the normal cleanse registry. Force a
 // separately dispellable stun and use the actual rank-5 Cleric ability.
 const {boss,party,b,step,curse}=scene({roster:['swordsman','cleric','paladin']});
 const e=curse(),v=b.units[e.v],cleric=party[1];
 v.hp=1000;v.weakness=100;cleric.skills=[1,5,1];cleric.cd=0;cleric.skill=0;
 const log=step(.05);A.ok(log.some(e=>e.kind==='cleanse'&&e.v===v.key));
 A.equal(v.weakness,0);A.equal(v.bishopCorrosionStacks,1);
}
for(const tick of [1/60,.05,.19]){
 const {boss,party,b,step,cast,curse}=scene({seed:3});
 for(let i=0;i<4;i++)curse();
 const stacks=party.map(q=>q.bishopCorrosionStacks||0),hp=party.map(q=>q.hp),origin={x:boss.x,y:boss.y};
 cast('ult');const log=step(.62,tick),start=log.find(e=>e.kind==='bishopMoonStart');
 A.ok(start);near(start.duration,8);near(start.until-start.at,8);A.equal(log.filter(e=>e.kind==='bishopMoonTick').length,0);
 const rest=step(7.999,tick);near(origin.x,boss.x);near(origin.y,boss.y);rest.push(...step(.001,tick));const pulses=rest.filter(e=>e.kind==='bishopMoonTick'),end=rest.find(e=>e.kind==='bishopMoonEnd');
 A.equal(pulses.length,8);A.equal(end.reason,'completed');near(end.at,start.at+8);
 for(let i=0;i<8;i++){
  const basis=.8+.6*i/7,ev=pulses[i];A.equal(ev.step,i+1);near(ev.at,start.at+i+1);near(ev.multiplier,basis);
  const hits=rest.filter(e=>e.kind==='bishopMoonHit'&&e.step===i+1);A.equal(hits.length,party.length);
  for(const h of hits){const n=party.findIndex(q=>q.key===h.v);near(h.multiplier,basis+.2*stacks[n]);}
 }
 for(let j=0;j<party.length;j++){
  const hits=rest.filter(e=>e.kind==='hit'&&e.u===boss.key&&e.v===party[j].key&&e.cast===start.cast);
  A.equal(hits.length,8);
  near(hits.reduce((sum,e)=>sum-e.delta,0),100*(8*1.1+8*.2*stacks[j]));
 }
 A.ok(!rest.some(e=>e.u===boss.key&&e.at<end.at-1e-8&&['basic','skill','ult'].includes(e.kind)));
 A.equal(boss.bishopMoon,undefined);
}
for(const how of ['sleep','death','windup']){
 const {boss,party,step,cast}=scene({roster:['blossom','cleric','swordsman']}),u=party[0];
 cast('ult');if(how==='windup')step(.1);else step(.62+1.1);
 if(how==='death'){
  const sword=party[2];boss.hp=10;sword.x=boss.x;sword.y=boss.y+.1;sword.cd=0;sword.rage=0;sword.skill=1000;
 }else{u.cd=0;u.rage=100;}
 const control=step(.05);
 if(how!=='windup')A.ok(control.some(e=>e.kind==='bishopMoonEnd'&&e.reason==='interrupted'));
 boss.cd=1000;const rest=step(9);A.ok(!rest.some(e=>e.kind==='bishopMoonTick'||e.kind==='bishopMoonStart'));A.equal(boss.bishopMoon,undefined);
}
console.log('Bishop: fixed Ch.II stats, received healing including relic -35%, unchanged shield, random global curse, permanent stack/cap/DoT/cleanse, single Corrosion per derived Ember burn tick, eight 80→140% global ticks plus stack bonus, exact interruption verified.');
