'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const close=(a,b,epsilon=.00015)=>assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
const mean=(cards,field)=>cards.reduce((n,x)=>n+x[field],0)/cards.length;
const heroes=Object.values(P.heroes).filter(h=>h.reach<2);
const melee=[...E.pools[0].weak[0],...E.pools[0].strong[0]];
assert.equal(heroes.length,6);assert.equal(melee.length,8);
for(const key of ['hp','power']){
 close(mean(melee,key),mean(heroes,key)*.60);
 close(mean(E.pools[0].weak[0],key),mean(heroes,key)*.60/1.05);
 for(let ch=0;ch<3;ch++)for(let far=0;far<2;far++){
  const local=E.pools[ch];const weak=mean(local.weak[far],key);
  close(mean(local.strong[far],key),weak*1.1);
  if(ch)close(weak,mean(E.pools[ch-1].weak[far],key)*1.20);
 }
}
close(mean(E.pools[0].weak[1],'hp')/mean(E.pools[0].weak[0],'hp'),188/242);
close(mean(E.pools[0].weak[1],'power')/mean(E.pools[0].weak[0],'power'),17/15);
close(E.multiplier(1),1);
close(E.multiplier(2),1.013);
close(E.multiplier(15),1.182);
close(E.multiplier(19),1.234);
close(E.multiplier(20),E.multiplier(19));
assert.deepEqual(E.bosses.map(id=>[E.cards[id].hp,E.cards[id].power]),[[2100,70],[2625,87.5],[1776,54]]);
const activeSmall={hit:3,mark:1.5,area:3,shield:3,heal:2.7};
const activeUlt={weak:8,mark:6.4,area:8,shield:8,heal:7.2,anthem:0,all:8};
const passiveCadence={hit:3,shield:3,mark:2,selfheal:2};
for(const q of Object.values(E.cards)){
 if(q.id==='boss'){
  assert.deepEqual([q.hp,q.power,q.delay,q.reach,q.skillReferenceLevel,q.passive.healingReduction,q.skill.value,q.skill.reduction,q.skill.cooldown,q.ult.seconds,q.ult.startValue,q.ult.endValue,q.ult.perStack,q.ult.tick],[2625,87.5,1.4,3.5,3,.35,2,.1,7,8,.8,1.4,.2,1]);continue;
 }
 if(q.id==='demon-assassin'){
  assert.deepEqual([q.hp,q.power,q.delay,q.reach,q.passive.stackGain,q.passive.maxStacks,q.skill.value,q.skill.seconds,q.skill.cooldown,q.ult.value,q.ult.perRage,q.ult.count,q.ult.speed],[1575,70,.9,1.2,.03,10,2.8,4,7,5,.015,2,12]);continue;
 }
 if(q.id==='swamp-witch'){
  assert.deepEqual([q.hp,q.power,q.delay,q.reach,q.passive.chance,q.passive.poisonChance,q.skill.value,q.skill.seconds,q.skill.cooldown,q.ult.value,q.ult.seconds],[1680,84,1.35,3.5,.2,.5,.3,8,10,.5,10]);continue;
 }
 if(q.id==='bastion'){
  assert.deepEqual([q.passive.reduction,q.passive.transfer,q.skill.value,q.skill.cooldown,q.ult.value,q.ult.charges],[.2,.2,2,12,3,3]);
  continue; // Explicit boss design replaces the generic enemy ability budget.
 }
 for(const [slot,m] of [['skill',q.skill],['ult',q.ult]]){
  if(m.kind==='shield')assert.equal(m.basis,'attack');
  if(m.kind==='mark')assert.ok(m.amount>0&&m.seconds>0);
  if(m.every){
   assert.equal(slot,'skill');
   assert.equal(m.cooldown,undefined);
   assert.equal(m.every,passiveCadence[m.kind]);
   if(m.kind==='hit'||m.kind==='shield')close(m.value/m.every,1);
   if(m.kind==='selfheal')close(m.value/(.9*m.every),1);
   if(m.kind==='mark'){
    assert.equal(m.value,0);
    assert.equal(m.seconds,3);
    close(m.amount*2*m.seconds/2/m.every,1);
   }
  }else{
   assert.equal(m.cooldown,slot==='skill'?8:undefined);
   const budget=slot==='skill'?3:8;
   if(m.kind==='stun'||m.kind==='allstun'){
    const targets=m.kind==='allstun'?2/3:1;
    close(m.value+(m.seconds/2)*(206/6)/q.power*1.2,budget*targets);
    assert(m.detail.includes(+(m.value*100).toFixed(2)+'%'));
    if(m.kind==='allstun'){close(m.damagePerTarget,m.value);close(m.seconds,10/9);}
   }else assert.equal(m.value,(slot==='skill'?activeSmall:activeUlt)[m.kind]);
   if(m.kind==='mark'){close(m.value+2*m.seconds/2*m.amount,budget);assert(m.detail.includes(+(m.amount*100).toFixed(2)+'%'));}
   if(m.kind==='anthem'){close(m.amount*m.seconds/2,8*2/3);assert(m.detail.includes('106.67%'));}
   if(m.kind==='heal')close(m.value/.9,budget);
   if(m.kind==='area'||m.kind==='all')close(m.damagePerTarget,budget*(m.count===2?.75:2/3));
  }
 }
}
console.log('Enemy combat budget: boss and pool baselines, per-card active/control/vulnerability/anthem valuations, and 100% own-basic passive budgeting verified.');
