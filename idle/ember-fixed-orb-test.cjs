'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js');
const close=(a,b,details)=>A.ok(Math.abs(a-b)<1e-7,details+': '+a+' != '+b);
function cast(l,count,loseSecond=false){
 const r=P.startSquad('ember',['ember','paladin','cleric']);r.enemySeed=242;r.party[0].skills=[0,l,0];
 const b=P.battle(r),u=b.units.find(q=>q.ally&&q.id==='ember'),targets=b.units.filter(q=>!q.ally);
 A.ok(targets.length>=3);
 // All enemies remain alive at cast time. Only the requested number are within the selection radius.
 b.units.forEach(q=>Object.assign(q,{stun:99,cd:99,skill:99}));
 targets.forEach((q,i)=>Object.assign(q,{x:i<count?2+i*.2:5.5,y:i<count?2-i*.12:.3,hp:1e4,max:1e4,shield:0,wards:[]}));
 Object.assign(u,{x:2,y:4.8,skill:0,cd:0,stun:0,rage:0});
 const events=[],advance=()=>{
  b.step(.05);events.push(...b.events.filter(e=>e.u===u.key&&e.action==='skill'));
 };
 advance();
 A.ok(events.some(e=>e.kind==='skill'));u.cd=u.skill=99;
 while(!events.some(e=>e.kind==='fireball')&&b.time<1)advance();
 if(loseSecond)targets[1].hp=0; // Already launched but gone before arrival; no retarget or redistributed damage.
 while(b.time<1.8)advance();
 const shots=events.filter(e=>e.kind==='fireball'),hits=events.filter(e=>e.kind==='hit'&&!e.dot);
 A.equal(shots.length,count);A.equal(new Set(shots.map(e=>e.v)).size,count);
 A.equal(hits.length,count-(loseSecond?1:0));A.ok(hits.every(e=>e.projectileResolved));
 const want=targets.slice(0,count).filter((q,i)=>!loseSecond||i!==1).map(q=>q.key).sort();
 A.deepEqual(hits.map(e=>e.v).sort(),want);
 return {hits,power:u.power};
}
const expected=[1.75,2.1875,2.625,3.0625,3.5,4.375];
for(const [level,mult] of expected.entries())for(const n of [1,2,3]){
 const {hits,power}=cast(level,n);
 hits.forEach(e=>close(-e.delta,mult*power,'level '+level+' / '+n+' targets'));
}
const {hits,power}=cast(0,3,true);
hits.forEach(e=>close(-e.delta,1.75*power,'no compensation for a projectile lost in flight'));
A.match(B.describe('ember','skill',0).mechanic,/每颗火球造成 175% 攻击力伤害，不随命中人数变化/);
A.match(C.brief(B,'ember','skill',0),/每颗造成175%攻击力/);
A.deepEqual(C.changes(B,'ember','skill',B.nextUpgrade('ember','skill',0)),['每颗火球伤害 175% → 218.75%攻击力']);
A.equal(B.nextUpgrade('ember','skill',4).to,5);
console.log('Ember: all six ranks, 1/2/3 targets, lost target during flight, fixed per-orb UI and reward copy.');
