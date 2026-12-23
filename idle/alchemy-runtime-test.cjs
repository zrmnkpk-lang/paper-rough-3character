'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),C=P.heroBudget.alchemy;
const near=(x,y,msg)=>a.ok(Math.abs(x-y)<1e-6,(msg||'')+': '+x+' != '+y);
function scene({lead='alchemist',levels=[1,1,1],preview=false,seed=23}={}){
 const r=P.startSquad(lead,['alchemist','cleric','ember']);
 r.enemySeed=seed;r.party.find(q=>q.id==='alchemist').skills=levels.slice();
 r.attributeBoost[2]=P.attributeUnits*.15;
 const b=P.battle(r,{preview}),u=b.units.find(q=>q.id==='alchemist'),cleric=b.units.find(q=>q.id==='cleric'),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,reach:20,cd:200,skill:200});
 Object.assign(u,{x:2.6,y:4.25});Object.assign(cleric,{x:1,y:5.1});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:3.5-i*.8}));
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log};
 const cast=(kind,caster=u)=>{caster.cd=0;caster.rage=kind==='ult'?100:0;caster.skill=kind==='skill'?0:200;const log=run(.05);caster.cd=200;return log};
 return {r,b,u,cleric,foes,run,cast};
}
for(const preview of [false,true]){
 const {u,run}=scene({preview});
 a.ok(!run(12).some(e=>e.kind.startsWith('alchemy')),'no brewing while idle or previewing');
 a.equal(u.alchemyStock,undefined);
}
{
 const {u,foes,run,cast}=scene({levels:[5,1,1]});
 const colors=[];
 for(let i=0;i<12;i++){
  const v=foes[0],start=cast('basic'),mix=start.find(e=>e.kind==='alchemyMix'),old=v.hp;
  a.ok(mix);a.equal(mix.potions.length,1);
  a.ok(!start.some(e=>e.kind==='hit'));
  const log=run(.65),bottles=log.filter(e=>e.kind==='alchemyBottle'),hits=log.filter(e=>e.kind==='hit'&&e.action==='basic'&&!e.dot);
  a.equal(bottles.length,1);a.equal(hits.length,1);a.equal(bottles[0].potion,mix.potions[0]);a.equal(hits[0].alchemyPotion,mix.potions[0]);
  near(bottles[0].at-mix.at,.30);near(hits[0].at-bottles[0].at,bottles[0].flight);
  near(old-v.hp,u.power+log.filter(e=>e.dot&&e.v===v.key).length*u.power*C.toxinDamage[5]);
  a.ok(log.some(e=>e.kind==='alchemyApply'&&e.potion===mix.potions[0]&&e.v===v.key));
  colors.push(mix.potions[0]);
 }
 a.equal(new Set(colors).size,5);
 a.ok(colors.every((p,i)=>!i||p!==colors[i-1]),'mastery avoids the previous basic color only');
}
{
 const {b,u,run,cast}=scene();
 cast('basic');u.stun=b.time+1;
 a.ok(!run(.8).some(e=>e.kind==='alchemyBottle'||e.kind==='alchemyApply'));
 a.equal(u.lastBasicPotion,undefined);
}
{
 const {foes,run,cast}=scene();foes[0].immune=99;
 cast('basic');a.ok(!run(1).some(e=>e.kind==='alchemyApply'));
}
const allTargets=new Set();let repeat=false,split=false;
for(let seed=1;seed<=18;seed++){
 for(const [rank,count,cd] of [[1,3,10],[2,3,9],[3,3,8],[4,3,7],[5,4,7]]){
  const {u,foes,run,cast}=scene({levels:[1,rank,1],seed});
  u.reach=2.2;foes[2].y=.6;
  const begin=cast('skill'),mix=begin.find(e=>e.kind==='alchemyMix');
  a.ok(mix);a.equal(mix.potions.length,count);near(u.skill,cd);
  const burst=run(1.5),shots=burst.filter(e=>e.kind==='alchemyBottle');
  a.equal(shots.length,count);a.ok(shots.every(e=>e.at===shots[0].at&&e.batchSize===count));
  a.deepEqual(shots.map(e=>e.potion),mix.potions);
  a.deepEqual(shots.map(e=>e.index),Array.from({length:count},(_,i)=>i));near(shots[0].at-mix.at,.44);
  const unique=new Set(shots.map(e=>e.v));for(const target of unique)allTargets.add(target);
  if(unique.size<shots.length)repeat=true;
  if(unique.size>1)split=true;
 }
}
a.deepEqual([...allTargets].sort(),[3,4,5]);a.ok(repeat&&split,'each bottle independently selects a living target, including the far one');
for(const lead of ['alchemist','cleric']){
 const {u,cleric,cast}=scene({lead});cleric.hp-=2000;
 const events=cast('ult',cleric);
 near(u.rage,.225*1.15);a.equal(cleric.rage,lead==='alchemist'?20:0);
 a.equal(events.filter(e=>e.kind==='alchemyRefund').length,lead==='alchemist'?1:0);
}
{
 const {u,foes,run,cast}=scene({levels:[5,1,5]});
 Object.assign(foes[0],{x:2.6,y:3.5});Object.assign(foes[1],{x:2.6,y:1.5});Object.assign(foes[2],{x:2.6,y:1.49});
 for(let i=0;i<2;i++){cast('basic');run(.6)}
 a.equal(Object.keys(foes[0].alchemyEffects).length,2);
 // A toxin may tick just before the blast. The true impact multiplier is measured from its event separately.
 cast('ult');const events=run(.9);
 const explosion=events.find(e=>e.kind==='alchemyBlast');a.ok(explosion);a.equal(explosion.radius,2);
 const hits=events.filter(e=>e.kind==='hit'&&!e.dot&&e.action==='ult');
 a.deepEqual(hits.map(e=>e.v),[foes[0].key,foes[1].key]);
 a.deepEqual(hits.map(e=>e.amount),[Math.round(u.power*(32/3/1.75)*1.30),Math.round(u.power*(32/3/1.75))]);
 for(const q of foes.slice(0,2))a.deepEqual(Object.keys(q.alchemyEffects).sort(),C.types.slice().sort());
 a.ok(!foes[2].alchemyEffects);
 const q=foes[0];q.rage=20;const hp=q.hp,log=run(1);
 near(hp-q.hp,u.power*C.toxinDamage[5],'toxin damage once per second');
 a.ok(log.some(e=>e.kind==='alchemyDrain'&&e.v===q.key&&e.amount===Math.round(C.rageDrain[5])));
 const k=C.speedReduction[5];
 q.reach=.1;q.cd=99;const y=q.y;run(.05);near(q.y-y,.05*1.45*(1-k),'adhesive slows walking');
 q.reach=20;q.cd=0;q.skill=200;q.rage=0;const old=u.hp;run(.05);
 near(old-u.hp,q.power*(1-C.basicReduction[5]),'frailty only modifies ordinary strikes');
 near(q.cd,Math.max(.8,q.delay/(1-k)),'adhesive slows attack speed');
 q.id='lantern-guard';Object.assign(q,{cd:0,skill:0,rage:0,shield:100});
 run(.05);near(q.shield,100+q.power*3*P.heroBudget.EFFECT_BUDGET.shield*(1-C.shieldReduction[5]),'corrosive only changes new shield');
 run(10);for(const v of Object.values(q.alchemyEffects))near(v.left,0);
}
console.log('Alchemy: no idle stock, one matching basic flask and hit, all 5 colors, skill throws distinct/overlapping aims simultaneously across the field, unchanged blast/refund/statuses.');

// The base potion tick and adhesive magnitude are delivered by the actual hit pipeline.
a.equal(C.potionSeconds,10);near(C.toxinDamage[0],.20);near(C.speedReduction[0],.30);
for(const type of ['toxin','adhesive']){
 let tested=false;
 for(let seed=1;seed<=64&&!tested;seed++){
  const {u,foes,cast,run}=scene({lead:'cleric',levels:[0,0,0],seed});
  cast('basic');const log=run(.8),ev=log.find(e=>e.kind==='alchemyApply'&&e.potion===type);if(!ev)continue;
  const q=foes.find(q=>q.key===ev.v);a.ok(q?.alchemyEffects[type]);
  if(type==='toxin'){const hp=q.hp;const tick=run(1).filter(e=>e.kind==='hit'&&e.dot&&e.v===q.key);a.equal(tick.length,1);near(hp-q.hp,u.power*.20);}
  else{q.reach=.1;q.cd=99;const y=q.y;run(.05);near(q.y-y,.05*1.45*.70);q.reach=20;q.cd=0;q.skill=200;q.rage=0;run(.05);near(q.cd,Math.max(.8,q.delay/.70));}
  tested=true;
 }
 a.ok(tested,type+' base potion was applied');
}
console.log('Alchemy base toxin 20% per second and adhesive 30% real attack/move speed verified');
