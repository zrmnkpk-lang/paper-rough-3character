'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),C=P.heroBudget.alchemy;
const near=(x,y,msg)=>a.ok(Math.abs(x-y)<1e-6,(msg||'')+': '+x+' != '+y);
function scene({lead='alchemist',levels=[1,1,1],preview=false}={}){
 const r=P.startSquad(lead,['alchemist','cleric','ember']);
 r.enemySeed=23;r.party.find(q=>q.id==='alchemist').skills=levels.slice();
 r.attributeBoost[2]=P.attributeUnits*.15;
 const b=P.battle(r,{preview}),u=b.units.find(q=>q.id==='alchemist'),cleric=b.units.find(q=>q.id==='cleric'),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,reach:20,cd:200,skill:200});
 Object.assign(u,{x:2.6,y:4.25});Object.assign(cleric,{x:1,y:5.1});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:3.5-i*.8}));
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log};
 const cast=(kind,caster=u)=>{caster.cd=0;caster.rage=kind==='ult'?100:0;caster.skill=kind==='skill'?0:200;const log=run(.05);caster.cd=200;return log};
 return {r,b,u,cleric,foes,run,cast};
}
for(const p of [1,5]){
 const {r,u,run}=scene({levels:[p,1,1]}),seconds=p===5?2.25:3;
 a.equal(u.alchemyStock.length,0);
 a.equal(run(seconds-.05).filter(e=>e.kind==='alchemyBrew').length,0);
 const first=run(.05).find(e=>e.kind==='alchemyBrew');near(first.at,seconds);
 const next=run(seconds*8).filter(e=>e.kind==='alchemyBrew');
 a.equal(next.length,8);a.equal(u.alchemyStock.length,9);
 a.ok(u.alchemyStock.every(p=>C.types.includes(p)));a.ok(new Set(u.alchemyStock).size>1);
 const newBattle=P.battle(r);a.deepEqual(newBattle.units[0].alchemyStock,[]);
}
{
 const {u,run}=scene({preview:true});a.equal(run(10).filter(e=>e.kind==='alchemyBrew').length,0);a.equal(u.alchemyStock.length,0);
}
for(const lead of ['alchemist','cleric']){
 const {u,cleric,cast}=scene({lead});cleric.hp-=2000;
 const events=cast('ult',cleric);
 near(u.rage,.225*1.15);
 a.equal(cleric.rage,lead==='alchemist'?20:0);
 a.equal(events.filter(e=>e.kind==='alchemyRefund').length,lead==='alchemist'?1:0);
}
{
 const {u,foes,run,cast}=scene();
 u.alchemyStock.push('corrosive','frailty');
 const start=cast('basic');a.equal(start.filter(e=>e.kind==='hit').length,1);
 a.equal(u.alchemyStock.length,2);
 const log=run(.9),bottle=log.find(e=>e.kind==='alchemyBottle'),impact=log.find(e=>e.kind==='alchemyApply');
 a.equal(bottle.potion,'corrosive');near(impact.at-bottle.at,bottle.flight);
 a.equal(impact.v,foes[0].key);near(impact.until-impact.at,10);
 a.deepEqual(u.alchemyStock,['frailty']);
 const v=foes[0];v.id='lantern-guard';v.cd=0;v.skill=0;v.rage=0;v.shield=100;
 run(.05);near(v.shield,100+v.power*3*P.heroBudget.EFFECT_BUDGET.shield*.5,'only future shield is halved');
 const v2=foes[1];Object.assign(v2,{x:u.x,y:3.9,cd:200});
 cast('basic');run(.8);a.ok(v2.alchemyEffects.frailty.left>9);
 v2.id='lantern-guard';v2.power=30;v2.cd=0;v2.rage=0;v2.skill=200;const pre=u.hp;
 run(.05);near(pre-u.hp,15,'only the ordinary attack is weakened');
 // The same source ult is a shield skill; frailty does not modify it.
 v2.cd=0;v2.rage=100;v2.shield=0;run(.05);near(v2.shield,30*8*P.heroBudget.EFFECT_BUDGET.shield);
}
for(const [rank,count,cd] of [[1,3,10],[2,3,9],[3,3,8],[4,3,7],[5,4,7]]){
 const {u,run,cast}=scene({levels:[1,rank,1]});
 u.alchemyStock.push('toxin','adhesive');
 const begin=cast('skill');a.equal(begin.filter(e=>e.kind==='skill').length,1);near(u.skill,cd);
 const burst=run(1.9),shots=burst.filter(e=>e.kind==='alchemyBottle');
 a.equal(shots.length,count+2);a.equal(burst.filter(e=>e.kind==='alchemyBrew')[0].amount,count);
 a.deepEqual(shots.slice(0,2).map(e=>e.potion),['toxin','adhesive']);a.deepEqual(u.alchemyStock,[]);
}
{
 const {u,foes,run,cast}=scene({levels:[1,1,5]});
 Object.assign(foes[0],{x:2.6,y:3.5});Object.assign(foes[1],{x:2.6,y:1.5});Object.assign(foes[2],{x:2.6,y:1.49});
 u.alchemyStock.push('corrosive','corrosive','adhesive');
 for(let i=0;i<3;i++){cast('basic');run(.77)}
 a.equal(Object.keys(foes[0].alchemyEffects).length,2);
 a.ok(foes[0].alchemyEffects.corrosive.left>8);
 const pre=foes.map(q=>q.hp);
 cast('ult');const events=run(1);
 const explosion=events.find(e=>e.kind==='alchemyBlast');a.ok(explosion);a.equal(explosion.radius,2);
 near(pre[0]-foes[0].hp,u.power*6*1.30,'two pre-existing types');near(pre[1]-foes[1].hp,u.power*6,'unafflicted unit at radius edge');near(pre[2]-foes[2].hp,0,'unit outside circle');
 a.deepEqual(Object.keys(foes[0].alchemyEffects).sort(),C.types.slice().sort());
 a.deepEqual(Object.keys(foes[1].alchemyEffects).sort(),C.types.slice().sort());a.ok(!foes[2].alchemyEffects);
 const q=foes[0];q.rage=0;const hp=q.hp,log=run(1);
 near(hp-q.hp,u.power*.12,'toxin damage once per second');
 a.ok(log.some(e=>e.kind==='alchemyDrain'&&e.v===q.key&&e.amount===2));
 q.reach=.1;q.cd=99;const y=q.y;run(.05);near(q.y-y,.05*1.45*.85,'adhesive slows walking');
 q.reach=20;q.cd=0;q.skill=200;q.rage=0;run(.05);near(q.cd,Math.max(.8,q.delay/.85),'adhesive slows attack speed');
 run(10);for(const v of Object.values(q.alchemyEffects))near(v.left,0);
}
console.log('Alchemy runtime: battle-local deterministic supply, fixed 20 refund, FIFO, per-level cooldown & capstones, shield/basic-only gates, movement/attack slow, poison and rage ticks, per-target explosion and refresh.');
