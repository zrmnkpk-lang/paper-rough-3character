'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js');
const near=(a,b)=>A.ok(Math.abs(a-b)<1e-6,a+' != '+b);
for(let l=0;l<=5;l++) for(const kind of ['basic','skill','ult']){
 const r=P.startSquad('ember',['ember','paladin','cleric']);r.enemySeed=34;r.party[0].skills=[l,0,0];
 const s=P.battle(r),u=s.units[0],e=s.units.find(v=>!v.ally);
 for(const q of s.units)Object.assign(q,{cd:999,skill:999,stun:999,rage:0,max:100000,hp:100000,shield:0,reach:20});
 Object.assign(u,{x:2.6,y:4,stun:0,cd:0,skill:kind==='skill'?0:999,rage:kind==='ult'?100:0,power:100});
 Object.assign(e,{x:2.6,y:3.9});for(const q of s.units.filter(q=>!q.ally&&q!==e))q.hp=0;
 const events=[];for(let i=0;i<90;i++){s.step(.05);events.push(...s.events);u.cd=u.skill=999;}
 const byKind=events.filter(x=>x.u===u.key&&x.v===e.key&&x.action===kind),base=byKind.filter(x=>x.kind==='hit'&&!x.dot),burn=byKind.filter(x=>x.kind==='burn'),ticks=byKind.filter(x=>x.kind==='hit'&&x.dot);
 A.equal(base.length,1);A.equal(burn.length,1);A.equal(ticks.length,2);
 for(let i=0;i<2;i++){near(-ticks[i].delta,-base[0].delta*.25*B.factors[l]);near(ticks[i].at-burn[0].at,i+1)}
 near(burn[0].until-burn[0].at,2);
}
{
 const r=P.startSquad('ember',['ember','paladin','cleric']);r.enemySeed=34;
 const s=P.battle(r),u=s.units[0],e=s.units.find(v=>!v.ally);
 for(const q of s.units)Object.assign(q,{cd:999,skill:999,stun:999,rage:0,max:100000,hp:100000,shield:0,reach:20});
 Object.assign(u,{x:2.6,y:4,stun:0,cd:0,power:100});Object.assign(e,{x:2.6,y:3.8});for(const q of s.units.filter(q=>!q.ally&&q!==e))q.hp=0;const es=[];
 for(let i=0;i<100;i++){s.step(.05);es.push(...s.events);u.cd=u.skill=999;if(i===16){u.cd=u.skill=0}}
 const ign=es.filter(x=>x.kind==='burn'&&x.u===u.key),dots=es.filter(x=>x.kind==='hit'&&x.dot&&x.u===u.key);
 A.equal(ign.length,2);A.equal(ign[1].stacks,2);A.equal(dots.length,4);for(const b of ign)near(b.until-b.at,2);
 A.equal(e.burnStacks,0);
}
A.match(C.brief(B,'ember','passive',0),/2秒内总计.*50%/);
console.log('18 Ember rank/source combinations: one independent stack on direct hit, 2 × 25% base, no refresh or recursion.');
