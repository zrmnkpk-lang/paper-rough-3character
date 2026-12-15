'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
function duel(id='hunter',level=0,passive=0){
 const r=P.run(id);P.join(r,id);
 r.party[0].skills[0]=passive;r.boost[2]=level;
 const b=P.battle(r),[hero,enemy]=b.units;
 enemy.x=hero.x;enemy.y=hero.y+.85;
 for(const u of b.units)u.cd=10;
 return {b,hero,enemy};
}
for(let lv=0;lv<=5;lv++){
 const {b,hero,enemy}=duel('hunter',lv);
 hero.cd=0;b.step();
 assert.equal(hero.rage,10.5*(1+.1*lv));assert.equal(enemy.rage,4.5);
 hero.rage=enemy.rage=0;enemy.cd=0;b.step();
 assert.equal(hero.rage,4.5*(1+.1*lv));assert.equal(enemy.rage,10.5);
}
for(let p=0;p<=3;p++){
 const {b,hero}=duel('ember',0,p);hero.cd=0;b.step();
 assert.equal(hero.rage,10.5+3+2*p);
}
{
 const {b,hero}=duel('swordsman',0,3);hero.hits=4;hero.cd=0;b.step();
 assert.equal(hero.rage,10.5+6);
}
{
 const {b,hero}=duel('frostmage',5);assert.equal(hero.rage,25);
 hero.rage=99;hero.cd=0;b.step();assert.equal(hero.rage,100);
 hero.cd=0;b.step();assert.equal(hero.rage,0);assert(b.events.some(e=>e.kind==='ult'));
}
{
 const {b,hero}=duel('alchemist');hero.rage=100;hero.cd=0;b.step();
 assert.equal(hero.rage,18);
}
console.log('Base 10.5/4.5, both sides, boosts Lv0–5, flat gains and 100 cap OK');
