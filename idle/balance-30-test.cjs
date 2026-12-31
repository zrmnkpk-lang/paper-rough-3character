'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget;
const close=(a,b)=>A.ok(Math.abs(a-b)<1e-7,a+' != '+b);
A.deepEqual([B.EFFECT_BUDGET.hpAttackRatio,B.total('skill',0),B.total('ult',0),B.EFFECT_BUDGET.shield],[30,3,8,1.5]);
A.deepEqual([P.heroes.paladin.hp,P.heroes.paladin.power,P.heroes.ember.hp,P.heroes.ember.power],[1088,29,450,45]);
close(P.enemies.multiplier(15),1.182);close(P.enemies.multiplier(19),1.234);close(P.enemies.multiplier(20),1.234);
{
 const r=P.startSquad('ember',['ember','paladin','druid']);r.healthVersion=1;r.party[0].hp=188;r.party[1].hp=906;r.party[2].hp=0;
 P.migrate(r);A.deepEqual(r.party.map(x=>x.hp),[226,1088,0]);A.equal(r.healthVersion,2);
 P.migrate(r);A.deepEqual(r.party.map(x=>x.hp),[226,1088,0]);
 const old=P.startSquad('ember',['ember','paladin','druid']);delete old.healthVersion;old.party[0].hp=150;P.migrate(old);A.equal(old.party[0].hp,225);
 const draft=P.startSquad('ember',['ember','paladin','druid']);draft.healthVersion=1;draft.party[0].hp=300;
 try{P.heroes.ember.hp=700;P.migrate(draft);A.equal(draft.party[0].hp,300);}finally{P.heroes.ember.hp=450;}
}
function fixture(lead,heroes,stage=0){
 const r=P.startSquad(lead,heroes);r.stage=stage;r.enemySeed=111;
 const b=P.battle(r),u=b.units.find(q=>q.ally&&q.id===lead),v=b.units.find(q=>!q.ally),boss=b.units.find(q=>!q.ally&&q.big);
 b.units.forEach(q=>Object.assign(q,{cd:200,skill:200,stun:200,x:2,y:q.ally?4.2:3.55}));
 return {b,u,v,boss};
}
for(const [kind,mult] of [['skill',3],['ult',8]]){
 const {b,u,v}=fixture('paladin',['paladin','gunslinger','ember']);
 const gun=b.units.find(q=>q.id==='gunslinger');
 b.units.filter(q=>!q.ally&&q!==v).forEach(q=>q.hp=0);
 Object.assign(gun,{cd:0,stun:0,skill:kind==='skill'?0:200,rage:kind==='ult'?100:0});
 Object.assign(v,{hp:5000,max:5000});
 while(b.time<1.4)b.step();close(5000-v.hp,gun.power*mult);
}
{
 const {b}=fixture('swordsman',['swordsman','paladin','ember']);
 const guard=b.units.find(q=>q.id==='lantern-guard');A.ok(guard);
 Object.assign(guard,{cd:0,stun:0,skill:0});b.step();
 close(guard.shield,guard.power*3*1.5);A.match(P.enemies.cards[guard.id].skill.detail,/450%/);
}
{
 const {b,u}=fixture('paladin',['paladin','ember','druid']);
 u.skills[1]=1;b.step();close(u.shield,29*B.supportAudit.paladinGuard(1)*1.5*1.30);
 A.match(B.describe('paladin','skill',1).mechanic,/562.5%/);
 A.match(B.describe('ember','skill',1).mechanic,/每颗火球造成 250%/);
 A.match(B.describe('warden','ult',5).mechanic,/1600%.*800%/);
}
console.log('Both sides, shield stacking, unchanged stage growth, and one-time old-save/draft HP migration verified.');
