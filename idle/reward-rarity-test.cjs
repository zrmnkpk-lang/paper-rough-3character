'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const squad=()=>P.startSquad('paladin',['paladin','ember','hunter']);
const rngWith=(...a)=>()=>a.length?a.shift():0;
const stage=[0,20,40],cuts=[[.60,.90],[.50,.85],[.40,.80]];
for(const [ch,s] of stage.entries()){
 const r=squad();r.stage=s;
 const [u,rare]=cuts[ch];
 for(const [roll,tier] of [[0,'common'],[u-1e-8,'common'],[u,'uncommon'],[rare-1e-8,'uncommon'],[rare,'rare'],[.9999,'rare']])
  assert.equal(P.drawRewards(r,rngWith(roll,0))[0].rarity,tier);
 for(const a of P.pool(r)){
  if(a.id==='team')assert(['common','uncommon'].includes(a.rarity));
  else assert.equal(a.rarity,['common','uncommon','rare'][a.i]);
 }
 let seed=711+ch;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 const freq={common:0,uncommon:0,rare:0};
 for(let i=0;i<5000;i++){
  const offers=P.drawRewards(r,next);
  assert.equal(offers.length,3);
  assert.equal(new Set(offers.map(o=>o.id+':'+o.i)).size,3);
  offers.forEach(o=>freq[o.rarity]++);
 }
 P.rewardTiers.forEach((t,i)=>assert.ok(Math.abs(freq[t]/15000-P.rewardOdds[ch][i]/100)<.012,[ch,t,freq[t]]));
}
for(const s of [19,39]){
 for(let eligible=0;eligible<=3;eligible++){
  const r=P.startSquad('paladin',['paladin','frostmage','hunter']);r.stage=s;r.wins=s;
  r.party.forEach((p,i)=>{p.skills[2]=i<eligible?4:5});
  const makeWin=()=>({result:'win',stage:s,units:r.party.map(p=>({hp:p.hp}))});
  assert.ok(P.win(r,makeWin(),()=>0));
  assert.equal(r.offer.length,eligible);
  if(eligible){
   assert.equal(r.phase,'reward');
   assert.ok(r.offer.every(o=>o.rarity==='rare'&&o.i===2));
   assert.ok(P.choose(r,0));
  }
  assert.equal(r.phase,'deploy');assert.equal(r.stage,s+1);
 }
}
{
 const r=squad();r.stage=59;r.wins=59;
 assert.ok(P.win(r,{result:'win',stage:59,units:r.party.map(p=>({hp:p.hp}))}));
 assert.equal(r.phase,'end');assert.deepEqual(r.offer,[]);
}
{
 const r=squad();r.party.forEach(p=>p.skills.fill(5));
 const offers=P.drawRewards(r,()=>.999);
 assert.equal(offers.length,3);assert(offers.every(o=>o.id==='team'&&o.rarity!=='rare'));
 for(let i=0;i<12;i++){
  r.stage=0;r.wins=1;r.phase='reward';r.offer=[{id:'team',i:0,rarity:i%2?'uncommon':'common'}];
  assert(P.choose(r,0));
 }
 assert.equal(P.boostValue(r,0),.387);
 assert(P.pool(r).some(o=>o.id==='team'&&o.i===0));
}
{
 const r=squad();r.stage=19;r.wins=20;r.phase='reward';r.offer=[{id:'team',i:0,lv:3}];
 delete r.rewardTierVersion;delete r.attributeBoost;r.boost=[2,1,3,0,0,1,0];
 const hp=r.party.map(p=>p.hp);
 P.migrate(r);
 assert.equal(P.boostValue(r,0),.07);assert.equal(P.boostValue(r,5),.045);
 assert.deepEqual(r.party.map(p=>p.hp),hp);
 assert.equal(r.offer.length,3);assert(r.offer.every(o=>o.rarity==='rare'));
 const once=JSON.stringify(r);P.migrate(r);assert.equal(JSON.stringify(r),once);
}
console.log('Three chapter rates, uniqueness, boss shortfalls and finale, uncapped exact sums and old-save preservation verified.');
