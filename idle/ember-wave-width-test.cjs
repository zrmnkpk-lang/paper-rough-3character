'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js'),W=B.rules.emberWaveWidth;
const row0=P.cells.find(c=>c.row===2),row1=P.cells.find(c=>c.row===3);
a.ok(Math.abs(W-3*Math.abs(row1.x-row0.x))<1e-9);a.equal(B.rules.emberWaveRows,3);
a.match(C.brief(B,'ember','ult',0),/宽3格/);
for(const side of [-1,1])for(const edge of [false,true]){
 const r=P.startSquad('ember',['ember','cleric','paladin']);r.enemySeed=23;
 const b=P.battle(r),u=b.units.find(v=>v.ally&&v.id==='ember'),foes=b.units.filter(v=>!v.ally);
 for(const q of b.units)Object.assign(q,{max:1e6,hp:1e6,cd:200,skill:200,rage:0,reach:20,shield:0});
 Object.assign(u,{x:3*.87,y:5,cd:0,rage:100,skill:200});
 const targetY=edge?-1.24:1.3;
 Object.assign(foes[0],{x:u.x,y:targetY});Object.assign(foes[1],{x:u.x+side*W/2,y:targetY});Object.assign(foes[2],{x:u.x+side*(W/2+.001),y:targetY});
 const list=[];for(let j=0;j<100;j++){b.step();list.push(...b.events);u.cd=200;u.skill=200;}
 const wave=list.find(e=>e.kind==='firewave');a.ok(wave);a.equal(wave.width,W);a.ok(wave.dst.y<targetY&&wave.src.y>targetY);
 const hits=list.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action==='ult'&&!e.dot);
 a.deepEqual([...new Set(hits.map(e=>e.v))].sort(),[foes[0].key,foes[1].key].sort());a.equal(hits.length,2);
}
console.log('Western flame wave: true 3-row width, inclusive edge and outside miss on both sides, last edge tile hit once.');
