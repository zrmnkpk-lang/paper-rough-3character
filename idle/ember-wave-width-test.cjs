'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js'),R=B.rules.emberWaveRadius;
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6, x+' != '+y);
a.equal(R,2.5);a.match(C.brief(B,'ember','ult',0),/龙身中心半径2.5单位/);
function setup(){
 const r=P.startSquad('ember',['ember','cleric','paladin']);r.enemySeed=23;
 const b=P.battle(r),u=b.units.find(v=>v.ally&&v.id==='ember'),foes=b.units.filter(v=>!v.ally);
 for(const q of b.units)Object.assign(q,{max:1e6,hp:1e6,stun:200,cd:200,skill:200,rage:0,reach:20,shield:0});
 Object.assign(u,{x:2.61,y:5,stun:0,cd:0,rage:100});return {b,u,foes,events:[]};
}
function step(s){s.b.step(.05);s.events.push(...s.b.events);s.u.cd=s.u.skill=200}
function result(s){while(s.b.time<3.9)step(s);const wave=s.events.find(e=>e.kind==='firewave'),hits=s.events.filter(e=>e.kind==='hit'&&e.u===s.u.key&&e.action==='ult'&&!e.dot);a.ok(wave);a.equal(wave.radius,R);a.equal(wave.width,2*R);return {hits,wave}}
for(const side of [-1,1])for(const y of [1.3,-1.24]){
 const s=setup(),{u,foes}=s;
 for(const [i,dx] of [0,R,R+.001].entries())Object.assign(foes[i],{x:u.x+side*dx,y});
 const {wave,hits}=result(s);a.deepEqual(hits.map(e=>e.v).sort(),foes.slice(0,2).map(q=>q.key).sort());
 // Centerline sees the leading edge of the disk; its tangent is touched only by the torso center.
 for(const [i,dist] of [[0,R],[1,0]]){const h=hits.find(e=>e.v===foes[i].key);near(h.visualAt??h.at,wave.at+(wave.src.y-y-dist)/B.rules.emberWaveSpeed)}
}
{
 const s=setup(),{u,foes}=s;
 // Circular rear cap: old infinite rectangle would hit neither; square cap would also hit #2.
 [[0,2],[2,2],[1.5,2]].forEach(([dx,dy],i)=>Object.assign(foes[i],{x:u.x+dx,y:u.y+dy}));
 const {hits,wave}=result(s);a.deepEqual(hits.map(e=>e.v).sort(),[foes[0].key,foes[2].key].sort());hits.forEach(e=>near(e.visualAt??e.at,wave.at));
}
{
 const s=setup(),{u,foes}=s;
 for(const q of foes)Object.assign(q,{x:u.x+R+6,y:2.8});
 while(!s.events.some(e=>e.kind==='firewave')&&s.b.time<2)step(s);
 const wave=s.events.find(e=>e.kind==='firewave');
 while(s.b.time<wave.at+.15)step(s);
 // Cross both sides within one simulation step; endpoints are outside.
 foes[0].x=u.x-R-6;step(s);foes[0].x=u.x+R+6;step(s);
 const {hits}=result(s);a.deepEqual(hits.map(e=>e.v),[foes[0].key]);
}
console.log('Ember: torso-centered 2.5 swept disk, contact timestamp, inclusive tangencies, round spawn cap, crossing targets, far map edge, one hit per enemy.');
