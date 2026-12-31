'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const snapshot=r=>JSON.parse(JSON.stringify(r));
const start=(seed=1)=>{const r=P.startSquad('paladin',['paladin','ember','cleric']);r.enemySeed=seed;r.bossChoices=[null,null,null];P.chapterBoss(r);return r};
assert.equal(E.bossPools.length,3);
assert.equal(new Set(E.bossPools.flat().map(q=>q.id)).size,9);
for(let ch=0;ch<3;ch++){
 const pool=E.bossPools[ch];
 assert.equal(pool.length,3);assert.equal(pool.filter(q=>q.placeholder).length,ch===0?1:2);
 for(const q of pool){assert.equal(E.cards[q.cardId].ch,ch);assert.equal(E.cards[q.cardId].tier,'boss');}
 const counts=Object.fromEntries(pool.map(q=>[q.id,0]));
 for(let seed=0;seed<3000;seed++)counts[E.chooseBoss(ch,seed).id]++;
 for(const n of Object.values(counts))assert(n>850&&n<1150,JSON.stringify(counts));
}
const r=start(179);assert(r.bossChoices[0]);assert.deepEqual(r.bossChoices.slice(1),[null,null]);
const first=r.bossChoices[0];assert.equal(P.chapterBoss(r).id,first);
r.enemySeed=123;assert.equal(P.chapterBoss(r).id,first);
for(let ch=0;ch<3;ch++){
 const chosen=P.chapterBoss(r,ch);
 r.stage=ch*20+19;r.wins=r.stage;r.phase='deploy';
 const saved=snapshot(r),restored=P.migrate(snapshot(r));assert.deepEqual(restored,saved);
 const before=P.battle(restored,{preview:true}),fight=P.battle(restored);
 assert.equal(before.bossSlotId,chosen.id);assert.equal(fight.bossSlotId,chosen.id);
 assert.equal(before.units.filter(u=>u.big&&!u.ally).length,1);
 const boss=fight.units.find(u=>u.bossSlotId);
 assert.equal(boss.id,chosen.cardId);assert.equal(boss.bossSlotId,chosen.id);
 assert.deepEqual(before.units.filter(u=>!u.ally).map(u=>u.id),fight.units.filter(u=>!u.ally).map(u=>u.id));
 assert.equal(fight.units.filter(u=>!u.ally).length,r.party.length+1);
 const won={result:'win',stage:r.stage,bossSlotId:chosen.id,units:r.party.map(p=>({hp:p.hp,max:P.maxHP(r,p)}))};
 assert(P.win(r,won,()=>.2));
 if(ch<2){
  assert.equal(r.bossChoices[ch+1],null,'future boss cannot roll until advancing the reward');
  if(r.phase==='reward')assert(P.choose(r,0,()=>.2));
  assert.equal(r.stage,(ch+1)*20);assert(r.bossChoices[ch+1]);assert.equal(r.bossChoices[ch],chosen.id);
 }else assert.equal(r.phase,'end');
}
const old=start();old.stage=39;old.wins=39;delete old.bossChoices;
const migrated=P.migrate(old);
assert.deepEqual(migrated.bossChoices,['ch1-boss-1','ch2-boss-1',null]);
assert.equal(P.battle(migrated,{preview:true}).bossSlotId,'ch2-boss-1');
const newRun=P.startSquad('paladin',['paladin','ember','cleric']);
assert(newRun.bossChoices[0]);assert.deepEqual(newRun.bossChoices.slice(1),[null,null]);
console.log('9 unique slots, near-uniform selection, chapter start lock, no enemy rerolls, save migration, boss reward transition and final boss verified');
