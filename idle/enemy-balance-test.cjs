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
assert.deepEqual(E.bosses.map(id=>[E.cards[id].hp,E.cards[id].power]),[[650,24],[985,36],[1480,54]]);
for(const q of Object.values(E.cards)){
 for(const [slot,m] of [['skill',q.skill],['ult',q.ult]]){
  if(slot==='skill'&&!m.every)assert.equal(m.cooldown,8);
  else assert.equal(m.cooldown,undefined);
  if(m.kind==='shield')assert.equal(m.basis,'attack');
  if(m.kind==='mark')assert.ok(m.amount>0&&m.seconds>0);
  if(m.kind==='area'||m.kind==='all')assert.equal(m.value,slot==='skill'?2:5);
  if(m.kind==='heal')close(m.value,(slot==='skill'?2:5)*.9);
  if(m.kind==='selfheal')assert.equal(m.value/m.every,.45);
  if(m.kind==='hit'||m.kind==='shield')assert.equal(m.every?m.value/m.every:m.value,m.every?.5:slot==='skill'?2:5);
  if(m.kind==='stun')close(m.value+.6*m.seconds,slot==='skill'?2:5);
  if(m.kind==='allstun')close(m.value+.6*m.seconds,5);
  if(m.kind==='anthem')close(m.amount*m.seconds/2,5);
  if(m.kind==='mark')close(m.value+m.amount*2*m.seconds/2,m.every?1:slot==='skill'?2:5,.021);
 }
}
console.log('Enemy combat budget: 60% first chapter combined melee means; all pool progressions, role ratios, boss bases, and 51 move budgets verified.');
