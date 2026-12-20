'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const original={warden:430,hunter:310,ember:300,paladin:725,gunslinger:345,frostmage:330,cleric:350,axeman:610,swordsman:410,druid:385,bard:335,nightwatch:755,captain:620,alchemist:425,blossom:320,witchdoctor:365,tinkerer:500,stormcaller:315};
for(const h of Object.values(P.heroes))assert.equal(h.hp,Math.round(original[h.id]*1.50),h.id);
const sample=()=>P.startSquad('cleric',['cleric','paladin','hunter']);
for(const legacy of [true,false]){
 const r=sample();delete r.healthVersion;delete r.captainRedesignVersion;
 delete r.attributeBoost;
 r.boost=legacy?[2,3,1]:[2,1,3,0,0,2,0];
 if(legacy)delete r.blessingVersion;
 r.stage=12;r.wins=13;r.phase='reward';r.offer=[{id:'team',i:1,lv:4}];
 const [full,wounded,dead]=r.party;
 const oldCap=p=>Math.round(original[p.id]*(1+.12+(legacy?.2:.07)+(legacy||p.id!=='paladin'?0:.09)));
 full.hp=oldCap(full);wounded.hp=Math.round(oldCap(wounded)*.43);dead.hp=0;
 const fraction=wounded.hp/oldCap(wounded);
 P.migrate(r);
 assert.equal(r.healthVersion,2);assert.equal(r.blessingVersion,1);
 assert.equal(full.hp,P.maxHP(r,full));
 assert.equal(wounded.hp,Math.round(fraction*P.maxHP(r,wounded)));assert.equal(dead.hp,0);
 assert.equal(r.stage,12);assert.deepEqual(r.offer,[{id:'team',i:1,lv:4}]);
 const once=JSON.stringify(r);P.migrate(r);assert.equal(JSON.stringify(r),once);
}
{
 const r=sample(),hero=P.heroes.paladin,runtime=hero.hp;delete r.healthVersion;
 try{
  hero.hp=1111;
  const p=r.party[1];p.hp=Math.round(P.maxHP(r,p)*.4);const before=p.hp;
  P.migrate(r);assert.equal(p.hp,before,'explicit HP draft kept at its old absolute cap');
 }finally{hero.hp=runtime}
}
console.log('All 18 hero HP values, health version and legacy/draft save health proportions validated');
