'use strict';
const assert=require('node:assert/strict');
const Budget=require('./hero-combat-budget.js');
const ids=['warden','hunter','ember','paladin','gunslinger','frostmage','cleric','axeman','swordsman','druid','bard','nightwatch','captain','alchemist','blossom','witchdoctor','tinkerer','stormcaller'];
const by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
Budget.tiers.basic.forEach((v,i)=>close(v,[.4,.5,.6,.7,.8,1][i]));
assert.deepEqual(Budget.tiers.skill,[3,3.75,4.5,5.25,6,7.5]);
assert.deepEqual(Budget.tiers.ult,[8,10,12,14,16,20]);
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
 const desc=Budget.describe(id,i,l);assert.equal(desc.budget,Budget.total(k,l));assert.doesNotMatch(desc.mechanic,/等效|收益|预算/);assert.match(desc.mechanic,/\d/);if(k==='skill')assert.match(desc.mechanic,/冷却|每 8 秒/);
 if(Budget.redesign[id])continue; // New runtime paths have their own battle-engine fixtures.
 const {actions,u}=fake(id,k,l);
 if(k==='basic')assert.equal(u.hits,6);
 if(k==='skill')assert.ok(u.skill>0);
 if(k==='ult')assert.equal(u.rage,0);
 assert.ok(actions.length||k==='ult',`${id}/${k}/Lv${l} did nothing`);
}
for(let l=0;l<=Budget.skillCap;l++)for(let n=1;n<=5;n++){
 const {actions}=fake('axeman','ult',l,n);
 const hits=actions.filter(q=>q.x==='damage'),scale=Budget.multiFactor(n);
 close(hits.reduce((sum,q)=>sum+q.k,0),Budget.authoredTotal('ult',l)*scale*n*(l===5?.79:1));
 for(const q of new Set(hits.map(x=>x.q)))close(hits.filter(e=>e.q===q).reduce((sum,e)=>sum+e.k,0),Budget.authoredTotal('ult',l)*scale*(l===5?.79:1));
 const sword=fake('swordsman','skill',l,n).actions;
 close(sword.reduce((sum,q)=>sum+q.k,0),Budget.authoredTotal('skill',l));
}
assert.equal(Budget.EFFECT_BUDGET.hpAttackRatio,30);
assert.equal(Budget.EFFECT_BUDGET.ragePoint,.075);
assert.match(Budget.describe('ember','passive',1).mechanic,/累计造成该次有效伤害 20%/);
const shield=fake('tinkerer','ult',0,1).actions.filter(q=>q.x==='shield');
assert.equal(shield.length,2);
for(const a of shield)close(a.k,50*5*.75);
assert.match(Budget.describe('paladin','ult',1).mechanic,/2 人各 150%/);
assert.match(Budget.describe('swordsman','skill',5).mechanic,/第一击造成 450% .+第二击造成 300%/);
assert.doesNotMatch(Budget.describe('swordsman','skill',4).mechanic,/两次|第一击/);
assert.equal(Budget.isCapstone(4),false);
assert.equal(Budget.isCapstone(5),true);
console.log('Hero combat budget: all hero descriptions and legacy action budgets verified; exact 1/2/3/4/5 AoE scaling.');
