'use strict';
const a=require('node:assert/strict'),P=require('./engine.js');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
function scene({lead='bard',partner='cleric',levels=[1,1,1]}={}){
 const roster=[...new Set([lead,'bard',partner,'paladin','ember'])].slice(0,3),r=P.startSquad(lead,roster);
 r.enemySeed=23;
 r.party.find(q=>q.id==='bard').skills=levels;
 const b=P.battle(r),u=b.units.find(q=>q.id==='bard'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e4,max:1e4,reach:20,cd:150,skill:150,rage:0,x:2,y:3,power:100});
 for(const q of friends)q.nextGuard=200;
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log;};
 const cast=(w,kind='basic')=>{Object.assign(w,{cd:0,skill:kind==='skill'?0:200,rage:kind==='ult'?100:0});const e=run(.05);w.cd=200;return e;};
 return {b,u,friends,foes,run,cast};
}
for(const [level,lead] of [[1,'bard'],[5,'bard'],[1,'cleric']]){
 const {u,friends:[x,y],run,cast}=scene({levels:[level,1,1],lead});
 Object.assign(u,{power:120,hp:5000});Object.assign(x,{power:150,hp:7000});Object.assign(y,{power:90,hp:4000});
 const played=[];
 for(let i=1;i<=12;i++){
  Object.assign(x,{rage:99});Object.assign(y,{rage:89});const notes=cast(u).filter(e=>e.kind==='bardNote');
  // Natural gain may take x to the cap only after multiple holds; assign before each attack.
  if(i%3!==0){a.equal(notes.length,0);continue;}
  a.equal(notes.length,level===5?2:1);a.equal(new Set(notes.map(e=>e.v)).size,notes.length);
  const tone=notes[0].tone;played.push(tone);a.ok(notes.every(e=>e.tone===tone));
  if(tone==='attack') {
   a.deepEqual(notes.map(e=>e.v),level===5?[x.key,u.key]:[x.key]);
   for(const e of notes)near(e.duration,lead==='bard'?7.5:6);
   near(x.power,150*(level===5?1.9375:1.625));
  }
  if(tone==='heal'){
   a.deepEqual(notes.map(e=>e.v),level===5?[y.key,u.key]:[y.key]);
   near(y.hp,4000+u.power*(level===5?5.0625:3.375));
  }
  if(tone==='rage'){
   a.deepEqual(notes.map(e=>e.v),level===5?[x.key,y.key]:[x.key]);near(x.rage,100);
  }
 }
 a.deepEqual(played,['attack','heal','rage','attack']);run(8);near(x.power,150);
}
for(const lead of ['bard','cleric']){
 const {u,friends:[x,y],foes,run,cast}=scene({lead,levels:[1,1,1]});
 Object.assign(u,{power:200,reach:.1,y:5});
 Object.assign(x,{power:130});Object.assign(y,{power:100});
 cast(u,'skill');near(u.skill,16);
 const cues=run(.6).filter(e=>e.kind==='bardMarch');
 a.deepEqual(cues.map(e=>e.v),[u.key,x.key]);
 for(const e of cues)near(e.until-e.at,lead==='bard'?10:8);
 near(u.timed.haste[0].strength,.703125);near(x.timed.haste[0].strength,.703125);
 a.equal(y.haste,undefined);
}
for(const lead of ['bard','paladin']){
 const {u,friends,run,cast}=scene({lead,partner:'paladin'});
 const knight=friends.find(q=>q.id==='paladin');knight.skills=[1,1,5];
 const e=cast(knight,'ult'),ward=e.find(e=>e.kind==='shield'&&e.v===u.key),immune=e.find(e=>e.kind==='ward'&&e.v===u.key);
 near(ward.until-ward.at,lead==='bard'?10:8);near(immune.until-immune.at,lead==='bard'?2.5:2);
}
{
 const {u,friends:[cleric],run,cast}=scene({lead:'bard',partner:'cleric'});
 u.hp=5000;const e=cast(cleric,'ult').find(e=>e.kind==='regen'&&e.v===u.key);near(e.until-e.at,12.5);
 const heals=run(12.55).filter(e=>e.kind==='heal'&&e.u===cleric.key&&e.v===u.key);
 a.equal(heals.length,13);near(heals.at(-1).at,e.until);

}
// Exact old-live increments, not total power or rounded strings. Exercise all six slots,
// from the unenhanced level to the two-recipient passive capstone.
const releasedAttack=[1,1.25,1.5,1.75,2,1.875],
 releasedHaste=[1.125,1.40625,1.6875,1.96875,2.25,2.8125];
for(let rank=0;rank<=5;rank++){
 const {u,friends:[q],run,cast}=scene({lead:'cleric',levels:[rank,rank,rank]});
 q.power=140;u.hits=2;
 const note=cast(u).find(e=>e.kind==='bardNote'&&e.v===q.key);
 near(note.strength,releasedAttack[rank]/2);near(q.power,140*(1+releasedAttack[rank]/2));
 cast(u,'skill');run(.6);near(q.timed.haste[0].strength,releasedHaste[rank]/2);
}
const B=P.heroBudget,copy=require('./skill-player-copy.js'),I=require('./i18n.js');
for(const lang of ['zh','en']){
 I.setLang(lang);
 for(let rank=0;rank<=5;rank++){
  const prior=[releasedAttack[rank],releasedHaste[rank],[.455,.56875,.57,.5775,103/175,.6166666666666667][rank]];
  for(let i=0;i<3;i++){
   const pct=String(+(prior[i]*50).toFixed(2))+'%';
   a.ok(copy.brief(B,'bard',i,rank).includes(pct),lang+' skill '+i+' rank '+rank+' must show '+pct);
  }
 }
}
console.log('Bard: three-note cycle, ranked unique recipients, self eligibility, real attack power, range-independent two-target haste, +25% timed statuses.');
