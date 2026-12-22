'use strict';
const P=require('./engine.js'),assert=require('node:assert/strict');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,JSON.stringify({actual,expected}));
const setup=lead=>P.startSquad(lead,[lead,...['paladin','hunter','ember','captain'].filter(id=>id!==lead).slice(0,2)]);
const one=(id)=>{const r=P.run(id);assert(P.join(r,id,()=>.1));return r};
const all=b=>b.units.filter(u=>u.ally);
const set=(r,...rates)=>{r.attributeBoost=P.blessings.map((_,i)=>Math.round((rates[i]??0)*P.attributeUnits));};
assert.deepEqual(P.blessings.map(x=>x.rate),[.03,.03,.03,.034,.036,.045,.034]);
assert.equal(P.blessingDelta(0,'uncommon'),.0345);
{
 const r=setup('gunslinger');
 assert.deepEqual(r.attributeBoost,Array(7).fill(0));
 assert.equal(P.pool(r).filter(q=>q.id==='team').length,14);
 set(r,.07,.09,.09,.068,.144,.045,.17);
 const units=all(P.battle(r,{preview:true}));
 for(const u of units){
  const m=u.id==='paladin',h=P.heroes[u.id];
  assert.equal(u.max,Math.round(h.hp*(1+.07+(m?.045:0))));
  near(u.power,h.power*(1+.09+(m?.144:.068)));
  near(u.delay,h.delay*P.attackIntervalScale/(m?1:1.17));
  near(u.reach,h.reach+(m?0:1));
 }
 set(r,.35,.4,.45,.5,.55,.6,.65);assert(P.pool(r).some(q=>q.id==='team'));
}
{
 // Changing configured range changes geometry, not armor/role blessing eligibility.
 const pal=P.heroes.paladin,hunt=P.heroes.hunter;
 const old=[pal.reach,hunt.reach];pal.reach=4;hunt.reach=1;
 try{
  const r=setup('paladin');set(r,0,0,0,.034,.036,.045,.034);
  const [p,h]=all(P.battle(r,{preview:true}));
  near(p.power,pal.power*1.036);near(h.power,hunt.power*1.034);
  assert.equal(p.max,Math.round(pal.hp*1.045));assert.equal(h.max,hunt.hp);
  near(p.delay,pal.delay*P.attackIntervalScale);
  near(h.delay,hunt.delay*P.attackIntervalScale/1.034);
  assert.deepEqual([p.reach,h.reach],[4,1]);
 }finally{[pal.reach,hunt.reach]=old}
}
{
 const r=setup('cleric');delete r.captainRedesignVersion;delete r.blessingVersion;delete r.attributeBoost;r.boost=[2,3,1];
 const [p,q,dead]=r.party,base=id=>P.heroes[id].hp;
 const former=id=>Math.round(base(id)*1.32);
 p.hp=former(p.id);q.hp=Math.round(former(q.id)*.4);dead.hp=0;
 const fraction=q.hp/former(q.id);
 r.offer=[{id:'team',i:1,lv:4}];r.phase='reward';
 P.migrate(r);
 assert.deepEqual(r.attributeBoost,[70000,90000,30000,0,0,0,0]);assert.equal(r.blessingVersion,1);
 assert.equal(p.hp,P.maxHP(r,p));assert.equal(q.hp,Math.round(fraction*P.maxHP(r,q)));assert.equal(dead.hp,0);
 assert.deepEqual(r.offer,[{id:'team',i:1,lv:4}]);
 const oldHp=q.hp;P.migrate(r);assert.equal(q.hp,oldHp,'idempotent migration');
 assert.ok(P.choose(r,0,()=>.1));near(P.boostValue(r,1),.12);
}
{
 const r=setup('paladin'),[melee,ranged]=r.party;r.phase='reward';
 r.offer=[{id:'team',i:5,lv:1}];
 melee.hp-=30;const old=melee.hp,base=P.maxHP(r,melee),other=ranged.hp;
 assert.ok(P.choose(r,0,()=>.2));near(P.boostValue(r,5),.045);
 assert.equal(melee.hp,old+P.maxHP(r,melee)-base);assert.equal(ranged.hp,other);
}
{
 const r=one('hunter');set(r,0,0,.15);assert.equal(P.pool(r).filter(q=>q.id==='team').length,10);
 const b=P.battle(r),[hero,foe]=b.units;hero.stun=foe.stun=999;b.step(1);
 near(hero.rage,4.5*1.15);near(foe.rage,4.5);
}
{
 const choices=r=>P.pool(r).filter(q=>q.id==='team'&&q.rarity==='common').map(q=>q.i);
 const r=P.startSquad('paladin',['paladin','captain','nightwatch']);
 assert.deepEqual(choices(r),[0,1,2,4,5]);
 const ranged=P.startSquad('hunter',['hunter','ember','cleric']);
 assert.deepEqual(choices(ranged),[0,1,2,3,6]);
 // Saved rewards remain acceptable even if no member currently benefits.
 r.offer=[{id:'team',i:3,lv:1}];r.phase='reward';r.stage=9;r.wins=10;
 assert(P.choose(r,0,()=>0));
 r.offer=['hunter'];assert(P.join(r,'hunter'));
 const h=P.battle(r,{preview:true}).units.find(u=>u.ally&&u.id==='hunter');
 near(h.power,P.heroes.hunter.power*1.034);
}
console.log('All seven team blessings, no caps, additive composition, role identity, save migration, reward HP and rage validated');
