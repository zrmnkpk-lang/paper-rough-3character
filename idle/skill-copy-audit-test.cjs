'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),B=P.heroBudget,I=require('./i18n'),C=require('./skill-player-copy'),L=require('./skill-library-data');
let count=0,upgradeCount=0;
for(const language of ['zh','en']){
 I.setLang(language);
 for(const id of P.ids){
  const leader=C.leader(id,P.heroes[id].leader,B);
  assert(leader.includes('\n') && (language==='en'?leader.includes('only active when'):leader.includes('仅当')));
  for(let level=0;level<=B.skillCap;level++)for(let i=0;i<3;i++){
   const nums=B.skillNumbers(id,i,level),copy=C.brief(B,id,i,level);
   assert(copy&&!/NaN|undefined|无独立冷却|即时结算|No cooldown|no fixed cooldown|no separate cooldown/i.test(copy),id+' '+level+' '+i);
   assert(i!==1||copy.includes(language==='en'?'Cooldown:':'冷却时间'));
   if(language==='en')assert(!/[\u4e00-\u9fa5]/.test(copy),'untranslated '+copy);
   for(const n of nums){assert(Number.isFinite(n.value),id+' '+n.label);assert(I.SKILL_COPY_EN.ruleLabels[n.label],n.label);}
   assert(i!==1||copy.includes(String(B.smallCooldown(id,level))),id+' missing cooldown');
   const next=B.nextUpgrade(id,i,level);if(next){const lines=C.changes(B,id,i,next);assert(lines.length);if(language==='en')assert(lines.every(x=>!/[\u4e00-\u9fa5]/.test(x)),lines.join('; '));upgradeCount++;}
   count++;
  }
 }
}
for(const id of Object.keys(P.enemies.cards))for(const row of L.forCharacter('enemy:'+id)){
 if(row.status==='live'&&row.slot!=='main')assert(/冷却|怒气/.test(row.mechanic),id+' '+row.slot);
}
const s=B.skillNumbers('nightwatch',0,0);
assert(s.some(x=>x.label==='受击护盾触发概率'&&x.value===.2));
assert(B.skillTiming('nightwatch','skill',0).includes('嘲讽6秒'));
assert(B.skillTiming('nightwatch','skill',0).includes('冷却 8 秒'));
console.log(count+' localized descriptions / '+upgradeCount+' upgrade changes / '+Object.keys(P.enemies.cards).length+' enemy cards verified');

I.setLang('zh');
const windCopy=C.brief(B,'stormcaller',2,1),parts=B.windUltParts(1),pct=x=>Number((x*100).toFixed(2))+'%';
assert(windCopy.includes('共'+pct(parts.tick*B.wind.vortexSeconds/B.wind.vortexTick)));
assert(windCopy.includes(pct(parts.burst)) && windCopy.includes('\n满级时') && windCopy.includes(B.wind.vortexStun+'秒'));
assert(C.leader('stormcaller',P.heroes.stormcaller.leader,B).includes('移动速度'));
assert(C.brief(B,'stormcaller',0,1).includes('每次造成伤害'));
console.log('Natural player prose and summed wind damage verified');
