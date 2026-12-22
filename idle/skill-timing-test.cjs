'use strict';
const P=require('./engine.js'),E=require('./en-hero-copy.js'),B=P.heroBudget,C=require('./skill-player-copy.js'),a=require('node:assert/strict');
for(const id of P.ids)for(let i=0;i<3;i++)for(let l=0;l<=5;l++){
 const cn=B.describe(id,i,l).mechanic,en=E[id].skills[i].describe(l,B),brief=C.brief(B,id,i,l);
 a.ok(cn.includes('时序：')&&brief.includes(i===1?'冷却':i===2?'100怒气':'被动触发'),id+'/'+i+'/'+l);
 a.ok(en.includes(i===1?'Base cooldown':i===2?'100 Rage':'Passive trigger'));
 a.ok(!/undefined|NaN/.test(cn+en+brief));
}
console.log('324 rank/slot pairs CN and EN: durations/cooldown or charge metadata present.');
