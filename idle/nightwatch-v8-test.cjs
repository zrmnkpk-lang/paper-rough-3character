'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
assert.equal(P.heroBudget.smallCooldown('nightwatch',1),8);
for(const slot of ['skill','ult','leader']){
 const b=P.battle(V.create(P,'nightwatch',slot,1),{skipCaptainOpening:true});
 const u=V.arrange(b,'nightwatch',slot),foes=b.units.filter(q=>!q.ally);
 if(slot==='ult'){
  u.rage=100;u.cd=0;
  Object.assign(foes[0],{x:u.x,y:u.y-1,taunts:[{source:u.key,until:1,order:0}]});
 }else if(slot==='skill'){u.skill=0;u.cd=0;}
 let events=[];for(let i=0;i<30;i++){b.step();events.push(...b.events);if(i===2){u.cd=200;u.skill=200;}}
 const taunts=events.filter(e=>e.u===u.key&&e.kind==='taunt');
 assert(taunts.length,slot);for(const e of taunts)near(e.until-e.at,6);
 if(slot==='skill')assert.equal(taunts.length,1);
 if(slot==='leader')assert.equal(taunts.length,foes.length);
 if(slot==='ult'){assert(events.some(e=>e.kind==='hit'&&e.action==='ult'));assert(events.some(e=>e.kind==='stun'&&e.v===foes[0].key));}
}
console.log('Nightwatch: all taunts 6s, challenge cooldown 8s, actual damage and pre-taunted stun verified');
