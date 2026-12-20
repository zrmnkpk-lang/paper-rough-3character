'use strict';
const a=require('node:assert/strict'),P=require('./engine.js');
const close=(x,y)=>a.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
function scene({lead='ember',levels=[1,1,1],size=3,seed=23}={}){
 const party=[...new Set([lead,'witchdoctor','ember','alchemist'])].slice(0,3);
 const r=P.startSquad(lead,party);r.enemySeed=seed;
 if(size>3){r.phase='recruit';r.offer=['cleric'];P.join(r,'cleric');}
 r.party.find(q=>q.id==='witchdoctor').skills=levels.slice();
 const b=P.battle(r),w=b.units.find(q=>q.id==='witchdoctor'),e=b.units.find(q=>q.id==='ember'),allies=b.units.filter(q=>q.ally),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{hp:1e4,max:1e4,reach:20,cd:200,skill:200,rage:0,x:1.5,y:2.9,power:100});
 w.y=4.3;
 foes.forEach((q,i)=>Object.assign(q,{y:4.1-i*.5}));
 const run=d=>{const log=[];for(let i=0;i<Math.round(d/.05);i++){b.step();log.push(...b.events)}return log};
 const cast=(u,kind)=>{Object.assign(u,{cd:0,skill:kind==='skill'?0:200,rage:kind==='ult'?100:0});const events=run(.05);u.cd=200;return events;};
 return {b,w,e,foes,allies,run,cast};
}
for(const lead of ['ember','witchdoctor','blossom']){
 const {w,foes,run,cast}=scene({lead});
 const q=foes[0],factor=lead==='witchdoctor'?1.35:1,duration=lead==='blossom'?7.5:6;
 const p1=cast(w,'basic').find(v=>v.kind==='witchPoison');
 run(.5);
 const p2=cast(w,'basic').find(v=>v.kind==='witchPoison');
 a.equal(p1.stacks,1);a.equal(p2.stacks,2);close(p1.until-p1.at,duration);close(p2.until-p2.at,duration);
 close(q.max-q.hp,200);run(duration-.50);
 a.equal(q.witchPoisonStacks,1);
 run(.60);a.equal(q.witchPoisonStacks,0);close(q.max-q.hp,200+2*duration*(125/6)*factor);
}
for(const lead of ['ember','witchdoctor']){
 const {e,w,foes,run,cast}=scene({lead}),q=foes[0];e.y=4.25;e.skills[0]=1;cast(e,'basic');run(2.05);
 const factor=lead==='witchdoctor'?1.35:1;
 close(q.max-q.hp,100+125*factor);
 // Basic hit gains no DoT bonus and ultimate direct likewise.
 const before=q.hp;
 cast(w,'ult');run(.7);
 close(before-q.hp,150);
}
{
 const {w,allies,foes,run,cast}=scene();
 const target=allies.find(q=>q!==w),other=allies.find(q=>q!==w&&q!==target);
 target.hp=4000;other.hp=100;other.summon='tower'; // cannot be selected for healing
 target.x=1.9;target.y=4.2;for(const q of foes)q.x=1.9;w.x=.1;
 cast(w,'skill');close(w.skill,10);
 const heal=run(.5).find(evt=>evt.kind==='witchHeal');a.equal(heal.v,target.key);close(heal.until-heal.at,6);
 const proc=cast(foes[0],'basic').find(evt=>evt.kind==='witchPoison');
 a.equal(proc.v,foes[0].key);a.equal(proc.retaliate,true);a.equal(proc.stacks,1);
 a.equal(cast(foes[0],'basic').some(evt=>evt.kind==='witchPoison'),false);
 const separate=cast(foes[1],'basic').find(evt=>evt.kind==='witchPoison');a.equal(separate.v,foes[1].key);
 run(3);
 a.equal(cast(foes[0],'basic').find(evt=>evt.kind==='witchPoison').stacks,2);
 run(3);a.equal(target.witchRegen,null);
 a.equal(cast(foes[0],'basic').some(evt=>evt.kind==='witchPoison'),false);
 close(w.stats.healing,270);
}
for(const rank of [1,5]){
 const {b,w,foes,run,cast}=scene({lead:'witchdoctor',levels:[5,1,rank]});
 const q=foes[0],first=cast(w,'basic').find(e=>e.kind==='witchPoison');
 close(first.until-first.at,8);
 run(1.10);cast(w,'basic'); // 1 tick paid on first layer, 0 on second
 // Ensure unrelated effects are not cleared by the ultimate.
 const alchemy={left:40,until:40};
 q.alchemyEffects={toxin:alchemy};const foreign={source:{},until:40,remaining:10,amount:123};
 q.witchPoisons.push(foreign);
 const prev=q.hp;cast(w,'ult');
 const list=run(.7),bursts=list.filter(e=>e.kind==='witchBurst');
 a.equal(new Set(bursts.map(ev=>ev.v)).size,3);
 close(prev-q.hp,(rank===5?300:150)+15*(200/6)*1.35);
 a.ok(q.witchPoisons.includes(foreign));a.equal(q.alchemyEffects.toxin,alchemy);
 a.equal(q.witchPoisons.filter(layer=>layer.source===w).length,rank===5?3:0);
 run(1);
 close(prev-q.hp,(rank===5?300+3*24*1.35:150)+15*(200/6)*1.35);
}
{
 const choices=[];
 for(const seed of [4,9,12,17,23,31,99]){
  const {w,foes,run,cast}=scene({size:4,seed});
  a.equal(foes.length,4);cast(w,'ult');
  const picked=run(.7).filter(e=>e.kind==='witchBurst').map(e=>e.v);
  a.equal(new Set(picked).size,3);choices.push(picked.slice().sort().join(','));
 }
 a.ok(new Set(choices).size>1);
}
console.log('Witchdoctor: independent poison, 6/8s and fractional ticks, DoT-only team buff, heal/retaliation timers and mech exclusion, three-target own-poison-only settlement and new capstone stacks.');
