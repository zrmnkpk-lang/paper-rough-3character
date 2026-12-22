'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-6,(msg||'')+' '+a+' vs '+b);
function scene({lead='frostmage',levels=[1,1,1]}={}){
 const r=P.startSquad(lead,['frostmage','paladin','cleric']);r.enemySeed=23;
 const b=P.battle(r),u=b.units.find(q=>q.id==='frostmage'),team=b.units.filter(q=>q.ally),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:100000,max:100000,reach:20,cd:250,skill:250});
 Object.assign(u,{x:2.6,y:4.7,skills:levels});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.3,y:3.2-i*.8}));
 const run=dt=>{const out=[];for(let n=0;n<Math.round(dt/.05);n++){b.step();out.push(...b.events);}return out;};
 const cast=kind=>{u.cd=0;u.rage=kind==='ult'?100:0;u.skill=kind==='skill'?0:200;const ev=run(.05);u.cd=250;return ev;};
 return {b,u,team,foes,run,cast};
}
{
 const {u,team,foes,run}=scene();
 team.forEach(q=>{if(q.id!=='paladin')q.skill=8;});
 foes[0].skill=8;
 run(.05);close(u.rage,.225,'old 25 starting rage is removed');
 run(1.95);close(u.skill,5.5);close(team.find(q=>q.id==='cleric').skill,5.5);close(foes[0].skill,6);
 close(team.find(q=>q.id==='paladin').nextGuard,6.4);
}
{
 const {b,u,foes,run,cast}=scene({lead:'cleric',levels:[1,1,1]});
 const q=foes[0];const first=cast('basic');assert.ok(first.some(e=>e.kind==='ice-chill'));
 assert.equal(q.chill,10);close(q.chillUntil-b.time,15);
 run(5);cast('basic');assert.equal(q.chill,20);close(q.chillUntil-b.time,15);
 for(let i=0;i<7;i++)cast('basic');
 assert.equal(q.chill,90);assert.ok(!(q.frozen>b.time));
 const freeze=cast('basic');assert.equal(q.chill,0);close(q.frozen-b.time,3);
 assert.equal(freeze.filter(e=>e.kind==='ice-freeze').length,1);
 q.cd=q.skill=0;q.rage=100;
 const stopped=run(.65);
 assert.ok(!stopped.some(e=>e.u===q.key&&['basic','skill','ult'].includes(e.kind)));
 cast('basic');assert.equal(q.chill,10);
 run(15.1);assert.equal(q.chill,0);
 assert.ok(u.hp>0);
}
{
 const {b,u,foes,cast}=scene({lead:'cleric',levels:[5,1,1]});
 for(let i=0;i<6;i++)cast('basic');
 const q=foes[0],hp=q.hp,ev=cast('basic');
 close(hp-q.hp,u.power*3);assert.equal(q.chill,12);
 assert.equal(ev.filter(e=>e.kind==='ice-chill').length,1);
 assert.equal(ev.filter(e=>e.kind==='ice-shatter').length,1);close(q.frozen-b.time,4);
}
{
 const {u,foes,run}=scene({lead:'cleric',levels:[1,5,1]});
 const first=run(.05);assert.deepEqual(first.filter(e=>e.kind==='ice-cooling').map(e=>e.v),foes.slice(0,2).map(q=>q.key));
 close(u.skill,11.95);u.cd=250;
 const ticks=run(6);assert.equal(ticks.filter(e=>e.kind==='ice-cooling-tick').length,12);
 for(const q of foes.slice(0,2)){close(q.max-q.hp,u.power*1.125*1.3*6);assert.equal(q.chill,60);}
 assert.equal(foes[2].hp,foes[2].max);
}
for(const [lv,length,damage] of [[1,5,5/3*1.4/1.25],[5,7,50/21*1.56/1.25]]){
 const {b,u,foes,run,cast}=scene({lead:'cleric',levels:[1,1,lv]});
 const positions=[-.6,5.55,5.95];
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:positions[i]}));
 const start=cast('ult');assert.ok(start.some(e=>e.kind==='ult'));
 const before={x:u.x,y:u.y};
 const first=run(1);const zone=first.find(e=>e.kind==='ice-field');
 assert.equal(zone.radius,3.5);assert.equal(zone.duration,length);
 close(zone.dst.x,2.6);close(zone.dst.y,positions.reduce((a,b)=>a+b)/3);
 assert.ok(u.iceChannel);u.reach=.1;u.cd=0;
 const body=run(length-.7);
 assert.ok(u.iceChannel,'still channeling shortly before final tick');
 close(u.x,before.x);close(u.y,before.y);assert.equal(u.walk,false);
 const events=[...first,...body,...run(.7)];
 assert.equal(events.filter(e=>e.kind==='ice-field-tick').length,2*length);
 assert.equal(events.filter(e=>e.kind==='ice-chill').length,2*length);
 assert.ok(!u.iceChannel);assert.ok(b.time>=length+.62);
 close(foes[0].hp,foes[0].max);
 for(const q of foes.slice(1)){close(q.max-q.hp,u.power*damage*length);assert.equal(q.chill,10*length);}
}
{
 const {b,u,cast,run}=scene({lead:'cleric'});cast('ult');run(1.7);assert.ok(u.iceChannel);
 u.stun=b.time+2;
 const interrupted=run(5);
 assert.equal(interrupted.filter(e=>e.kind==='ice-field-end').length,1);
 assert.equal(interrupted.filter(e=>e.kind==='ice-field-tick').length,0);
 assert.ok(!u.iceChannel);
}
// Compare exact authored budgets against combat, including bodies entering and leaving the circle.
for(const [kind,level,perTarget] of [['skill',0,4.5*1.3],['ult',0,8*1.4]]){
 for(const n of (kind==='skill'?[1,2]:[1,2,3])){
  const {u,foes,run,cast}=scene({lead:'cleric',levels:[0,level,level]});
  foes.slice(n).forEach(q=>q.hp=0);
  cast(kind);
  const events=run(kind==='skill'?6.05:5.7).filter(e=>e.kind==='hit'&&e.u===u.key);
  const fraction=kind==='skill'?.75:2/3;
  for(const q of foes.slice(0,n)){
   close(q.max-q.hp,u.power*perTarget*fraction,kind+'/'+n);
   assert.equal(events.filter(e=>e.v===q.key).length,kind==='skill'?6:5);
  }
 }
}
{
 const {u,foes,run,cast}=scene({lead:'cleric',levels:[0,0,0]});
 cast('ult');
 const zone=run(1).find(e=>e.kind==='ice-field');
 foes.forEach((q,i)=>Object.assign(q,{x:zone.dst.x+(i===0?0:5),y:zone.dst.y}));
 run(.65);close(foes[0].max-foes[0].hp,u.power*8*1.4*2/3/5,'one inside');
 foes[1].x=zone.dst.x+.5;
 run(1);close(foes[0].max-foes[0].hp,u.power*8*1.4*2/3/5*2,'second enters');
 foes[2].x=zone.dst.x-.5;
 run(1);close(foes[0].max-foes[0].hp,u.power*8*1.4*2/3/5*3,'third enters');
 assert.equal(foes[0].chill,24);
}
assert.match(P.heroBudget.describe('frostmage','skill',0).mechanic,/各造成 73\.13%/);
assert.match(P.heroBudget.describe('frostmage','ult',0).mechanic,/各造成 149\.33%/);
assert.equal(P.heroBudget.smallCooldown('frostmage',5),12);
assert.ok(P.heroBudget.describe('frostmage','ult',5).mechanic.includes('7 秒'));
console.log('Frost mage runtime: team CDR, durations and refresh, threshold/remainder, nonrecursive shatter, opening DoT, 5/7 tick channels, area and interruption.');
