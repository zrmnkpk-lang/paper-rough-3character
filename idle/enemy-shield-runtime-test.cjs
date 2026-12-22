'use strict';
const P=require('./engine'),assert=require('node:assert/strict');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
function fight(id='stormcaller'){
 const r=P.startSquad(id,[id,'swordsman','paladin']);r.enemySeed=1;
 while(!P.battle(r,{preview:true}).units.some(u=>u.id==='lantern-guard'))r.enemySeed++;
 const b=P.battle(r),u=b.units.find(q=>q.id===id),v=b.units.find(q=>q.id==='lantern-guard');
 for(const q of b.units)Object.assign(q,{hp:3000,max:3000,skill:200,cd:200,rage:0,reach:20});
 for(const q of b.units.filter(q=>!q.ally&&q!==v))Object.assign(q,{x:4.4,y:-4});
 Object.assign(v,{x:2.6,y:.5,power:30});
 Object.assign(u,{x:2.6,y:4.2});
 const ward=()=>{
  v.cd=0;v.skill=0;v.rage=0;b.step();v.cd=v.skill=200;
  const e=b.events.find(q=>q.kind==='shield'&&q.v===v.key);assert(e);return e.shieldDelta;
 };
 const attack=power=>{
  u.power=power;u.cd=0;u.rage=0;b.step();u.cd=200;
  const e=b.events.find(q=>q.kind==='hit'&&q.u===u.key&&q.v===v.key);assert(e);return e;
 };
 return {b,u,v,ward,attack};
}
for(const factor of [.5,1,1.5]){
 const {v,ward,attack}=fight(),s=ward(),hp=v.hp;
 const e=attack(s*factor);
 eq(v.shield,Math.max(0,s*(1-factor)));
 eq(hp-v.hp,Math.max(0,s*(factor-1)));
 eq(e.shieldDelta,-Math.min(s,s*factor));eq(e.delta,-(hp-v.hp));
}
{
 // Actual enemy shield can stack; only the amount left after damage is retained.
 const {v,ward,attack}=fight(),first=ward(),second=ward(),hp=v.hp;
 attack(first+second*.5);eq(v.hp,hp);eq(v.shield,second*.5);
}
{
 // Combine the actual timed enemy guard shield with timed wards in the same
 // target fixture. Damage debits the first to expire; only its remnant expires.
 const {b,v,ward,attack}=fight(),s=ward(),hp=v.hp;
 v.wards.push({key:'early',left:75,until:b.time+.25},{key:'late',left:40,until:b.time+.6});v.shield+=115;
 attack(50);eq(v.wards.find(w=>w.key==='early').left,25);eq(v.shield,s+65);eq(v.hp,hp);
 while(b.time<.3-1e-7)b.step();eq(v.shield,s+40);
 while(b.time<.7)b.step();eq(v.shield,s);eq(v.hp,hp);
 while(b.time<8.1)b.step();eq(v.shield,0);eq(v.hp,hp);
}
console.log('Enemy shield: below/equal/overflow, real guard stacking, and mixed expiry order passed.');
