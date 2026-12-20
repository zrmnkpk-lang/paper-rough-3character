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
close(E.multiplier(16),E.multiplier(15));
assert.deepEqual(E.bosses.map(id=>[E.cards[id].hp,E.cards[id].power]),[[780,24],[1182,36],[1776,54]]);
const activeSmall={hit:3,mark:1.5,stun:2.28,area:3,shield:3,heal:2.7};
const activeUlt={weak:8,mark:6.4,stun:6.944,area:8,shield:8,heal:7.2,anthem:0,all:8,allstun:6.4};
const passiveCadence={hit:3,shield:3,mark:2,selfheal:2};
for(const q of Object.values(E.cards)){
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
   assert.equal(m.value,(slot==='skill'?activeSmall:activeUlt)[m.kind]);
  }
 }
}
console.log('Enemy combat budget: boss and pool baselines, unchanged active damage/healing/shields, and 100% own-basic passive budgeting verified.');
