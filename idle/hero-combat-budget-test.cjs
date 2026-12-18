'use strict';
const assert=require('node:assert/strict');
const Budget=require('./hero-combat-budget.js');
const ids=['warden','hunter','ember','paladin','gunslinger','frostmage','cleric','axeman','swordsman','druid','bard','nightwatch','captain','alchemist','blossom','witchdoctor','tinkerer','stormcaller'];
const by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
Budget.tiers.basic.forEach((v,i)=>close(v,[.4,.5,.6,.7,.8,1][i]));
assert.deepEqual(Budget.tiers.skill,[2,2.5,3,3.5,4,5]);
assert.deepEqual(Budget.tiers.ult,[5,6.25,7.5,8.75,10,12.5]);
[0,1,.75,2/3,2/3,2/3].forEach((x,n)=>close(Budget.multiFactor(n),x));
const fake=(id,kind,l,n=3)=>{
 const make=(key,ally)=>({key,ally,hp:500,max:1000,power:50,rage:19,hits:5,skill:0,stats:{healing:0},skills:[l,l,l]});
 const u={...make(0,true),id},a=Array.from({length:n},(_,i)=>make(i+1,true)),z=Array.from({length:n},(_,i)=>make(i+1+n,false)),v=z[0];
 const living=xs=>xs.filter(q=>q.hp>0);
 const team=()=>living([u,...a]),foes=()=>living(z),weak=()=>team().sort(low)[0];
 const actions=[],put=(x,q,k)=>{assert.ok(q?.hp&&Number.isFinite(k)&&k>=0,[id,kind,l,x,q?.hp,k].join(' '));actions.push({x,q,k});};
 const later=[];
 const ctx={u,v,kind,t:14,power:50,foes,team,weak,units:[u,...a,...z],low,by,gap:()=>1,
  hit:(q,k)=>{put('damage',q,k);return 50*k}, heal:(u,q,k)=>put('heal',q,k), shield:(u,q,k)=>put('shield',q,k),
  stun:(u,q,k)=>put('stun',q,k-14), mark:(u,q,t,k)=>put('vulnerability',q,k),
  taunt:(u,q,k)=>put('taunt',q,k), immune:(u,q,k)=>put('immune',q,k-14),
  gift:(u,q,k)=>put('rage',q,k),boon:(k,u,q,t,x)=>put(k,q,x),emit:()=>{},
  schedule:(delay,fn)=>{assert.ok(delay>0);later.push(fn)}};
 Budget.act(ctx);later.forEach(fn=>fn());
 return {actions,u,v};
};
for(const id of ids)for(let l=0;l<=Budget.skillCap;l++)for(const [i,k] of ['basic','skill','ult'].entries()){
 const desc=Budget.describe(id,i,l);assert.equal(desc.budget,Budget.total(k,l));assert.doesNotMatch(desc.mechanic,/等效|收益|预算/);assert.match(desc.mechanic,/\d/);if(k==='skill')assert.match(desc.mechanic,/冷却/);
 const {actions,u}=fake(id,k,l);
 if(k==='basic')assert.equal(u.hits,6);
 if(k==='skill')assert.ok(u.skill>0);
 if(k==='ult')assert.equal(u.rage,0);
 assert.ok(actions.length||k==='ult',`${id}/${k}/Lv${l} did nothing`);
}
for(let l=0;l<=Budget.skillCap;l++)for(let n=1;n<=5;n++){
 const {actions}=fake('ember','ult',l,n);
 const hits=actions.filter(q=>q.x==='damage'),scale=Budget.multiFactor(n);
 close(hits.reduce((sum,q)=>sum+q.k,0),Budget.total('ult',l)*scale*n);
 for(const q of new Set(hits.map(x=>x.q)))close(hits.filter(e=>e.q===q).reduce((sum,e)=>sum+e.k,0),Budget.total('ult',l)*scale);
 const sword=fake('swordsman','skill',l,n).actions;
 close(sword.reduce((sum,q)=>sum+q.k,0),Budget.total('skill',l));
 const cleric=fake('cleric','skill',l,n).actions;
 close(cleric.reduce((sum,q)=>sum+q.k/(50*(q.x==='heal'?.9:1)),0),Budget.total('skill',l));
}
assert.equal(Budget.EFFECT_BUDGET.hpAttackRatio,25);
assert.equal(Budget.EFFECT_BUDGET.ragePoint,.075);
const ember=fake('ember','basic',0).actions.filter(q=>q.x==='rage');
close(ember[0].k,.4/.075);
assert.match(Budget.describe('ember','passive',0).mechanic,/5.33 点怒气/);
const shield=fake('paladin','ult',0,1).actions.filter(q=>q.x==='shield');
assert.equal(shield.length,2);
for(const a of shield)close(a.k,1000*5/25*.75);
assert.match(Budget.describe('paladin','ult',0).mechanic,/2 人时每人获得 15% 最大生命值的护盾/);
assert.match(Budget.describe('swordsman','skill',5).mechanic,/第一击造成 300% .+第二击造成 200%/);
assert.doesNotMatch(Budget.describe('swordsman','skill',4).mechanic,/两次|第一击/);
assert.equal(Budget.isCapstone(4),false);
assert.equal(Budget.isCapstone(5),true);
console.log('Hero combat budget: all 18 heroes x 6 tiers x 3 slots execute; pure and mixed effects honor budgets; exact 1/2/3/4/5 AoE scaling.');
