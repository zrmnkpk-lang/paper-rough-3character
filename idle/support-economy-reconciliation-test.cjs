'use strict';
// Independent authored benchmark: coins here are A, not live damage or percentages.
const assert=require('node:assert/strict'),P=require('./engine'),B=P.heroBudget,S=B.supportAudit;
const english=require('./en-hero-copy.js');
const pct=x=>Number((100*x).toFixed(2))+'%';
const eq=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
for(let l=0;l<=5;l++){
 const g=[1,1.25,1.5,1.75,2,2.5][l],u=8*g;
 eq((S.paladinWard(l)+S.paladinPulse(l)*4/.9/1.64)/(2/3)+(l===5?2.4:0),u);
 eq((S.paladinGuard(l)+(l===5?S.paladinExtraGuard:0)),3*g);
 eq(S.druidWard(l)+(l===5?.45/.9:0),2.5*g);
 eq(S.druidHeal(l)/.9+5*(S.druidThorn(l)+(l===5?S.druidExtraThorn:0)),3*g*15/8);
 eq(S.watchProcWard(l)*.2*2+.3,g);
 eq(S.watchActiveWard(l)+.14*10,3*g*15/8);
 eq(S.watchQuake(l)+2.5*.14+2.5*.45,u*2/3);
 eq(S.clericPulse(l)*10/(2/3)/1.8,u);
 eq(B.mech.towerPower[l]*B.mech.towerReferenceShots[l],u);
 eq(B.swordsman.flurryDamage[l]*7,7*1.15*g);
 eq(B.swordsman.counterDuration[l],[5,6,7,8,9,9][l]);eq(B.swordsman.counterChance[l],l===5?.8:.6);eq(B.swordsman.counterCooldown,12);
 eq(B.swordsman.heal[l]/.9/(l===5?4:5),g);
 const a=B.axeman,v=a.cleaveVulnerable[l];
 eq(a.cleaveDamage[l]*(1+v)+v*8,3*g);
 eq(a.spinDamage[l]*4,8*(l===5?2:g)*2/3*1.16);
 eq(B.captain.shipDamage[l]+B.captain.shipStun[l]*.45+B.captain.shipRumAllowance*g,u*.75);
 const [duration,raw]=B.druidVines(l);
 if(l===5)eq(raw*1.6*5,B.druidVines(4)[1]*1.6*3);
 else eq(raw*1.6/(1+.05*duration)+duration*.375,u*2/3);
 for(const [id,num] of [['paladin',S.paladinWard(l)*1.5],['cleric',S.clericPulse(l)],['druid',raw*1.6],['nightwatch',S.watchQuake(l)],['tinkerer',B.mech.towerPower[l]],['captain',B.captain.shipDamage[l]],['axeman',B.axeman.spinDamage[l]],['swordsman',B.swordsman.flurryDamage[l]]]){
  const needle=pct(num);assert(B.describe(id,2,l).mechanic.includes(needle)&&english[id].skills[2].describe(l,B).includes(needle),id+'/'+l+'/'+needle);
 }
 if(l===0)eq(B.blossomSleep(l)*5*.45,u);
 assert(B.blossomSleep(l)<=6);
 for(const id of ['paladin','druid','nightwatch','cleric','swordsman','tinkerer','blossom','axeman','captain']){
  for(const slot of ['basic','skill','ult'])assert(!/NaN|Infinity|undefined/.test(B.describe(id,slot,l).mechanic));
 }
}
// Actually cast Holy Protection after independently changing the group size.
// Summons/party losses alter how many beneficiaries receive it, never the size of their individual shield.
for(const n of [1,2,3])for(const l of [0,1,2,3,4,5]){
 const r=P.startSquad('blossom',['blossom','paladin','cleric']);r.enemySeed=72;
 const b=P.battle(r),front=b.units.find(q=>q.id==='paladin');
 const team=[front,...b.units.filter(q=>q.ally&&q!==front)];for(const q of b.units)Object.assign(q,{cd:150,skill:150,nextGuard:150,rage:0});
 for(const q of team.slice(n))q.hp=0;
 front.skills=[0,0,l];front.rage=100;front.cd=0;b.step();
 const wards=b.events.filter(e=>e.kind==='shield'&&e.shieldSource==='paladin-ult');
 assert.equal(wards.length,n);wards.forEach(e=>eq(e.shieldDelta,front.power*(u=>u*(2/3)*(2/3)*1.5)(8*[1,1.25,1.5,1.75,2,2.5][l]-(l===5?2.4:0))));
}
console.log('Nine hero ledgers × six ranks; independent budget + UI sanity and 18 real fixed-recipient Holy Protection casts OK.');
