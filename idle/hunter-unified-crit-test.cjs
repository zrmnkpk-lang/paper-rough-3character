'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview'),B=P.heroBudget;
assert.deepEqual([0,1,2,3,4,5].map(B.duo.critChance),[.5,.625,.75,.875,1,1]);
assert.equal(B.duo.critMultiplier,2);
function sample(seed,slot,passive=0,rank=0){
 const r=V.create(P,'hunter',slot,0);r.enemySeed=seed;r.party.find(p=>p.id==='hunter').skills=[passive,rank,rank];
 const b=P.battle(r,{skipCaptainOpening:true}),u=V.arrange(b,'hunter',slot),foes=b.units.filter(q=>!q.ally);
 foes.forEach((q,j)=>Object.assign(q,{x:2.61,y:3.1-j*.7,hp:100000,max:100000,shield:0,wards:[],stun:200}));
 Object.assign(u,{x:2.61,y:4.25,cd:0,skill:slot==='skill'?0:200,rage:slot==='ult'?100:0});
 const events=[];for(let n=0;n<60;n++){b.step(.05);events.push(...b.events);if(n===1){u.cd=200;u.skill=200;}}
 const hits=events.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action===(slot==='main'?'basic':slot));
 assert(hits.length);const base=slot==='main'?1:slot==='skill'?B.hunterPierceDamage(rank):B.hunterRainDamage(rank);
 for(const h of hits){const expected=u.power*base*(h.critical?2:1);assert(Math.abs(h.amount-expected)<1e-6);if(h.critical)assert(events.some(x=>x.kind==='crit'&&x.u===u.key&&x.v===h.v&&x.at===h.at));}
 return hits;
}
for(const slot of ['main','skill','ult']){
 const hits=[];for(let seed=1;seed<=120;seed++)hits.push(...sample(seed,slot));
 const rate=hits.filter(h=>h.critical).length/hits.length;assert(rate>.35&&rate<.65,slot+' '+rate);
 for(const r of [4,5])assert(sample(82,slot,r,0).every(h=>h.critical));
 console.log(slot,hits.length,'critical rate',rate);
}
const I=require('./i18n'),C=require('./skill-player-copy');I.setLang('zh');assert(C.brief(B,'hunter',0,0).includes('共用50%暴击率，暴击造成200%伤害'));
const changes=C.changes(B,'hunter',0,B.nextUpgrade('hunter',0,0));assert.equal(changes.length,1);assert(changes[0].includes('50% → 62.5%'));
console.log('Shared critical stat, capped chance, per-hit multiplier and copy verified.');
