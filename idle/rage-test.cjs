'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
function duel(id='hunter',level=0,passive=0){
 const r=P.run(id);P.join(r,id);
 r.party[0].skills[0]=passive;r.attributeBoost[2]=P.attributeUnits*.03*level;
 const b=P.battle(r),[hero,enemy]=b.units;
 enemy.x=hero.x;enemy.y=hero.y+.85;
 for(const u of b.units)u.cd=10;
 return {b,hero,enemy};
}
const {natural,attack,received}=P.rageBudget,tick=.05,n=natural*tick;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' !== '+b);
assert.deepEqual([natural,attack,received],[4.5,3,1.5]);
for(let lv=0;lv<=5;lv++){
 const {b,hero,enemy}=duel('hunter',lv);
 hero.cd=0;b.step();
 close(hero.rage,(n+attack)*(1+.03*lv));close(enemy.rage,n+received);
 hero.rage=enemy.rage=0;enemy.cd=0;b.step();
 close(hero.rage,(n+received)*(1+.03*lv));close(enemy.rage,n+attack);
}
{
 const {b,hero,enemy}=duel('hunter');
 hero.cd=enemy.cd=99;hero.stun=enemy.stun=99;
 for(let i=0;i<200;i++){b.step();assert.equal(b.events.filter(e=>e.kind!=='haste').length,0)}
 close(hero.rage,45);close(enemy.rage,45);
 enemy.stun=0;hero.stun=0;hero.cd=0;hero.skill=99;enemy.shield=999;b.step();
 close(enemy.rage,45+n+received);
 enemy.immune=b.time+99;hero.cd=0;b.step();close(enemy.rage,45+2*n+received);
}
for(let p=0;p<=P.skillCap;p++){
 const {b,hero}=duel('ember',0,p);hero.cd=0;b.step();
 close(hero.rage,n+.05+attack); // Warmth adds natural +1/s, not a basic-attack rage rider.
}
{
 const {b,hero,enemy}=duel('hunter');
 enemy.hp=enemy.max=10000;hero.rage=100;hero.cd=0;b.step();
 close(hero.rage,0);close(enemy.rage,n);hero.cd=99;
 const impacts=[];for(let i=0;i<36;i++){b.step();impacts.push(...b.events.filter(e=>e.kind==='hit'&&e.u===hero.key&&e.v===enemy.key));}
 assert.equal(impacts.length,8);close(enemy.rage,37*n+received);
}
{
 const {b,hero}=duel('frostmage',5);assert.equal(hero.rage,0);
 hero.rage=99;hero.cd=99;for(let i=0;i<4;i++)b.step();assert.equal(hero.rage,100);
 hero.cd=0;b.step();assert.equal(hero.rage,0);assert(b.events.some(e=>e.kind==='ult'));
}
console.log('Natural rage, 3/1.5, both sides, Lv0–5 bonuses, passive gains, shields, immunity and multihit dedupe OK');

for(const id of ['hunter','paladin','frostmage']){
 const r=P.run(id);P.join(r,id);P.join(r,r.offer[0]);P.join(r,r.offer[0]);
 for(const stage of P.stages.map((s,i)=>s.eventType==='battle'?i:null).filter(i=>i!==null)){
  r.stage=stage;r.phase='deploy';r.wins=stage;
  // Old or extraneous saved fields must not become new combat resources.
  for(const q of r.party){q.rage=87;q.shield=321}
  const preview=P.battle(r,{preview:true}),start=P.battle(r);
  assert.ok(preview.units.every(u=>!u.rage&&!u.shield));
  for(const u of start.units){
   assert.equal(u.rage,0);
   assert.equal(u.shield,0); // Timed skills start at the open-of-combat tick, not on construction.
   u.rage=99;u.shield=999;
  }
  assert.ok(P.battle(r,{preview:true}).units.every(u=>!u.rage&&!u.shield));
 }
}
console.log('All tested substage previews reset rage and shields; combat start bonuses are freshly granted');
