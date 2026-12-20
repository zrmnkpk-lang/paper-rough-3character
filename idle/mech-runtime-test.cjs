'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-6,(msg||'')+' '+a+' vs '+b);
function fixture(levels=[1,1,1]){
 const r=P.startSquad('tinkerer',['tinkerer','cleric','paladin']);r.enemySeed=23;r.party[0].skills=levels;
 const base=P.maxHP(r,r.party[0]);r.party[0].hp=base;
 const b=P.battle(r),[hero,cleric,paladin]=b.units,foes=b.units.filter(q=>!q.ally);
 const atk=hero.power;
 for(const q of b.units)Object.assign(q,{hp:20000,max:20000,reach:20,cd:250,skill:250});
 Object.assign(hero,{hp:base,max:base,x:2.6,y:4.6});
 Object.assign(cleric,{x:1.7,y:4.8});Object.assign(paladin,{x:3.7,y:4.7});
 foes.forEach((q,i)=>Object.assign(q,{x:[2.6,1.6,4.1][i],y:[3.2,1.6,.3][i]}));
 const step=dt=>{const out=[];for(let n=0;n<Math.round(dt/.05);n++){b.step();out.push(...b.events);}return out;};
 const cast=kind=>{hero.cd=0;hero.rage=kind==='ult'?100:0;hero.skill=kind==='skill'?0:200;const ev=step(.05);hero.cd=250;return ev;};
 return {r,b,hero,cleric,paladin,foes,atk,base,step,cast};
}
{
 const {hero,b,foes,atk,base,step,cast}=fixture();
 close(atk,P.heroes.tinkerer.power*1.1);close(base,Math.round(P.heroes.tinkerer.hp*1.1));
 const started=cast('skill');assert(started.some(e=>e.kind==='skill'));close(hero.skill,15);
 const ev=step(.8),guard=b.units.find(u=>u.summon==='guard');
 assert(guard&&P.insideArena(guard.x,guard.y));close(guard.max,base*.25);
 close(guard.y,foes[0].y-1);close(guard.expires-guard.at,30);
 const targets=ev.filter(e=>e.kind==='taunt'&&e.u===guard.key);
 assert.deepEqual(targets.map(e=>e.v),foes.slice(0,2).map(q=>q.key));close(targets[0].until-targets[0].at,5);
 const x=guard.x,y=guard.y;step(2.8);close(guard.x,x);close(guard.y,y);
}
{
 const {hero,b,foes,cleric,paladin,step,cast}=fixture([5,5,1]);
 cast('skill');step(.8);
 const guard=b.units.find(u=>u.summon==='guard');close(guard.max,hero.max*.4);close(guard.expires-guard.at,35);
 guard.hp=guard.max*.3;const low=guard.hp;
 cleric.cd=0;cleric.skill=0;cleric.skills[1]=5;
 const wasted=step(.45);
 assert(!wasted.some(e=>e.u===cleric.key&&e.kind==='skill'),'full health heroes + wounded mech must not waste healing skill');
 assert(!wasted.some(e=>['heal','vitals'].includes(e.kind)&&e.v===guard.key));close(guard.hp,low);
 paladin.cd=0;paladin.rage=100;
 const ward=step(.05);assert(ward.some(e=>e.kind==='shield'&&e.v===guard.key));assert(guard.shield>0);
 assert(guard.wards.some(w=>w.key==='paladin-ult'));
 const follow=step(2.1);assert(!follow.some(e=>['heal','vitals'].includes(e.kind)&&e.v===guard.key));
 guard.shield=0;guard.wards=[];guard.hp=1;
 foes[0].cd=0;foes[0].rage=0;
 const destroyed=step(.1);
 assert(destroyed.some(e=>e.kind==='mech-expire'&&e.reason==='destroyed'));
 assert.equal(destroyed.filter(e=>e.kind==='mech-burst').length,1);
 assert(destroyed.some(e=>e.kind==='hit'&&e.u===guard.key));
 assert.equal(guard.hp,0);
}
for(const [p,z,count,duration] of [[1,1,1,25],[5,5,2,20]]){
 const {hero,b,foes,step,cast}=fixture([p,1,z]);
 const base=hero.power;hero.reach=.15;
 cast('ult');const events=step(3.1);
 const towers=b.units.filter(u=>u.summon==='tower');assert.equal(towers.length,count);
 assert(towers.every(q=>q.y>hero.y&&q.hp===q.max&&q.rage===0&&P.insideArena(q.x,q.y)));
 for(const q of towers){
  close(q.expires-q.at,duration);close(q.max,hero.max*.1);close(q.power,base*(z===5?20/15:10/12.5));
  close(q.delay,P.heroes.tinkerer.delay*P.attackIntervalScale);
  const aims=events.filter(e=>e.u===q.key&&e.kind==='mech-aim'), shots=events.filter(e=>e.u===q.key&&e.kind==='mech-shot');
  assert(aims.length>=2&&shots.length>=2);close(shots[0].at-aims[0].at,.31);
  assert(events.some(e=>e.u===q.key&&e.kind==='hit'&&e.v===foes[0].key&&e.delta<0));
 }
 const positions=towers.map(q=>[q.x,q.y]);
 step(2);assert.deepEqual(towers.map(q=>[q.x,q.y]),positions);
 for(const h of b.units.filter(q=>q.ally&&!q.summon))h.hp=0;
 step(.05);assert.equal(b.result,'loss');
 const report=P.summarizeFight(b);
 assert.equal(report.rows.filter(q=>q.ally).length,3);
 assert(report.rows.find(q=>q.id==='tinkerer').damage>0);
}
{
 const r=P.startSquad('tinkerer',['tinkerer','cleric','paladin']);delete r.mechVersion;
 r.party[0].hp=P.heroes.tinkerer.hp/2;
 P.migrate(r);const hp=r.party[0].hp;close(hp,Math.round(P.maxHP(r,r.party[0])/2));
 P.migrate(r);assert.equal(r.party[0].hp,hp);
}
console.log('Mechanics: conversion, taunt range, shields but no heal selection, debris, independent full-board gunfire, fixed bodies, durations, reporting and migration verified.');
