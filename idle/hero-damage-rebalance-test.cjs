'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget;
const close=(a,b)=>A.ok(Math.abs(a-b)<1e-6,a+' != '+b);
function cast(id,type,count,rank=0){
 const r=P.startSquad('cleric',['cleric',id,'paladin']);r.enemySeed=23;
 r.party.find(q=>q.id===id).skills=type==='skill'?[0,rank,0]:[0,0,rank];
 const b=P.battle(r),u=b.units.find(q=>q.ally&&q.id===id),enemies=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{cd:999,skill:999,stun:999});
 Object.assign(u,{x:2.60,y:4.45,cd:0,stun:0,rage:type==='ult'?100:0,skill:type==='skill'?0:999});
 if(id==='axeman')u.timed.moveSlow=[{strength:1,until:99}];
 enemies.forEach((q,i)=>Object.assign(q,{x:2.60,y:3.4-i*.22,hp:i<count?1e5:0,max:1e5,reach:0,shield:0,wards:[],rage:60}));
 const events=[];
 for(let i=0;i<72;i++){
  b.step(.05);events.push(...b.events);
  if(i>0&&!u.axeSpin)u.cd=u.skill=999;
 }
 const hits=events.filter(e=>e.u===u.key&&e.kind==='hit'&&e.action===type&&!e.dot);
 const get=(e)=>-e.delta/(events.some(c=>c.u===u.key&&c.kind==='crit'&&c.v===e.v&&Math.abs(c.at-e.at)<1e-9)?1.5:1)/u.power;
 return {hits,events,get};
}
for(const count of [1,2,3])for(const [id,type,expected,n] of [
 ['hunter','skill',2,count],['hunter','ult',1,8],['ember','ult',16/3,count],
 ['axeman','ult',4/3*1.3*1.16,4*count],['witchdoctor','ult',16/3,count]
]){
 const {hits,get}=cast(id,type,count);
 A.equal(hits.length,n,id+' '+type+' '+count);
 hits.forEach(e=>close(get(e),expected));
}
for(const rank of [0,1,4,5]){
 const {hits,get}=cast('stormcaller','ult',3,rank);
 // 60 start rage means that even the capstone's drain cannot trigger the conditional extra hit.
 A.equal(hits.length,15);
 for(let i=0;i<3;i++){
  const own=hits.filter(e=>e.v===hits[i].v);
  close(own.reduce((n,e)=>n+get(e),0),(4*B.windUltParts(rank).tick+B.windUltParts(rank).burst));
  for(const e of own.slice(0,4))close(get(e),B.windUltParts(rank).tick);
 }
}
A.match(B.describe('hunter','skill',0).mechanic,/200%/);
A.match(B.describe('hunter','ult',0).mechanic,/每支造成 100%/);
A.match(B.describe('ember','ult',0).mechanic,/533\.33%/);
A.match(B.describe('axeman','ult',0).mechanic,/154\.67%/);
A.match(B.describe('stormcaller','ult',0).mechanic,/351%/);
A.match(B.describe('witchdoctor','ult',0).mechanic,/533\.33%/);
console.log('Hero damage rebalance: actual casts, 1/2/3 targets, separate crits, four axe beats, rank-preserving vortex ticks, and matching player descriptions.');
