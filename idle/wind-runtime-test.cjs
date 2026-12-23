'use strict';
const assert=require('node:assert/strict'), P=require('./engine.js');
const {wind}=P.heroBudget,eps=1e-6;
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<eps,(msg||'')+' '+a+' vs '+b);
function scene({lead='stormcaller',levels=[1,1,1]}={}){
 const r=P.startSquad(lead,['stormcaller','cleric','ember']);r.enemySeed=23;
 const b=P.battle(r),u=b.units.find(q=>q.id==='stormcaller'),team=b.units.filter(q=>q.ally),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:100000,max:100000,reach:20,cd:250,skill:250});
 Object.assign(u,{x:2.6,y:4.7,skills:levels});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.3,y:3.2-i*.8}));
 const run=(dt)=>{const out=[];for(let n=0;n<Math.round(dt/.05);n++){b.step();out.push(...b.events);}return out;};
 const cast=(kind)=>{u.cd=0;u.rage=kind==='ult'?100:0;u.skill=kind==='skill'?0:200;const events=run(.05);u.cd=250;return events;};
 return {r,b,u,team,foes,run,cast};
}
{
 const {b,u,team,foes,run}=scene();
 const first=run(.05);
 assert.equal(first.filter(e=>e.kind==='wind-opening').length,1);
 assert.ok(team.every(q=>q.haste===6));
 assert.ok(foes.every(q=>q.moveSlow===6&&!q.attackSlow));
 close(team[0].timed.haste[0].strength,.15);
 close(foes[0].timed.moveSlow[0].strength,.15);
 const q=foes[0];q.reach=.1;q.cd=100;const y=q.y;
 // Make all other heroes further than the wind mage.
 team.filter(a=>a!==u).forEach(a=>{a.x=3.9;a.y=5.8});
 run(.05);close(q.y-y,.05*1.45*.85);
 assert.ok(!run(6).some(e=>e.kind==='wind-opening'));assert.ok(q.moveSlow<=b.time);
 assert.ok(b.time>6);
}
{
 const {b,u,foes,run,cast}=scene({lead:'cleric',levels:[5,1,1]});
 const q=foes[0];const ev=cast('basic');const eff=ev.find(e=>e.kind==='attackSlow');
 assert.equal(eff?.v,q.key);close(q.attackSlow-b.time,5);close(q.timed.attackSlow[0].strength,wind.attackSlow[5]);
 close(q.timed.rageSuppressed[0].strength,3);
 const before=q.rage;run(1);close(q.rage-before,1.5,'natural +4.5 minus 3');
 q.cd=0;q.skill=200;q.rage=0;run(.05);close(q.cd,Math.max(q.delay/(1-wind.attackSlow[5]),.8));
 assert.ok(u.hp>0);
}
{
 const {u,foes,run,cast}=scene({lead:'cleric',levels:[1,5,1]});
 Object.assign(foes[0],{x:2.6,y:3.45,rage:66});
 Object.assign(foes[1],{x:3.6,y:2.3,rage:66}); // exact edge counts
 Object.assign(foes[2],{x:3.601,y:2.0,rage:66}); // one milliworld unit outside
 const events=[...cast('skill'),...run(2)];
 const line=events.find(e=>e.kind==='wind-line');
 assert.ok(line&&line.dst.y<P.arena.y0);assert.equal(line.length,3);assert.equal(line.width,2);
 assert.deepEqual(events.filter(e=>e.kind==='hit'&&e.u===u.key).map(e=>e.v),foes.slice(0,2).map(q=>q.key));
 for(const q of foes.slice(0,2))close(q.max-q.hp,u.power*4);
 close(foes[2].hp,foes[2].max);close(foes[0].y,1.45);
 assert.deepEqual(events.filter(e=>e.kind==='wind-drain').map(e=>e.amount),[30,30]);
 assert.ok(foes.every(q=>P.insideArena(q.x,q.y)));
}
{
 const {u,foes,run,cast}=scene({lead:'cleric'});
 Object.assign(foes[0],{x:2.6,y:3.2,rage:60});
 Object.assign(foes[1],{x:2.6,y:2.0,rage:60});
 Object.assign(foes[2],{x:2.6,y:.8,rage:60});
 const events=[...cast('ult'),...run(2.75)];
 const zone=events.find(e=>e.kind==='wind-vortex');assert.equal(zone.radius,3);close(zone.dst.y,2);
 const hits=events.filter(e=>e.u===u.key&&e.kind==='hit');
 for(const q of foes){
  assert.equal(hits.filter(e=>e.v===q.key).length,5);
  close(q.max-q.hp,u.power*(4*.22+4.683333333333333));
  close(q.y,2);
 }
 assert.deepEqual(events.filter(e=>e.kind==='wind-drain').map(e=>e.amount),[30,30,30]);
 assert.equal(events.filter(e=>e.kind==='stun').length,0);
}
{
 const {u,foes,run,cast}=scene({lead:'cleric',levels:[1,1,5]});
 foes[0].rage=20;foes[1].rage=90;foes[2].rage=20;foes[2].stunImmune=true;
 const events=[...cast('ult'),...run(2.75)];
 assert.deepEqual(events.filter(e=>e.kind==='wind-drain').map(e=>e.emptied),[true,false,true]);
 assert.deepEqual(events.filter(e=>e.kind==='wind-exhaust').map(e=>e.v),[foes[0].key,foes[2].key]);
 assert.deepEqual(events.filter(e=>e.kind==='stun').map(e=>e.v),[foes[0].key]);
 const stun=events.find(e=>e.kind==='stun');close(stun.until-stun.at,3);
 close(foes[0].max-foes[0].hp,u.power*12.535);close(foes[1].max-foes[1].hp,u.power*9.535);
}
{
 const {u,foes,run,cast}=scene({lead:'cleric'});
 const positions=[-.55,4.55,4.25];
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:positions[i]}));
 const events=[...cast('ult'),...run(2.75)];
 assert.ok(!events.some(e=>e.kind==='hit'&&e.u===u.key&&e.v===foes[0].key),'outside-radius outlier takes neither tick nor burst');
 close(foes[0].y,-.55,'outlier is not pulled');
}
assert.ok(P.heroBudget.describe('stormcaller','skill',1).mechanic.includes('250%'));
assert.ok(P.heroBudget.describe('stormcaller','ult',5).mechanic.includes('50 点'));
console.log('Wind runtime: opener, march speed, attack cadence, rage per second, gust dimensions and push, centroid/ticks, conditional Lv.5 damage and stun.');

for(let rank=0;rank<=5;rank++){
 const {u,foes,run,cast}=scene({lead:'cleric',levels:[0,rank,0]});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:3.4-i*.3}));
 const events=[...cast('skill'),...run(2)];
 const hits=events.filter(e=>e.kind==='hit'&&e.u===u.key);
 assert.equal(hits.length,3);
 hits.forEach(e=>close(-e.delta,u.power*[2,2.5,3,3.5,4,4][rank]));
}
console.log('All six ranks: fixed per-target gust damage from 200% base, capstone rage drain.');

for(let rank=0;rank<=5;rank++){
 const {u,foes,cast,run}=scene({lead:'cleric',levels:[rank,1,1]});
 const q=foes[0],ev=cast('basic');assert(ev.some(e=>e.kind==='attackSlow'&&e.v===q.key));
 close(q.timed.attackSlow[0].strength,[.30,.375,.4375,.50,.5625,.5625][rank]);
 q.cd=0;q.skill=200;q.rage=0;run(.05);close(q.cd,Math.max(q.delay/(1-wind.attackSlow[rank]),.8));
}
console.log('Wind slow base 30% / all ranks, actual attack intervals verified');
