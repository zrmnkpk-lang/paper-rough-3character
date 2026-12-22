'use strict';
// All coefficients are in the caster's unmodified base-attack units. Slot 0
// in old saves is the unenhanced base ability.
const PaperHeroBudget=(()=>{
 const EFFECT_BUDGET=Object.freeze({attack:1,passivePerBasic:1,hpAttackRatio:30,activeSkill:3,ultimate:8,basicSeconds:2,mMulti:Object.freeze([0,1,1.5,2]),heal:.9,shield:1.5,shieldSeconds:8,dotPerSecond:.05,channelPerSecond:.08,stun: .45,markPerSecond:1,smallCooldown:8,ragePoint:.075});
 // Premium is applied once to the authored damage component, not to control or incidental animations.
 const dotPremium=seconds=>1+Math.max(0,seconds)*EFFECT_BUDGET.dotPerSecond;
 const channelPremium=seconds=>1+Math.max(0,seconds)*EFFECT_BUDGET.channelPerSecond;
 // Sustained healing follows the user-approved 8%/s schedule; healing delivered gradually carries the timing risk.
 const sustainedBenefitPremium=channelPremium;
 const factors=Object.freeze([1,1.25,1.5,1.75,2,2.5]);
 const skillCap=factors.length-1;
 const rankBudget=(amount)=>Object.freeze(factors.map((g,l)=>amount(g,l)));
 const fixedAreaUlt=EFFECT_BUDGET.ultimate*(2/3);
 const passiveScale=.8,passiveFlurryStun=.36*passiveScale,paladinDamageShare=.2*passiveScale;
 const authoredBase=Object.freeze({basic:.5*passiveScale,skill:2,ult:5});
 const effectiveBase={...authoredBase,basic:EFFECT_BUDGET.passivePerBasic,skill:EFFECT_BUDGET.activeSkill,ult:EFFECT_BUDGET.ultimate};
 const effectScale=kind=>kind==='basic'||kind==='passive'?1:(effectiveBase[kind]||1)/(authoredBase[kind]||1);
 const tiers=Object.freeze(Object.fromEntries(
  Object.entries(effectiveBase).map(([slot,base])=>[slot,Object.freeze(factors.map(x=>base*x))])
  ));
 const level=l=>Math.max(0,Math.min(skillCap,Math.floor(Number(l)||0)));
 const attackPassive=l=>EFFECT_BUDGET.passivePerBasic*factors[Math.min(4,level(l))];
 const clericBasicHeal=l=>attackPassive(l)*EFFECT_BUDGET.heal;
 const stealthSeconds=6,stealthRate=remaining=>Math.max(0,Math.min(stealthSeconds,Math.ceil(remaining-1e-8)))/10;
 const duo=Object.freeze({stealthSeconds,stealthRate,crit:Object.freeze([.15,.1875,.225,.2625,.30,.30]),dodge:.25,critMultiplier:1.5,basicCrit:l=>Math.min(1,attackPassive(l)/2),basicCritMultiplier:3,hunterHaste:.20,hunterHasteSeconds:8,pierceHalfWidth:.34,wardenHaste:.25,wardenHasteSeconds:5});
 const gunslinger=Object.freeze({
  extraReach:1,benchmark:5,maxBonus:.15,heatCap:100,heat:Object.freeze({basic:15,skill:20,ult:25}),
  attackRate:.5,cooling:Object.freeze([7,7,6,4,3,2]),shieldMultiplier:2,woundSeconds:5,
  charge:Object.freeze({skill:.53,ult:.62})
 });
 const wind=Object.freeze({
  openingSeconds:6,openingRate:.15,passiveSeconds:5,attackSlow:Object.freeze([.12,.15,.175,.20,.225,.225]),
  rageSuppression:3,gustDamage:1.5,gustLength:3,gustWidth:2,gustSpeed:8,gustPush:2,gustDrain:30,
  vortexRadius:3,vortexSeconds:2,vortexPull:1,vortexTick:.5,vortexTickDamage:.20,vortexBurst:2.7,
  vortexDrain:30,vortexDrainPlus:50,vortexExtra:1.5,vortexStun:3,
  vortexRagePoint:.03,vortexPullBudget:17/60,vortexExhaustExpected:.5
 });
 // Price four ticks, the burst, rage removal and control in ONE fixed
 // per-target allocation. Enemy rage removal delays a cast instead of always
 // preventing it. Price at 3% A per point; reserve conditional capstone
 // damage/stun at a 50% planning rate, not as guaranteed damage.
 const windUltParts=l=>{
  const rank=level(l),cap=rank===5,extra=cap?3:0,baseTick=.16*factors[rank];
  const pull=wind.vortexPullBudget;
  const drain=(cap?wind.vortexDrainPlus:wind.vortexDrain)*wind.vortexRagePoint;
  const conditional=cap?wind.vortexExhaustExpected*(extra+wind.vortexStun*EFFECT_BUDGET.stun):0;
  return {tick:baseTick*dotPremium(wind.vortexSeconds),extra,burst:fixedAreaUlt*factors[rank]-pull-drain-4*baseTick-conditional};
 };
 const ice=Object.freeze({
  cooldownMultiplier:.8,coolingCooldown:12,coolingSeconds:6,fieldRadius:3.5,fieldSeconds:5,fieldCapstoneSeconds:7,
  chillThreshold:100,chillSeconds:15,chillGain:Object.freeze([8,10,12,14,16,16]),
  freezeSeconds:Object.freeze([2.5,3,3.3,3.6,4,4]),shatterDamage:2
 });
 const mech=Object.freeze({
  ascension:Object.freeze([.08,.10,.1333333333,.1666666667,.20,.20]),extraLife:5,
  guardHP:Object.freeze([.20,.25,.30,.35,.40,.40]),guardRadius:2,guardTaunt:5,guardLife:30,guardCooldown:15,
  guardBlastRadius:2.8,guardBlastDamage:2,
  // Actual 25s base-life fixture fires 17 times; two 15s turrets fire 10 times each.
  towerReferenceShots:Object.freeze([17,17,17,17,17,20]),towerPower:Object.freeze(factors.map((g,l)=>EFFECT_BUDGET.ultimate*g/(l===5?20:17))),towerHP:.10,towerLife:25,doubleLife:15,towerSpeed:20,windup:.31
 });
 const alchemy=Object.freeze({
  types:Object.freeze(['corrosive','toxin','adhesive','frailty','coolant']),
  names:Object.freeze({corrosive:'蚀盾药剂',toxin:'毒性药剂',adhesive:'粘着药剂',frailty:'腐蚀药剂',coolant:'冷却药剂'}),
  potionSeconds:10,rageRefund:20,
  shieldReduction:Object.freeze([.5,.5,.55,.60,.65,.65]),
  toxinDamage:Object.freeze([.12,.12,.16,.20,.24,.24].map(v=>v*dotPremium(10))),
  speedReduction:Object.freeze([.15,.15,.20,.25,.30,.30]),
  basicReduction:Object.freeze([.5,.5,.55,.60,.65,.65]),
  rageDrain:Object.freeze([2,2,2.5,3,3.5,3.5]),
  smallCooldown:Object.freeze([10,10,9,8,7,7]),smallBottles:3,capstoneBottles:4,
  radius:2,bombDamage:rankBudget((g,l)=>fixedAreaUlt*(l===5?2:g)/(1+.15*5)),bonusPerType:.15
 });
 const captain=Object.freeze({
  rumSeconds:10,rumCap:3,missChance:.20,
  mitigation:Object.freeze([.15,.15,.16,.17,.18,.19]),
  healPerSecond:Object.freeze([.06,.06,.07,.085,.10,.10].map(v=>v*sustainedBenefitPremium(10))),
  burstHeal:Object.freeze([1.3,1.3,1.6,1.9,2.2,2.3]),
  chantCooldown:Object.freeze([8,8,7,6,5,4.5]),
  rear:2,shipWidth:3,shipDamage:Object.freeze(factors.map((g,l)=>EFFECT_BUDGET.ultimate*g*(2/3)-[1.5,1.5,1.75,2,2.25,2.5][l]*.45-(.15*5*.75+.06*10/.9)/3)),
  shipStun:Object.freeze([1.5,1.5,1.75,2,2.25,2.5])
 });
 const rumDamageFactor=layers=>layers.reduce((remaining,layer)=>remaining*(1-captain.mitigation[level(layer.rank)]),1);
 const axeman=Object.freeze({
  passiveCap:Object.freeze([.30,.30,.35,.40,.45,.45]),
  cleaveVulnerable:Object.freeze([.20,.20,.22,.24,.26,.30]),
  cleaveDamage:Object.freeze(factors.map((g,l)=>{const v=[.20,.20,.22,.24,.26,.30][l];return (EFFECT_BUDGET.activeSkill*g-8*v)/(1+v)})),
  cleaveMarkSeconds:8,cleaveCooldown:8,
  spinRadius:1.8,spinDuration:2,spinTick:.5,
  // Fixed 3+ target preset divided over four strikes. At Lv5, kill chaining is paid instead of raising every strike.
  spinDamage:Object.freeze(factors.map((g,l)=>EFFECT_BUDGET.ultimate*(2/3)/4*(l===5?2:g)*channelPremium(2))),spinKillBonus:.20
 });
 const witchdoctor=Object.freeze({
  dotBonus:.35,poisonTick:1,poisonDuration:6,poisonCapDuration:8,
  poisonDamage:Object.freeze([.12,.12,.16,.20,.24,.24].map((v,l)=>v*dotPremium(l===5?8:6))),basicPoisonTick:l=>{const seconds=level(l)===5?8:6;return factors[level(l)]*dotPremium(seconds)/seconds;},
  rejuvenationTick:1,rejuvenationDuration:6,rejuvenationCooldown:10,
  rejuvenationHeal:rankBudget(g=>(3*(10/8)-6/2)*g*EFFECT_BUDGET.heal/6*sustainedBenefitPremium(6)),
  burstTargets:3,burstDamage:rankBudget((g,l)=>fixedAreaUlt*g-(l===5?3*.24*8:0)),burstCapStacks:3
 });
 const bard=Object.freeze({
  buffBonus:.25,basicInterval:3,tones:Object.freeze(['attack','heal','rage']),
  attackNote:rankBudget((g,l)=>g*(l===5?.75:1)),toneAttackSeconds:6,
  healNote:Object.freeze([1.5,1.5,1.75,2,2.25,2.25]),passiveHealNote:l=>3*factors[level(l)]*(level(l)===5?.75:1)*EFFECT_BUDGET.heal,
  rageNote:rankBudget((g,l)=>3*g*(l===5?.75:1)/EFFECT_BUDGET.ragePoint),toneCapTargets:2,
  haste:rankBudget(g=>EFFECT_BUDGET.activeSkill*(16/8)*.75*g/(8/2)),hasteSeconds:8,songCooldown:16,
  chordTick:.5,chordDuration:Object.freeze([2,2,2.5,3,3.5,4.5])
 });
 // The spell owns its level, not the passive. Per-recipient fixed two-target
 // coefficient. Reserve one quarter of its authored pool for conditional cleanses.
 const chordNote=(l)=>{
  const rank=level(l),n=Math.round(bard.chordDuration[rank]/bard.chordTick);
  // The full channel budget receives +8% per authored second. The original
  // cleanser reserve stays fixed; the risk premium funds actual notes.
  const points=EFFECT_BUDGET.ultimate*factors[rank]*(channelPremium(bard.chordDuration[rank])-.25)*.75/n;
  return {attack:points/(bard.toneAttackSeconds/EFFECT_BUDGET.basicSeconds),heal:points*EFFECT_BUDGET.heal,rage:points/EFFECT_BUDGET.ragePoint};
 };
 const swordsmanLeaderAttack=.20;
 const swordsman=Object.freeze({
  healEvery:5,healEveryCap:4,heal:Object.freeze(factors.map((growth,l)=>EFFECT_BUDGET.passivePerBasic*growth*EFFECT_BUDGET.heal*(l===5?4:5))),
  counterDuration:Object.freeze([6,6,7,8,9,9]),counterCooldown:12,counterRadius:1.5,
  counterChance:Object.freeze([.60,.60,.60,.60,.60,.80]),flurryCount:7,flurryTick:.2,flurryDamage:Object.freeze(factors.map(g=>1.15*g))
 });
 const redesign=Object.freeze({
  swordsman:['剑锋领阵｜担任队长时，己方近战英雄攻击力提高 '+Math.round(swordsmanLeaderAttack*100)+'%','剑意','反击','四星斩'],
  witchdoctor:['攻毒之道｜担任队长时，全队造成的持续伤害提高 '+Math.round(witchdoctor.dotBonus*100)+'%','致命毒药','回春术','蚀毒爆发'],
  axeman:['破城鼓｜担任队长时，全队对处于任意易伤效果的敌人额外造成 30% 伤害','血性','利斧','旋斧风暴'],
  captain:['发号施令｜担任队长时，开战给全队一层朗姆酒','朗姆酒','唱吟','幽灵船舰队'],
  alchemist:['催化回流｜每名友军英雄（含自身）每次释放大招后各自返还 '+alchemy.rageRefund+' 点怒气','化学炼药','速酿投掷','催化爆弹'],
  tinkerer:['精工｜全队技能与被动产生的护盾 +25%','机械飞升','机械造物·嘲讽机甲','机械造物·炮台机甲'],
  frostmage:['霜律｜全队（含自己）小技能冷却缩短 20%','寒意','极速冷却','极寒领域'],
  stormcaller:['乘风而起｜开场狂风掠过战场：友军攻速 +15%，敌军移速 −15%，持续 6 秒','逆风侵蚀','穿阵劲风','涡旋'],
  gunslinger:['远距火力｜我方远程英雄（含自身）射程 +1；伤害随实际距离线性提高，5 单位及以上 +15%','枪管过热','快速飞弹','穿甲狙击'],
  hunter:['急弦｜开场全队攻击速度 +20%，持续 8 秒','暴击强化','贯穿','箭雨'],
  warden:['潜行｜开战全队（含自身）闪避率 +60 个百分点，每秒降低 10 个百分点，第 6 秒消失','闪避','影步','影袭处决'],
  ember:['温热｜全队自然怒气每秒额外回复 1 点','叠燃','三簇流火','燎原火浪'],
  paladin:['晨光礼赞｜全队获得的护盾 +30%','近身壁垒','坚守','群光庇护'],
  nightwatch:['开场挑战｜开战立即嘲讽全场敌人 5 秒','守夜壁垒','挑战','镇夜震击'],
  druid:['精灵族庇护｜德鲁伊给精灵的治疗与护盾 +50%','前线护苔','荆棘庇护','荆棘缠绕'],
  blossom:['先声｜全队施加的控制和减益持续时间 +25%','裂羽','衰风','眠风'],
  cleric:['恩典清算｜第 30、45 秒以有效治疗的 50% 伤害均分给敌人','圣言余响','速愈','长祝']
 });
 const redesignGrowth=l=>[.8,1,4/3,5/3,2,2][level(l)];
 // Three-target damage tier, established when authoring the spell; live hits never reweight it.
 const emberBurnRatio=(l,kind)=>dotPremium(2)*(kind==='basic'?factors[level(l)]:.20*redesignGrowth(l));
 const emberOrbDamage=l=>EFFECT_BUDGET.activeSkill*(2/3)*factors[level(l)];
 const emberWaveDamage=l=>EFFECT_BUDGET.ultimate*(2/3)*factors[level(l)];
 const hunterPierceDamage=l=>EFFECT_BUDGET.activeSkill*(2/3)*factors[level(l)]-(level(l)===5?2*EFFECT_BUDGET.stun:0);
 const hunterRainDamage=l=>EFFECT_BUDGET.ultimate/8*factors[level(l)]/(level(l)===5?1+.20*(duo.critMultiplier-1):1);
 const blossomVulnerability=l=>factors[Math.min(4,level(l))]/5; // two allies, 5s at 2s per basic: 5A before the mark
 const blossomWeakness=l=>[.40,.40,.43,.46,.50,.50][level(l)];
 const blossomSleep=l=>{const floor=EFFECT_BUDGET.ultimate/(5*.75*1.2/2);return floor+(6-floor)*(factors[level(l)]-1)/1.5;}; // five-hostile baseline, interpolate to the authored hard ceiling of six seconds
 // These coefficients are in the original authoring units; runtime applies effectScale once.
 const support=Object.freeze({clericBurst:2.25,clericRegenTick:.1875,nightwatchQuake:2.1484375});
 // Below are FINAL attack-power coefficients. Never apply legacy skill/ult conversion twice.
 // Control uses the published 0.75A reference hostile, 2s attack, 1.2 for hard stun (root blocks basics only).
 const supportAudit=Object.freeze({
  druidWard:l=>2.5*factors[level(l)]-(isCapstone(l)?0.5:0),
  paladinGuard:l=>3*factors[Math.min(4,level(l))],
  paladinExtraGuard:1.5,
  // Three-plus target rate is per recipient, not a fixed pool split by five.
  paladinWard:l=>(EFFECT_BUDGET.ultimate*factors[level(l)]-(isCapstone(l)?2.4:0))*(2/3)*(2/3),
  paladinPulse:l=>(EFFECT_BUDGET.ultimate*factors[level(l)]-(isCapstone(l)?2.4:0))*(2/3)/3*.9*sustainedBenefitPremium(EFFECT_BUDGET.shieldSeconds)/4,
  // Frontline plate: two eligible 0.75A hits per reference cycle; reduction contributes .30A.
  watchProcWard:l=>(factors[level(l)]-.3)/(.2*2),
  // Redirection, not stun: original authoring rate .14A/s. Avoid double charging overlapping stun seconds.
  watchActiveWard:l=>3*(15/8)*factors[level(l)]-10*.14,
  watchQuake:l=>EFFECT_BUDGET.ultimate*factors[level(l)]*(2/3)-(5-2.5)*.14-2.5*.45,
  druidHeal:l=>5.625*.4*.9*factors[Math.min(4,level(l))],
  druidThorn:l=>5.625*.6/5*factors[Math.min(4,level(l))],
  druidExtraThorn:5.625*.5/5,
  clericBurst:l=>3*.9*factors[Math.min(4,level(l))],
  clericRegenSeconds:10,
  clericPulse:l=>EFFECT_BUDGET.ultimate*(2/3)*sustainedBenefitPremium(10)/10*factors[level(l)]
 });
 const druidVines=l=>{
  l=level(l);const seconds=[2,2.5,3,3.5,4,3][l],cap=l===5?5:3;
  // Price missed basics separately; Lv5 spends the extra tier on the two new captures.
  const per=l===5?(EFFECT_BUDGET.ultimate*factors[4]*(2/3)-4*.75/2)*3/cap:EFFECT_BUDGET.ultimate*factors[l]*(2/3)-seconds*.75/2;
  // Preserve the user's explicit capstone: equal total damage at full coverage to Lv4.
  return [seconds,per*dotPremium(l===5?4:seconds)/effectScale('ult')];
 };
 const redesignedCooldown=id=>({nightwatch:15,druid:15,tinkerer:mech.guardCooldown,axeman:axeman.cleaveCooldown,witchdoctor:witchdoctor.rejuvenationCooldown,bard:bard.songCooldown,swordsman:swordsman.counterCooldown})[id]||8;
 const total=(kind,l)=>(tiers[kind]||tiers.basic)[level(l)];
 const authoredTotal=(kind,l)=>(authoredBase[kind]??authoredBase.basic)*factors[level(l)];
 const isCapstone=l=>level(l)===skillCap;
 const cooldownSeconds=(id,lv)=>{if(typeof id==='object'){lv=['alchemist','captain'].includes(id.id)?id.skills[1]:id.skills[0];id=id.id}return id==='alchemist'?alchemy.smallCooldown[level(lv)]:id==='captain'?captain.chantCooldown[level(lv)]:id==='frostmage'?ice.coolingCooldown:redesignedCooldown(id)};
 const wardenLeech=l=>.9*total('basic',l)*(isCapstone(l) ? .5:1);
 const damageTaken=(id,l,hpFraction)=>{
  const p=total('basic',l),four=isCapstone(l);
  // One own 2s attack cycle with two incoming 100% attacks. Lv5 Captain
  // allocates part of its mitigation budget to the half-health specialization.
  if(id==='paladin')return 1-Math.min(.75,p*(four ? .35:.5));
  return 1;
 };
 const damageBonus=()=>1;
 const spread=n=>n<=0?0:n===1?1:n===2 ? .75:2/3;
 // Chill is budgeted as a passive, not deducted a second time from either active.
 const iceTick=(kind,lv)=>{
  const growth=kind==='ult'?factors[level(lv)]:factors[Math.min(4,level(lv))];
  const seconds=kind==='skill'?ice.coolingSeconds:(level(lv)===5?ice.fieldCapstoneSeconds:ice.fieldSeconds);
  const perTarget=kind==='skill'
   ? EFFECT_BUDGET.activeSkill*(ice.coolingCooldown/EFFECT_BUDGET.smallCooldown)*dotPremium(seconds)/seconds
   : EFFECT_BUDGET.ultimate*channelPremium(seconds)/seconds;
  // Class is authored by maximum coverage, not by how many targets are currently present.
  return perTarget*growth*spread(kind==='skill'?2:3);
 };
 const {heal:H,stun:C,hpAttackRatio:HP,ragePoint:R}=EFFECT_BUDGET;
 const rageAmount=amount=>amount/R;
 const rageGift=amount=>Math.min(100,rageAmount(amount));
 const stunSeconds=amount=>amount/C;
 const vulnerability=(amount,seconds)=>amount/(seconds*EFFECT_BUDGET.markPerSecond);
 const damageIncrease=(amount,seconds)=>amount/(seconds/2);
 const damageReduction=(amount,seconds)=>amount/seconds;
 const hpShield=amount=>amount/HP;
 function act(ctx){
  const {u,v,t,kind,power,foes,team,weak,hit,mark,stun,heal,shield,immune,boon,taunt,gift,later,emit,units,low,by,gap}=ctx;
  const {id}=u,[p,m,z]=u.skills;
  const schedule=ctx.schedule||((delay,run)=>later.push({at:t+delay,run}));
  const many=(list,fn)=>{
   const snapshot=[...new Set(list)].filter(q=>q?.hp);
   const f=spread(snapshot.length);snapshot.forEach(q=>fn(q,f));
  };
  // Authoring quantities for utility stay on their original timing/magnitude.
  // The runtime scales actual damage, healing and shield output once.
  const budget=authoredTotal(kind,kind==='basic'?p:kind==='skill'?m:z);
  const ult=kind==='ult',f=isCapstone(kind==='basic'?p:kind==='skill'?m:z);
  const near=(a,dist=1.6)=>a?foes().filter(q=>gap(q,a)<dist):[];
  const other=()=>team().filter(q=>q!==u);
  const target=(xs,measure)=>xs.slice().sort(by(measure))[0];
  const cc=(q,amount)=>{
   if(q?.hp&&amount>0)stun(u,q,t+stunSeconds(amount));
  };
  const strike=(q,d=budget)=>{if(q?.hp&&d>0)return hit(q,d);return 0};
  const life=(q,d)=>{if(q?.hp&&d>0)heal(u,q,power*d*H)};
  const guard=(q,d)=>{if(q?.hp&&d>0)shield(u,q,power*d)};
  const vuln=(q,d,seconds=6)=>{
   if(q?.hp&&d>0)mark(u,q,t+seconds,vulnerability(d,seconds));
  };
  const brace=(q,d,seconds=4)=>{if(q?.hp&&d>0)boon('brace',u,q,seconds,damageReduction(d,seconds))};
  const spendRage=(q,d)=>{
   // One rage point is priced against the recipient's level-2 ultimate:
   // 750% of reference attack per 100 rage, before other modifiers.
   if(q?.hp&&d>0)gift(u,q,rageGift(d));
  };
  const drain=(q,limit)=>{if(q?.hp&&limit>0){q.rage=Math.max(0,q.rage-limit);emit('drain',u,q)}};
  const hitstun=(q,d,control)=>{strike(q,d);cc(q,control)};
  if(kind==='basic'){
   u.hits++;
   const proc=u.hits%3===0,even=u.hits%2===0;
   const flurry=(id==='hunter'||id==='stormcaller')&&proc;
   hit(v,flurry?1+3*budget-(f ? passiveFlurryStun:0):1);
   if(flurry&&f)cc(v,passiveFlurryStun);
   if(id==='ember'){
    spendRage(u,budget*(f ? .72:1));
    if(f)spendRage(target(other(),q=>q.rage),budget*.28);
   }
   if(!ctx.missed&&id==='blossom'){
    const share=f?.75:1;
    many([v],(q,k)=>vuln(q,budget*share*k,2.5));
    if(f)life(weak(),budget*(1-share));
   }
   if(id==='tinkerer'&&even){
    const q=weak();many(f?[q,u]:[q],(w,k)=>guard(w,2*budget*k));
   }
   if(id==='druid'){
    const q=f?other().sort(low)[0]:null;
    many(q?[u,q]:[u],(w,k)=>guard(w,budget*k));
   }
   if(id==='nightwatch'&&proc){
    // HP-scaled guard expressed using the standard 30A benchmark.
    const x=3*budget*(f ? .8:1);shield(u,u,u.max*hpShield(x));
    if(f)cc(v,3*budget*.2);
   }
   if(id==='cleric')many(f?team():[weak()],(q,k)=>life(q,budget*k));
   return;
  }
  if(!ult){
   u.skill=cooldownSeconds(u);
   switch(id){
    case 'blossom':{const q=target(foes(),w=>-w.hp/w.max);strike(q,budget*.65);many(f?foes():[q],(w,k)=>vuln(w,budget*.35*k));break}
    case 'tinkerer':{strike(v,budget*(f ? .65:.73));cc(v,budget*(f ? .22:.27));if(f)cc(target(foes().filter(q=>q!==v),q=>-q.power),budget*.13);break}
    case 'stormcaller':many(near(v),(q,k)=>{hitstun(q,budget*(f ? .68:.76)*k,budget*(f ? .20:.24)*k);if(f)drain(q,rageAmount(budget*.12*k))});break;
    case 'nightwatch':strike(v,budget*.8);many(f?foes():[v],(q,k)=>taunt(u,q,budget*.2*k/.14));break;
    case 'paladin':
     many(f?near(v):[v],(q,k)=>hitstun(q,budget*.73*k,budget*.27*k));break;
    case 'druid':strike(v,budget*.65);many(f?near(v):[v],(q,k)=>cc(q,budget*.35*k));break;
    case 'warden':strike(target(foes(),q=>q.hp),budget*(f ? .82:1));if(f)immune(u,u,t+budget*.18);break;
    case 'hunter':strike(v,budget*(f ? .7:1));if(f){const q=foes().find(q=>q!==v);strike(q||v,budget*.30)}break;
    case 'ember':
     if(v?.hp)[v,...foes().filter(q=>q.hp&&q!==v&&gap(q,v)<=3+1e-8).slice(0,2)]
      .forEach(q=>strike(q,emberOrbDamage(m)/effectScale('skill')));
     break;
    case 'frostmage':many(foes().sort(by(q=>-q.power)).slice(0,f?2:1),(q,k)=>hitstun(q,budget*.66*k,budget*.34*k));break;
    case 'cleric':{const q=weak();life(q,budget*(f ? .72:1));if(f)guard(q,budget*.28);break}
   }
   return;
  }
  u.rage=0;
  switch(id){
   case 'blossom':many(foes(),(q,k)=>vuln(q,budget*.38*k));many(team(),(q,k)=>life(q,budget*(f ? .46:.62)*k));if(f)life(weak(),budget*.16);break;
   case 'tinkerer':many(team(),(q,k)=>{guard(q,budget*(f ? .76:1)*k);if(f)brace(q,budget*.24*k)});break;
   case 'stormcaller':many(foes(),(q,k)=>hitstun(q,budget*(f ? .55:.76)*k,budget*.24*k));if(f)strike(target(foes(),q=>-q.power),budget*.21);break;
   case 'nightwatch':many(near(u,2),(q,k)=>hitstun(q,budget*(f ? .58:.73)*k,budget*.27*k));if(f)shield(u,u,u.max*hpShield(budget*.15));break;
   case 'druid':team().forEach(q=>emit('bloom',u,q));for(let i=1;i<=4;i++)schedule(i,()=>many(team(),(q,k)=>{life(q,budget*(f ? .72:1)*k/4);if(f)guard(q,budget*.28*k/4)}));break;
   case 'warden':{const w=foes().sort(low)[0];strike(w,budget*(f ? .78:1));if(f)strike(w&&!w.hp?foes().sort(low)[0]:w,budget*.22);break}
   case 'hunter':for(let i=0;i<4;i++){const w=foes()[0];if(!w)break;strike(w,budget*(f ? .76:1)/4);if(f)many(near(w).filter(q=>q!==w),(q,k)=>strike(q,budget*.24/4*k))}break;
   case 'ember':many(foes(),(q,k)=>strike(q,budget*(f ? .72:1)*k));if(f)schedule(2,()=>many(foes(),(q,k)=>strike(q,budget*.28*k)));break;
   case 'paladin':many(team(),(q,k)=>{shield(u,q,q.max*hpShield(budget*(f ? .78:1)*k));if(f)immune(u,q,t+budget*.22*k)});break;
   case 'frostmage':many(foes(),(q,k)=>{hitstun(q,budget*(f ? .56:.68)*k,budget*.32*k);if(f)drain(q,rageAmount(budget*.12*k))});break;
   case 'cleric':{const dead=units.find(q=>q.ally&&!q.hp);many(team(),(q,k)=>life(q,budget*(f ? .66:1)*k));if(f&&dead){dead.hp=Math.min(dead.max,power*budget*.34*H);u.stats.healing+=dead.hp;emit('revive',u,dead,dead.hp)}else if(f)life(weak(),budget*.34);break}
  }
 }
 const motifs={
  warden: [['普攻造成实际生命伤害时为自己吸血','同时为最虚弱的其他友军吸血'],['突袭剩余生命最低的敌人','施放后短暂无敌'],['斩击生命比例最低的敌人','击杀后余力斩向下一人']],
  hunter: [['每第三次普攻释放强化星矢','强化星矢附带短暂眩晕'],['射出一支穿星箭','额外向另一名敌人跳射'],['连续射出四箭','每箭附带范围溅射']],
  ember: [['普攻使自身获得额外怒气','同时分享部分怒气给队友'],['火球命中后范围爆炸','火球跳向另一处并再次爆炸'],['以烈焰打击全场敌人','两秒后再爆燃']],
  paladin: [['自身被动减伤','为其他友军分担一部分伤害'],['打击并眩晕目标','打击及眩晕扩展到附近敌人'],['为全队提供最大生命比例护盾','全队短暂无敌']],
  frostmage: [['缩短小技能复用冷却','入场即可使用小技能'],['锁定攻击最高的敌人并眩晕','同时锁定攻击次高者'],['对全体敌人造成伤害并眩晕','同时削减其怒气']],
  cleric: [['普攻治疗最虚弱的队友','改为治疗全队'],['治疗最虚弱的队友','同时给予护盾'],['治疗全队','额外复苏一名阵亡友军，或追加单体治疗']],
  druid: [['普攻为自己制造护盾','同时保护最虚弱的其他队友'],['打击并束缚目标','束缚扩散到周围敌人'],['治疗全队，每秒一次共四次','持续治疗时也附加护盾']],
  nightwatch: [['每三次普攻获得最大生命比例护盾','同时短暂眩晕普攻目标'],['打击并嘲讽目标','嘲讽扩展到全体敌人'],['打击并眩晕周围敌人','自身额外获得护盾']],
  blossom: [['普攻施加易伤','同时治疗最虚弱队友'],['攻击生命比例最高的敌人并施加易伤','易伤扩展到全场'],['给全场敌人施加易伤并治疗全队','额外治疗最虚弱友军']],
  tinkerer: [['每两次普攻给最虚弱友军加护盾','同时给自身加护盾'],['打击并眩晕目标','额外眩晕另一名攻击最高的敌人'],['为全队提供护盾','同时令全队短期减伤']],
  stormcaller: [['每第三次普攻释放强化风刃','强化风刃附带短暂眩晕'],['打击并眩晕目标及其周围敌人','同时削减受影响敌人怒气'],['打击并眩晕全场敌人','额外追击一名攻击最高的敌人']]
 };
 const num=n=>(+n.toFixed(2)).toString();
 const pct=n=>num(n*100)+'%';
 const sec=n=>num(n)+' 秒';
 const damageLabel=n=>'造成 '+pct(n)+' 攻击力的伤害';
 const healLabel=n=>'回复 '+pct(n*H)+' 攻击力的生命';
 const dmg=damageLabel,restore=healLabel;
 const shieldLabel=n=>'获得 '+pct(n*EFFECT_BUDGET.shield)+' 攻击力的护盾';
 const shieldText=shieldLabel;
 const hpLabel=n=>'获得 '+pct(hpShield(n)*EFFECT_BUDGET.shield)+' 最大生命值的护盾';
 const hpText=hpLabel;
 const stunText=n=>'眩晕 '+sec(stunSeconds(n));
 const point=n=>num(rageGift(n))+' 点怒气';
 const drainText=n=>'削减最多 '+num(rageAmount(n))+' 点怒气';
 const vulnerable=(n,s=6)=>'受到的伤害提高 '+pct(vulnerability(n,s))+'，持续 '+sec(s);
 const reduce=(n,s)=>'受到的伤害降低 '+pct(Math.min(.95,damageReduction(n,s)))+'，持续 '+sec(s);
 // Report actual per-recipient results instead of printing the internal ability budget.
 const group=(targets,fn,max=Infinity)=>'对'+targets+'：'+
  (max===2?[1,2]:[1,2,3]).map(n=>(n===1?'1 人时':n===2?'2 人时每人':'3 人及以上时每人')+fn(spread(n))).join('；');
 function describeBasic(id,n,f,l){
  switch(id){
   case 'warden':return f?'普攻造成生命伤害后，若有其他存活队友，自己与其中生命比例最低者各回复实际生命伤害的 '+pct(wardenLeech(l)*spread(2))+'；否则自己回复 '+pct(wardenLeech(l))+'。':'普攻造成生命伤害后，自身回复实际生命伤害的 '+pct(wardenLeech(l))+'。';
   case 'hunter':case 'stormcaller':return '每第 3 次普攻对目标'+dmg(1+3*n-(f?passiveFlurryStun:0))+(f?'，并'+stunText(passiveFlurryStun):'')+'。';
   case 'ember':return '每次普攻为自己额外回复 '+point(n*(f?.72:1))+(f?'，并让怒气最低的另一名队友回复 '+point(n*.28):'')+'。';
   case 'paladin':return '自身受到的伤害降低 '+pct(1-damageTaken(id,l,1))+(f?'；另替其他友军分担 '+pct(paladinDamageShare)+' 的伤害':'')+'。';
   case 'frostmage':return '小技能的基础冷却由 8 秒缩短至 '+sec(cooldownSeconds(id,l))+(f?'，入场时小技能立即就绪':'')+'。';
   case 'cleric':return f?'每次普攻'+group('全体存活友军',k=>restore(n*k))+'。':'每次普攻为生命比例最低的友军'+restore(n)+'。';
   case 'druid':return (f?'每次普攻'+group('自己和另一名生命比例最低的友军',k=>shieldText(n*k),2):'每次普攻使自己'+shieldText(n))+'。';
   case 'nightwatch':return '每 3 次普攻使自己'+hpText(3*n*(f?.8:1))+(f?'，并使普攻目标'+stunText(3*n*.2):'')+'。';
   case 'blossom':return '每次普攻使目标'+vulnerable(n*(f?.75:1),2.5)+(f?'；同时为生命比例最低的友军'+restore(n*.25):'')+'。';
   case 'tinkerer':return '每 2 次普攻'+(f?group('生命比例最低的友军和自己（同一人只计一次）',k=>shieldText(2*n*k),2):'使生命比例最低的友军'+shieldText(2*n))+'。';
  }
 }
 function describeSkill(id,n,f,l){
  const boost=effectScale('skill'),dmg=x=>damageLabel(x*boost),restore=x=>healLabel(x*boost),shieldText=x=>shieldLabel(x*boost);
  const impact=(d,c,k=1)=>dmg(n*d*k)+'，并'+stunText(n*c*k);
  switch(id){
   case 'blossom':return '向生命比例最高的敌人'+dmg(n*.65)+'；'+(f?group('全体敌人',k=>vulnerable(n*.35*k)):'使该目标'+vulnerable(n*.35))+'。';
   case 'tinkerer':return '对当前目标'+impact(f?.65:.73,f?.22:.27)+(f?'；使攻击力最高的另一名敌人'+stunText(n*.13):'')+'。';
   case 'stormcaller':return group('当前目标与附近敌人',k=>impact(f?.68:.76,f?.20:.24,k)+(f?'，并'+drainText(n*.12*k):''))+'。';
   case 'nightwatch':return '对当前目标'+dmg(n*.8)+'；'+(f?group('全体敌人',k=>'嘲讽 '+sec(n*.2*k/.14)):'嘲讽目标 '+sec(n*.2/.14))+'，迫使其攻击自己。';
   case 'paladin':return (f?group('当前目标和附近敌人',k=>impact(.73,.27,k)):'对当前目标'+impact(.73,.27))+'。';
   case 'druid':return '对当前目标'+dmg(n*.65)+'；'+(f?group('目标及附近敌人',k=>stunText(n*.35*k)):'使目标'+stunText(n*.35))+'。';
   case 'warden':return '突袭剩余生命最低的敌人，'+dmg(n*(f?.82:1))+(f?'，并使自己无敌 '+sec(n*.18):'')+'。';
   case 'hunter':return '对当前目标'+dmg(n*(f?.7:1))+(f?'；再弹射一名其他敌人，'+dmg(n*.3)+'，若无其他目标则打原目标':'')+'。';
   case 'ember':return '命中的敌人各受到 '+pct(emberOrbDamage(l))+' 攻击力伤害。';
   case 'frostmage':return (f?group('攻击力最高的最多两名敌人',k=>impact(.66,.34,k),2):'对攻击力最高的敌人'+impact(.66,.34))+'。';
   case 'cleric':return '使生命比例最低的友军'+restore(n*(f?.72:1))+(f?'，并'+shieldText(n*.28):'')+'。';
  }
 }
 function describeUlt(id,n,f){
  const boost=effectScale('ult'),dmg=x=>damageLabel(x*boost),restore=x=>healLabel(x*boost),shieldText=x=>shieldLabel(x*boost),hpText=x=>hpLabel(x*boost);
  const impact=(d,c,k)=>dmg(n*d*k)+'，并'+stunText(n*c*k);
  switch(id){
   case 'blossom':return group('全体敌人',k=>vulnerable(n*.38*k))+'。'+group('全体友军',k=>restore(n*(f?.46:.62)*k))+(f?'；额外为生命比例最低的友军'+restore(n*.16):'')+'。';
   case 'tinkerer':return group('全体友军',k=>shieldText(n*(f?.76:1)*k)+(f?'，并'+reduce(n*.24*k,4):''))+'。';
   case 'stormcaller':return group('全体敌人',k=>impact(f?.55:.76,.24,k))+(f?'；再对仍存活且攻击力最高的敌人'+dmg(n*.21):'')+'。';
   case 'nightwatch':return group('自身附近的敌人',k=>impact(f?.58:.73,.27,k))+(f?'；自身'+hpText(n*.15):'')+'。';
   case 'druid':return '每秒为友军治疗一次，共 4 次。每次'+group('全体存活友军',k=>restore(n*(f?.72:1)*k/4)+(f?'并'+shieldText(n*.28*k/4):''))+'。';
   case 'warden':return '斩击生命比例最低的敌人，'+dmg(n*(f?.78:1))+(f?'；再'+dmg(n*.22)+'，若首击击杀则转向下一名生命比例最低的敌人':'')+'。';
   case 'hunter':return '连续射出 4 支箭，每箭攻击首位存活敌人，'+dmg(n*(f?.76:1)/4)+(f?'。每箭另'+group('主目标附近的其他敌人',k=>dmg(n*.24*k/4)):'')+'。';
   case 'ember':return group('全体敌人',k=>dmg(n*(f?.72:1)*k))+(f?'。2 秒后再次爆燃，'+group('仍存活的敌人',k=>dmg(n*.28*k)):'')+'。';
   case 'paladin':return group('全体友军',k=>hpText(n*(f?.78:1)*k)+(f?'，并无敌 '+sec(n*.22*k):''))+'。';
   case 'frostmage':return group('全体敌人',k=>impact(f?.56:.68,.32,k)+(f?'，并'+drainText(n*.12*k):''))+'。';
   case 'cleric':return group('全体存活友军',k=>restore(n*(f?.66:1)*k))+(f?'；另复苏最先找到的一名阵亡友军并使其'+restore(n*.34)+'（不超过最大生命），若无人阵亡则治疗生命比例最低的友军':'')+'。';
  }
 }
 function redesignDescription(id,i,l){
  if(!redesign[id])return null;
  const f=isCapstone(l),g=redesignGrowth(l),k=["basic","skill","ult"][i];
  const out=(x,kind=k)=>pct(x*effectScale(kind)),ward=(x,kind=k)=>out(x*EFFECT_BUDGET.shield,kind);
  let mechanic,capstone;
  switch(id){
   case 'alchemist':{
    const n=alchemy.names,bottles=f?alchemy.capstoneBottles:alchemy.smallBottles;
    if(i===0){
     mechanic='每次普攻起手时随机调制一瓶药剂，随后投出这同一瓶。命中造成 100% 攻击力的伤害，并施加该瓶药剂的效果。各效果持续 '+alchemy.potionSeconds+' 秒，不同种类独立生效，同种仅刷新。'+n.corrosive+'：新获得的护盾减少 '+pct(alchemy.shieldReduction[l])+'；'+n.toxin+'：每秒受到 '+pct(alchemy.toxinDamage[l])+' 攻击力的伤害；'+n.adhesive+'：移动与攻击速度降低 '+pct(alchemy.speedReduction[l])+'；'+n.frailty+'：仅普攻造成的伤害降低 '+pct(alchemy.basicReduction[l])+'；'+n.coolant+'：每秒失去 '+alchemy.rageDrain[l]+' 点当前怒气。';
     if(f)mechanic+='连续两次普攻不会抽到同种药剂。';
     capstone='下一次普攻的药剂从其余四种中随机抽取，避免连续重复。';
    }
    if(i===1){
     mechanic='一次调制并同时掷出 '+bottles+' 瓶随机药剂。每瓶独立随机选取一名全场存活敌人，可以砸中同一敌人，命中后各自施加药剂效果。基础冷却 '+alchemy.smallCooldown[l]+' 秒。';
     capstone='齐射多投 1 瓶，每次共 '+alchemy.capstoneBottles+' 瓶。';
    }
    if(i===2){
     mechanic='向最近的敌人投掷大型药剂，以落点为中心炸开半径 '+alchemy.radius+'，对圈内敌人各造成 '+pct(alchemy.bombDamage[l])+' 攻击力的伤害。爆炸前，该敌人身上每有一种自身药剂的效果，所受本次伤害增加 '+pct(alchemy.bonusPerType)+'（最多 '+pct(alchemy.bonusPerType*alchemy.types.length)+'）。'+(f?'爆炸结算后，对存活命中目标施加五种药剂效果，已有同种效果刷新。':'');
     capstone='爆炸后向命中且存活的敌人施加全部五种药剂，刷新已有同种效果。';
    }
    break;
   }
   case 'swordsman':{
    const s=swordsman;
    if(i===0){
     const count=f?s.healEveryCap:s.healEvery;
     mechanic='每出手 '+count+' 次，回复相当于自身 '+pct(s.heal[l])+' 攻击力的生命。普攻、反击和四星斩共用同一计数。';
     capstone='每 '+s.healEveryCap+' 次出手触发一次回复。';
    }
    if(i===1){
     mechanic='摆出反击架势，基础持续 '+sec(s.counterDuration[l])+'，冷却 '+sec(s.counterCooldown)+'。受到 '+s.counterRadius+' 单位内敌人的直接攻击时，不分近战或远程，有 '+pct(s.counterChance[l])+' 概率挡下这一次伤害，并还以一次普攻。不重置普攻间隔；持续伤害、反伤和反击不触发。';
     capstone='';
    }
    if(i===2){
     mechanic='原地无敌 '+sec(s.flurryCount*s.flurryTick)+'；每 '+sec(s.flurryTick)+' 从全场存活敌人中重新随机选一人，连斩 '+s.flurryCount+' 次，可重复选中同一人。每击造成 '+pct(s.flurryDamage[l])+' 攻击力伤害（强化普攻），获取正常普攻怒气并计入剑意。释放期间本体消失，仅在真实目标身边随机出现两种持剑攻击姿态之一的白色虚影；连斩结束后本体恢复原位。';
     capstone='';
    }
    break;
   }
   case 'witchdoctor':{
    const w=witchdoctor,poisonDuration=f?w.poisonCapDuration:w.poisonDuration;
    if(i===0){
     mechanic='普攻造成有效伤害时，为目标施加 1 层致命毒药。可无限叠加，每层独立计时，持续 '+sec(poisonDuration)+'，每 '+sec(w.poisonTick)+' 造成巫医 '+pct(w.basicPoisonTick(l))+' 攻击力的伤害。';
     capstone='每层的基础持续时间延长至 '+sec(w.poisonCapDuration)+'。';
    }
    if(i===1){
     mechanic='为生命百分比最低的一名存活非机械友军（可选自己）施加回春 '+sec(w.rejuvenationDuration)+'，每 '+sec(w.rejuvenationTick)+' 回复巫医 '+pct(w.rejuvenationHeal[l])+' 攻击力的生命。期间该友军每次普攻造成伤害时，给命中的敌人施加 1 层巫医的致命毒药。若对自己施放，普攻仍只施加 1 层。基础冷却 '+sec(w.rejuvenationCooldown)+'。';
     capstone='致命毒药的伤害和持续时间与巫医的普攻相同。';
    }
    if(i===2){
     mechanic='从全场存活敌人中随机选取最多 '+w.burstTargets+' 名不同目标，各造成 '+pct(w.burstDamage[l])+' 攻击力的直接伤害，随后立即结算并移除该目标身上归属于巫医的致命毒药剩余伤害。'+(f?'结算后仍存活的目标各重新获得 '+w.burstCapStacks+' 层致命毒药。':'');
     capstone='引爆完成后，给仍存活的每名命中敌人各施加 '+w.burstCapStacks+' 层新的致命毒药。';
    }
    break;
   }
   case 'axeman':{
    const power=pct(axeman.passiveCap[l]),gap=sec(axeman.spinTick),ticks=axeman.spinDuration/axeman.spinTick;
    if(i===0){
     mechanic=(f?'攻击力固定提高 '+power+'。':'攻击力加成随当前生命比例线性变化，满血时提高 '+power+'。')+'吸血比例随已损失生命比例线性提高，接近濒死时最多 '+power+'。普攻、小技能和大招都可吸血，按实际扣除的生命值计算，不计护盾伤害。';
     capstone='攻击力固定提高 '+pct(axeman.passiveCap[5])+'，不再随生命降低；吸血仍随失去的生命线性提高。';
    }
    if(i===1){
     mechanic='对近战射程内当前锁定的单个敌人，先施加 '+pct(axeman.cleaveVulnerable[l])+' 易伤，持续 '+sec(axeman.cleaveMarkSeconds)+'，再造成 '+pct(axeman.cleaveDamage[l])+' 攻击力的伤害。本次斧击也享受刚施加的易伤。基础冷却 '+sec(axeman.cleaveCooldown)+'。';
     capstone='易伤提高到 '+pct(axeman.cleaveVulnerable[5])+'。';
    }
    if(i===2){
     mechanic='边移动边旋斧，持续 '+sec(axeman.spinDuration)+'。以巨斧手实时站位为中心，半径 '+axeman.spinRadius+' 内的敌人每 '+gap+' 各受 '+pct(axeman.spinDamage[l])+' 攻击力的伤害，共 '+ticks+' 次。'+(f?'每有一名敌人被该技能击杀，之后的每次伤害额外增加基础单次伤害的 '+pct(axeman.spinKillBonus)+'。可相加，同一次伤害结算不追溯，不延长旋转时间。':'');
     capstone='每确认一次旋斧击杀，仅后续伤害增加基础单次伤害的 '+pct(axeman.spinKillBonus)+'，可相加。';
    }
    break;
   }
   case 'captain':{
    if(i===0){
     mechanic='朗姆酒每层独立持续 '+sec(captain.rumSeconds)+'，最多 '+captain.rumCap+' 层。每层减少 '+pct(captain.mitigation[l])+' 剩余伤害（逐层相乘），每秒回复相当于船长 '+pct(captain.healPerSecond[l])+' 攻击力的生命。从不足 '+captain.rumCap+' 层叠满时，立即回复相当于船长 '+pct(captain.burstHeal[l])+' 攻击力的生命；满层时再获得会刷新最早的一层，不再次触发立即回复。保持满层时，自己的普攻有 '+pct(captain.missChance)+' 概率打空，不影响技能。机械单位只获得减伤，不能回血，其炮台射击不受打空影响。';
     capstone='每层减伤 '+pct(captain.mitigation[5])+'；叠满时立即回复相当于船长 '+pct(captain.burstHeal[5])+' 攻击力的生命。';
    }
    if(i===1){
     mechanic='给自己与当前生命百分比最低的另一名存活友军各施加 1 层朗姆酒。没有其他可选队友时只给自己；机械单位不会被选中。基础冷却 '+sec(captain.chantCooldown[l])+'。';
     capstone='基础冷却缩短至 '+sec(captain.chantCooldown[5])+'。';
    }
    if(i===2){
     mechanic='幽灵船从船长身后 '+captain.rear+' 单位处出现，沿直线冲向敌方并驶出战场，航道全宽 '+captain.shipWidth+' 单位。每名被经过的友军获得 1 层朗姆酒；每名被撞到的敌人受到 '+pct(captain.shipDamage[l])+' 攻击力伤害并眩晕 '+sec(captain.shipStun[l])+'。同一单位只结算一次。';
     capstone='撞击造成 '+pct(captain.shipDamage[5])+' 攻击力伤害，眩晕延长至 '+sec(captain.shipStun[5])+'。';
    }
    break;
   }
   case 'tinkerer':
    if(i===0){mechanic='自身最大生命和攻击力各提高 '+pct(mech.ascension[level(l)])+'。';capstone='自身召出的嘲讽机甲和炮台各延长 5 秒。';}
    if(i===1){mechanic='在最近敌人身后约 1 单位处放置固定嘲讽机甲，生命为巧匠最大生命的 '+pct(mech.guardHP[level(l)])+'。登场嘲讽半径 2 内敌人 5 秒；存在 30 秒或直到被摧毁。基础冷却 15 秒。';capstone='到时消失或被摧毁时，对半径 2.8 内敌人造成巧匠 200% 攻击力的伤害。';}
    if(i===2){mechanic='在身后约 1 单位处放置 '+(f?'两座固定炮台，各持续 15 秒':'一座固定炮台，持续 25 秒')+'。每座拥有巧匠 '+pct(mech.towerPower[level(l)])+' 攻击力和 '+pct(mech.towerHP)+' 最大生命，可攻击全场敌人，使用巧匠的基础攻击间隔。';capstone='改为召唤两座炮台；每座基础持续时间由 25 秒降至 15 秒。';}
    break;

   case 'frostmage':
    if(i===0){mechanic='每次造成有效伤害，施加 '+ice.chillGain[level(l)]+' 点寒意，持续 15 秒；后续命中刷新。寒意满 100 点扣除 100 点、保留余量，使目标冻结 '+sec(ice.freezeSeconds[level(l)])+'。';capstone='触发冻结时额外造成 200% 攻击力伤害；这次伤害不叠寒意。';}
    if(i===1){mechanic='对最近的最多 2 名敌人施加极速冷却 6 秒。每秒各造成 '+pct(iceTick('skill',l))+' 攻击力伤害，并叠加一次寒意。基础冷却 12 秒。';capstone='战斗开始时立即释放一次，此次施法进入正常冷却。';}
    if(i===2){mechanic='锁定施法时存活敌人的站位中心，引导 '+(f?ice.fieldCapstoneSeconds:ice.fieldSeconds)+' 秒，在该点半径 3.5 内降下暴风雪。每秒对圈内敌人各造成 '+pct(iceTick('ult',l))+' 攻击力伤害，并叠加一次寒意。引导中不移动；被打断时风雪消失。';capstone='引导延长 2 秒，共 7 秒，多 2 次伤害与寒意。';}
    break;

   case 'stormcaller':
    if(i===0){mechanic='自身造成伤害时，使目标攻击速度降低 '+pct(wind.attackSlow[level(l)])+'，持续 5 秒；重复命中刷新。';capstone='同时使目标每秒自然回复的怒气减少 3 点，不影响攻击和受击回怒。';}
    if(i===1){mechanic='向目标方向释放长 3、宽 2 的劲风，直线贯穿战场。每个命中的敌人被击退最多 2 单位，并受到 '+pct(wind.gustDamage*g)+' 攻击力的伤害。冷却 8 秒。';capstone='每个命中的敌人额外失去最多 30 点怒气。';}
    if(i===2){mechanic='在存活敌人的站位中心生成半径 3 的气团，持续 2 秒。范围内敌人每秒被拉近 1 单位，每 0.5 秒受到 '+pct(windUltParts(l).tick)+' 攻击力的伤害；气团最后爆炸，造成 '+pct(windUltParts(l).burst)+' 攻击力的伤害并削减每个目标最多 '+(f?wind.vortexDrainPlus:wind.vortexDrain)+' 点怒气。';capstone='爆炸改为削减最多 50 点怒气；若将目标现有怒气扣至 0，额外造成 '+pct(windUltParts(l).extra)+' 攻击力的伤害并使其眩晕 3 秒。';}
    break;

   case 'gunslinger':
    mechanic=[
     '射程覆盖全场，开战起持续瞄准最远的敌人。普攻、快速飞弹、穿甲狙击分别积累 15、20、25 点热量；达到 100 点时，普攻速度降低 50%，持续 '+sec(gunslinger.cooling[l])+'，冷却完成后清零。',
     '蓄力后以银制弹单体造成 '+pct(total('skill',l))+' 攻击力的伤害；对现有护盾造成双倍伤害，剩余伤害正常扣生命。冷却 8 秒。',
     '狙击全场当前生命值最低的敌人，造成 '+pct(total('ult',l))+' 攻击力的伤害。命中存活目标后施加 '+sec(gunslinger.woundSeconds)+' 重伤：无法获得治疗或新护盾。'
    ][i];capstone='';break;
   case 'hunter':
    mechanic=['普攻暴击率 +'+pct(duo.basicCrit(l))+'，普攻暴击伤害 300%；主动技能暴击率 '+pct(duo.crit[l])+'、暴击伤害 150%。'+(f?'攻击力最高的其他存活友军也获得 +15% 暴击率。':''),
     '沿直线释放贯穿箭，对接触到的敌人各造成 '+pct(hunterPierceDamage(l))+' 攻击力的伤害。冷却 8 秒。'+(f?'命中的敌人额外眩晕 2 秒。':''),
     '向空中发射 8 支箭，每支造成 '+pct(hunterRainDamage(l))+' 攻击力的伤害。'+(f?'每支箭额外获得 20 个百分点的暴击率。':'')][i];
    capstone=['其他攻击力最高友军获得 15% 暴击率','命中眩晕 2 秒','箭雨每箭额外 +20 个百分点暴击率'][i];break;
   case 'warden':
    mechanic=['受到伤害时，有 25% 概率闪避。',
     '瞬移到当前生命值最低的敌人身后，攻击速度 +25%，持续 5 秒。冷却 8 秒。'+(f?'开战施放一次。':''),
     '瞬移到当前生命值最低的敌人身后并重击，造成 '+pct(total('ult',Math.min(4,l)))+' 攻击力的伤害。'+(f?'首击击杀后最多追加一次 '+pct(total('ult',4)*.5)+' 攻击力伤害。':'')][i];
    capstone=['暂未指定额外质变','开战立即施放一次','首击击杀后，对合法目标追加一次'][i];break;
   case 'ember':
    mechanic=[
      '每次命中叠加一层持续 2 秒的灼烧，每层独立。累计额外伤害：普攻为本次有效伤害的 '+pct(emberBurnRatio(l,'basic'))+'，主动技能为 '+pct(emberBurnRatio(l,'skill'))+'。',
      '向当前目标与其半径 3 内至多两名随机敌人各发一颗火球。每颗火球造成 '+pct(emberOrbDamage(l))+' 攻击力伤害，不随命中人数变化。冷却 8 秒。',
      '从自身向敌方后沿水平推出宽 4 单位的火浪，扫到的敌人各受 '+pct(emberWaveDamage(l))+' 攻击力伤害。'
    ][i];capstone='尚未指定额外质变';break;
   case 'paladin':
    mechanic=[
      '受到自身 1.6 单位内敌人的伤害降低 30%。',
      '开战及之后每 8 秒给自己 '+pct(supportAudit.paladinGuard(l)*EFFECT_BUDGET.shield)+' 攻击力的护盾，持续 '+sec(EFFECT_BUDGET.shieldSeconds)+'。'+(f?'同时给当前生命最低的另一名友军 '+pct(supportAudit.paladinExtraGuard*EFFECT_BUDGET.shield)+' 攻击力的护盾。':''),
      '为全体友军给予持续 '+sec(EFFECT_BUDGET.shieldSeconds)+'的护盾；每人固定 '+pct(supportAudit.paladinWard(l)*EFFECT_BUDGET.shield)+' 攻击力。护盾存在的每位友军每 2 秒各回复 '+pct(supportAudit.paladinPulse(l))+' 攻击力生命，最多四次。'+(f?'施加时全队无敌 2 秒。':'')
    ][i];capstone=['尚未指定额外质变','还给生命最低的另一名友军 '+pct(supportAudit.paladinExtraGuard*EFFECT_BUDGET.shield)+' 攻击力护盾','施加护盾时全队无敌 2 秒'][i];break;
   case 'nightwatch':
    mechanic=[
      '来自自己所嘲讽敌人的伤害降低 20%。此类有效受击有 20% 概率获得 '+pct(supportAudit.watchProcWard(l)*EFFECT_BUDGET.shield)+' 攻击力护盾，持续 '+sec(EFFECT_BUDGET.shieldSeconds)+'。',
      '嘲讽 2 单位内最近的敌人 10 秒；成功则获得 '+pct(supportAudit.watchActiveWard(l)*EFFECT_BUDGET.shield)+' 攻击力护盾，持续 '+sec(EFFECT_BUDGET.shieldSeconds)+'。冷却 15 秒。',
      '对自身半径 2.8 内敌人各造成 '+pct(supportAudit.watchQuake(l))+' 攻击力伤害并嘲讽 5 秒；命中前已经被嘲讽的目标额外眩晕 2.5 秒。'
    ][i];capstone='尚未指定额外质变';break;
   case 'druid':
    mechanic=[
      '每 5 秒给最前方的友军（含自身） '+pct(supportAudit.druidWard(l)*EFFECT_BUDGET.shield)+' 攻击力护盾，持续 '+sec(EFFECT_BUDGET.shieldSeconds)+'。'+(f?'并回复 45% 攻击力生命。':''),
      '给最前方的友军（含自身）回复 '+pct(supportAudit.druidHeal(l))+' 攻击力生命，并施加荆棘 10 秒；被近战敌人直接击中时，荆棘反刺 '+pct(supportAudit.druidThorn(l))+' 攻击力。冷却 15 秒。'+(f?'额外给第二靠前友军荆棘，每次反刺 '+pct(supportAudit.druidExtraThorn)+'。':''),
      '全场随机缠绕最多 '+(f?5:3)+' 名敌人 '+sec(druidVines(l)[0])+'，禁普攻不禁技能。'+'每人累计受到 '+out(druidVines(l)[1])+' 攻击力的伤害。'
    ][i];capstone=['套盾时额外治疗 45% 攻击力','荆棘扩至两个最靠前友军','最多缠绕 5 人，减为 3 秒；每人的伤害固定，不随实际命中人数改变'][i];break;
   case 'blossom':
    mechanic=[
      '普攻使命中目标易伤 '+pct(blossomVulnerability(l))+'，持续 5 秒。'+(f?'普攻分裂到最多三人，每发 50% 普攻伤害；副目标易伤 '+pct(blossomVulnerability(l)*.5)+'。':''),
      '使攻击力最高的敌人虚弱 7 秒，造成的伤害降低 '+pct(blossomWeakness(l))+'。冷却 8 秒。'+(f?'开战立即施放一次。':''),
      '使全场敌人沉睡 '+sec(blossomSleep(l))+'，最多 6 秒；不造成伤害，受伤不会惊醒，仍可净化。'
    ][i];capstone=['普攻分裂至额外两人，每发 50% 伤害','开战自动施放单体虚弱','沉睡最多 6 秒，无治疗增益'][i];break;
   case 'cleric':
    mechanic=[
      '每次完成普攻为生命比例最低的友军回复 '+pct(clericBasicHeal(l))+' 攻击力生命。'+(f?'自身造成的所有治疗提高 15%。':''),
      '为生命比例最低的友军立即回复 '+pct(supportAudit.clericBurst(l))+' 攻击力生命。冷却 8 秒。'+(f?'先清除该目标全部可净化的负面状态。':''),
      '全队 '+supportAudit.clericRegenSeconds+' 秒内每秒各回复 '+pct(supportAudit.clericPulse(l))+' 攻击力生命。'
    ][i];capstone=['自身施加的所有治疗 +15%','治疗前清除目标所有可净化的负面状态','尚未指定额外质变'][i];break;
  }
  // These capstones already run in the engine but their old mechanic text omitted them.
  if(f&&((id==='frostmage'||id==='tinkerer'||id==='stormcaller')&&i<2))mechanic+=' '+capstone;
  return Object.freeze({mechanic,capstone,budget:total(k,l),level:l});
 }
 function bardDescription(i,l){
  if(i===2){
   const duration=bard.chordDuration[l],pulses=Math.round(duration/bard.chordTick);
   const mechanic='原地引导 '+sec(duration)+'，每 '+sec(bard.chordTick)+' 演奏一次，共 '+pulses+' 次。按进攻、治疗、怒气顺序循环，不影响普攻轮奏。每次给最多 2 名不同的存活友方英雄同种音符，可选自己。优先照顾本次没收到该音符的人，进攻音符也优先未获得该攻击增益的英雄。怒气音符先选怒气未满者；没有足够的目标时也能给满怒者净化。每位接收者随机解除 1 项可净化的减益。和弦按自身等级结算：进攻提高 '+pct(chordNote(l).attack)+' 攻击力，治疗为诗人 '+pct(chordNote(l).heal)+' 攻击力，怒气恢复 '+Number(chordNote(l).rage.toFixed(2))+' 点。被硬控打断后停止。';
   const extra=bard.chordDuration[5]-bard.chordDuration[4];
   const capstone='引导延长 '+sec(extra)+'，总计 '+sec(bard.chordDuration[5])+'、'+Math.round(bard.chordDuration[5]/bard.chordTick)+' 次演奏。';
   return Object.freeze({mechanic,capstone,budget:total('ult',l),level:l});
  }
  const f=isCapstone(l),kind=i===0?'basic':'skill';
  const capstone=i===0?'同一种音符按原有优先顺序额外传给另一名友方英雄，最多覆盖 2 名不同目标。':'';
  const mechanic=i===0
   ? '每 '+bard.basicInterval+' 次普攻依次演奏进攻、治疗、怒气音符。进攻：攻击力最高的友军攻击力提高 '+pct(bard.attackNote[l])+'，基础持续 '+sec(bard.toneAttackSeconds)+'。治疗：生命比例最低的友军回复吟游诗人 '+pct(bard.passiveHealNote(l))+' 攻击力的生命。怒气：怒气最高且未满的友军回复 '+bard.rageNote[l]+' 点。三种音符都可选自己，不选机械。'+(f?capstone:'')
   : '自己和攻击力最高的另一名友方英雄攻击速度提高 '+pct(bard.haste[l])+'，基础持续 '+sec(bard.hasteSeconds)+'。没有其他存活英雄时只对自己生效。基础冷却 '+sec(bard.songCooldown)+'。';
  return Object.freeze({mechanic,capstone,budget:total(kind,l),level:l});
 }
 function bareDescription(id,slot,lv){
  const i=typeof slot==='number'?slot:({basic:0,passive:0,skill:1,small:1,ult:2})[slot];
  if(id==='bard'&&(i===0||i===1||i===2))return bardDescription(i,level(lv));
  if(redesign[id]&&Number.isInteger(i)&&i>=0&&i<3)return redesignDescription(id,i,level(lv));
  if(!motifs[id]?.[i])return null;
  const capstone=motifs[id][i][1],kind=['basic','skill','ult'][i],l=level(lv),budget=total(kind,l),f=isCapstone(l);
  const raw=authoredTotal(kind,l);
  const mechanic=i===0?describeBasic(id,raw,f,l):i===1?describeSkill(id,raw,f,l)+
   (id==='frostmage'?'基础冷却 8 秒，由被动「冰脉」缩短。':'冷却 '+sec(cooldownSeconds(id,l))+'。'):describeUlt(id,raw,f);
  return Object.freeze({mechanic,capstone,budget,level:l});
 }
 // Timing metadata is shared by gameplay copy and the workbench. Values
 // are base authored durations, before leader buffs; instant events have no
 // independent status duration. Projectile travel follows actual distance.
 function skillTiming(id,slot,lv,en=false){
  const l=level(lv),f=isCapstone(l),i=typeof slot==='number'?slot:({basic:0,passive:0,skill:1,small:1,ult:2})[slot];
  const bilingual=(zh,eng)=>en?eng:zh;
  const table={
   warden:[['常驻','Always active'],['急速5秒','Haste 5s'],['瞬时重击','Instant strike']],
   hunter:[['常驻','Always active'],f?['命中眩晕2秒','Stun 2s on hit']:['弹道命中即结算','On projectile impact'],['8箭间隔0.065秒，飞行时间随距离','8 arrows at 0.065s intervals; travel varies']],
   ember:[['每层灼烧2秒','Burn 2s per stack'],['命中灼烧2秒','Burn 2s on hit'],['火浪行进随距离；每层灼烧2秒','Wave travel varies; Burn 2s per stack']],
   paladin:[['常驻','Always active'],['护盾8秒','Shield 8s'],[f?'护盾8秒，每2秒回复；无敌2秒':'护盾8秒，每2秒回复',f?'Shield 8s; heal every 2s; invulnerable 2s':'Shield 8s; heal every 2s']],
   gunslinger:[['过热:'+gunslinger.cooling[l]+'秒','Overheat: '+gunslinger.cooling[l]+'s'],['弹道命中即结算','On projectile impact'],['重伤5秒','Wound 5s']],
   frostmage:[['寒意15秒；冻结'+ice.freezeSeconds[l]+'秒','Chill 15s; Freeze '+ice.freezeSeconds[l]+'s'],['持续6秒，每秒1次','6s, every 1s'],['引导'+(f?7:5)+'秒，每秒1次','Channel '+(f?7:5)+'s; every 1s']],
   cleric:[['每次普攻即时治疗','Instant heal per basic'],['即时治疗','Instant heal'],['持续10秒，每秒1次','10s; every 1s']],
   axeman:[['常驻，随生命动态变化','Always active; scales with HP'],['易伤8秒','Vulnerability 8s'],['旋斩2秒，每0.5秒1次','Spin 2s; every 0.5s']],
   swordsman:[['每'+(f?4:5)+'次出手即时回复','Instant heal every '+(f?4:5)+' strikes'],['反击'+swordsman.counterDuration[l]+'秒','Counter stance '+swordsman.counterDuration[l]+'s'],['无敌1.4秒，每0.2秒1击','Invulnerable 1.4s; strike every 0.2s']],
   druid:[['每5秒触发；护盾8秒','Every 5s; Shield 8s'],['荆棘10秒；即时治疗','Thorns 10s; instant heal'],['缠绕'+druidVines(l)[0]+'秒','Bind '+druidVines(l)[0]+'s']],
   bard:[['每3次普攻；进攻音符6秒','Every 3 basics; attack note 6s'],['急速8秒','Haste 8s'],['引导'+bard.chordDuration[l]+'秒，每0.5秒一拍','Channel '+bard.chordDuration[l]+'s; every 0.5s']],
   nightwatch:[['减伤常驻；触发护盾8秒','Always active; triggered Shield 8s'],['嘲讽10秒；护盾8秒','Taunt 10s; Shield 8s'],['嘲讽5秒；条件眩晕2.5秒','Taunt 5s; conditional Stun 2.5s']],
   captain:[['每层朗姆酒10秒；每秒回血','Rum 10s per stack; heal every 1s'],['朗姆酒10秒','Rum 10s'],['航行随距离；朗姆酒10秒；眩晕'+captain.shipStun[l]+'秒','Travel varies; Rum 10s; Stun '+captain.shipStun[l]+'s']],
   alchemist:[['药剂10秒','Brew 10s'],['各药剂10秒','Each brew 10s'],[f?'即时爆炸；药剂刷新至10秒':'即时爆炸',f?'Instant blast; refresh brews to 10s':'Instant blast']],
   blossom:[['易伤5秒','Vulnerability 5s'],['虚弱7秒','Weakness 7s'],['沉睡'+Number(blossomSleep(l).toFixed(2))+'秒','Sleep '+Number(blossomSleep(l).toFixed(2))+'s']],
   witchdoctor:[['每层中毒'+(f?8:6)+'秒','Poison '+(f?8:6)+'s per stack'],['回春6秒，每秒1次；附毒按被动时长','Rejuvenation 6s; every 1s; poison follows passive'],[f?'即时引爆；新增毒层按被动时长':'即时引爆',f?'Instant burst; new stacks follow passive duration':'Instant burst']],
   tinkerer:[['常驻；满级召唤延长5秒','Always active; max rank extends summon life by 5s'],['机甲30秒；嘲讽5秒','Mech 30s; Taunt 5s'],['每座炮台'+(f?15:25)+'秒','Each turret '+(f?15:25)+'s']],
   stormcaller:[['减攻速5秒','Attack Slow 5s'],['穿越场地；命中即时击退','Travels across field; instant knockback'],[f?'涡旋2秒，每0.5秒1次；条件眩晕3秒':'涡旋2秒，每0.5秒1次',f?'Vortex 2s, every 0.5s; conditional Stun 3s':'Vortex 2s; every 0.5s']]
  };
  const row=table[id]?.[i];if(!row)return '';
  const detail=bilingual(row[0],row[1]);
  const cooldown=i===1?bilingual('基础冷却 '+cooldownSeconds(id,l)+' 秒','Base cooldown '+cooldownSeconds(id,l)+'s'):i===2?bilingual('100怒气释放，无固定冷却','100 Rage; no fixed cooldown'):bilingual('被动触发，无独立冷却','Passive trigger; no separate cooldown');
  return detail+bilingual('；','; ')+cooldown+bilingual('。','.');
 }
 function describe(id,slot,lv){
  const base=bareDescription(id,slot,lv);if(!base)return base;
  const timing=skillTiming(id,slot,lv);
  return Object.freeze({...base,mechanic:base.mechanic+(timing?' 时序：'+timing:'')});
 }
 const upgrades=new Map();
 function nextUpgrade(id,slot,current){
  const currentLevel=level(current),key=id+':'+slot+':'+currentLevel;
  if(upgrades.has(key))return upgrades.get(key);
  const before=describe(id,slot,currentLevel)?.mechanic;
  if(!before)return null;
  for(let destination=currentLevel+1;destination<=skillCap;destination++){
   const after=describe(id,slot,destination)?.mechanic;
   if(after&&after!==before){const result=Object.freeze({from:currentLevel,to:destination,before,after});upgrades.set(key,result);return result;}
  }
  upgrades.set(key,null);return null;
 }
 return Object.freeze({EFFECT_BUDGET,dotPremium,channelPremium,sustainedBenefitPremium,emberBurnRatio,factors,skillCap,passiveScale,paladinDamageShare,level,isCapstone,tiers,total,authoredTotal,effectScale,spread,multiFactor:spread,smallCooldown:cooldownSeconds,wardenLeech,damageTaken,damageBonus,attackPassive,clericBasicHeal,duo,gunslinger,wind,windUltParts,ice,iceTick,mech,alchemy,captain,rumDamageFactor,axeman,witchdoctor,bard,chordNote,swordsmanLeaderAttack,swordsman,redesign,redesignGrowth,emberOrbDamage,emberWaveDamage,hunterPierceDamage,hunterRainDamage,blossomVulnerability,blossomWeakness,blossomSleep,druidVines,support,supportAudit,act,run:act,describe,skillTiming,nextUpgrade});
})();
const HeroCombatBudget=PaperHeroBudget;
if(typeof module!=='undefined')module.exports=PaperHeroBudget;
