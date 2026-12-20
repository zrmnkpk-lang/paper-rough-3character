'use strict';
const assert=require('node:assert/strict');
const P=require('./engine');
function hit(ranks,expired=false,shield=0){
 const run=P.startSquad('captain',['captain','hunter','druid']);
 run.enemySeed=82;
 const b=P.battle(run,{preview:true}),a=b.units[0],e=b.units.find(u=>!u.ally);
 a.rum=ranks.map(rank=>({rank,source:a,until:expired?0:10}));
 Object.assign(a,{x:2.5,y:2.5,stun:200,hp:9000,max:9000,shield});
 Object.assign(e,{x:2.5,y:2,reach:20,cd:0,skill:200,rage:0,power:100});
 for(const u of b.units)if(u!==e&&u!==a)u.stun=200;
 for(let i=0;i<50;i++){
  b.step();
  const ev=b.events.find(x=>x.kind==='hit'&&x.u===e.key&&x.v===a.key&&!x.dot);
  if(ev)return {hp:-ev.delta,shield:-ev.shieldDelta};
 }
 throw Error('Enemy did not land a hit');
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} !== ${b}`);
const raw=hit([]).hp;
assert.ok(raw>0);
for(const [rank,intake] of [[0,.85],[1,.85],[5,.81]]){
 for(let count=1;count<=3;count++)close(hit(Array(count).fill(rank)).hp,raw*intake**count);
}
close(hit([1,5]).hp,raw*.85*.81);
close(hit([5],true).hp,raw);
const shielded=hit([1,1,1],false,40);
close(shielded.shield,40);
close(shielded.hp,raw*.85**3-40);
console.log('Captain rum: actual resolved hits for 1–3 layers, mixed ranks, expiry, and shield priority.');
