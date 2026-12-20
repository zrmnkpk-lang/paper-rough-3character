'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
function fixture(stage,id){
 const r=P.startSquad('druid',['druid','cleric','blossom']);r.stage=stage;
 for(const id of ['bard','stormcaller']){r.phase='recruit';r.offer=[id];assert(P.join(r,id));}
 let b;for(let seed=1;seed<300;seed++){
  r.enemySeed=seed;b=P.battle(r);
  if(!id?(b.units.filter(q=>!q.ally).length>=5):b.units.some(q=>q.id===id&&!q.ally))break;
 }
 for(const q of b.units)Object.assign(q,{hp:1e4,max:1e4,power:100,cd:200,skill:200,rage:0,reach:20,x:2.6,y:q.ally?4:2,nextGuard:200});
 return {b,heroes:b.units.filter(q=>q.ally),foes:b.units.filter(q=>!q.ally)};
}
for(const rank of [0,1,2,3,4,5])for(let n=1;n<=5;n++){
 const {b,heroes:[druid],foes}=fixture(47);
 assert(foes.length>=5);foes.slice(n).forEach(q=>{q.hp=0});
 druid.skills[2]=rank;druid.rage=100;druid.cd=0;
 b.step();const caught=b.events.filter(e=>e.kind==='root'&&e.u===druid.key);
 assert.equal(caught.length,Math.min(n,rank===5?5:3));
 const dot=[];while(b.time<4.7){b.step();dot.push(...b.events.filter(e=>e.kind==='hit'&&e.dot&&e.u===druid.key));}
 for(const q of foes.slice(0,n))eq(dot.filter(e=>e.v===q.key).reduce((sum,e)=>sum-e.delta,0),caught.some(e=>e.v===q.key)?[200,250,300,350,400,240][rank]:0);
}
for(const {id,stage,slot,amount,cap} of [
 {id:'marsh-caller',stage:0,slot:'skill',amount:225,cap:2},
 {id:'marsh-caller',stage:0,slot:'ult',amount:800*2/3,cap:3},
 {id:'boss',stage:31,slot:'ult',amount:800*2/3,cap:5},
 {id:'regent',stage:47,slot:'ult',amount:640*2/3,cap:5}
])for(let n=1;n<=5;n++){
 const {b,heroes,foes}=fixture(stage,id);
 const v=foes.find(q=>q.id===id);assert(v,id);
 heroes.slice(n).forEach(q=>{q.hp=0});
 v.cd=0;v.rage=slot==='ult'?100:0;v.skill=slot==='skill'?0:200;b.step();
 const hits=b.events.filter(e=>e.kind==='hit'&&e.u===v.key);
 assert.equal(hits.length,Math.min(n,cap),id+'/'+slot+' with '+n+' targets');
 hits.forEach(e=>eq(-e.delta,amount));
 if(id==='regent')hits.forEach(e=>eq(b.units[e.v].stun-b.time,(5/3)*P.multiFactor(n)));
}
console.log('Fixed AoE damage: Lv4/5 vines, 2/3-target enemy circles, both global boss hits at 1–5 targets; original seal stun preserved.');
