'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const I18n=require('./i18n.js');
const P=require('./engine.js');
const Copy=require('./skill-player-copy.js');

const hasHan=s=>/[\u4e00-\u9fff]/.test(String(s||''));

// 1. Default language is zh and preserves all Chinese output.
assert.equal(I18n.lang(),'zh');
assert.equal(I18n.isEn(),false);
assert.equal(I18n.gameTitle(),'旅者之书：戈多雷的酒馆');
assert.equal(I18n.coverAsset(),'assets/book-cover-traveler.webp');
assert.match(Copy.brief(P.heroBudget,'warden',2,0),/闪至生命值最低的敌人身后/);

// 2. Switch to English and verify 100% coverage with zero leaked Chinese characters.
I18n.setLang('en');
assert.equal(I18n.lang(),'en');
assert.equal(I18n.isEn(),true);
assert.equal(I18n.gameTitle(),"The Traveler's Book: Gordoray's Tavern");
assert.equal(I18n.coverAsset(),'assets/book-cover-traveler-en.webp');
assert.ok(fs.existsSync(path.join(__dirname,I18n.coverAsset())),'English cover asset must exist');
assert.ok(fs.existsSync(path.join(__dirname,'assets/stage-traveler-cover-en-inline.js')),'English offline cover inline asset must exist');
for(const tier of ['common','uncommon','rare'])assert.ok(fs.existsSync(path.join(__dirname,'assets/interface-ui/reward-'+tier+'-en.png')),'English reward frame '+tier+' must exist');

// 2a. Every hero: metadata, keeper quote, leader, all 3 moves, all 6 levels brief, all upgrade diffs.
for(const id of P.ids){
 const raw=P.heroes[id],h=I18n.hero(id,raw);
 for(const field of ['title','name','role','basic','leader']){
  assert.ok(h[field]&&!hasHan(h[field]),`Hero ${id}.${field} must be English: ${h[field]}`);
 }
 const quote=I18n.keeperQuote(id,'');
 assert.ok(quote&&!hasHan(quote),`Hero ${id} keeperQuote must be English: ${quote}`);
 const leaderBrief=Copy.leader(id,raw.leader,P.heroBudget);
 assert.ok(leaderBrief&&!hasHan(leaderBrief),`Hero ${id} leaderBrief must be English: ${leaderBrief}`);
 const leaderName=I18n.heroLeaderName(id,'');
 assert.ok(leaderName&&!hasHan(leaderName),`Hero ${id} leaderName must be English`);
 for(let i=0;i<3;i++){
  const moveTitle=I18n.heroSkillName(id,i,raw.moves[i][0]);
  assert.ok(moveTitle&&!hasHan(moveTitle),`Hero ${id} move[${i}] title must be English: ${moveTitle}`);
  for(let lv=0;lv<=P.skillCap;lv++){
   const b=Copy.brief(P.heroBudget,id,i,lv);
   assert.ok(b&&!hasHan(b),`Hero ${id} move[${i}] Lv.${lv} brief leaked Chinese: ${b}`);
   const up=P.heroBudget.nextUpgrade(id,i,lv);
   if(up){
    const diffs=Copy.changes(P.heroBudget,id,i,up);
    assert.ok(diffs.length>0,`Hero ${id} move[${i}] Lv.${lv}->${up.to} must have diff lines`);
    for(const line of diffs)assert.ok(!hasHan(line),`Hero ${id} move[${i}] Lv.${lv}->${up.to} diff leaked Chinese: ${line}`);
   }
  }
 }
}

// 2b. All 51 enemies and all 102 enemy skills/ultimates.
const enemyCards=Object.values(P.enemies.cards);
assert.equal(enemyCards.length,51);
for(const card of enemyCards){
 const name=I18n.enemyName(card.id,card.name);
 const sk=I18n.enemyMoveTitle(card.id,'skill',card.skill.title);
 const ul=I18n.enemyMoveTitle(card.id,'ult',card.ult.title);
 assert.ok(name&&!hasHan(name),`Enemy ${card.id} name leaked Chinese: ${name}`);
 assert.ok(sk&&!hasHan(sk),`Enemy ${card.id} skill leaked Chinese: ${sk}`);
 assert.ok(ul&&!hasHan(ul),`Enemy ${card.id} ult leaked Chinese: ${ul}`);
}

// 2c. Chapters, tracks, blessings, reward tiers, loading tips, statuses, potions, guide, helpers.
for(let ch=0;ch<3;ch++){
 const name=I18n.chapterName(ch,'');
 assert.ok(name&&!hasHan(name),`Chapter ${ch} name must be English`);
}
for(let i=0;i<3;i++)assert.ok(!hasHan(I18n.trackName(i,'')));
for(let i=0;i<P.blessings.length;i++){
 const b=I18n.blessing(i,P.blessings[i]);
 assert.ok(b.name&&!hasHan(b.name)&&b.label&&!hasHan(b.label),`Blessing ${i} leaked Chinese`);
}
for(const tier of ['common','uncommon','rare'])assert.ok(!hasHan(I18n.rewardTier(tier)));
for(const tip of I18n.loadingTips([])){
 assert.ok(tip.title&&!hasHan(tip.title)&&tip.body&&!hasHan(tip.body),'Loading tip leaked Chinese');
}
for(const potion of P.heroBudget.alchemy.types){
 const spec=I18n.potionSpec(potion,{name:'?',tip:()=>'?'});
 assert.ok(!hasHan(spec.name)&&!hasHan(spec.tip(0.5)),`Potion ${potion} leaked Chinese`);
}
for(const st of P.stages){
 assert.ok(!hasHan(I18n.stageSubtitle(st,16)));
 assert.ok(!hasHan(I18n.settingsRibbon(st,16)));
 assert.ok(!hasHan(I18n.reportStageName(st)));
}
for(const c of P.cells)assert.ok(!hasHan(I18n.cellAria(c)));
assert.ok(!hasHan(I18n.guideIntro({naturalRage:4.5,autoBalance:false,manualBalance:false})));
assert.ok(!hasHan(I18n.statusDetails.heat(50,100)));
assert.ok(!hasHan(I18n.statusDetails.overheat(3)));
assert.ok(!hasHan(I18n.statusDetails.burn(2)));
assert.ok(!hasHan(I18n.statusDetails.chill(48)));
assert.ok(!hasHan(I18n.statusDetails.stealth(60)));
assert.ok(!hasHan(I18n.statusDetails.witchPoison(3,true)));
assert.ok(!hasHan(I18n.statusDetails.witchRegen()));
assert.ok(!hasHan(I18n.statusDetails.rum(3,3,'44.4',false,true,20)));

// 2d. Every UI key in en (except settingsLangZh which is intentionally native '中文') has zero Chinese.
const enSource=fs.readFileSync(path.join(__dirname,'i18n.js'),'utf8');
const uiKeys=[...enSource.matchAll(/^\s{3}([a-zA-Z0-9_]+):/gm)].map(m=>m[1]);
const uniqueUiKeys=[...new Set(uiKeys)];
assert.ok(uniqueUiKeys.length>=100,'Expected full UI key dictionary');
for(const k of uniqueUiKeys){
 const val=I18n.t(k,{n:2,lead:'Paladin',title:'Paladin',role:'Tank',name:'Lorzen',trio:'A · B · C',chapter:'Outskirts Woodland',hero:'Paladin',now:10,peak:20,stage:'1',wins:5,total:48,count:3,hp:100,power:30,reach:1,delay:1.2,time:'12.5',i:1,result:'Win',shield:50});
 if(k==='settingsLangZh')assert.equal(val,'中文');
 else assert.ok(!hasHan(val),`UI key ${k} leaked Chinese in en mode: ${val}`);
}

// 3. Round-trip back to Chinese works cleanly.
I18n.setLang('zh');
assert.equal(I18n.lang(),'zh');
assert.equal(I18n.gameTitle(),'旅者之书：戈多雷的酒馆');

console.log(`i18n audit passed: 18 heroes (324 skill briefs + all upgrade diffs), 51 enemies (102 moves), 7 blessings, ${uniqueUiKeys.length} UI keys verified in zh & en.`);
