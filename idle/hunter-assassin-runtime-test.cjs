'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
function fixture(id,skills){
 const r=P.startSquad(id,[id,'paladin','ember']);r.enemySeed=123;r.party[0].skills=skills;
 const b=P.battle(r),[u,p,e,...foes]=b.units;
 b.units.forEach(q=>{q.cd=300;q.skill=300;q.stun=300;});
 Object.assign(u,{x:2.61,y:4.25,stun:0});foes.forEach((q,j)=>Object.assign(q,{x:2.61,y:3-j,hp:5000,max:5000}));
 function step(n){const events=[];for(let i=0;i<n;i++){b.step();events.push(...b.events);}return events;}
 return {b,u,p,e,foes,step};
}
{
 const {u,foes,step}=fixture('hunter',[5,5,5]);
 Object.assign(u,{cd:0,skill:0});
 const shot=step(40);assert.equal(shot.filter(e=>e.kind==='pierce-arrow').length,1);
 assert.deepEqual(shot.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action==='skill').map(e=>e.v),foes.map(q=>q.key));
 assert.deepEqual(shot.filter(e=>e.kind==='stun').map(e=>e.v),foes.map(q=>q.key));
 const haste=shot.filter(e=>e.kind==='haste');assert.equal(haste.length,3);assert.ok(haste.every(e=>e.at===0&&e.until===8));
 Object.assign(u,{cd:0,rage:100});const rain=step(50);assert.equal(rain.filter(e=>e.kind==='rain-arrow').length,8);
 assert.equal(rain.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action==='ult').length,8);
}
{
 const {u,p,e,foes,step}=fixture('warden',[1,5,5]);
 foes[1].hp=100;foes[1].facingX=1;foes[1].facingY=0;const open=step(13);
 assert.deepEqual(open.filter(e=>e.kind==='stealth').map(e=>e.v),[p.key]);assert.equal(p.stealthCharges,3);assert.ok(!e.stealthCharges&&!u.stealthCharges);
 assert.equal(open.find(e=>e.kind==='teleport').v,foes[1].key);
 assert.ok(open.some(e=>e.kind==='haste'&&e.skill==='warden.skill'));
 assert.ok(P.insideArena(u.x,u.y));assert.ok(u.x<foes[1].x);assert.ok(Math.hypot(u.x-p.x,u.y-p.y)>=.55);
 Object.assign(u,{cd:0,rage:100});const ult=step(30);
 assert.equal(ult.filter(e=>e.kind==='teleport').length,2);assert.equal(foes[1].hp,0);
 assert.equal(ult.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action==='ult').length,2);
}
{
 const {u,foes,step}=fixture('warden',[1,1,5]);
 const q=foes[0];Object.assign(q,{x:1.74,y:P.arena.y0,facingX:0,facingY:1,hp:100});
 const at={x:u.x,y:u.y};Object.assign(u,{cd:0,rage:100});const arc=step(16);
 assert.equal(arc.filter(e=>e.kind==='teleport').length,0);
 assert.equal(q.hp,100,'no execution if there is no safe space behind the edge target');
 assert.deepEqual([u.x,u.y],[at.x,at.y]);
}
console.log('Hunter and Assassin combat fixtures passed.');
