'use strict';
const assert=require('node:assert/strict');
const Budget=require('./hero-combat-budget.js');
const Copy=require('./skill-player-copy.js');
const ids=['warden','hunter','ember','paladin','gunslinger','frostmage','cleric','axeman','swordsman','druid','bard','nightwatch','captain','alchemist','blossom','witchdoctor','tinkerer','stormcaller'];
const by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
Budget.tiers.basic.forEach((v,i)=>close(v,[1,1.25,1.5,1.75,2,2.5][i]));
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
 if(Budget.redesign[id]||id==='bard')continue; // New runtime paths have their own battle-engine fixtures.
 const {actions,u}=fake(id,k,l);
 if(k==='basic')assert.equal(u.hits,6);
 if(k==='skill')assert.ok(u.skill>0);
 if(k==='ult')assert.equal(u.rage,0);
 assert.ok(actions.length||k==='ult',`${id}/${k}/Lv${l} did nothing`);
}
// Redesign coverage is in axeman-runtime-test.cjs; this module verifies its public numeric description.
assert.match(Budget.describe('axeman','ult',5).mechanic,/半径 1.8.*0.5 秒.*共 4 次/);
assert.equal(Budget.EFFECT_BUDGET.hpAttackRatio,30);
assert.equal(Budget.EFFECT_BUDGET.ragePoint,.075);
assert.match(Budget.describe('ember','passive',1).mechanic,/普攻为本次有效伤害的 125%，主动技能为 20%/);
const shield=fake('tinkerer','ult',0,1).actions.filter(q=>q.x==='shield');
assert.equal(shield.length,2);
for(const a of shield)close(a.k,50*5*.75);
assert.match(Budget.describe('paladin','ult',1).mechanic,/每人固定 166.67%/);
assert.match(Budget.describe('swordsman','skill',5).mechanic,/1.5.*50%/);
assert.match(Budget.describe('swordsman','ult',1).mechanic,/1.4 秒.*0.2 秒.*7 次/);
assert.equal(Budget.isCapstone(4),false);
assert.equal(Budget.isCapstone(5),true);
assert.deepEqual(Budget.captain.mitigation,[.15,.15,.16,.17,.18,.19]);
for (const [rank,intake] of [[0,.85],[1,.85],[5,.81]]){
 for(let n=0;n<=3;n++)close(Budget.rumDamageFactor(Array.from({length:n},()=>({rank}))),intake**n);
}
close(Budget.rumDamageFactor([{rank:1},{rank:5}]),.85*.81);
assert.match(Copy.brief(Budget,'captain','passive',1),/10 秒.*每层减免剩余伤害 15%/);
assert.ok(Copy.changes(Budget,'captain','passive',Budget.nextUpgrade('captain',0,1)).includes('每层减免剩余伤害 15% → 16%'));
console.log('Hero combat budget: all hero descriptions and legacy action budgets verified; exact 1/2/3/4/5 AoE scaling.');
