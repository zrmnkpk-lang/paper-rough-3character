'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const squad=()=>{const r=P.startSquad('ember',['ember','cleric','swordsman']);r.enemySeed=543;return r};
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-6,msg+': '+a+' vs '+b);
{
 const r=squad(),id='ember',base=P.heroStats(r,id);
 r.relics=['old_wick','iron_anvil','paper_swallow'];
 const stats=P.heroStats(r,id);assert.equal(stats.maxHp,Math.round(base.maxHp*1.1));near(stats.atk,base.atk*1.08,'Relic attack');
 near(stats.delay,base.delay/1.08,'Relic delay');
 const b=P.battle(r),u=b.units[0];near(u.power,stats.atk,'actual battle attack');near(u.delay,stats.delay,'actual battle speed');assert.equal(u.max,stats.maxHp);
}
{
 const r=squad();r.relics=['brass_pocketwatch','ash_amulet'];
 const preview=P.battle(r,{preview:true});preview.step(.05);
 assert(!preview.events.some(x=>x.kind==='relic'));
 const b=P.battle(r);b.units.forEach(u=>{u.cd=99;u.skill=99;});b.step(.05);
 const allies=b.units.filter(u=>u.ally);
 for(const u of allies){
  near(u.shield,u.max*.12,'actual opening shield');assert(u.rage>=20);
  assert(b.events.some(x=>x.kind==='gift'&&x.v===u.key&&x.amount===20));
 }
 for(const id of r.relics)assert(b.events.some(x=>x.kind==='relic'&&x.relicId===id));
 b.step(.05);assert(!b.events.some(x=>x.kind==='relic'));
}
{
 const r=squad();r.relics=['cracked_chalice'];const b=P.battle(r),u=b.units[0],v=b.units.find(q=>!q.ally);
 b.units.forEach(q=>{q.cd=99;q.skill=99;q.rage=0;if(q.ally)q.hp=q.max*.5;else q.hp=q.max=1e6;});
 u.cd=0;u.rage=100;u.x=2.61;u.y=2;v.x=2.61;v.y=1.5;
 b.step(.05);for(const q of b.units.filter(x=>x.ally))near(q.hp,q.max*.54,'ult heal');
 assert(b.events.some(x=>x.kind==='relic'&&x.relicId==='cracked_chalice'));
}
{
 const r=squad();r.relics=['glimmer_hourglass'];const b=P.battle(r),u=b.units.find(q=>q.id==='swordsman'),v=b.units.find(q=>!q.ally);
 b.units.forEach(q=>{q.cd=99;q.skill=99;q.rage=0;});u.cd=0;u.x=2.61;u.y=2;v.x=2.61;v.y=1.5;v.hp=1;
 b.step(.05);assert.equal(v.hp,0);assert(u.rage>=15);assert(b.events.some(x=>x.kind==='relic'&&x.relicId==='glimmer_hourglass'));
}
{
 const r=squad();r.relics=['hearth_key'];const hp=r.party.map(p=>P.maxHP(r,p)),b=P.battle(r);
 b.units.filter(q=>q.ally).forEach(q=>q.hp=q.max*.5);
 b.units.filter(q=>!q.ally).forEach(q=>q.hp=0);b.step();
 assert(P.win(r,b));r.party.forEach((p,i)=>assert.equal(p.hp,Math.ceil(P.maxHP(r,p)*.78)));
}
console.log('All relic stat, opening, ult-heal, kill-rage and win-heal hooks verified in real combat.');
