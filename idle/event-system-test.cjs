'use strict';
const P=require('./engine.js'),assert=require('node:assert/strict');
const rng=()=>.2;
const newRun=()=>P.startSquad('paladin',['paladin','ember','cleric'],['paladin','ember','cleric','bard','druid','captain']);
const counts={battle:0,story:0,shop:0,recruit:0,boss:0};
assert.equal(P.stages.length,60);
for(let ch=0;ch<3;ch++){
 const stages=P.stages.filter(s=>s.ch===ch);
 assert.equal(stages.length,20);
 assert.equal(stages.filter(s=>s.eventType!=='battle').length,5);
 assert.equal(stages.filter(s=>s.eventType==='recruit').length,ch<2?1:0);
 assert.equal(stages.filter(s=>s.eventType==='battle'&&!s.boss).length,14);
 assert(stages.at(-1).boss);
}
assert.equal(Object.keys(P.eventDefinitions).length,15);
assert(Object.values(P.eventDefinitions).filter(e=>e.type==='story').every(e=>e.background===({forest:'assets/spread-forest-art.webp',town:'assets/event-scenes/recruit-town.webp',palace:'assets/vista-throne-ruins.webp'}[e.theme])));
assert.equal(P.eventDefinitions['ch1-event-11'].theme,'forest');
assert.equal(P.eventDefinitions['ch2-event-9'].theme,'town');
assert.notEqual(P.eventDefinitions['ch1-event-11'].background,P.eventDefinitions['ch2-event-9'].background);
assert(P.eventDefinitions['ch2-event-9'].foreground.every(f=>f.includes('scenery/city-')));
let r=newRun();
let battlesInChapter=0;
while(r.phase!=='end'){
 const st=P.stages[r.stage],s=r.stage;
 if(r.phase==='deploy'){
  assert.equal(st.eventType,'battle');
  counts.battle++;if(st.boss)counts.boss++;else battlesInChapter++;
  assert(!P.completeEvent(r));
  const b=P.battle(r,{preview:true});b.units.filter(u=>!u.ally).forEach(u=>u.hp=0);b.step();
  assert(P.win(r,b,rng));assert.equal(r.wins,s+1);
  assert(!P.win(r,b,rng));
  if(st.boss)battlesInChapter=0;
 }else if(r.phase==='reward'){
  assert.equal(st.eventType,'battle');assert(P.choose(r,0,rng));
 }else if(r.phase==='event'){
  assert(['story','shop'].includes(st.eventType));counts[st.eventType]++;
  assert.equal(r.offer.length,0);assert.throws(()=>P.battle(r),/not a battle/);
  const saved=JSON.stringify(r);r=P.migrate(JSON.parse(saved));assert.equal(JSON.stringify(r),saved);
  const a=P.ensureEvent(r);
  if(a.type==='story'){
   const opt=P.eventCatalog.events[a.id].options.find(o=>o.effects.every(e=>['noop','partyHpPercent','deltaGold'].includes(e.type))&&P.eventCatalog.eligible(o,r.gold));
   assert(opt);assert(!P.completeEvent(r,rng));assert(P.chooseEventOption(r,opt.id));assert(!P.chooseEventOption(r,opt.id));
   assert(P.completeEvent(r,rng));
  }else{assert.equal(a.shopItems.length,7);assert(P.leaveShop(r,rng))}
  assert.equal(r.stage,s+1);assert.equal(r.wins,s+1);
  assert(!P.completeEvent(r));
 }else if(r.phase==='recruit'){
  assert.equal(st.eventType,'recruit');counts.recruit++;
  assert.equal(battlesInChapter,st.ch===0?8:6);
  assert.equal(r.offer.length,3);assert(r.offer.every(id=>!r.excluded.includes(id)&&!r.party.some(p=>p.id===id)));
  const saved=JSON.stringify(r);r=P.migrate(JSON.parse(saved));assert.equal(JSON.stringify(r),saved);
  const candidate=r.offer[1];assert(!P.completeEvent(r));assert(P.join(r,candidate,rng));
  assert.equal(r.stage,s+1);assert.equal(r.wins,s+1);assert.equal(r.party.length,st.ch+4);
  assert.deepEqual(r.party.at(-1).skills,Array(3).fill(st.ch===1?1:0));assert(!P.join(r,candidate));
 }else throw Error(r.phase);
}
assert.deepEqual(counts,{battle:45,story:9,shop:4,recruit:2,boss:3});
assert.equal(r.wins,60);assert.equal(r.stage,59);assert.equal(r.party.length,5);assert.equal(r.visitedEvents.length,9);assert.equal(new Set(r.visitedEvents).size,9);assert.deepEqual(r.offer,[]);
// Legacy v3 saves: map every battle ordinal/reward and pending recruitment; never reset party or blessings.
for(let i=0;i<48;i++)for(const phase of ['deploy','reward']){
 const original=newRun();original.campaign=3;original.stage=i;original.phase=phase;original.wins=i+(phase==='reward'?1:0);
 if(phase==='reward')original.offer=[{id:'team',i:0,rarity:'common'}];
 const old=JSON.parse(JSON.stringify(original));P.migrate(original);
 assert.equal(original.campaign,4);assert.equal(P.stages[original.stage].eventType,'battle');
 assert.equal(P.stages[original.stage].ch,Math.floor(i/16));
 assert.deepEqual(original.party,old.party);assert.deepEqual(original.attributeBoost,old.attributeBoost);
 assert.equal(original.enemySeed,old.enemySeed);
 if(i!==47||phase!=='reward')assert.deepEqual(original.offer,old.offer);
 const once=JSON.stringify(original);P.migrate(original);assert.equal(JSON.stringify(original),once);
}
for(const [oldStage,newStage,size] of [[8,10,3],[22,28,4]]){
 const old=newRun();
 if(size===4){old.phase='recruit';old.offer=['hunter'];P.join(old,'hunter');}
 old.campaign=3;old.stage=oldStage;old.wins=oldStage;old.phase='recruit';old.offer=['warden','blossom','stormcaller'];
 const preserved=old.offer.slice();P.migrate(old);
 assert.equal(old.stage,newStage);assert.equal(old.wins,newStage);assert.deepEqual(old.offer,preserved);
 assert(P.join(old,'warden'));assert.equal(old.stage,newStage+1);assert.equal(old.party.length,size+1);
}
console.log('60-page campaign: 45 battle pages, 9 story choices, 4 locked shops, 2 recruits, 3 bosses; saves and rewards preserved.');
