'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,E=B.EFFECT_BUDGET;
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
assert.equal(E.attack,1);assert.equal(E.activeSkill,3);assert.equal(E.ultimate,8);
assert.equal(E.shield,1.5);assert.equal(E.shieldSeconds,8);
function fixture(id,lead='cleric'){
 const party=[...new Set([lead,id,'ember','hunter'])].slice(0,3);
 const run=P.startSquad(lead,party),b=P.battle(run),u=b.units.find(q=>q.ally&&q.id===id);
 for(const q of b.units)Object.assign(q,{hp:5000,max:10000,power:100,cd:200,skill:200,reach:20,stun:0,nextGuard:200,nextFoliage:200,rage:0,x:2.6,y:q.ally?4.2:3.5});
 return {b,u,allies:b.units.filter(q=>q.ally),foes:b.units.filter(q=>!q.ally)};
}
for(const id of P.ids)for(const slot of ['basic','skill','ult']){
 const {b,u,allies,foes}=fixture(id,id==='cleric'?'paladin':'cleric');
 u.skills=[0,0,0];u.cd=0;u.rage=slot==='ult'?100:0;
 if(slot==='skill'){u.skill=0;if(id==='paladin')u.nextGuard=0;}
 // Paladin's timed self-guard and Druid's frontline ward are independent of normal cast timers.
 const events=[];
 for(let i=0;i<36;i++){b.step();events.push(...b.events);u.cd=200;u.skill=200;}
 assert.ok(events.some(e=>e.u===u.key&&e.kind===slot),id+' '+slot+' cast missing');
 for(const e of events.filter(e=>e.kind==='shield'))eq(e.until-e.at,8);
 assert.ok(b.units.every(q=>Number.isFinite(q.hp)&&Number.isFinite(q.shield)&&q.shield>=0));
}
for(const lead of ['cleric','bard']){
 const {b,u}=fixture('paladin',lead);
 u.rage=100;u.cd=0;b.step();
 const ward=u.wards.find(w=>w.key==='paladin-ult'),duration=lead==='bard'?10:8;
 assert.ok(ward);eq(ward.left,B.supportAudit.paladinWard(0)*E.shield*100);eq(ward.until-b.time,duration);
 const before=u.hp;u.cd=200;
 b.step(duration-.05);assert.ok(u.wards.includes(ward));
 b.step(.05);assert.ok(!u.wards.includes(ward));eq(u.shield,0);
 eq(u.hp-before,B.supportAudit.paladinPulse(0)*100*(duration/2)); // bard extends active healing window by the same 25%.
}
console.log('54 isolated real-action smoke checks; 150% shield, 8s expiry and 10s with Bard; four base healing pulses.');
