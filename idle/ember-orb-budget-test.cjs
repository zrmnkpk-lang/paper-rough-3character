'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js');
a.deepEqual([0,1,2,3,4,5].map(B.emberOrbDamage),[1.75,2.1875,2.625,3.0625,3.5,4.375]);
a.equal(B.smallCooldown('ember',0),8);
a.match(C.brief(B,'ember','skill',0),/175%.*8/);
for(const rank of [0,1,5])for(const n of [1,2,3]){
 const r=P.startSquad('ember',['ember','cleric','paladin']);r.enemySeed=23;r.party.find(v=>v.id==='ember').skills=[0,rank,0];
 const b=P.battle(r),u=b.units.find(v=>v.ally&&v.id==='ember'),foes=b.units.filter(v=>!v.ally);
 for(const x of b.units)Object.assign(x,{max:100000,hp:100000,cd:200,skill:200,rage:0,reach:20,shield:0});
 Object.assign(u,{x:2.6,y:4.4,cd:0,skill:0});
 foes.forEach((v,i)=>Object.assign(v,{x:2.6+i*.3,y:3.5-i*.1,hp:i<n?100000:0}));
 const ev=[];for(let i=0;i<25;i++){b.step();ev.push(...b.events);u.cd=200;u.skill=200;}
 const cast=ev.find(x=>x.kind==='skill'&&x.u===u.key);a.ok(cast);
 const orbs=ev.filter(x=>x.kind==='fireball'&&x.u===u.key&&x.cast===cast.cast);
 const direct=ev.filter(x=>x.kind==='hit'&&x.u===u.key&&x.cast===cast.cast&&!x.dot);
 a.equal(orbs.length,n);a.equal(new Set(orbs.map(x=>x.v)).size,n);a.equal(direct.length,n);
 for(const h of direct)a.equal(h.amount,Math.round(u.power*B.emberOrbDamage(rank)));
}
console.log('Ember: base 175% per targeted fireball, all ranks, 1/2/3 distinct enemies, direct settlement and 8s UI cooldown.');
