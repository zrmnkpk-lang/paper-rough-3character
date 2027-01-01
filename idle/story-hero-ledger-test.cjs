'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js'),B=P.heroBudget;
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
for(let rank=0;rank<=5;rank++){
 const g=[1,1.25,1.5,1.75,2,2.5][rank],cap=rank===5;
 same(B.emberOrbDamage(rank),3*g*2/3);same(B.emberWaveDamage(rank),8*g*2/3);
 same(B.hunterRainDamage(rank)*8*(cap?1.1:1),8*g);
 same(B.hunterPierceDamage(rank)+(cap?2*.45:0),3*g*2/3);
 same(B.iceTick('ult',rank)*(cap?7:5),8*g*(cap?1.56:1.40)*2/3);
 same(B.witchdoctor.basicPoisonTick(rank)*(cap?8:6),g*(cap?1.4:1.3));
 same(B.witchdoctor.rejuvenationHeal[rank]*6/.9/1.48+3*g,3.75*g);
 same(B.witchdoctor.burstDamage[rank]+(cap?3*.24*8:0),8*g*2/3);
 same(B.alchemy.bombDamage[rank]*1.75,8*(cap?2:g)*2/3);
 const w=B.windUltParts(rank);
 same(4*w.tick/1.1+w.burst+(cap?50:30)*B.wind.vortexRagePoint+B.wind.vortexPullBudget+(cap?(w.extra+3*.45)*B.wind.vortexExhaustExpected:0),8*g*2/3);
 same(B.bard.passiveHealNote(rank)/.9,3*g*(cap?.75:1));
 same(B.bard.rageNote[rank]*.075,3*g*(cap?.75:1));
 same(B.bard.attackNote[rank]*3,1.5*g*(cap?.75:1));
 const n=B.bard.chordDuration[rank]/B.bard.chordTick,c=B.chordNote(rank);
 same(c.attack*3,.5*c.heal/.9);same(c.heal/.9,c.rage*.075);
 same(n*(c.heal/.9)/.75+8*g*.25,8*g*(1+.08*B.bard.chordDuration[rank]));
 for(const id of ['warden','hunter','ember','gunslinger','frostmage','stormcaller','witchdoctor','alchemist','bard'])
  for(let i=0;i<3;i++){const text=B.describe(id,i,rank).mechanic;assert.ok(text.length&&!/NaN|undefined/.test(text));}
 assert.match(B.describe('gunslinger','ult',rank).mechanic,new RegExp(800*g+'%'));
}
console.log('Nine hero families: authored six-tier nominal budgets, mixed and conditional allocations, and Chinese panel descriptions pass.');
