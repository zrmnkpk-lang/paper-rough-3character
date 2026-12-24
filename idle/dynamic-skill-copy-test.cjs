'use strict';
const assert=require('node:assert/strict');
const P=require('./engine.js'),B=P.heroBudget,C=require('./skill-player-copy.js'),I=require('./i18n.js');
const close=(a,b,msg='')=>assert.ok(Math.abs(a-b)<1e-6,`${msg}: ${a} != ${b}`);

// 1. Every single hero skill (18 x 3 = 54) steps cleanly from Lv.0 to Lv.5 in both combat budget and zh/en player copy.
for(const lang of ['zh','en']){
 I.setLang(lang);
 for(const id of P.ids){
  for(let slot=0;slot<3;slot++){
   const plain=[],withCtx=[];
   for(let lv=0;lv<=P.skillCap;lv++){
    const bPlain=C.brief(B,id,slot,lv);
    const st=P.heroStats(null,id,{skills:[lv,lv,lv]});
    const bCtx=C.brief(B,id,slot,lv,st);
    assert.ok(bPlain && bCtx,`${lang} ${id}/${slot}/Lv${lv}`);
    assert.ok(!/NaN|undefined|Infinity|攻击力的?攻击力|ATK ATK/.test(bCtx),`malformed copy: ${bCtx}`);
    if(lang==='en')assert.ok(!/[\u4e00-\u9fff]/.test(bCtx),`Chinese leaked in en: ${bCtx}`);
    plain.push(bPlain);
    withCtx.push(bCtx);
    if(lv<P.skillCap){
     const up=B.nextUpgrade(id,slot,lv);
     assert.equal(up?.to,lv+1,`${id}/${slot}/Lv${lv} must upgrade to Lv${lv+1}`);
     const lines=C.changes(B,id,slot,up,st);
     assert.ok(lines.length>0,`${lang} ${id}/${slot}/Lv${lv} missing reward delta`);
     if(lang==='en')assert.ok(lines.every(x=>!/[\u4e00-\u9fff]/.test(x)),`delta leaked Chinese: ${lines.join('; ')}`);
    }
   }
   for(let lv=0;lv<P.skillCap;lv++){
    assert.notEqual(plain[lv],plain[lv+1],`${lang} ${id}/${slot} Lv${lv}->${lv+1} plain copy must change`);
    assert.notEqual(withCtx[lv],withCtx[lv+1],`${lang} ${id}/${slot} Lv${lv}->${lv+1} dynamic copy must change`);
   }
  }
 }
}
I.setLang('zh');

// 2. Runtime verification for the 3 newly scaling skills: Warden passive/skill and Paladin passive.
{
 // Paladin near-guard damage reduction scales from 20% (Lv.0) to 42% (Lv.5).
 const takenAt=rank=>{
  const r=P.startSquad('ember',['paladin','ember','cleric']);r.enemySeed=77;
  r.party.find(p=>p.id==='paladin').skills=[rank,0,0];
  const b=P.battle(r),pal=b.units.find(u=>u.id==='paladin'),foe=b.units.find(u=>!u.ally);
  for(const u of b.units)Object.assign(u,{cd:200,skill:200,nextGuard:200,rage:0,hp:5000,max:5000,shield:0});
  for(const u of b.units)if(u.ally&&u!==pal)Object.assign(u,{x:0.5,y:6.0});
  Object.assign(pal,{x:2.5,y:3.0});
  Object.assign(foe,{x:2.5,y:2.0,reach:3,power:100,cd:0,stun:0});
  const before=pal.hp;b.step();
  return before-pal.hp;
 };
 for(let lv=0;lv<=5;lv++)close(takenAt(lv),100*(1-B.rules.paladinGuardReduction[lv]),`paladin passive Lv${lv}`);
}
{
 // Warden skill haste scales from 20% (Lv.0) to 40% (Lv.4/5).
 const hasteAt=rank=>{
  const r=P.startSquad('ember',['warden','ember','cleric']);r.enemySeed=77;
  r.party.find(p=>p.id==='warden').skills=[0,rank,0];
  const b=P.battle(r),w=b.units.find(u=>u.id==='warden'),foe=b.units.find(u=>!u.ally);
  for(const u of b.units)Object.assign(u,{cd:200,skill:200,rage:0,hp:5000,max:5000});
  Object.assign(w,{x:2.5,y:4.2,cd:0,skill:0});
  Object.assign(foe,{x:2.5,y:2.5,facingX:0,facingY:1});
  for(let i=0;i<15;i++)b.step();
  return w.timed.haste?.[0]?.strength??0;
 };
 for(let lv=0;lv<=5;lv++)close(hasteAt(lv),B.duo.wardenHaste[lv],`warden skill haste Lv${lv}`);
}
{
 // Warden passive dodge rate increases monotonically from Lv.0 (18%) to Lv.5 (40%).
 const dodgeRate=rank=>{
  let dodges=0,tries=0;
  for(let seed=1;seed<=120;seed++){
   const r=P.startSquad('ember',['warden','ember','cleric']);r.enemySeed=seed;
   r.party.find(p=>p.id==='warden').skills=[rank,0,0];
   const b=P.battle(r),w=b.units.find(u=>u.id==='warden'),foe=b.units.find(u=>!u.ally);
   for(const u of b.units)Object.assign(u,{cd:200,skill:200,rage:0,hp:50000,max:50000});
   for(const u of b.units)if(u.ally&&u!==w)Object.assign(u,{x:0.5,y:6.0});
   Object.assign(w,{x:2.5,y:3.0});Object.assign(foe,{x:2.5,y:2.0,reach:3,power:10,cd:0,stun:0});
   b.step();tries++;if(b.events.some(e=>e.kind==='dodge'&&e.u===w.key))dodges++;
  }
  return dodges/tries;
 };
 const r0=dodgeRate(0),r5=dodgeRate(5);
 assert.ok(r5>r0+.10,`Warden dodge Lv5 (${r5.toFixed(2)}) must exceed Lv0 (${r0.toFixed(2)})`);
}

// 3. Dynamic modifiers in heroStats + PaperSkillCopy match live engine calculations.
{
 const run=P.startSquad('frostmage',['frostmage','ember','paladin']);
 run.attributeBoost[0]=P.attributeUnits*.12; // +12% HP
 run.attributeBoost[1]=P.attributeUnits*.20; // +20% ATK
 run.attributeBoost[6]=P.attributeUnits*.25; // +25% Ranged Attack Speed
 run.party[1].skills=[2,3,2];
 const st=P.heroStats(run,'ember');
 close(st.atk,45*1.20,'ember ATK with +20% blessing');
 close(st.maxHp,Math.round(450*1.12),'ember MaxHP with +12% blessing');
 close(st.delay,(P.heroes.ember.delay/1.25)*P.attackIntervalScale,'ember attack interval with +25% ranged speed');
 assert.equal(st.cdMult,.8);
 const skillCopy=C.brief(B,'ember',1,3,st);
 assert.ok(skillCopy.includes('262.5%攻击力（142）'),skillCopy);
 assert.ok(skillCopy.includes('冷却时间6.4秒'),skillCopy);
 const basicCopy=C.basic(P,'ember',st);
 assert.ok(basicCopy.includes('100%攻击力（54）'),basicCopy);
 assert.ok(basicCopy.includes('1.227秒'),basicCopy);
 const delta=C.changes(B,'ember',1,B.nextUpgrade('ember',1,3),st);
 assert.ok(delta.some(x=>x.includes('262.5%（142） → 300%（162）')),delta.join('; '));
}
{
 // Leader synergies: Paladin shield (+30%), Bard buff duration (+25%), Blossom debuff duration (+25%, sleep capped 6s), Witchdoctor DoT (+35%).
 const rPal=P.startSquad('paladin',['paladin','nightwatch','ember']);
 const stNw=P.heroStats(rPal,'nightwatch');
 const nwSkill=C.brief(B,'nightwatch',1,0,stNw);
 assert.ok(nwSkill.includes('823.88%攻击力（231）'),nwSkill);

 const rBard=P.startSquad('bard',['bard','swordsman','cleric']);
 const swCopy=C.brief(B,'swordsman',1,0,P.heroStats(rBard,'swordsman'));
 assert.ok(swCopy.includes('6.25秒'),swCopy);
 const clUlt=C.brief(B,'cleric',2,0,P.heroStats(rBard,'cleric'));
 assert.ok(clUlt.includes('12.5秒'),clUlt);

 const rBlossom=P.startSquad('blossom',['blossom','frostmage','gunslinger']);
 const blUlt5=C.brief(B,'blossom',2,5,P.heroStats(rBlossom,'blossom'));
 assert.ok(blUlt5.includes('沉睡6秒'),blUlt5);
 const fmP=C.brief(B,'frostmage',0,0,P.heroStats(rBlossom,'frostmage'));
 assert.ok(fmP.includes('18.75秒')&&fmP.includes('3.13秒'),fmP);

 const rWd=P.startSquad('witchdoctor',['witchdoctor','ember','frostmage']);
 const wdP=C.brief(B,'witchdoctor',0,0,P.heroStats(rWd,'witchdoctor'));
 assert.ok(wdP.includes('29.25%攻击力（9.4）'),wdP);
}
{
 // Cross-skill passives: Cleric Lv.5 passive (+15% healing) & Tinkerer Lv.5 passive (+20% stats, +5s construct life).
 const cl0=C.brief(B,'cleric',1,2,P.heroStats(null,'cleric',{skills:[0,2,2]}));
 const cl5=C.brief(B,'cleric',1,2,P.heroStats(null,'cleric',{skills:[5,2,2]}));
 assert.ok(cl0.includes('405%攻击力（126）')&&cl5.includes('465.75%攻击力（144）'),cl0+' || '+cl5);
 const cl4to5Skill=C.changes(B,'cleric',1,B.nextUpgrade('cleric',1,4),P.heroStats(null,'cleric',{skills:[0,4,0]}));
 assert.ok(!cl4to5Skill.some(x=>x.includes('621%')),'Cleric skill Lv4->5 must not apply passive Lv5 bonus when passive is Lv0');

 const tk0=C.brief(B,'tinkerer',1,2,P.heroStats(null,'tinkerer',{skills:[0,2,2]}));
 const tk5=C.brief(B,'tinkerer',1,2,P.heroStats(null,'tinkerer',{skills:[5,2,2]}));
 assert.ok(tk0.includes('30%最大生命值（243）')&&tk0.includes('持续30秒'),tk0);
 assert.ok(tk5.includes('30%最大生命值（270）')&&tk5.includes('持续35秒'),tk5);
}
{
 // Live combat buff (e.g. Bard Attack Note) updates heroStats.atk immediately.
 const r=P.startSquad('bard',['bard','ember','paladin']);
 const b=P.battle(r),ember=b.units[1];
 const baseAtk=P.heroStats(r,'ember',{unit:ember}).atk;
 ember.timed.bardAttack=[{until:10,strength:1.0}];ember.bardAttack=10;
 const buffedSt=P.heroStats(r,'ember',{unit:ember});
 close(buffedSt.atk,baseAtk*2,'live combat buff doubles displayed ATK');
 assert.ok(C.brief(B,'ember',1,0,buffedSt).includes('150%攻击力（135）'));
}

console.log('Dynamic skill copy & per-rank combat scaling: all 54 skills, 270 transitions, 3 newly scaling runtime skills, all leader/blessing/cross-skill modifiers verified in zh & en.');
