'use strict';
const a=require('node:assert/strict'),P=require('./engine.js');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
function scene(lv,{lead='bard',seed=23}={}){
 const roster=lead==='bard'?['bard','paladin','witchdoctor']:['swordsman','bard','paladin'];
 const r=P.startSquad(lead,roster);r.enemySeed=seed;
 r.party.find(q=>q.id==='bard').skills=[1,1,lv];
 const b=P.battle(r),u=b.units.find(q=>q.id==='bard'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e4,max:1e4,reach:0,cd:150,skill:150,rage:0,x:2,y:3,power:100});
 for(const q of b.units)q.nextGuard=200;u.y=5;u.power=50;
 Object.assign(friends[0],{power:200,hp:5000,rage:70});Object.assign(friends[1],{power:100,hp:7000,rage:50});u.hp=6200;
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log;};
 const action=(kind='ult')=>{u.cd=0;u.rage=kind==='ult'?100:0;u.skill=200;return run(.05);};
 return {b,u,friends,foes,run,action};
}
for(const [lv,duration] of [[0,2],[1,2],[2,2.5],[3,3],[4,3.5],[5,4.5]]){
 const {u,friends:[a1,a2],run,action}=scene(lv);
 const start=action().find(e=>e.kind==='bardChord');
 near(start.duration,duration);near(start.until-start.at,duration);a.equal(u.rage,0);
 const x=u.x,y=u.y;
 const beforeEnd=run(duration-.05);near(u.x,x);near(u.y,y);
 const runLog=[...beforeEnd,...run(.05)],notes=runLog.filter(e=>e.kind==='bardNote');
 const allTones=['attack','heal','rage'];
 a.equal(notes.length,duration*4);
 for(let i=0;i<duration*2;i++){
  const pair=notes.slice(i*2,i*2+2);
  a.equal(new Set(pair.map(e=>e.v)).size,2);a.ok(pair.every(e=>e.tone===allTones[i%3]));
  pair.forEach(e=>near(e.at-start.at,(i+1)*.5));
 }
 a.deepEqual(notes.slice(0,2).map(e=>e.v),[a1.key,a2.key]);
 a.ok(notes.slice(6,8).some(e=>e.v===u.key),'second attack beat reaches an unserved Bard');
 near(notes[0].strength,.5*8*[1,1.25,1.5,1.75,2,2.5][lv]*(.75+.08*duration)*.75/(duration*2)/3);near(notes[0].duration,7.5);
 near(notes[2].amount,Math.round(50*8*[1,1.25,1.5,1.75,2,2.5][lv]*(.75+.08*duration)*.75/(duration*2)*.9)); // spell rank and pulse count, independent of passive
 a.equal(runLog.filter(e=>e.kind==='bardChordEnd').length,1);a.ok(!u.bardChord);
 a.equal(u.hits,0);a.ok(!runLog.some(e=>e.kind==='basic'&&e.u===u.key));
 // When the cast ends at this precise step, movement can resume normally.
}
{
 const {u,friends:[hero,other],run,action}=scene(5);
 Object.assign(hero,{marked:90,burn:90,burnStacks:2,burns:[{until:90},{until:90}],haste:90,wounded:90});
 other.summon='tower';u.hits=5;
 const start=action().find(e=>e.kind==='bardChord');
 const first=run(.5),clears=first.filter(e=>e.kind==='cleanse');
 a.equal(clears.length,1);a.equal(clears[0].v,hero.key);
 a.ok(['marked','burn','wounded'].includes(clears[0].status));
 a.equal(['marked','burn','wounded'].filter(k=>hero[k]>0).length,2);
 near(hero.haste,90);
 a.ok(!first.some(e=>e.kind==='bardNote'&&e.v===other.key));
 u.stun=start.at+10;
 const end=run(3);
 a.ok(end.some(e=>e.kind==='bardChordEnd'&&e.interrupted));
 a.ok(!end.some(e=>e.kind==='bardNote'));
 a.equal(u.hits,5);
}
{
 const {u,friends:[a1,a2],run,action}=scene(1);
 a1.bardAttack=100;a1.timed.bardAttack=[{until:100,strength:.25}];
 a2.rage=100;a1.rage=100;action();
 const first=run(.55).filter(e=>e.kind==='bardNote');
 a.ok(first.every(e=>e.v!==a1.key));
 const rage=run(1).filter(e=>e.kind==='bardNote'&&e.tone==='rage');
 a.equal(rage.length,2);a.ok(rage.some(e=>e.amount===0));
 // After Chord, the passive advances from its own unchanged counter.
 run(.5);u.hits=2;u.reach=20;
 a.equal(action('basic').find(e=>e.kind==='bardNote').tone,'attack');
}
{
 const r=P.startSquad('swordsman',['swordsman','paladin','ember']);
 const b=P.battle(r),s=b.units.find(q=>q.id==='swordsman'),p=b.units.find(q=>q.id==='paladin'),e=b.units.find(q=>q.id==='ember'),target=b.units.find(q=>!q.ally);
 near(s.power,P.heroes.swordsman.power*1.2);near(p.power,P.heroes.paladin.power*1.2);near(e.power,P.heroes.ember.power);
 b.units.forEach(q=>{q.cd=200;q.skill=200;q.nextGuard=200;});
 Object.assign(s,{cd:0,y:target.y+.1,x:target.x});b.step();
 a.equal(b.events.find(ev=>ev.kind==='hit'&&ev.u===s.key).amount,Math.round(s.power*P.heroBudget.damageBonus('swordsman',s.skills[0],1,1,'basic')));
}
console.log('Chord: all five durations, exactly paired timed tones, distinct/coverage targets, one random negative cleansed per recipient, interruption, rage fallback, and passive independence; Swordsman melee-only captain bonus.');
