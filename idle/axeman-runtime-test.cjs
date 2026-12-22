'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),K=P.heroBudget.axeman;
const near=(x,y,msg='')=>a.ok(Math.abs(x-y)<1e-6,msg+' '+x+' != '+y);
function scene({lead='cleric',levels=[1,1,1]}={}){
 const r=P.startSquad(lead,['axeman','cleric','ember']);r.enemySeed=23;
 r.party.find(q=>q.id==='axeman').skills=levels.slice();
 const b=P.battle(r),u=b.units.find(q=>q.id==='axeman'),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,reach:20,cd:200,skill:200,rage:0});
 Object.assign(u,{x:2.6,y:4.45,reach:1.2});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6,y:3.5-i*.8}));
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log};
 const cast=kind=>{u.cd=0;u.rage=kind==='ult'?100:0;u.skill=kind==='skill'?0:200;const e=run(.05);if(!u.axeSpin)u.cd=200;return e;};
 return {r,b,u,foes,run,cast};
}
for(const [lv,fraction,atk,leech,shield] of [[1,1,1.30,0,0],[1,.5,1.15,.15,14],[1,.01,1.003,.297,0],[5,.5,1.45,.225,0],[4,.5,1.225,.225,100]]){
 const {u,foes,cast}=scene({levels:[lv,1,1]}),q=foes[0],old=u.max*fraction;
 u.hp=old;q.shield=shield;
 const events=cast('basic'),dealt=Math.max(0,u.power*atk-shield);
 near(q.max-q.hp,dealt,'ordinary hit power after shield');
 near(u.hp-old,dealt*leech,'linear actual HP lifesteal; shield ignored');
 a.equal(events.filter(e=>e.kind==='axeLifesteal').length,dealt*leech>0?1:0);
}
for(const lead of ['cleric','axeman']){
 const {u,foes,run,cast}=scene({lead});u.hp=u.max*.5;
 const pre=u.hp,q=foes[0],events=cast('skill');near(u.skill,8);
 a.ok(!events.some(e=>e.kind==='hit'));
 const impact=run(.55),mark=impact.findIndex(e=>e.kind==='mark'),hit=impact.findIndex(e=>e.kind==='hit');
 a.ok(mark>=0&&hit>mark,'vulnerability applies before the actual hit');
 near(impact[mark].until-impact[mark].at,8);
 const damage=u.power*((3.75-8*.2)/1.2)*1.15*1.2*(lead==='axeman'?1.3:1);
 near(q.max-q.hp,damage,'current cleave benefits from its own new vulnerability');
 near(u.hp-pre,damage*.15,'small skill life steal');a.equal(foes[1].hp,foes[1].max);
}
{ // Spins close the gap and damage uses the location on each half-second beat.
 const {b,u,foes,run,cast}=scene();u.hp=u.max*.5;const pre=u.hp,y=u.y;
 Object.assign(foes[0],{x:u.x,y:y-2.25});
 Object.assign(foes[1],{x:4.33,y:y-3.5});Object.assign(foes[2],{x:.88,y:y-3.9});
 const start=cast('ult').find(e=>e.kind==='axeSpin');a.ok(start);near(start.radius,1.8);
 run(.25);a.ok(u.y<y&&u.axeSpin,'moves during the spin, before first damage');
 const list=run(1.95),ticks=list.filter(e=>e.kind==='axeSpinTick');
 a.deepEqual(ticks.map(e=>e.step),[1,2,3,4]);
 ticks.forEach((e,i)=>near(e.at-start.at,(i+1)*.5));
 a.ok(ticks[0].src.y<y);a.ok(list.some(e=>e.kind==='hit'&&e.v===foes[0].key&&e.cast===start.cast));
 a.ok(u.hp>pre);a.ok(!u.axeSpin);a.ok(!list.some(e=>e.kind==='basic'&&e.u===u.key&&e.at<start.at+2-1e-7));
 near(list.find(e=>e.kind==='axeSpinEnd').at-start.at,2);
}
{
 const {u,foes,run,cast}=scene({levels:[5,1,5]});u.timed.moveSlow=[{strength:1,until:200}];const x=u.x,y=u.y;
 Object.assign(foes[0],{x,y:y-1,hp:10});
 Object.assign(foes[1],{x:x+1.7,y});
 Object.assign(foes[2],{x:x-1.72,y:y-.58}); // radial gap > 1.8; same approximate board Y
 const start=cast('ult').find(e=>e.kind==='axeSpin'),events=run(2.15);
 const ticks=events.filter(e=>e.kind==='axeSpinTick'),hits=events.filter(e=>e.kind==='hit'&&e.v===foes[1].key);
 a.deepEqual(ticks.map(e=>e.bonus),[0,.2,.2,.2]);a.equal(hits.length,4);
 a.equal(hits[0].amount,Math.round(u.power*(4/3)*2*1.45*1.16));
 a.ok(hits.slice(1).every(e=>e.amount===Math.round(u.power*(4/3)*2*1.45*1.16*1.2)));
 a.ok(!events.some(e=>e.kind==='hit'&&e.v===foes[2].key));
 near(u.x,x);near(u.y,y);near(events.find(e=>e.kind==='axeSpinEnd').at-start.at,2);
}
{
 const {b,u,run,cast}=scene();cast('ult');run(.65);u.stun=b.time+1;
 const events=run(1.6);a.ok(events.some(e=>e.kind==='axeSpinEnd'));a.ok(!events.some(e=>e.kind==='axeSpinTick'));
}
console.log('Axeman: HP curves, all three life steal paths, cleave mark before damage, moving 1.8-radius 4 ticks, delayed kill bonuses with no time extension, movement slow/stun behavior.');
