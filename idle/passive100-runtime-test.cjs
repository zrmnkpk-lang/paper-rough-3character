'use strict';
const P=require('./engine.js'),assert=require('node:assert/strict');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} not equal to ${b}`);
const setup=(id,seed=12,rank=0)=>{
 const r=P.startSquad('cleric',[...new Set(['cleric',id,'paladin','druid'])].slice(0,3));r.enemySeed=seed;
 const b=P.battle(r),u=b.units.find(q=>q.id===id),q=b.units.find(q=>!q.ally),friend=b.units.find(q=>q.ally&&q!==u);
 for(const x of b.units)Object.assign(x,{hp:1e4,max:1e4,cd:200,skill:200,reach:99,x:2.6,y:3,stun:99});
 Object.assign(u,{hp:1e4,power:100,x:2.6,y:4,stun:0,skills:[rank,0,0]});
 friend.hp=5000;
 const start=(kind='basic')=>{u.skill=kind==='skill'?0:200;u.rage=kind==='ult'?100:0;u.cd=0;b.step(.05);u.cd=200;return [...b.events]};
 const run=seconds=>{const e=[];for(let i=0;i<Math.round(seconds/.05);i++){b.step(.05);e.push(...b.events);}return e;};
 return {b,u,q,friend,start,run};
};
{
 const {q,friend,start}=setup('cleric');
 start();close(10000-q.hp,100);close(friend.hp-5000,90);
}
{
 const {q,start,run}=setup('ember');start();close(10000-q.hp,100);
 const ticks=run(2).filter(e=>e.kind==='hit'&&e.dot&&e.v===q.key);
 assert.equal(ticks.length,2);ticks.forEach(e=>close(-e.delta,55));close(10000-q.hp,210);
}
{
 const {q,start,run}=setup('witchdoctor');start();close(10000-q.hp,100);run(6);close(10000-q.hp,230);
}
let normal=0,crit=0;
for(let seed=1;seed<=72;seed++){
 const {start,u}=setup('hunter',seed);
 const e=start().find(e=>e.kind==='hit'&&e.u===u.key);
 if(e.amount===200)crit++;else if(e.amount===100)normal++;else assert.fail(e.amount);
}
assert.ok(normal>0&&crit>0);
close(P.heroBudget.duo.basicCrit(0)*(P.heroBudget.duo.basicCritMultiplier-1),.5);
assert.equal(P.heroBudget.duo.crit[0],.5);
assert.equal(P.heroBudget.effectScale('basic'),1,'ordinary attacks do not inherit the passive budget');
console.log('Passive budgets checked in actual Cleric healing, Ember ticks, Witchdoctor stack; Hunter follows the shared 50% / 200% critical stat.');
