'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const squad=()=>{const r=P.startSquad('ember',['ember','cleric','swordsman']);r.enemySeed=12345;return r};
const snapshot=r=>JSON.parse(JSON.stringify(r));
const stageEvent=(id,r=squad())=>{
 r.stage=2;r.wins=2;r.phase='event';P.ensureEvent(r);r.activeEvent.id=id;return r;
};
const fakeWin=(r)=>({result:'win',stage:r.stage,units:r.party.map(p=>({hp:p.hp,max:P.maxHP(r,p)}))});
const hit=(modifier)=>{
 const r=squad();if(modifier)r.modifiers=[modifier];const b=P.battle(r);
 const target=b.units[0],enemy=b.units.find(u=>!u.ally);
 b.units.forEach(u=>{u.cd=99;u.skill=99;u.rage=0;u.stun=99;if(!u.ally&&u!==enemy)u.hp=0;});
 target.hp=10000;target.max=10000;target.x=2.61;target.y=2;
 enemy.cd=0;enemy.stun=0;enemy.x=2.61;enemy.y=1.5;
 b.step(.05);
 return target.stats.hpLost;
};
{
 const r=stageEvent('boulder_trap');assert(!P.completeEvent(r));
 assert(P.chooseEventOption(r,'endure'));assert(!P.chooseEventOption(r,'dodge'));
 assert.equal(r.modifiers.length,1);assert.equal(r.modifiers[0].value,.2);assert.equal(r.modifiers[0].remainingBattles,2);
 assert.equal(r.pendingRewards.length,2);
 const restored=P.migrate(snapshot(r));assert.deepEqual(restored,r);
 assert(P.completeEvent(r));assert.equal(r.phase,'reward');assert.equal(r.stage,2);
 assert.deepEqual(r.eventRewardProgress,{total:2,claimed:0});assert(r.offer.every(o=>o.rarity==='common'));
 const first=snapshot(r);assert.deepEqual(P.migrate(first),r);
 assert(P.choose(r,0));assert.deepEqual(r.eventRewardProgress,{total:2,claimed:1});assert.equal(r.offer.length,3);assert.equal(r.stage,2);
 const second=snapshot(r);assert.deepEqual(P.migrate(second),r);
 assert(P.choose(r,0));assert.equal(r.stage,3);assert.equal(r.phase,'deploy');assert.equal(r.wins,3);assert.equal(r.pendingRewards.length,0);
 assert.equal(r.modifiers[0].remainingBattles,2);assert(!P.win(r,{...fakeWin(r),result:'loss'}));assert.equal(r.modifiers[0].remainingBattles,2);
 const baseline=hit(),buffed=hit(r.modifiers[0]);assert(baseline>0);assert(Math.abs(buffed/baseline-1.2)<1e-7,`${baseline} vs ${buffed}`);
 assert(P.win(r,fakeWin(r)));assert.equal(r.modifiers[0].remainingBattles,1);assert(P.choose(r,0));
 assert(P.win(r,fakeWin(r)));assert.equal(r.modifiers.length,0);
}
{
 const r=stageEvent('boulder_trap');assert(P.chooseEventOption(r,'dodge'));assert.equal(r.modifiers.length,0);assert.equal(r.pendingRewards.length,0);assert(P.completeEvent(r));assert.equal(r.stage,3);
}
{
 const r=stageEvent('gilded_well');assert(!P.chooseEventOption(r,'wish'));assert.equal(r.gold,0);assert.equal(r.activeEvent.resolved,false);
 r.party[0].hp=1;r.party[1].hp=0;assert(P.chooseEventOption(r,'dredge'));assert(r.gold>=35&&r.gold<=50);
 assert.equal(r.party[0].hp,1);assert.equal(r.party[1].hp,0);
}
{
 const r=stageEvent('gilded_well');r.gold=50;const clone=snapshot(r);
 assert(P.chooseEventOption(r,'wish'));assert(P.chooseEventOption(clone,'wish'));assert.deepEqual(clone,r);assert.equal(r.gold,25);
 assert.equal(r.relics.length+r.pendingRewards.length,1);
}
{
 const r=stageEvent('ember_shrine');r.party[0].hp=0;const max=P.maxHP(r,r.party[0]);assert(P.chooseEventOption(r,'heal'));assert.equal(r.party[0].hp,Math.round(max*.35));
}
for(const event of P.eventCatalog.list)for(const opt of event.options){
 const r=stageEvent(event.id);r.gold=500;
 assert(P.chooseEventOption(r,opt.id),event.id+':'+opt.id);assert(r.activeEvent.resolved);assert(r.gold>=0);assert.deepEqual(P.migrate(snapshot(r)),r,event.id);
}
{
 const r=stageEvent('forgotten_reliquary');r.relics=P.relicCatalog.list.map(x=>x.id);assert(P.chooseEventOption(r,'pry'));assert.equal(r.gold,60);assert.equal(r.relics.length,10);
}
{
 const r=squad();r.stage=2;r.phase='event';for(const f of ['economyVersion','gold','goldStats','relics','modifiers','visitedEvents','activeEvent','pendingRewards','relicPity','lastBattleLoot','eventRewardProgress'])delete r[f];
 const party=snapshot(r.party),restored=P.migrate(r);assert.equal(restored.gold,0);assert.deepEqual(restored.party,party);assert(restored.activeEvent.id);
 const frozen=snapshot(restored);assert.deepEqual(P.migrate(restored),frozen);
}
{
 const r=stageEvent('boulder_trap');r.party.forEach(p=>p.skills.fill(P.skillCap));assert(P.chooseEventOption(r,'endure'));
 r.pendingRewards=[{rarity:'rare',source:'event',eventId:'boulder_trap',offer:null}];
 assert(P.completeEvent(r));assert.equal(r.gold,100);assert.equal(r.stage,3);assert.equal(r.pendingRewards.length,0);
}
console.log('All story options; resolution atomicity, deterministic branch, refresh, two event rewards, 1.2× actual damage, victory-only modifier expiry, HP floor/revival and old-save migration passed.');
