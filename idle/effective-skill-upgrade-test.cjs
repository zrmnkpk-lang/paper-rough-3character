'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),C=require('./skill-player-copy.js'),B=P.heroBudget;
const cases=[['swordsman',1,0,1],['swordsman',1,1,2],['swordsman',1,2,3],['swordsman',1,4,5],['swordsman',2,0,1],['swordsman',0,0,1],['warden',0,0,1],['warden',0,4,5],['warden',0,5,null],['warden',1,0,1],['warden',1,4,5],['paladin',0,0,1],['paladin',0,4,5],['paladin',0,5,null],['frostmage',0,4,5],['frostmage',1,4,5],['tinkerer',0,4,5],['tinkerer',1,4,5],['stormcaller',0,4,5],['stormcaller',1,4,5],['ember',2,4,5]];
for(const [id,i,lv,to] of cases)a.equal(B.nextUpgrade(id,i,lv)?.to??null,to);
const key=(i)=>['passive','skill','ult'][i];
for(const id of P.ids)for(let i=0;i<3;i++)for(let from=0;from<=P.skillCap;from++){
 const q=B.nextUpgrade(id,i,from);const short=C.brief(B,id,i,from);
 a.ok(short.length<150,id+' player copy too long');
 if(from<P.skillCap)a.equal(q?.to,from+1,id+' '+i+' '+from+' must step cleanly');
 if(!q)continue;
 a.notEqual(q.before,q.after);
 a.notEqual(short,C.brief(B,id,i,q.to),id+' '+i+' '+from+' brief must change');
 const changes=C.changes(B,id,i,q);a.ok(changes.length>0,id+' '+i+' '+from);
 a.ok(changes.every(x=>x.length<55&&!/Lv\.|等效|预算/.test(x)),changes.join('/'));
 a.equal(B.nextUpgrade(id,key(i),from).to,q.to);
}
a.deepEqual(C.changes(B,'cleric',2,B.nextUpgrade('cleric',2,1)),['每秒治疗 120% → 144%攻击力']);
a.deepEqual(C.changes(B,'swordsman',0,B.nextUpgrade('swordsman',0,0)),['自身治疗量 450% → 562.5%攻击力']);
a.deepEqual(C.changes(B,'frostmage',1,B.nextUpgrade('frostmage',1,4)),['开战自动施放一次']);
a.deepEqual([0,1,2,3,4,5].map(B.blossomWeakness),[.40,.41,.43,.46,.50,.50]);
a.deepEqual(C.changes(B,'blossom',1,B.nextUpgrade('blossom',1,0)),['造成的伤害降低 40% → 41%']);
{
 const r=P.startSquad('swordsman',['swordsman','frostmage','ember']);
 r.phase='reward';r.offer=P.pool(r);
 let idx=r.offer.findIndex(x=>x.id==='swordsman'&&x.i===0);
 a.equal(r.offer[idx].lv,1);a.ok(r.offer.some(o=>o.id==='swordsman'&&o.i===2&&o.lv===1));
 a.ok(P.choose(r,idx));a.equal(r.party[0].skills[0],1);
 r.phase='reward';r.offer=[{id:'swordsman',i:0,lv:5}];
 a.equal(P.choose(r,0),false,'forged jump is not the next real improvement');
}
{
 const r=P.startSquad('swordsman',['swordsman','frostmage','ember']);
 r.effectiveSkillRewardVersion=1;r.phase='reward';r.stage=1;r.wins=2;
 const before=r.party.map(p=>[p.id,p.hp,p.skills.slice()]);
 r.offer=[{id:'swordsman',i:2,lv:1},{id:'swordsman',i:0,lv:2},{id:'team',i:1,rarity:'common'}];
 P.migrate(r);const after=JSON.stringify(r);P.migrate(r);a.equal(JSON.stringify(r),after);
 a.deepEqual(r.party.map(p=>[p.id,p.hp,p.skills]),before);
 a.equal(r.effectiveSkillRewardVersion,2);
 a.ok(r.offer.some(o=>o.id==='swordsman'&&o.i===2&&o.lv===1));
 a.ok(r.offer.some(o=>o.id==='swordsman'&&o.i===0&&o.lv===1));
 a.ok(r.offer.some(o=>o.id==='team'&&o.i===1));
}
console.log('All 54 skills: actual upgrade filters, compact previews, verified deltas, skip/award behavior and save migration.');
