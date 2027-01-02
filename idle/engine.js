/* Shared deterministic rules. Board cells are numbered row-major from the far edge. */
const Paper = (() => {
 const enemies=typeof module==='undefined'?PaperEnemies:require('./enemy-data.js');
 const heroBudget=typeof module==='undefined'?HeroCombatBudget:require('./hero-combat-budget.js');
 const {chapterSize}=enemies;
 const eventCatalog=typeof module==='undefined'?PaperEventData:require('./event-data.js');
 const relicCatalog=typeof module==='undefined'?PaperRelicData:require('./relic-data.js');
 const {gunslinger,wind,ice,mech,alchemy,captain:captainKit,axeman:axeKit,witchdoctor:witchKit,bard:bardKit,swordsman:swordKit}=heroBudget;
 const rules=heroBudget.rules;
 const heroes = {}, legacyHeroHP=new Map(), priorHeroHP=new Map(), defaultHeroHP=new Map();
 const healthVersion=2,heroHPScale=heroBudget.EFFECT_BUDGET.hpAttackRatio/20, fullBoardReach=10; // editable numeric sentinel for Gunslinger
 function hero(id,name,title,role,hp,power,delay,reach,leader,basic,...moves){
   const scaledHP=Math.round(hp*heroHPScale);
   legacyHeroHP.set(id,hp);priorHeroHP.set(id,Math.round(hp*25/20));defaultHeroHP.set(id,scaledHP);
   heroes[id]={id,name,title,role,hp:scaledHP,power,delay,reach,leader,basic,moves};
 }
 hero('warden','薇拉·诺克特','夜巡者','近战 · 收割',430,40,.85,1.15,'夜行令｜全队对半血以下目标伤害 +25%','弯月斩',
 ['血月','造成伤害回复 8% 生命，每级 +3%','同时治疗最虚弱友军'],
 ['折影','突袭血量最低的敌人，造成 170% 伤害，每级 +30%','命中后获得 2 秒无敌'],
 ['夜幕终曲','对残血敌人造成 380% 伤害，每级 +60%','击杀后立即再斩另一人']);
 hero('hunter','伊莱恩·星枝','星弦猎手','远程 · 连击',310,34,.85,4,'林间回声｜全队普攻间隔缩短 12%','星矢',
 ['引弦','每第 3 次普攻伤害 +60%，每级 +20%','同时眩晕目标 1 秒'],
 ['穿星','射出 180% 强击，每级 +30%','星矢跳向另一个敌人'],
 ['落星雨','连发 4 次 95% 星矢，每级每支 +15%','每箭溅射周边敌人 50% 伤害']);
 hero('ember','皮平·温斯洛','烬火祭司','远程 · 爆发',300,45,1.18,3.5,'余烬誓言｜全队技能伤害提高 20%','孤焰',
 ['蓄火','每次普攻额外回怒 3 点，每级 +2','每次普攻同时为另一位队友回怒 8 点'],
 ['弹焰','火球爆炸造成 135% 范围伤害，每级 +25%','弹向另一人并再次爆炸'],
 ['焚天','烈焰覆盖全场敌人，造成 200% 伤害，每级 +35%','点燃全场，2 秒后再爆燃 100%']);
 hero('paladin','洛岑·维岚','圣骑士','前排 · 守护',725,29,1.1,1.16,'晨光礼赞｜全队入场获得 15% 生命护盾','盾锋',
 ['铁誓','受到伤害降低 14%，每级 +4%','为其他友军分担 20% 伤害'],
 ['裂日','造成 140% 伤害并晕眩 1 秒，每级 +25%','扩展至附近所有敌人'],
 ['晨誓壁垒','全队获得 18% 生命护盾，每级 +4%','全队额外无敌 2 秒']);
 hero('gunslinger','伊凡·铎林','火枪手','远程 · 狙击',345,51,1.25,fullBoardReach,'','普通弹');
 hero('frostmage','塞蕾娜·霜镜','冰法师','后排 · 控场',330,32,1.03,3.5,'初霜｜全队初始怒气 25','冰棱',
 ['冰脉','小技能冷却缩短 0.5 秒，每级再减 0.4 秒','入场立即施放小技能'],
 ['霜锁','锁定攻击最高的敌人，造成 150% 伤害并眩晕 1.5 秒，每级 +25%','同时锁定攻击次高者'],
 ['永冬','全体敌人受到 130% 伤害并眩晕 1.5 秒，每级 +25%','清空全体敌人的怒气']);
 hero('cleric','苔纱·艾温','神官','后排 · 治愈',350,31,1,3.5,'新芽｜全队最大生命 +12%','圣言',
 ['滋养','每次普攻治疗最虚弱友军，数值为攻击的 22%，每级 +6%','改为治疗全队'],
 ['祷告','治疗最虚弱友军，回复攻击力的 200%，每级 +35%','同时为其附加等量护盾'],
 ['春日回响','全队回复攻击力的 185%，每级 +35%','额外复苏一位阵亡友军至 40% 生命']);
 hero('axeman','格伦·断岩','巨斧手','前排 · 吸血与范围输出',610,41,1.24,1.2,'','劈斩');
 hero('swordsman','岚·渡川','剑客','近战 · 反击与单体连斩',410,33,.74,1.17,'','斜切');
 hero('druid','茵萝·林深','德鲁伊','半远程 · 续航',385,33,1.08,2.2,'森息｜全队普攻回复自身最大生命的 2%','棘刺',
 ['叶衣','普攻获得攻击力 25% 的护盾，每级 +8%','同时保护血量最低的其他队友'],
 ['藤缚','造成 130% 伤害并束缚 1.5 秒，每级 +25%','同时束缚周边敌人'],
 ['常青','全队每秒恢复攻击力 60% 的生命，持续 4 秒，每级 +10%','每次治疗同时生成等量护盾']);
 hero('bard','弥音·夏尔','吟游诗人','远程 · 增益与治疗',335,31,1.05,3.5,'余音悠长｜担任队长时，己方增益状态持续时间延长 25%','拨弦',
 ['轮奏','每三次普攻依次送出攻击、治疗、怒气音符','同种音符额外送给另一名符合条件的英雄'],
 ['进攻之歌','自己与攻击力最高的另一名队友获得急速',''],
 ['和弦','引导期间每 0.5 秒按轮奏顺序送出两个同种音符，每位接收者随机解除一项减益','引导时间额外延长 1 秒']);
 hero('nightwatch','奥伦·长灯','守夜人','近战 · 控制与前排',755,28,1.14,1.18,'守望誓约｜全队近战最大生命 +15%','灯杖击',
 ['不眠','每三次普攻获得最大生命 7% 的护盾，每级 +2%','同时眩晕目标 1 秒'],
 ['鸣钟','单体造成 145% 伤害，每级 +25%，嘲讽目标 3 秒','嘲讽扩展至全体敌人'],
 ['长夜禁行','周围敌人受到 170% 伤害，每级 +30%，眩晕 2 秒','额外获得最大生命 25% 的护盾']);
 hero('captain','罗安·潮生','船长','近战 · 回怒与治疗',620,35,1.13,1.2,'','浪斩');
 hero('alchemist','妮珂·铜蓝','炼金学徒','半远程 · 炼药与减益',425,33,1,2.2,'','试剂弹');
 hero('blossom','莉露·露蕊','精灵花仙','远程 · 减益与治疗',320,30,.98,3.5,'花信｜全队攻击易伤目标时回复实际伤害的 12%','花针',
 ['萎香','普攻施加 15% 易伤，持续 1 秒，每级延长 0.4 秒','同时治疗最虚弱友军，回复攻击力的 40%'],
 ['荆花','攻击生命比例最高的敌人造成 140% 伤害，每级 +30%，施加易伤 4 秒','同时为全体敌人施加易伤 4 秒'],
 ['百花归梦','全体敌人易伤 5 秒，全队回复攻击力的 155%，每级 +30%','另为最虚弱友军回复其最大生命的 20%']);
 hero('witchdoctor','乌铎·雾骨','巫医','远程 · 持续毒伤与治疗',365,32,1.08,3.5,'','灵火');
 hero('tinkerer','拜伦·铜齿','巧匠','半远程 · 防御与召唤输出',500,32,1.14,2.2,'精工｜全队技能与被动产生的护盾 +25%','铆钉',
 ['补片','每两次普攻为最虚弱友军附加攻击力 60% 的护盾，每级 +15%','自己若不是目标也获得同额护盾'],
 ['棘轮夹','对目标造成 145% 伤害，每级 +30%，眩晕 1.2 秒','同时眩晕攻击最高的另一名敌人'],
 ['折叠城垒','全队获得攻击力 165% 的护盾，每级 +35%','全队额外减伤 30% 持续 3 秒']);
 hero('stormcaller','席岚·云脊','飓风术士','远程 · 增益、减益与输出',315,39,1.15,3.5,'风眼｜全队攻击眩晕目标时伤害 +25%','风刃',
 ['积风','每第三次普攻伤害 +55%，每级 +15%','同时眩晕目标 1 秒'],
 ['逆卷','对目标及附近敌人造成 120% 伤害，每级 +25%，眩晕 0.8 秒','同时清空这些敌人的怒气'],
 ['暴风之眼','全体敌人受到 170% 伤害，每级 +35%，眩晕 1 秒','对仍存活的攻击最高者追加 180% 伤害']);
 // Update the public-facing title and descriptions without touching base stats or saved skill slots.
 const elfRoster=new Set(['druid','blossom','hunter','frostmage','warden']);
 for(const [id,[leader,...names]] of Object.entries(heroBudget.redesign)){
  heroes[id].leader=leader.split('｜')[0]+'｜'+heroBudget.leaderSummary(id);
  heroes[id].moves=names.map((name,i)=>{const d=heroBudget.describe(id,i,1);return [name,d.mechanic,d.capstone]});
 }
 for(const id of elfRoster)heroes[id].faction='elf';
 const ids=Object.keys(heroes),chapters=['宫外林地','宫城石板广场','烬冠王庭'],tracks=['被动','小技能','大招'];
 const skillCap=heroBudget.skillCap;
 const rewardTiers=Object.freeze(['common','uncommon','rare']);
 const rewardOdds=Object.freeze([[60,30,10],[50,35,15],[40,40,20]].map(Object.freeze));
 const attributeUnits=1000000,uncappedAttributeMultiplier=1.15;
 // The first three indices are part of the save format; only append new blessings.
 const blessings=Object.freeze([
  {name:'长明灯',label:'全队最大生命',rate:.03,legacyRate:.035,icon:'lantern'},
  {name:'日之锋',label:'全队攻击力',rate:.03,icon:'sunpillar'},
  {name:'蝶之舞',label:'全队怒气获取',rate:.03,icon:'moth'},
  {name:'远星之锋',label:'远程英雄攻击力',rate:.034,icon:'sunpillar',role:'ranged'},
  {name:'近锋誓言',label:'近战英雄攻击力',rate:.036,icon:'sunpillar',role:'melee'},
  {name:'守壁之心',label:'近战英雄最大生命',rate:.045,icon:'lantern',role:'melee'},
  {name:'追风之弦',label:'远程英雄攻速',rate:.034,icon:'moth',role:'ranged'}
 ].map(Object.freeze));
 const team=Object.freeze(blessings.map(q=>q.label));
 // Drafts change the playable range, not which role a blessing applies to.
 const meleeRoster=new Set(ids.filter(id=>heroes[id].reach<2));
 const oldBlessingLevel=(r,i)=>Math.min(5,Math.max(0,Math.floor(Number(r.boost?.[i])||0)));
 const safeUnits=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const boostValue=(r,i)=>safeUnits(r.attributeBoost?.[i])/attributeUnits;
 const attributeDeltaUnits=(i,rarity)=>Math.round((blessings[i]?.rate??0)*
   (rarity==='uncommon'?uncappedAttributeMultiplier:1)*attributeUnits);
 const blessingDelta=(i,rarity)=>attributeDeltaUnits(i,rarity)/attributeUnits;
 const offerRarity=o=>o.id==='team'?(o.rarity==='uncommon'?'uncommon':'common'):rewardTiers[o.i];
 // Each chapter is a fixed sequence of 19 regular pages and one boss page.
 // Event IDs and background assets are independent, so future events can replace
 // the placeholder content without changing progression or the shared book frame.
 const eventPages=eventCatalog.eventPages;
 const eventDefinitions=Object.freeze(Object.fromEntries(eventPages.flatMap((pages,ch)=>Object.entries(pages).map(([n,type])=>{
  const id='ch'+(ch+1)+'-event-'+n;
  const theme=['forest','town','palace'][ch];
  const background=theme==='town'?'assets/event-scenes/recruit-town.webp':theme==='palace'?'assets/vista-throne-ruins.webp':'assets/spread-forest-art.webp';
  const foreground=theme==='town'?['assets/scenery/city-left.webp','assets/scenery/city-right.webp']:theme==='palace'?['assets/scenery/palace-left.webp','assets/scenery/palace-right.webp']:['assets/popup-pine-left.webp','assets/popup-pine-right.webp'];
  return [id,Object.freeze({id,type,theme,background,foreground:Object.freeze(foreground),requiredParty:type==='recruit'?ch+3:null})];
 }))));
 const stages=chapters.flatMap((name,ch)=>Array.from({length:chapterSize},(_,i)=>{
  const eventType=eventPages[ch][i+1]||'battle',eventId=eventType==='battle'?null:'ch'+(ch+1)+'-event-'+(i+1);
  return Object.freeze({name,ch,n:i+1,boss:i===chapterSize-1,eventType,eventId});
 }));
 // Retain original tile IDs and world centers; only the playable mask changes.
 const legacyCells=[];
 const addCell=(row,depth)=>legacyCells.push(Object.freeze({
  id:legacyCells.length,row,depth,ally:depth>=3,col:7-(depth+1),
  x:row*.87,y:depth+.25-(row&1)*.5
 }));
 for(let depth=0;depth<6;depth++)for(let row=0;row<5;row++)addCell(row,depth);
 for(const depth of [-1,6])for(let row=0;row<5;row++)addCell(row,depth);
 for(let depth=-1;depth<=6;depth++)addCell(5,depth);
 // Neutral border tiles are traversable in combat, but no unit can deploy on them.
 const cells=Object.freeze(legacyCells.filter(c=>c.row>0&&c.depth!==6&&!((c.row&1)&&c.depth===-1))
  .map(c=>(c.row===2||c.row===4)&&c.depth===2?Object.freeze({...c,neutral:true}):c));
 const deployCells=cells.filter(c=>!c.neutral),legalIds=new Set(deployCells.map(c=>c.id));
 const isAllyCell=i=>legalIds.has(i)&&legacyCells[i].ally;
 const pos=i=>({x:legacyCells[i].x,y:legacyCells[i].y});
 const arena=Object.freeze({x0:.87,x1:5*.87,y0:-.75,y1:6.25});
 function nearestFree(original,ally,taken){
  if(legalIds.has(original)&&legacyCells[original].ally===ally&&!taken.has(original))return original;
  const from=legacyCells[original]||{x:2.61,y:ally?4:1};
  return deployCells.filter(c=>c.ally===ally&&!taken.has(c.id))
   .sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y)||a.id-b.id)[0].id;
 }
 // Tiny deterministic assignment cache: formations depend only on role order
 // and stage rotation, not card ID/strength or transient combat state.
 const enemyFormations=new Map();
 function enemyFormation(cards,stage){
  const lines=[3,2,4,1,5],offset=stage%lines.length,key=offset+':'+cards.map(q=>+q.far).join('');
  if(enemyFormations.has(key))return enemyFormations.get(key);
  const candidates=deployCells.filter(q=>!q.ally&&q.depth>=0);
  const selected=[];
  function ranked(i,threshold){
   const depth=cards[i].far?0:1,row=lines[(offset+i)%lines.length];
   return candidates.filter(q=>!selected.includes(q))
    .map(q=>{const distance=selected.length?Math.min(...selected.map(p=>Math.hypot(p.x-q.x,p.y-q.y))):Infinity;
     return {q,distance,depth:Math.abs(q.depth-depth),shared:selected.some(p=>p.row===q.row),row:Math.abs(q.row-row)};})
    .filter(o=>o.distance>=threshold)
    .sort((a,b)=>a.depth-b.depth||Number(a.shared)-Number(b.shared)||
     Math.min(b.distance,1.75)-Math.min(a.distance,1.75)||a.row-b.row||a.q.id-b.q.id);
  }
  function assign(i,threshold){
   if(i===cards.length)return true;
   for(const {q} of ranked(i,threshold)){
    selected.push(q);if(assign(i+1,threshold))return true;selected.pop();
   }
   return false;
  }
  // Backtrack only when a greedy choice would leave crowded last units.
  // These are at most five heroes; relaxed fallback remains legal.
  if(!assign(0,1.22))assign(0,0);
  const ids=Object.freeze(selected.map(q=>q.id));enemyFormations.set(key,ids);return ids;
 }
 function repairPartyCells(r){
  if(!Array.isArray(r?.party))return;
  const taken=new Set(),fix=[];
  for(const q of r.party)if(isAllyCell(q.cell)&&!taken.has(q.cell))taken.add(q.cell);else fix.push(q);
  for(const q of fix){q.cell=nearestFree(q.cell,true,taken);taken.add(q.cell)}
 }
 const HEX_X=.58;
 const outline=[[-HEX_X,0],[-HEX_X*.5,.5],[HEX_X*.5,.5],[HEX_X,0],[HEX_X*.5,-.5],[-HEX_X*.5,-.5]];
 function insideArena(x,y){
  return cells.some(c=>{const v=Math.abs(y-c.y),u=Math.abs(x-c.x);return v<=.500001&&u+HEX_X*v<=HEX_X+.000001});
 }
 function constrainArena(u){
  if(insideArena(u.x,u.y))return;
  let best=Infinity,px=u.x,py=u.y;
  for(const c of cells)for(let i=0;i<outline.length;i++){
   const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length],dx=bx-ax,dy=by-ay;
   const t=Math.max(0,Math.min(1,((u.x-c.x-ax)*dx+(u.y-c.y-ay)*dy)/(dx*dx+dy*dy)));
   const x=c.x+ax+t*dx,y=c.y+ay+t*dy,d=(x-u.x)**2+(y-u.y)**2;
   if(d<best){best=d;px=x+(c.x-x)*.00001;py=y+(c.y-y)*.00001}
  }
  u.x=px;u.y=py;
 }
 // Only the active chapter is drawn; completed chapters retain their saved
 // slots and future chapters stay undecided until the transition.
 function chapterBoss(r,ch=stages[r.stage]?.ch){
  if(!r||!enemies.bossPools[ch])return null;
  if(!Array.isArray(r.bossChoices))r.bossChoices=Array(chapters.length).fill(null);
  const current=enemies.bossSlot(ch,r.bossChoices[ch]);
  if(current)return current;
  const chosen=enemies.chooseBoss(ch,r.enemySeed);
  r.bossChoices[ch]=chosen.id;
  return chosen;
 }
 function migrateBossChoices(r){
  const ch=stages[r.stage]?.ch;
  if(ch==null)return;
  const legacy=!Array.isArray(r.bossChoices);
  if(legacy)r.bossChoices=Array(chapters.length).fill(null);
  // Old saves had fixed bosses. Preserve all reached chapters in those saves,
  // including a fight or reward at the chapter end. New runs roll immediately.
  for(let i=0;i<ch;i++)if(!enemies.bossSlot(i,r.bossChoices[i]))r.bossChoices[i]=enemies.bossPools[i][0].id;
  if(legacy)r.bossChoices[ch]=enemies.bossPools[ch][0].id;
  chapterBoss(r,ch);
 }
 // Preserve completed chapters, active reward choices and already recruited allies.
 function migrate(r){
  if(!r||!Number.isInteger(r.stage)||!Array.isArray(r.party))return r;
  repairPartyCells(r);
  initEconomy(r);
  // Preserve already unlocked capstones from the four-upgrade schema.
  // Existing pending Lv.4 reward choices still award the new numeric Lv.4.
  for(const p of r.party)if(Array.isArray(p.skills)){
   p.skills=p.skills.map(l=>!r.skillProgressionVersion&&l===4?skillCap:heroBudget.level(l));
  }
  r.skillProgressionVersion=1;
  const oldBoosts=Array.isArray(r.boost)&&r.boost.length<blessings.length&&!r.blessingVersion;
  const oldHealth=(r.healthVersion||0)<healthVersion;
  const oldHpLevel=oldBlessingLevel(r,0);
  const oldRewards=!r.rewardTierVersion,oldSkillRewards=(r.effectiveSkillRewardVersion??0)<2;
  r.attributeBoost=Array.isArray(r.attributeBoost)?blessings.map((_,i)=>safeUnits(r.attributeBoost[i])):
    blessings.map((b,i)=>Math.round(oldBlessingLevel(r,i)*(b.legacyRate??b.rate)*attributeUnits));
  delete r.boost;
  r.rewardTierVersion=1;
  const oldCaptain=!r.captainRedesignVersion&&['cleric','nightwatch'].includes(r.lead);
  const oldMech=!r.mechVersion;
  if(oldBoosts||oldHealth||oldCaptain||oldMech){
   // Rescale from the actual previous cap once, preserving wounds and deaths.
   // An explicit local HP draft remains an absolute override, not a scaled stat.
   for(const p of r.party){
    const h=heroes[p.id];
    if(!h||!Number.isFinite(p.hp)||!oldBoosts&&!oldHealth&&!oldCaptain&&p.id!=='tinkerer')continue;
    const melee=meleeRoster.has(p.id);
    const oldLeader=oldCaptain?(r.lead==='cleric'?.12:(oldBoosts?h.reach<2:melee)?.15:0):0;
    const oldBase=oldHealth&&h.hp===defaultHeroHP.get(p.id)?(r.healthVersion?priorHeroHP:legacyHeroHP).get(p.id):h.hp;
    const oldBlessings=oldBoosts?oldHpLevel*.1:boostValue(r,0)+(melee?boostValue(r,5):0);
    const oldMax=Math.round(oldBase*(1+oldBlessings+oldLeader)*(oldMech?1:mechStat(p))),newMax=maxHP(r,p);
    p.hp=p.hp<=0?0:Math.min(newMax,Math.max(1,Math.round(p.hp/Math.max(1,oldMax)*newMax)));
   }
  }
  r.blessingVersion=1;r.healthVersion=healthVersion;r.captainRedesignVersion=1;r.mechVersion=1;
  const finish=()=>{
   migrateBossChoices(r);
   if(oldRewards&&r.phase==='reward'&&stages[r.stage]?.boss){
    if(r.stage===stages.length-1){r.phase='end';r.offer=[]}
    else if(r.party.length&&r.party.every(p=>heroes[p.id]&&Array.isArray(p.skills))) {
     // Rebuild only old pending boss rewards; other pending choices remain intact.
     let seed=(r.enemySeed||1)^r.stage;
     const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
     r.offer=drawRewards(r,next);
     if(!r.offer.length)advanceReward(r,next);
    }
   }
   if(oldSkillRewards&&r.phase==='reward'&&stages[r.stage]?.eventType==='battle'&&r.party.length&&r.party.every(p=>heroes[p.id]&&Array.isArray(p.skills))){
    let seed=(r.enemySeed||1)^r.stage^8551;
    const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const existing=Array.isArray(r.offer)?r.offer:[];
    // Keep saved blessings and useful destinations. Only replace offers that
    // no longer improve the current skill. Do not change completed upgrades.
    const lost=existing.flatMap(o=>{
     if(o?.id==='team')return blessings[o.i]&&(!stages[r.stage]?.boss)?[o]:[];
     const member=o&&r.party.find(p=>p.id===o.id),calc=member&&(!stages[r.stage]?.boss||o.i===2)&&heroBudget.nextUpgrade(o.id,o.i,member.skills[o.i]);
     return calc?[{...o,lv:calc.to,rarity:rewardTiers[o.i]}]:[];
    });
    if(lost.length<existing.length||!existing.length){
     const fill=drawRewards(r,next).filter(o=>!lost.some(p=>p.id===o.id&&p.i===o.i));
     lost.push(...fill.slice(0,Math.max(0,(existing.length||3)-lost.length)));
    }
    r.offer=lost;
    if(!lost.length)advanceReward(r,next);
   }
   r.effectiveSkillRewardVersion=2;
   if(r.phase==='event')ensureEvent(r);
   return r;
  };
  if(r.campaign===4)return finish();
  const oldLengths=r.campaign===3?[16,16,16]:r.campaign===2?[13,13,13]:[11,9,9];
  function oldPage(index){
   if(!Number.isInteger(index)||index<0)return null;
   let rem=index;
   for(let ch=0;ch<oldLengths.length;ch++){
    if(rem<oldLengths[ch])return {ch,ordinal:rem,boss:rem===oldLengths[ch]-1};
    rem-=oldLengths[ch];
   }
   return null;
  }
  // Translate by combat ordinal, not by absolute page number. New story pages
  // before the current fight are treated as already visited. No old rewards or
  // recruits are discarded; the old fifteenth regular fight maps to the last
  // regular page (or the boss if it is still awaiting deployment).
  function convert(index,phase){
   const old=oldPage(index);if(!old)return index;
   const {ch,ordinal,boss}=old,list=stages.filter(s=>s.ch===ch);
   if(phase==='recruit'&&r.party.length>=3){
    const recruit=list.find(s=>s.eventType==='recruit');
    if(recruit)return ch*chapterSize+recruit.n-1;
   }
   if(boss)return ch*chapterSize+chapterSize-1;
   const regular=list.filter(s=>s.eventType==='battle'&&!s.boss);
   if(ordinal>=regular.length&&phase==='deploy')return ch*chapterSize+chapterSize-1;
   return ch*chapterSize+regular[Math.min(ordinal,regular.length-1)].n-1;
  }
  r.stage=convert(r.stage,r.phase);
  if(Array.isArray(r.reports))r.reports.forEach(q=>{q.stage=convert(q.stage,q.result==='win'?'reward':undefined)});
  if(r.stage===stages.length-1&&r.phase==='reward'){r.phase='end';r.offer=[]}
  r.wins=r.stage+Number(['reward','end'].includes(r.phase));
  if(!Number.isInteger(r.enemySeed))r.enemySeed=seedForRun();
  r.campaign=4;
  return finish();
 }
 const seedForRun=()=>Math.floor(Math.random()*4294967296);
 const isLate=r=>r.party.length===4&&r.phase==='recruit';
 function run(lead,excluded=[]){const r=initEconomy({campaign:4,skillProgressionVersion:1,enemySeed:seedForRun(),lead,party:[],excluded:[...new Set((excluded||[]).filter(id=>heroes[id]&&id!==lead))],attributeBoost:blessings.map(()=>0),rewardTierVersion:1,effectiveSkillRewardVersion:2,blessingVersion:1,healthVersion,captainRedesignVersion:1,mechVersion:1,stage:0,phase:'recruit',offer:[],wins:0});chapterBoss(r,0);return r;}
 const mechStat=p=>p.id==='tinkerer'?1+mech.ascension[heroBudget.level(p.skills?.[0])]:1;
 const maxHP=(r,p)=>{
  const melee=meleeRoster.has(p.id);
  return Math.round(heroes[p.id].hp*(1+boostValue(r,0)+(melee?boostValue(r,5):0)+relicValue(r,'maxHpMult'))*mechStat(p));
 };
 function heroStats(r,id,opts={}){
  const h=heroes[id];if(!h)return null;
  const partyMember=r?.party?.find(q=>q.id===id);
  const skills=(opts.skills||partyMember?.skills||[0,0,0]).map(l=>heroBudget.level(l));
  const melee=meleeRoster.has(id);
  const lead=opts.lead!==undefined?opts.lead:(r?.lead??null);
  const boost=idx=>(r&&!opts.ignoreRunBoosts?boostValue(r,idx):0);
  const mechMult=id==='tinkerer'?1+mech.ascension[skills[0]]:1;
  const relic=kind=>r&&!opts.ignoreRunBoosts?relicValue(r,kind):0;
  const maxHp=Math.round(h.hp*(1+boost(0)+(melee?boost(5):0)+relic('maxHpMult'))*mechMult);
  const baseAtk=h.power*(1+boost(1)+boost(melee?4:3)+relic('attackMult'))*mechMult*(lead==='swordsman'&&melee?1+heroBudget.swordsmanLeaderAttack:1)*(r&&!opts.ignoreRunBoosts?Math.max(0,1+modifierValue(r,'allyAttackMult')):1);
  const unit=opts.unit&&opts.unit.id===id&&opts.unit.ally?opts.unit:null;
  const atk=unit?unit.power:baseAtk;
  const hp=unit?Math.max(0,Math.round(unit.hp)):(partyMember?partyMember.hp:maxHp);
  const attackSpeedBonus=(melee?0:boost(6))+relic('attackSpeedMult');
  const baseDelay=h.delay*attackIntervalScale;
  const delay=(h.delay/(1+attackSpeedBonus))*attackIntervalScale;
  const distanceAura=lead==='gunslinger'&&!melee;
  const fullBoard=id==='gunslinger'&&h.reach===fullBoardReach;
  const reach=fullBoard?fullBoardReach:h.reach+(distanceAura?gunslinger.extraReach:0);
  const rageGainMult=1+boost(2);
  return {
   id,melee,fullBoard,skills,lead,
   baseHp:h.hp,maxHp,hp,
   baseAtk:h.power,atk,
   baseDelay,delay,
   baseReach:h.reach,reach,
   rageGainMult,elf:elfRoster.has(id),
   cdMult:lead==='frostmage'?ice.cooldownMultiplier:1,
   shieldMult:(lead==='tinkerer'?1+rules.tinkererLeaderShield:1)*(lead==='paladin'?1+rules.paladinLeaderShield:1),
   druidElfBonus:id==='druid'&&lead==='druid'?1+rules.druidElfBonus:1,
   healMult:id==='cleric'&&heroBudget.isCapstone(skills[0])?1+rules.clericCapHealBonus:1,
   dotMult:lead==='witchdoctor'?1+witchKit.dotBonus:1,
   buffDurMult:lead==='bard'?1+bardKit.buffBonus:1,
   debuffDurMult:lead==='blossom'?1+rules.blossomLeaderDuration:1,
   summonExtraLife:id==='tinkerer'&&heroBudget.isCapstone(skills[0])?mech.extraLife:0
  };
 }
 function pick(a,rng=Math.random,count=3){
  a=a.slice();const out=[];while(a.length&&out.length<count)out.push(a.splice(Math.floor(rng()*a.length),1)[0]);return out;
 }
 const drawLeads=rng=>pick(ids,rng,6);
 const recruitPool=r=>{
  const skip=new Set([...r.party.map(p=>p.id),...(Array.isArray(r.excluded)?r.excluded:[])]);
  return ids.filter(x=>!skip.has(x));
 };
 function addMember(r,id){
  const p={id,skills:Array(3).fill(isLate(r)?1:0)};
  repairPartyCells(r);
  p.cell=(heroes[id].reach<2?[17,16,18,15,19]:[26,28,22,25,29]).find(c=>isAllyCell(c)&&!r.party.some(q=>q.cell===c))
   ??nearestFree(heroes[id].reach<2?17:26,true,new Set(r.party.map(q=>q.cell)));
  p.hp=maxHP(r,p);r.party.push(p);
 }
 function startSquad(lead,members,offer=[]){
  const unique=[...new Set((members||[]).filter(id=>heroes[id]))];
  if(!heroes[lead]||unique.length!==3||!unique.includes(lead))return null;
  if(Array.isArray(offer)&&offer.length&&!unique.every(id=>offer.includes(id)))return null;
  const excluded=Array.isArray(offer)?offer.filter(id=>heroes[id]&&!unique.includes(id)):[];
  const r=run(lead,excluded);
  for(const id of [lead,...unique.filter(id=>id!==lead)])addMember(r,id);
  r.phase='deploy';r.offer=[];
  return r;
 }
 function join(r,id,rng){
  if(!heroes[id]||r.party.length>=5||r.party.some(p=>p.id===id)||r.phase!=='recruit'||(r.party.length?r.offer.indexOf(id)<0:id!==r.lead))return false;
  addMember(r,id);
  if(r.party.length<3)r.offer=pick(recruitPool(r),rng);
  else if(stages[r.stage]?.eventType==='recruit')completePage(r,rng);
  else{r.phase='deploy';r.offer=[]}return true;
 }
 function place(r,id,cell){
  if(r.phase!=='deploy'||!isAllyCell(cell))return false;
  const p=r.party.find(q=>q.id===id),other=r.party.find(q=>q.cell===cell);
  if(!p)return false;if(other)other.cell=p.cell;p.cell=cell;return true;
 }
 function pool(r){
  const parties=new Set(r.party.map(q=>meleeRoster.has(q.id)?'melee':'ranged'));
  const teamChoices=blessings.flatMap(({role},i)=>!role||parties.has(role)?
    rewardTiers.slice(0,2).map(rarity=>({id:'team',i,rarity})):[]);
  return teamChoices.concat(r.party.flatMap(p=>p.skills.flatMap((lv,i)=>{
   const next=heroBudget.nextUpgrade(p.id,i,lv);
   return next?[{id:p.id,i,lv:next.to,rarity:rewardTiers[i]}]:[];
  })));
 }
 function drawRewards(r,rng=Math.random){
  const stage=stages[r.stage];
  if(!stage||stage.eventType!=='battle'||r.stage===stages.length-1)return [];
  let available=pool(r);
  if(stage.boss)return pick(available.filter(o=>o.rarity==='rare'),rng);
  const weights=rewardOdds[stage.ch],out=[];
  while(out.length<3&&available.length){
   const buckets=rewardTiers.map(t=>available.filter(o=>o.rarity===t));
   const weight=buckets.map((b,i)=>b.length?weights[i]:0);
   let roll=rng()*weight.reduce((a,b)=>a+b,0),tier=weight.findLastIndex(w=>w>0);
   for(let i=0;i<weight.length;i++)if((roll-=weight[i])<0){tier=i;break}
   const choice=pick(buckets[tier],rng,1)[0];
   out.push(choice);
   // Do not show two different values of the same attribute in one offer.
   available=available.filter(o=>o.id!==choice.id||o.i!==choice.i);
  }
  return out;
 }
 // Separate deterministic streams for gameplay economy (never reuse combat RNG).
 function initEconomy(r){
  const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  r.economyVersion=1;r.gold=integer(r.gold);
  if(!r.goldStats||typeof r.goldStats!=='object')r.goldStats={earned:0,spent:0};
  r.goldStats.earned=integer(r.goldStats.earned);r.goldStats.spent=integer(r.goldStats.spent);
  r.relics=Array.isArray(r.relics)?[...new Set(r.relics.filter(id=>relicCatalog.get(id)))]:[];
  r.relicPity=Math.min(9,integer(r.relicPity));
  r.modifiers=Array.isArray(r.modifiers)?r.modifiers.filter(m=>m&&typeof m.id==='string'&&Number.isFinite(m.value)&&m.remainingBattles>0):[];
  r.visitedEvents=Array.isArray(r.visitedEvents)?[...new Set(r.visitedEvents)]:[];
  r.activeEvent=r.activeEvent&&r.activeEvent.stage===r.stage?r.activeEvent:null;
  r.pendingRewards=Array.isArray(r.pendingRewards)?r.pendingRewards:[];
  r.eventRewardProgress=r.eventRewardProgress||null;
  r.lastBattleLoot=r.lastBattleLoot||null;
  return r;
 }
 function stageRng(r,purpose){
  let hash=2166136261;
  for(const ch of String(purpose))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return enemies.seeded(((r.enemySeed??101)^hash)>>>0,r.stage);
 }
 function relicValue(r,type){return relicCatalog.value(r?.relics||[],type)||0}
 function modifierValue(r,type){return (r?.modifiers||[]).filter(m=>m.effectType===type&&m.remainingBattles>0).reduce((v,m)=>v+m.value,0)}
 function economyGold(r,amount){
  amount=Math.round(amount);
  if(!Number.isSafeInteger(amount)||r.gold+amount<0||!Number.isSafeInteger(r.gold+amount))return false;
  r.gold+=amount;
  if(amount>=0)r.goldStats.earned+=amount;else r.goldStats.spent-=amount;
  return true;
 }
 function grantRelic(r,id,changes,allowPlaceholder=false){
  if(!id||r.relics.includes(id)||!relicCatalog.get(id)||(!allowPlaceholder&&id.startsWith('placeholder'))){
   economyGold(r,60);changes?.push({type:'gold',amount:60,compensation:true});return null;
  }
  const caps=r.party.map(p=>maxHP(r,p));
  r.relics.push(id);
  // Preserve wounds proportionally when a relic increases the cap.
  r.party.forEach((p,i)=>{const cap=maxHP(r,p);if(p.hp>0&&cap!==caps[i])p.hp=Math.min(cap,Math.max(1,Math.round(p.hp*cap/caps[i])))});
  changes?.push({type:'relic',id});
  // Future catalog entries can declare a single immediate acquisition hook;
  // the unique ID guard above prevents repeated grants after reload or purchase.
  const acquired=relicCatalog.get(id);
  if(acquired.hook==='onAcquire'){
   if(acquired.effectType==='acquireGold'&&acquired.value>0){
    const amount=Math.round(acquired.value);if(economyGold(r,amount))changes?.push({type:'gold',amount});
   }else if(acquired.effectType==='acquireHealPct'&&acquired.value>0){
    for(const p of r.party){const cap=maxHP(r,p);p.hp=Math.min(cap,p.hp+Math.round(cap*acquired.value));}
    changes?.push({type:'hp',percent:acquired.value});
   }
  }
  return id;
 }
 function ensureEvent(r){
  if(r.phase!=='event')return null;
  initEconomy(r);
  const st=stages[r.stage];
  if(!st||st.eventType==='battle')return null;
  if(r.activeEvent)return r.activeEvent;
  const base={stage:r.stage,id:st.eventId,type:st.eventType,resolved:false,chosenOptionId:null,resultSummary:null,shopItems:[]};
  if(st.eventType==='shop'){
   base.id=eventCatalog.shop.id;
   base.shopItems=eventCatalog.shopItems(pool(r),stageRng(r,'shop'),r.relics,r.stage);
  }else if(st.eventType==='story'){
   const story=eventCatalog.drawStory(st.ch,r.visitedEvents,stageRng(r,'story'));
   if(story)base.id=story.id;
   else{base.type='fallback';base.resolved=true}
  }else{base.type='fallback';base.resolved=true}
  r.activeEvent=base;
  return base;
 }
 function optionEffects(r,effects,rng,changes,result,source){
  for(const e of effects||[]){
   switch(e.type){
    case 'deltaGold':{
     const amount=e.amount??(e.min+Math.floor(rng()*(e.max-e.min+1)));
     if(!economyGold(r,amount))throw new Error('Insufficient gold');
     changes.push({type:'gold',amount});break;
    }
    case 'partyHpPercent':{
     for(const p of r.party){
      const hp=maxHP(r,p),delta=Math.round(hp*e.percent);
      if(delta<0){if(p.hp>0)p.hp=Math.max(Math.min(p.hp,e.minHp??1),p.hp+delta)}
      else if(delta>0)p.hp=Math.min(hp,p.hp+delta);
     }
     changes.push({type:'hp',percent:e.percent});break;
    }
    case 'applyModifier':{
     const data={id:e.id,kind:e.kind,effectType:e.effectType||e.stat,value:e.value,remainingBattles:e.battles,sourceEventId:source,name:e.name,description:e.description,nameKey:e.nameKey,descKey:e.descKey,icon:e.icon};
     const existing=r.modifiers.find(m=>m.id===e.id);
     if(existing){existing.remainingBattles=e.stack==='max'?Math.max(existing.remainingBattles,e.battles):existing.remainingBattles+e.battles;Object.assign(data,existing)}
     else r.modifiers.push(data);
     changes.push({type:'modifier',...data});break;
    }
    case 'grantBlessings':
     for(let i=0;i<e.count;i++)r.pendingRewards.push({rarity:e.rarity,source:'event',eventId:source,offer:null});
     changes.push({type:'blessing',rarity:e.rarity,count:e.count});break;
    case 'grantRelic':
     for(let i=0;i<(e.count??1);i++)grantRelic(r,e.relicId||relicCatalog.draw(r.relics,rng),changes);
     break;
    case 'randomBranch':{
     let n=rng()*e.outcomes.reduce((v,o)=>v+o.weight,0);
     const branch=e.outcomes.find(o=>(n-=o.weight)<0)||e.outcomes.at(-1);
     if(branch){if(branch.resultText)result.text=branch.resultText;optionEffects(r,branch.effects,rng,changes,result,source)}
     break;
    }
    case 'noop':break;
    default:throw Error('Unknown event effect '+e.type);
   }
  }
 }
 function chooseEventOption(r,optionId){
  const a=ensureEvent(r);
  if(!a||a.type!=='story'||a.resolved)return false;
  const option=eventCatalog.events[a.id]?.options.find(o=>o.id===optionId);
  if(!option||!eventCatalog.eligible(option,r.gold))return false;
  // Resolve on a copy so invalid event data cannot partially spend gold or HP.
  const next=JSON.parse(JSON.stringify(r));
  const result={text:option.resultText,changes:[]};
  try{optionEffects(next,option.effects,stageRng(r,'option:'+a.id+':'+optionId),result.changes,result,a.id)}catch(err){console.warn('Could not resolve event',err);return false;}
  next.activeEvent.resolved=true;next.activeEvent.chosenOptionId=optionId;next.activeEvent.resultSummary=result;
  if(!next.visitedEvents.includes(a.id))next.visitedEvents.push(a.id);
  Object.assign(r,next);return true;
 }
 function shopPrice(r,item){return item&&Number.isFinite(item.basePrice)?relicCatalog.price(item.basePrice,r.relics||[]):null}
 function buyShopItem(r,itemId){
  const a=ensureEvent(r);
  if(!a||a.type!=='shop'||a.resolved)return false;
  const item=a.shopItems.find(x=>x.id===itemId);
  if(!item||item.sold||item.empty||item.unavailable||item.disabled)return false;
  const price=shopPrice(r,item);
  if(!Number.isSafeInteger(price)||r.gold<price)return false;
  if(item.type==='relic'){
   if(!item.relicId||r.relics.includes(item.relicId)||!relicCatalog.get(item.relicId))return false;
   if(!economyGold(r,-price))return false;
   grantRelic(r,item.relicId,null,true);
  }else if(item.type==='blessing'){
   if(!validOffer(r,item.offer))return false;
   if(!economyGold(r,-price))return false;
   applyOffer(r,item.offer);
  }else return false;
  item.sold=true;item.paidPrice=price;return true;
 }
 function leaveShop(r,rng){
  const a=ensureEvent(r);if(!a||a.type!=='shop')return false;
  a.resolved=true;completePage(r,rng);return true;
 }
 function enterPage(r,rng){
  r.offer=[];r.activeEvent=null;r.pendingRewards=[];r.eventRewardProgress=null;
  const st=stages[r.stage];
  chapterBoss(r,st.ch);
  if(st.eventType==='battle'){r.phase='deploy';return}
  const event=eventDefinitions[st.eventId];
  if(event.type==='recruit'&&r.party.length<5&&r.party.length<=event.requiredParty){
   r.offer=pick(recruitPool(r),rng);
   if(r.offer.length){r.phase='recruit';return}
  }
  r.phase='event';ensureEvent(r);
 }
 function advanceReward(r,rng){
  r.offer=[];
  if(r.wins>=stages.length){r.phase='end';return}
  r.stage++;enterPage(r,rng);
 }
 function completePage(r,rng){
  r.wins=r.stage+1;
  advanceReward(r,rng);
 }
 function startEventReward(r,rng){
  while(r.pendingRewards.length){
   const entry=r.pendingRewards[0];
   if(!entry.offer){
    // If a declared rarity is exhausted, compensate with its exact gold value instead of misleadingly relabeling offers.
    const matching=pool(r).filter(x=>x.rarity===entry.rarity);
    const offer=[];let possible=matching.slice(),next=stageRng(r,'event-reward:'+r.eventRewardProgress.claimed);
    while(offer.length<3&&possible.length){const o=pick(possible,next,1)[0];offer.push(o);possible=possible.filter(p=>p.id!==o.id||p.i!==o.i);}
    entry.offer=offer;
   }
   if(entry.offer.length){r.phase='reward';r.offer=entry.offer;return true}
   economyGold(r,eventCatalog.prices[entry.rarity]||50);r.pendingRewards.shift();r.eventRewardProgress.claimed++;
  }
  completePage(r,rng);return true;
 }
 function completeEvent(r,rng){
  const a=ensureEvent(r);
  if(!a)return false;
  if(a.type==='shop')return leaveShop(r,rng);
  if(!a.resolved)return false;
  if(r.pendingRewards.length){
   r.eventRewardProgress={total:r.pendingRewards.length,claimed:0};
   return startEventReward(r,rng);
  }
  completePage(r,rng);return true;
 }
 function win(r,b,rng){
  if(r.phase!=='deploy'||stages[r.stage]?.eventType!=='battle'||b.result!=='win'||b.stage!==r.stage)return false;
  initEconomy(r);
  if(r.lastBattleLoot?.stage===r.stage)return false;
  const st=stages[r.stage],final=r.stage===stages.length-1;
  const base=10+Math.floor(stageRng(r,'gold')()*4),mult=st.boss?2:1;
  const gold=Math.round(base*(1+.02*r.stage)*(1+relicValue(r,'goldBonus'))*mult);
  if(final)r.goldStats.earned+=gold;else economyGold(r,gold);
  r.lastBattleLoot={stage:r.stage,gold,relicId:null,compensation:0};
  r.wins=r.stage+1;
  if(!final){
   const rngRelic=stageRng(r,'relic');
   if(st.boss||r.relicPity>=9||rngRelic()<.1){
    const id=relicCatalog.draw(r.relics,rngRelic);
    r.lastBattleLoot.relicId=grantRelic(r,id,null);
    if(!r.lastBattleLoot.relicId)r.lastBattleLoot.compensation=60;
    r.relicPity=0;
   }else if(!st.boss)r.relicPity++;
  }
  r.modifiers=r.modifiers.map(m=>({...m,remainingBattles:m.remainingBattles-1})).filter(m=>m.remainingBattles>0);
  if(final){r.party.forEach((p,i)=>{p.hp=Math.ceil(b.units[i].hp)});r.phase='end';r.offer=[];return true}
  const bonus=relicValue(r,'winHealPct');
  r.party.forEach((p,i)=>{const hp=maxHP(r,p),u=b.units[i],prior=u.max||hp;const surviving=u.hp*hp/prior;p.hp=Math.min(hp,Math.ceil(surviving+(.2+bonus)*hp))});
  r.phase='reward';r.offer=drawRewards(r,rng);
  if(!r.offer.length)advanceReward(r,rng);
  return true;
 }
 function validOffer(r,o){
  if(!o)return false;
  const {id,i,lv}=o,isTeam=id==='team',a=r.party.find(p=>p.id===id)?.skills;
  if(!Number.isInteger(i)||i<0)return false;
  return isTeam?!!blessings[i]:Number.isInteger(a?.[i])&&heroBudget.nextUpgrade(id,i,a[i])?.to===lv;
 }
 function applyOffer(r,o){
  const {id,i,lv}=o,isTeam=id==='team';
  const hp=r.party.map(p=>maxHP(r,p));
  if(isTeam)r.attributeBoost[i]+=attributeDeltaUnits(i,offerRarity(o));
  else r.party.find(p=>p.id===id).skills[i]=lv;
  r.party.forEach((p,j)=>{if(p.hp>0)p.hp+=maxHP(r,p)-hp[j]});
 }
 function choose(r,index,rng){
  if(r.phase!=='reward'||!validOffer(r,r.offer[index]))return false;
  const o=r.offer[index];applyOffer(r,o);
  if(r.pendingRewards?.length&&r.eventRewardProgress){
   r.pendingRewards.shift();r.eventRewardProgress.claimed++;
   return startEventReward(r,rng);
  }
  advanceReward(r,rng);return true;
 }
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
 const names=Object.fromEntries(Object.values(enemies.cards).map(q=>[q.id,q.name]));
 const rageBudget=Object.freeze({natural:4.5,attack:3,received:1.5,cap:rules.rageCap});
 const multiFactor=heroBudget.multiFactor;
 const attackIntervalScale=1.3,castTime=Object.freeze({basic:.8,skill:1.2,ult:1.5});
 function summarizeFight(b){
  if(!b?.result)return null;
  const rows=b.units.filter(u=>!u.summon).map(u=>({id:u.id,ally:u.ally,alive:u.hp>0,
    damage:u.stats.damage,healing:u.stats.healing,hpLost:u.stats.hpLost,shieldLost:u.stats.shieldLost}));
  // Spawned bodies are not roster entries, but their damage belongs to their creator.
  for(const q of b.units)if(q.summon&&rows[q.ownerKey])rows[q.ownerKey].damage+=q.stats.damage;
  return {stage:b.stage,...(b.bossSlotId?{bossSlotId:b.bossSlotId}:{}),result:b.result,time:Math.round(b.time*10)/10,rows};
 }
 function battle(r,{preview=false,skipCaptainOpening=false}={}){
  repairPartyCells(r);
  const s=r.stage,st=stages[s];
  if(st?.eventType!=='battle')throw new Error('Current stage is not a battle');
  const {n}=st;
  let t=0,result='',units=[],events=[],later=[],action='',cast=0,serial=0,credited=null,delayed=false,teamHealing=0,timerSerial=0,tauntSerial=0;const firewaves=[],gusts=[],ships=[],demonDarts=[];const settled=new Set();let opened=false;
  function spawn(id,ally,cell,hp,power,delay,reach,big=false){
   const u={id,ally,cell,...pos(cell),key:units.length,get bishopTainted(){return this.ally&&Boolean(this.hp>0&&bishop?.hp>0&&!result)},stats:{damage:0,healing:0,hpLost:0,shieldLost:0},max:hp,hp,basePower:power,get power(){return this.basePower*(1+(this.bardAttack>t?magnitude(this,'bardAttack',0):0)+(this.witchPotionAttack>t?this.witchPotionEffect.attack:0)+(this.demonStacks?this.demonStacks*enemies.cards['demon-assassin'].passive.stackGain:0));},set power(value){this.basePower=value;},delay:delay*attackIntervalScale,reach,big,anthem:0,brace:0,weakness:0,timed:{},taunt:0,forced:null,taunts:null,shield:0,rage:0,cd:.2,skill:3.5,stun:0,immune:0,marked:0,hits:0,pose:'idle',until:0,skills:[0,0,0],sleep:0,root:0,regen:0,thorns:0,burn:0,burnStacks:0,wards:[],burns:[]};
   units.push(u);return u;
  }
  for(const p of r.party){
   const h=heroes[p.id],melee=meleeRoster.has(p.id);
   const power=h.power*(1+boostValue(r,1)+boostValue(r,melee?4:3)+relicValue(r,'attackMult'))*mechStat(p)*Math.max(0,1+modifierValue(r,'allyAttackMult'))*(r.lead==='swordsman'&&melee?1+heroBudget.swordsmanLeaderAttack:1);
   const delay=h.delay/(1+(melee?0:boostValue(r,6))+relicValue(r,'attackSpeedMult'));
   const distanceAura=r.lead==='gunslinger'&&!melee;
   const u=spawn(p.id,true,p.cell,maxHP(r,p),power,delay,h.reach+(distanceAura?gunslinger.extraReach:0));
   if(distanceAura)u.distanceAura=true;
   if(p.id==='gunslinger')Object.assign(u,{boardReach:h.reach===fullBoardReach,heat:0,overheat:0,basicCd:0});
   u.hp=p.hp;u.skills=p.skills.slice();
   // Do not read temporary battle resources from saved party data.
   // Opening bonuses are granted afresh only when combat starts, never on the formation screen.
  }
  const rng=enemies.seeded(r.enemySeed??101,s);
  const chosenBoss=chapterBoss(r,st.ch);
  const roll=enemies.draw(st,r.party.length,rng,chosenBoss.id);
  const combatRng=enemies.seeded((r.enemySeed??101)+9363,s);
  const brewRng=enemies.seeded((r.enemySeed??101)+23197,s);
  const bottleTargetsRng=enemies.seeded((r.enemySeed??101)+27821,s);
  const swordRng=enemies.seeded((r.enemySeed??101)+52787,s);
  const chordRng=enemies.seeded((r.enemySeed??101)+44119,s);
  const scale=enemies.multiplier(n);
  const formation=enemyFormation(roll,s);
  for(const [index,card] of roll.entries()){
   const cell=formation[index];
   const statScale=card.fixedChapterStats?1:scale;
   const u=spawn(card.id,false,cell,card.hp*statScale,card.power*statScale,card.delay,card.reach,card.tier==='boss');
   if(card.tier==='boss')u.bossSlotId=chosenBoss.id;
  }
  const exactRageEncounter=roll.some(q=>['swamp-witch','demon-assassin'].includes(q.id));
  const witchRng=enemies.seeded((r.enemySeed??101)+74843,s);
  const animalRng=enemies.seeded((r.enemySeed??101)+92203,s);
  const potionRng=enemies.seeded((r.enemySeed??101)+92399,s);
  const bishop=units.find(q=>q.id==='boss'&&!q.ally)||null;
  const bishopRng=enemies.seeded((r.enemySeed??101)+95167,s);
  const demon=units.find(q=>q.id==='demon-assassin'&&!q.ally)||null;
  const escortCaptain=units.find(q=>!q.ally&&q.id==='bastion')||null;
  const alive=side=>units.filter(q=>q.ally===side&&q.hp>0);
  const members=side=>alive(side).filter(q=>!q.summon);
  // Status provenance is presentation metadata. Keep the actual caster/skill from
  // application time: a status can outlive its caster, and copies of an enemy
  // can apply the same skill to the same target.
  function statusOrigin(u,slot=action){
   if(u.summon){slot=u.summon==='guard'?'skill':'ult';u=units[u.ownerKey]}
   if(!u)return {};
   if(!u.ally&&enemies.cards[u.id]?.skill.every&&slot==='basic')slot='skill';
   return {source:u.key,sourceId:u.id,artSlot:slot==='basic'?'main':slot};
  }
  function rememberStatus(v,key,u,until,slot=action){
   const o=statusOrigin(u,slot),all=v.statusOrigins??={},old=all[key];
   if(!old||old.until<=until+1e-8||old.until<=t)all[key]={...o,until};
  }
  function emit(kind,u,v,amount=0,shieldDelta=0,extra={}){const event={kind,u:u.key,v:v.key,amount:Math.round(amount),shieldDelta,delayed,delta:kind==='hit'?-amount:['heal','revive','vitals'].includes(kind)?amount:0,action,cast,at:t,src:{x:u.x,y:u.y},dst:{x:v.x,y:v.y},...extra};events.push(event);return event;}
  function refreshed(u,kind){
   const live=(u.timed[kind]||[]).filter(q=>q.until>t+1e-8);
   u.timed[kind]=live;
   u[kind]=live.reduce((n,q)=>Math.max(n,q.until),0);
   return kind==='marked'?live.reduce((n,q)=>n+q.strength,0):live.reduce((n,q)=>Math.max(n,q.strength),0);
  }
  function timed(kind,u,v,until,strength,slot=action){
   if(!v?.hp||until<=t||!(strength>0))return;
   const list=v.timed[kind]??(v.timed[kind]=[]);
   // Keep the strongest surviving application. Refresh equal strengths
   // without letting a weaker, longer effect extend a stronger one.
   const origin=statusOrigin(u,slot),same=list.find(q=>q.source===origin.source&&q.artSlot===origin.artSlot&&Math.abs(q.strength-strength)<1e-9);
   if(same)same.until=Math.max(same.until,until);else list.push({until,strength,...origin});
   v[kind]=Math.max(v[kind]||0,until);
  }
  const magnitude=(u,kind,fallback)=>u.timed[kind]?refreshed(u,kind):(u[kind]>t?fallback:0);
  const hostility=(u,v)=>u.ally!==v.ally;
  const debuffDuration=(u,v,seconds)=>u.ally&&hostility(u,v)&&r.lead==='blossom'?seconds*(1+rules.blossomLeaderDuration):seconds;
  // One duration multiplier at application; refreshes never compound.
  const buffDuration=(target,seconds)=>target.ally&&r.lead==='bard'?seconds*(1+bardKit.buffBonus):seconds;
  const level=heroBudget.level,sg=heroBudget.redesignGrowth,is5=heroBudget.isCapstone;
  const clockEps=1e-8;
  const queue=(delay,run,priority=0)=>later.push({at:t+delay,cast,action,credited,run,priority,order:++timerSerial});
  function buffTicks(seconds,step,apply,earlyLast=false){
   for(let prev=0;prev<seconds-clockEps;prev+=step){
    const next=Math.min(seconds,prev+step),weight=(next-prev)/step,last=next>=seconds-clockEps;
    queue(next,()=>apply(weight,last),last&&earlyLast?-1:0);
   }
  }
  const timedDebuffs=['weakness','marked','moveSlow','attackSlow','rageSuppressed'];
  const clearableDebuffs=['taunt','stun','sleep','root',...timedDebuffs,'burn','wounded','frozen','chillUntil','iceCooling','witchPoisonUntil','witchVenom','polymorph','silenced'];
  const negativeStatuses=v=>[...clearableDebuffs.filter(k=>v[k]>t+clockEps),...alchemy.types.filter(p=>alchemyActive(v,p)).map(p=>'alchemy:'+p)];
  const hasDebuff=v=>negativeStatuses(v).length>0;
  function removeNegative(v,k){
   if(v.statusOrigins)delete v.statusOrigins[k];
   if(k==='silenced'){endSilence(v,'cleansed');return;}
   if(k==='polymorph'){endPolymorph(v,'cleansed');return;}
   if(k==='witchVenom'){v.witchVenom=0;v.witchVenomEffect=null;return;}
   if(k.startsWith('alchemy:')){delete v.alchemyEffects[k.slice(8)];return;}
   v[k]=0;
   if(timedDebuffs.includes(k))v.timed[k]=[];
   if(k==='taunt'){v.forced=null;v.taunts=[];}
   if(k==='sleep')v.sleepEffect=null;
   if(k==='root')v.vine=null;
   if(k==='iceCooling')v.iceCoolingEffect=null;
   if(k==='chillUntil')v.chill=0;
   if(k==='burn'){v.burnStacks=0;v.burns=[];}
   if(k==='witchPoisonUntil'){v.witchPoisons=[];witchPoisonState(v);}
  }
  function clean(u,v){
   for(const k of negativeStatuses(v))removeNegative(v,k);
   emit('cleanse',u,v);
  }
  function chordClean(u,v){
   const status=pick(negativeStatuses(v),chordRng,1)[0];
   if(!status)return;
   removeNegative(v,status);emit('cleanse',u,v,0,0,{status});
  }
  function boon(kind,u,v,seconds,amount){
   if(!v?.hp)return;
   if(kind==='taunt')return taunt(u,v,seconds);
   if(['weakness','moveSlow','attackSlow','rageSuppressed'].includes(kind))seconds=debuffDuration(u,v,seconds);
   else if(kind==='anthem'||kind==='brace')seconds=buffDuration(v,seconds);
   timed(kind,u,v,t+seconds,amount??(kind==='anthem'?.25:kind==='brace'?.30:.18));
   emit(kind,u,v,0,0,{until:t+seconds,strength:amount});
  }
  function activeTaunt(v){
   if(v.taunts===null){
    const source=units[v.forced];
    if(v.taunt>t+clockEps&&source?.hp)return source;
    v.taunt=0;v.forced=null;return null;
   }
   v.taunts=v.taunts.filter(x=>x.until>t+clockEps&&units[x.source]?.hp>0);
   const best=v.taunts.reduce((a,x)=>!a||a.order<x.order?x:a,null);
   v.taunt=best?.until??0;v.forced=best?.source??null;
   return best?units[best.source]:null;
  }
  function taunt(u,v,seconds=3){
   if(!u?.hp||!v?.hp||v.tauntImmune)return false;
   activeTaunt(v);v.taunts??=[];
   const until=t+debuffDuration(u,v,seconds),existing=v.taunts.find(x=>x.source===u.key);
   if(existing){existing.until=Math.max(existing.until,until);existing.order=++tauntSerial;}
   else v.taunts.push({source:u.key,until,order:++tauntSerial});
   const tauntEntry=v.taunts.find(q=>q.source===u.key);if(tauntEntry&&until>=tauntEntry.until-clockEps)Object.assign(tauntEntry,{artSlot:statusOrigin(u).artSlot,sourceId:statusOrigin(u).sourceId});
   activeTaunt(v);emit('taunt',u,v,0,0,{until:v.taunt});return true;
  }
  function gift(u,v,x){if(!v?.hp||polymorphed(v))return;rage(v,x);emit('gift',u,v,x)}
  function mark(u,v,until,amount=.18){
   if(!v?.hp||!(amount>0)||until<=t)return;
   until=t+debuffDuration(u,v,until-t);
   // One independently timed contribution per caster and skill slot. Repeated hits
   // of the same effect refresh only itself; distinct effects add linearly.
   const source=u.key,slot=String(action||'basic'),sourceKey=source+':'+slot;
   const list=(v.timed.marked||[]).filter(q=>q.until>t+clockEps);
   const existing=list.find(q=>q.sourceKey===sourceKey);
   if(existing){existing.strength=amount;existing.until=Math.max(existing.until,until);}
   else list.push({source,sourceKey,action:slot,strength:amount,until});
   Object.assign(existing??list[list.length-1],statusOrigin(u,u.id==='blossom'&&slot==='basic'?'passive':slot));
   v.timed.marked=list;v.marked=list.reduce((max,q)=>Math.max(max,q.until),0);
   emit('mark',u,v,0,0,{until,strength:amount,sourceKey});
  }
  const immobilized=u=>!u.hp||u.stun>t||u.sleep>t||u.frozen>t;
  const polymorphed=u=>u.polymorph>t+clockEps;
  const hardStopped=u=>immobilized(u)||polymorphed(u);
  const silenced=u=>u.silenced>t+clockEps;
  const castWindup=(u,seconds,fn)=>{
   const generation=u.castInterruption??0,spell=action==='skill'||action==='ult',skillGeneration=u.skillInterruption??0;
   queue(seconds,()=>{
    if((u.castInterruption??0)===generation&&!polymorphed(u)&&(!spell||((u.skillInterruption??0)===skillGeneration&&!silenced(u))))fn();
   });
  };
  function endSilence(v,reason){
   if(!v.silenceEffect)return;
   v.silenced=0;v.silenceEffect=null;
   emit('demonSilenceEnd',v,v,0,0,{reason});
  }
  function applySilence(u,v,seconds){
   if(!v?.hp||v.immune>t)return;
   const effect={source:u,until:t+debuffDuration(u,v,seconds)};
   v.silenceEffect=effect;v.silenced=effect.until;v.skillInterruption=(v.skillInterruption??0)+1;
   cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopAxe(v);stopChord(v,true);stopSwordFlurry(v);
   if(v.poseAction==='skill'||v.poseAction==='ult'){v.until=t;v.pose='idle';}
   emit('demonSilence',u,v,0,0,{until:effect.until});
   queue(effect.until-t,()=>{if(v.silenceEffect===effect)endSilence(v,'expired')});
  }
  function endPolymorph(v,reason){
   if(!v.polymorphEffect)return;
   const animal=v.animal;v.polymorph=0;v.polymorphEffect=null;delete v.animal;
   emit('witchPolymorphEnd',v,v,0,0,{animal,reason});
  }
  function polymorph(u,v){
   if(!v?.hp||v.immune>t)return;
   const kit=enemies.cards['swamp-witch'].passive,animal=kit.animals[Math.floor(animalRng()*kit.animals.length)];
   const effect={source:u,artSlot:action==='ult'?'ult':'passive',until:t+kit.seconds};v.polymorphEffect=effect;v.polymorph=effect.until;v.animal=animal;
   v.castInterruption=(v.castInterruption??0)+1;
   cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopAxe(v);stopChord(v,true);stopSwordFlurry(v);
   v.until=t;v.pose='idle';
   emit('witchPolymorph',u,v,0,0,{animal,until:effect.until});
   queue(kit.seconds,()=>{if(v.polymorphEffect===effect)endPolymorph(v,'expired')});
  }
  function applyWitchVenom(u,v,m){
   if(!v?.hp||v.immune>t)return;
   const effect={source:u,until:t+m.seconds,damage:u.power*m.value};
   v.witchVenom=effect.until;v.witchVenomEffect=effect;
   emit('witchSnake',u,v,0,0,{until:effect.until});
   // Same source replaces the duration; no second overlapping tick stream.
   for(let i=1;i<=m.seconds;i++)queue(i,()=>{
    if(v.witchVenomEffect!==effect)return;
    if(v.hp){
     emit('witchPoisonTick',u,v,0,0,{until:effect.until});
     toxicDamage(u,v,effect.damage);
    }
    if(i===m.seconds&&v.witchVenomEffect===effect){v.witchVenomEffect=null;v.witchVenom=0;}
   },-1);
  }
  function serveWitchPotion(u,m){
   // Snapshot one shared heal amount before any recipient's random attack buff.
   const healTick=u.power*m.value;
   for(const v of alive(u.ally)){
    const boon=['polymorph','rage','attack'][Math.floor(potionRng()*3)];
    const effect={source:u,until:t+m.seconds,healTick,attack:boon==='attack'?m.attackGain:0};
    v.witchPotionEffect=effect;v.witchPotion=effect.until;v.witchPotionAttack=effect.attack?effect.until:0;
    emit('witchPotion',u,v,0,0,{boon,until:effect.until});
    for(let i=1;i<=m.seconds;i++)queue(i,()=>{
     if(v.witchPotionEffect!==effect)return;
     if(v.hp){emit('witchPotionTick',u,v,0,0,{until:effect.until});heal(u,v,healTick);}
     if(i===m.seconds&&v.witchPotionEffect===effect){
      v.witchPotionEffect=null;v.witchPotion=0;v.witchPotionAttack=0;
     }
    },-1);
    if(boon==='polymorph')polymorph(u,v);
    else if(boon==='rage'){
     const gained=rage(v,m.rageGain,true);if(gained>clockEps)emit('gift',u,v,gained);
    }
   }
  }
  function stopIce(u){
   if(!u.iceChannel)return;
   u.iceChannel=null;u.until=t;u.pose='idle';u.cd=0;
   emit('ice-field-end',u,u);
  }
  function stun(u,v,until){if(!v?.hp||v.stunImmune)return;until=t+debuffDuration(u,v,until-t);rememberStatus(v,'stun',u,until,action||((u.id==='bastion'&&u.bastionRush)?'ult':action));v.stun=Math.max(v.stun,until);if(v.id==='demon-assassin'||v.id==='boss')v.castInterruption=(v.castInterruption??0)+1;cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopChord(v,true);emit('stun',u,v,0,0,{until})}
  function frostChill(u,v){
   if(!v.hp)return;
   const level=heroBudget.level(u.skills[0]),first=!(v.chillUntil>t)||!v.chill;
   v.chill=(v.chillUntil>t?v.chill||0:0)+ice.chillGain[level];
   v.chillUntil=t+debuffDuration(u,v,ice.chillSeconds);rememberStatus(v,'chillUntil',u,v.chillUntil,'passive');
   const incoming=v.chill;
   if(v.chill>=ice.chillThreshold)v.chill-=ice.chillThreshold;
   if(!v.chill)v.chillUntil=0;
   emit('ice-chill',u,v,0,0,{amount:v.chill,fresh:first,until:v.chillUntil});
   if(incoming<ice.chillThreshold||v.freezeImmune||v.stunImmune)return;
   const until=t+debuffDuration(u,v,ice.freezeSeconds[level]);
   rememberStatus(v,'frozen',u,until,'passive');v.frozen=Math.max(v.frozen||0,until);if(v.id==='demon-assassin'||v.id==='boss')v.castInterruption=(v.castInterruption??0)+1;cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopChord(v,true);
   emit('ice-freeze',u,v,0,0,{until:v.frozen});
   if(is5(level)){
    emit('ice-shatter',u,v,0,0);
    damage(u,v,u.power*ice.shatterDamage,{projectileResolved:true,skipChill:true});
   }
  }
  function immune(u,v,until){until=t+buffDuration(v,until-t);rememberStatus(v,'immune',u,until);v.immune=Math.max(v.immune,until);emit('ward',u,v,0,0,{until})}
  function shield(u,v,x,seconds=heroBudget.EFFECT_BUDGET.shieldSeconds,key,replace=false){
   if(!v?.hp||v.wounded>t+clockEps||!(x>0))return null;
   x*=heroBudget.EFFECT_BUDGET.shield*(u.ally&&key!=='nightwatch-hit'?heroBudget.effectScale(action):1);
   if(v.ally&&r.lead==='tinkerer')x*=1+rules.tinkererLeaderShield;
   if(v.ally&&r.lead==='paladin')x*=1+rules.paladinLeaderShield;
   if(u.id==='druid'&&u.ally&&v.ally&&r.lead===u.id&&elfRoster.has(v.id))x*=1+rules.druidElfBonus;
   x*=1-alchemyEffect(v,'corrosive');
   let delta=x,layer=null;
   if(seconds){
    seconds=buffDuration(v,seconds);
    layer=replace&&v.wards.find(w=>w.key===key&&w.until>=t-1e-8);
    if(layer){delta=Math.max(0,x-layer.left);layer.left+=delta;layer.until=t+seconds;layer.generation++;}
    else{layer={key,left:x,until:t+seconds,generation:1};v.wards.push(layer);}
    Object.assign(layer,statusOrigin(u,key==='relic-opening'?'event':key==='nightwatch-hit'?'passive':action));layer.stackable=!replace;
   }
   v.shield+=delta;emit('shield',u,v,x,delta,{until:layer?.until,shieldSource:key});return layer;
  }
  const bishopKit=enemies.cards.boss;
  const healingTaken=v=>v.bishopTainted?1-bishopKit.passive.healingReduction:1;
  const corruptionFactor=u=>Math.max(0,1-(u.bishopCorrosionStacks||0)*bishopKit.skill.reduction);
  function heal(u,v,x){
   if(!v?.hp||v.summon||v.wounded>t+clockEps||!(x>0))return;
   if(u.ally)x*=heroBudget.effectScale(action);
   if(u.id==='cleric'&&u.ally&&!v.summon&&is5(u.skills[0]))x*=1+rules.clericCapHealBonus;
   if(u.id==='druid'&&u.ally&&v.ally&&r.lead===u.id&&elfRoster.has(v.id))x*=1+rules.druidElfBonus;
   const d=Math.min(v.max-v.hp,x*healingTaken(v));
   v.hp+=d;u.stats.healing+=d;if(u.ally&&v.ally)teamHealing+=d;
   if(d>=1)emit('heal',u,v,d);else{if(d>0)emit('vitals',u,v,d);if(action==='ult'||!action)emit('blessing',u,v);}
  }
  function relicCue(id,u,v=u){if(r.relics?.includes(id))emit('relic',u,v,0,0,{relicId:id})}
  function relicHeal(u,v,percent){
   if(!v.hp||v.summon||v.wounded>t+clockEps)return;
   const amount=Math.min(v.max-v.hp,v.max*percent*healingTaken(v));
   if(amount<=0)return;
   v.hp+=amount;u.stats.healing+=amount;teamHealing+=amount;
   emit(amount>=1?'heal':'vitals',u,v,amount,0,{relicId:'cracked_chalice'});
  }
  function rawOpeningShield(u,percent){
   const amount=u.max*percent;
   // Exact max HP basis, keeping existing shield amplification and corrosion.
   if(amount>0){const previous=action;action='';shield(u,u,amount/heroBudget.EFFECT_BUDGET.shield,undefined,'relic-opening');action=previous}
  }
  function sleep(u,v,seconds,protectedAll=false){
   if(!v?.hp||v.sleepImmune)return;
   const duration=Math.min(rules.blossomSleepMax,debuffDuration(u,v,seconds));
   if(t+duration>=v.sleep){v.sleep=t+duration;v.sleepEffect={...statusOrigin(u),wakeAt:protectedAll?Infinity:t+duration/2};}
   if(v.id==='demon-assassin'||v.id==='boss')v.castInterruption=(v.castInterruption??0)+1;cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopChord(v,true);emit('sleep',u,v,0,0,{until:v.sleep});
  }
  function consumeWards(v,absorb){
   let remaining=absorb;
   for(const w of v.wards.slice().sort((a,b)=>a.until-b.until)){
    if(!(remaining>0))break;
    const take=Math.min(w.left,remaining);w.left-=take;remaining-=take;
   }
  }
  function expireWards(){
   for(const v of units){
    const expired=v.wards.filter(w=>w.until<=t+1e-8);
    v.wards=v.wards.filter(w=>w.until>t+1e-8);
    const delta=-Math.min(v.shield,expired.reduce((n,w)=>n+w.left,0));
    if(delta){v.shield+=delta;emit('shield-expire',v,v,0,delta);}
   }
  }
  function burn(u,v,dealt,appliedFactor){
   const duration=debuffDuration(u,v,rules.emberBurnSeconds),layer={...statusOrigin(u,'passive'),start:t,until:t+duration};
   const tickScale=heroBudget.emberBurnRatio(u.skills[0])/rules.emberBurnTicks;
   layer.tickAmount=dealt*tickScale;const tickBasis=layer.tickAmount/appliedFactor;v.burns.push(layer);v.burnStacks=v.burns.length;v.burn=Math.max(v.burn,layer.until);
   emit('burn',u,v,0,0,{until:v.burn,stacks:v.burnStacks});
   for(let n=1;n<=rules.emberBurnTicks;n++)queue(duration*n/rules.emberBurnTicks,()=>{
    if(v.hp&&v.burns.includes(layer))damage(u,v,tickBasis,{fixed:true,dot:true,projectileResolved:true});
    if(n===rules.emberBurnTicks){v.burns=v.burns.filter(s=>s!==layer);v.burnStacks=v.burns.length;v.burn=v.burns.reduce((m,w)=>Math.max(m,w.until),0);}
   });
  }
  function rage(u,a,raw=false){
   if(!u?.hp||u.summon||a>0&&polymorphed(u))return 0;
   const old=u.rage;u.rage=Math.min(rageBudget.cap,u.rage+a*(raw||!u.ally?1:1+boostValue(r,2)));
   return u.rage-old;
  }
  function settlePacket(u,v,x,shieldMultiplier,metadata,receiveRage){
   const absorb=Math.min(x*shieldMultiplier,v.shield);v.shield-=absorb;consumeWards(v,absorb);
   const actual=Math.min(Math.max(0,x-absorb/shieldMultiplier),v.hp);v.hp-=actual;
   v.stats.hpLost+=actual;v.stats.shieldLost+=absorb;u.stats.damage+=actual+absorb;
   if(receiveRage&&actual+absorb>0&&(!credited||!credited.has(v.key))){credited?.add(v.key);rage(v,rageBudget.received)}
   emit('hit',u,v,actual,-absorb,metadata);
   const targeted=u!==v&&hostility(u,v);
   if(!v.hp){
    endSilence(v,'death');endPolymorph(v,'death');cancelBastionActions(v);stopBishopMoon(v,'interrupted');stopIce(v);stopAxe(v);stopChord(v,true);stopSwordFlurry(v);if(v.summon)finishMech(v,'destroyed');
    const killRage=relicValue(r,'killRage');
    if(targeted&&u.ally&&!u.summon&&!v.ally&&!v.summon&&u.hp&&killRage>0){
     const before=u.rage;rage(u,killRage,true);
     if(u.rage>before)emit('gift',u,u,u.rage-before);
     relicCue('glimmer_hourglass',u);
    }
   }
   return actual+absorb;
  }
  function damage(u,v,x,options={}){
   const {fixed=false,dot=false,reflect=false,projectileResolved=false,shieldMultiplier=1,fired=false,ammo,skipChill=false,alchemyPotion,undodgeable=false,sustained=false,swordStrike,critical=false,visualAt}=options;
   if(!v?.hp||v.immune>t||v.swordFlurry||!(x>0))return 0;
   // Corrosion is an independent outgoing modifier, including fixed damage,
   // detached DOTs, retaliation and skills. It never changes healing/shield.
   const corrosion=corruptionFactor(u);
   x*=corrosion;if(!(x>0))return 0;
   const targeted=u!==v&&hostility(u,v);
   const stealth=heroBudget.duo.stealthRate((v.stealthUntil||0)-t);
   const dodge=!undodgeable&&targeted&&v.ally?Math.min(1,stealth+(v.id==='warden'?heroBudget.duo.dodge[level(v.skills[0])]:0)):0;
   if(dodge>0&&combatRng()<dodge){
    emit('dodge',v,u,0,0,{stealthBonus:stealth,until:v.stealthUntil??0});return 0;
   }
   const nearGuard=v.ally&&v.id==='paladin'&&targeted&&gap(u,v)<=rules.paladinGuardRadius+1e-8;
   const nightGuard=v.ally&&v.id==='nightwatch'&&targeted&&activeTaunt(u)===v;
   if(!fixed){
    if(targeted&&!dot&&!reflect&&u.distanceAura)x*=1+gunslinger.maxBonus*Math.min(1,gap(u,v)/gunslinger.benchmark);
    x*=1+magnitude(u,'anthem',.25);
    x*=1-Math.min(.95,magnitude(u,'weakness',.18));
    x*=1-Math.min(.95,magnitude(v,'brace',.30));
   }
   if(targeted&&action==='basic'&&!dot&&!reflect)x*=1-alchemyEffect(u,'frailty');
   if(nearGuard&&!fixed)x*=1-rules.paladinGuardReduction[level(v.skills[0])];
   if(nightGuard&&!fixed)x*=1-rules.nightwatchReduction;
   if(!fixed){x*=1+magnitude(v,'marked',.18);if(t>45)x*=1+(t-45)*.2;}
   if((dot||sustained)&&u.ally&&r.lead==='witchdoctor')x*=1+witchKit.dotBonus;
   if(v.ally&&targeted)x*=Math.max(0,1+modifierValue(r,'allyDamageTakenMult'));
   if(targeted&&u.hp&&v.ally&&v.id==='swordsman'&&!dot&&!sustained&&!reflect&&swordStrike!=='counter'&&
      v.swordGuardUntil>t&&!hardStopped(v)&&v.root<=t&&gap(u,v)<=swordKit.counterRadius+clockEps&&
      swordRng()<swordKit.counterChance[level(v.skills[1])]){
    emit('swordCounter',v,u,0,0,{blocked:x});
    act(v,u,'basic','counter');
    return 0;
   }
   const bastion=enemies.cards.bastion.passive;
   let guard=null,redirected=0,guardFactor=1;
   if(escortCaptain?.hp&&targeted&&!v.ally){
    if(v===escortCaptain){guardFactor=1-bastion.reduction;x*=guardFactor;}
    else if(gap(v,escortCaptain)<=bastion.radius+clockEps){
     guard=escortCaptain;guardFactor=1-bastion.transfer;redirected=x*bastion.transfer;x-=redirected;
    }
   }
   const dealt=settlePacket(u,v,x,shieldMultiplier,{projectileResolved,dot,reflect,fired,ammo,critical,...(Number.isFinite(visualAt)?{visualAt}:{}),...(swordStrike?{swordStrike}:{}),...(alchemyPotion?{alchemyPotion}:{})},true);
   if(guard&&redirected>0){
    emit('bastionGuard',guard,v,redirected,0,{radius:bastion.radius});
    // A transferred packet is not another attack. Only the captain's own
    // mitigation and shield resolve; never crit, redirect, apply DOT or rage twice.
    if(guard.immune<=t)settlePacket(u,guard,redirected*(1-bastion.reduction),1,{projectileResolved:true,guardRedirect:true,protectedKey:v.key},false);
   }
   if(dealt>0){
    if(v.sleep>t&&t+1e-8>=v.sleepEffect?.wakeAt){v.sleep=0;v.sleepEffect=null;emit('wake',u,v);}
    if(v.hp&&nightGuard&&!dot&&!reflect&&combatRng()<rules.nightwatchProcChance)shield(v,v,v.power*heroBudget.supportAudit.watchProcWard(v.skills[0]),undefined,'nightwatch-hit');
    if(v.hp&&targeted&&u.ally&&u.id==='stormcaller'){
     const until=t+debuffDuration(u,v,wind.passiveSeconds);
     const fresh=!(v.attackSlow>t);
     timed('attackSlow',u,v,until,wind.attackSlow[level(u.skills[0])],'passive');
     if(is5(u.skills[0]))timed('rageSuppressed',u,v,until,wind.rageSuppression,'passive');
     emit('attackSlow',u,v,0,0,{until,fresh,strength:wind.attackSlow[level(u.skills[0])],projectileResolved});
    }
    // The hit already includes outgoing Corrosion. Remove that modifier
    // from Ember's captured burn basis so each later tick applies its own
    // current factor exactly once (including any new stacks). Guard reduction or
    // transfer is likewise re-evaluated on each tick, never charged twice.
    if(v.hp&&u.ally&&u.id==='ember'&&targeted&&!dot&&!reflect&&v.hp>0)burn(u,v,dealt,corrosion*guardFactor);
    if(targeted&&!dot&&!reflect&&!u.ally&&!enemies.cards[u.id]?.far&&u.hp&&v.thorns>t&&v.thornEffect){
     const th=v.thornEffect;emit('thorns-hit',v,u);damage(th.source,u,th.amount,{reflect:true,projectileResolved:true});
    }
    if(v.hp&&targeted&&u.ally&&u.id==='frostmage'&&!skipChill)frostChill(u,v);
   }
   return dealt;
  }
  const farthest=u=>alive(!u.ally).sort((a,b)=>gap(u,b)-gap(u,a)||a.key-b.key)[0];
  function stopBishopMoon(u,reason='interrupted'){
   const moon=u.bishopMoon;if(!moon)return;
   delete u.bishopMoon;u.until=t;u.pose='idle';u.cd=0;
   emit('bishopMoonEnd',u,u,0,0,{reason,action:'ult',cast:moon.cast});
  }
  function startBishopMoon(u,m,hit){
   if(hardStopped(u)||silenced(u)||!members(!u.ally).length)return;
   const moon=u.bishopMoon={start:t,until:t+m.seconds,step:0,cast};
   u.pose='ult';u.until=moon.until;u.cd=Math.max(u.cd,m.seconds);
   emit('bishopMoonStart',u,u,0,0,{duration:m.seconds,until:moon.until});
   const ticks=Math.round(m.seconds/m.tick);
   for(let i=1;i<=ticks;i++)queue(i*m.tick,()=>{
    if(u.bishopMoon!==moon)return;
    if(hardStopped(u)||silenced(u)||!members(!u.ally).length)return stopBishopMoon(u,'interrupted');
    const multiplier=m.startValue+(m.endValue-m.startValue)*(i-1)/Math.max(1,ticks-1);
    moon.step=i;emit('bishopMoonTick',u,u,0,0,{step:i,multiplier});
    for(const q of alive(!u.ally)){
     if(u.bishopMoon!==moon||hardStopped(u)||silenced(u))break;
     const stacks=q.bishopCorrosionStacks||0,coefficient=multiplier+stacks*m.perStack;
     emit('bishopMoonHit',u,q,0,0,{step:i,stacks,multiplier:coefficient});
     hit(q,coefficient,{projectileResolved:true,sustained:true});
    }
    if(i===ticks&&u.bishopMoon===moon)stopBishopMoon(u,'completed');
   });
  }
  function demonAmbush(u){
   if(!u?.hp||u.ambushed)return;
   u.ambushed=true;
   const v=members(true).sort((a,b)=>a.hp-b.hp||a.key-b.key)[0];if(!v)return;
   const kit=enemies.cards[u.id].passive,from={x:u.x,y:u.y};
   const angle=Math.atan2(v.y-u.y,v.x-u.x);
   let landing=null;
   // Prefer the side opposite the initial approach; constrained boundary
   // units use an angular offset rather than overlapping the victim.
   for(const distance of [kit.backstep,.52,.32]){
    for(const shift of [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,2*Math.PI/3,-2*Math.PI/3,Math.PI]){
     const p={x:v.x+Math.cos(angle+shift)*distance,y:v.y+Math.sin(angle+shift)*distance};
     if(!insideArena(p.x,p.y)||alive(true).some(q=>gap(q,p)<.22)||alive(false).some(q=>q!==u&&gap(q,p)<.15))continue;
     landing=p;break;
    }
    if(landing)break;
   }
   if(!landing){landing={x:v.x+Math.cos(angle+Math.PI)*.55,y:v.y+Math.sin(angle+Math.PI)*.55};constrainArena(landing);}
   Object.assign(u,landing,{facingX:(v.x-landing.x)/(gap(v,landing)||1),facingY:(v.y-landing.y)/(gap(v,landing)||1)});
   emit('demonAmbush',u,v,0,0,{src:from,dst:{...landing},target:{x:v.x,y:v.y}});
   act(u,v,'basic');action='';credited=null;
  }
  function removeDemonDart(d,reason){
   const i=demonDarts.indexOf(d);if(i<0)return;
   demonDarts.splice(i,1);
   if(reason)emit('demonDartEnd',units[d.sourceKey],units[d.targetKey],0,0,{index:d.index,reason,cast:d.cast,action:'ult'});
  }
  function launchDemonDart(u,q,m,hit,index){
   if(!q.hp)return;
   const d={sourceKey:u.key,targetKey:q.key,index,cast,x:u.x,y:u.y,startX:u.x,startY:u.y,launchedAt:t,speed:m.speed};
   demonDarts.push(d);emit('demonDart',u,q,0,0,{index,travel:gap(u,q)/m.speed,speed:m.speed});
   function advance(dt){
    if(!demonDarts.includes(d))return;
    if(result||!q.hp)return removeDemonDart(d,result?'battle-end':'target-dead');
    const distance=gap(d,q);
    if(distance<=d.speed*dt+clockEps){
     d.x=q.x;d.y=q.y;
     const rageSnapshot=Math.max(0,Math.min(rageBudget.cap,q.rage)),multiplier=m.value+rageSnapshot*m.perRage;
     emit('demonDartHit',u,q,0,0,{index,rageSnapshot,multiplier,src:{x:d.x,y:d.y}});
     hit(q,multiplier,{projectileResolved:true});removeDemonDart(d);return;
    }
    if(dt>0){d.x+=(q.x-d.x)*dt*d.speed/distance;d.y+=(q.y-d.y)*dt*d.speed/distance;}
    const next=Math.min(1/60,gap(d,q)/d.speed);
    queue(next,()=>advance(next));
   }
   advance(0);
  }
  function walkSpeed(u){return (u.reach<2?1.45:1)*(1-magnitude(u,'moveSlow',0))*(1-alchemyEffect(u,'adhesive'))}
  function cancelBastionActions(u){
   delete u.bastionSlamCast;
   const b=u.bastionRush;if(!b)return;
   emit('bastionChargeStop',u,u,0,0,{leg:b.leg,reason:'interrupted',action:'ult',cast:b.cast});
   delete u.bastionRush;u.until=t;u.pose='idle';u.walk=false;
  }
  function beginBastionCharge(u,m,hit){
   const b=u.bastionRush={leg:0,phase:'windup',cast};u.walk=false;
   const valid=()=>u.bastionRush===b&&!result&&!hardStopped(u)&&members(true).length>0;
   const abort=()=>{if(u.bastionRush===b)cancelBastionActions(u)};
   function startLeg(){
    if(!valid())return abort();
    const v=farthest(u);if(!v)return abort();
    const endpoint={x:v.x,y:v.y};constrainArena(endpoint);
    Object.assign(b,{phase:'dash',leg:b.leg+1,sx:u.x,sy:u.y,ex:endpoint.x,ey:endpoint.y,
     travelled:0,length:gap(u,endpoint),seen:new Set()});
    if(b.length>clockEps){u.facingX=(b.ex-b.sx)/b.length;u.facingY=(b.ey-b.sy)/b.length;}
    emit('bastionChargeStart',u,v,0,0,{leg:b.leg,sx:b.sx,sy:b.sy,ex:b.ex,ey:b.ey,radius:m.radius});
    advance(0,0); // starting circle counts, even for overlapping targets
   }
   function advance(dt,speed){
    if(!valid())return abort();
    const old={x:u.x,y:u.y};
    b.travelled=Math.min(b.length,b.travelled+speed*dt);
    const f=b.length>clockEps?b.travelled/b.length:1;
    u.x=b.sx+(b.ex-b.sx)*f;u.y=b.sy+(b.ey-b.sy)*f;constrainArena(u);
    // Sweep the actual constrained feet path rather than testing only the
    // end or its destination. Each leg carries an independent hit set.
    const dx=u.x-old.x,dy=u.y-old.y,len2=dx*dx+dy*dy;
    const crossings=[];
    for(const q of alive(!u.ally)){
     if(b.seen.has(q.key))continue;
     const along=len2?Math.max(0,Math.min(1,((q.x-old.x)*dx+(q.y-old.y)*dy)/len2)):0;
     if(Math.hypot(q.x-old.x-along*dx,q.y-old.y-along*dy)<=m.radius+clockEps)crossings.push({q,along});
    }
    crossings.sort((a,b)=>a.along-b.along||a.q.key-b.q.key);
    for(const {q} of crossings){
     if(!valid())return abort();
     b.seen.add(q.key);
     hit(q,m.value,{projectileResolved:true,onDamage:()=>{
      emit('bastionChargeHit',u,q,0,0,{leg:b.leg,radius:m.radius});
      stun(u,q,t+m.seconds);
     }});
    }
    if(!valid())return abort();
    if(b.length-b.travelled<=clockEps){
     emit('bastionChargeStop',u,u,0,0,{leg:b.leg,reason:'arrival'});
     if(b.leg>=m.charges){delete u.bastionRush;u.until=t;u.pose='idle';u.walk=false;return;}
     b.phase='pause';u.until=Math.max(u.until,t+m.pause);queue(m.pause,startLeg);return;
    }
    const speedNext=walkSpeed(u)*m.speedMultiplier;
    const next=speedNext>clockEps?Math.min(1/60,(b.length-b.travelled)/speedNext):1/60;
    u.until=Math.max(u.until,t+next);u.pose='ult';queue(next,()=>advance(next,speedNext));
   }
   queue(.62,startLeg);
  }
  function addHeat(u,kind){
   if(u.overheat>t+clockEps)return;
   u.heat=Math.min(gunslinger.heatCap,u.heat+gunslinger.heat[kind]);
   if(u.heat===gunslinger.heatCap){
    u.overheat=t+gunslinger.cooling[heroBudget.level(u.skills[0])];
    const until=u.overheat;emit('overheat',u,u,0,0,{until});
    queue(until-t,()=>{u.heat=0;u.overheat=0;},-1);
   }
  }
  function act(u,v,kind,swordStrike=null){
   if(polymorphed(u)||kind!=='basic'&&silenced(u))return;
   const [p,m,z]=u.skills,id=u.id,foes=()=>alive(!u.ally),team=()=>members(u.ally),weak=()=>team().sort(low)[0];
   const power=u.power;
   const missed=false; // Rum no longer causes basic attacks to miss.
   function hit(q,mult,options={}){
    if(!q)return;
    if(missed){
     if(q.hp>0)emit('rumMiss',u,q,0,0,{projectileResolved:options.projectileResolved===true,alchemyPotion:options.alchemyPotion,swordStrike});
     return 0;
    }
    let x=power*mult*(u.ally?heroBudget.effectScale(kind):1);
    if(u.ally)x*=heroBudget.damageBonus(id,p,u.hits,q.hp/q.max,kind);
    if(u.ally&&r.lead==='axeman'&&q.marked>t)x*=1+rules.axemanLeaderMarkBonus;
    const archer=members(u.ally).find(a=>a.id==='hunter');
    const shared=archer&&is5(archer.skills[0])&&members(u.ally).filter(q=>q!==archer).sort((a,b)=>b.power-a.power||a.key-b.key)[0]===u;
    const crit=Math.min(1,(u.id==='hunter'?heroBudget.duo.critChance(p):shared?rules.hunterAllyCrit:0)+(options.critBonus??0));
    const rolled=crit>0&&combatRng()<crit;
    const before=q.hp;
    const dealt=damage(u,q,x*(rolled?heroBudget.duo.critMultiplier:1),{...options,critical:rolled});
    if(rolled&&dealt>0)emit('crit',u,q,dealt,0,{projectileResolved:options.projectileResolved??false});
    if(options.onDamage&&dealt>0)options.onDamage(q);
    // Attribute borrowed poison to the Witch Doctor so Venom Burst can settle it.
    // Use the actual attacker for the impact cue. A self-cast never doubles innate poison.
    const regen=u.witchRegen;
    if(kind==='basic'&&dealt>0&&q.hp&&regen?.until>t+clockEps&&regen.source!==u)
     witchPoison(regen.source,q,true,u);
    return before-q.hp;
   }
   if(swordStrike){
    // Resolve a real basic event (counters and flurry beats count for rage and Sword Intent),
    // but don't reset any attack/cast timer or overwrite the outer action's context.
    const previous={action,cast,credited,delayed};
    action='basic';cast=++serial;credited=new Set;
    swordBasic(u,v,hit,swordStrike);
    rage(u,rageBudget.attack);
    ({action,cast,credited,delayed}=previous);
    return;
   }
   const area=(a,k)=>{const targets=foes().filter(q=>gap(q,a)<1.6);const multi=multiFactor(targets.length);targets.forEach(q=>hit(q,k*multi))};
   const schedule=queue;
   const lock=kind==='ult'&&!u.ally?1.8:castTime[kind];
   u.pose=kind==='ult'?'ult':'attack';u.poseAction=kind;u.until=t+lock;u.cd=Math.max(u.delay/(kind==='basic'?Math.max(.15,(1+magnitude(u,'haste',0)-magnitude(u,'attackSlow',0))*(1-alchemyEffect(u,'adhesive'))):1),lock);
   action=kind;cast=++serial;credited=new Set;const castEvent=emit(kind,u,v||u);
   if(!u.ally){
    const card=enemies.cards[id];
    if(id==='boss'&&kind!=='basic'){
     const m=card[kind];
     if(kind==='skill'){
      u.skill=m.cooldown;
      castWindup(u,.53,()=>{
       if(hardStopped(u))return;
       const candidates=foes();if(!candidates.length)return;
       const q=candidates[Math.floor(bishopRng()*candidates.length)];
       hit(q,m.value,{projectileResolved:true,onDamage:target=>{
        if(!target.hp)return;
        const stacks=target.bishopCorrosionStacks=(target.bishopCorrosionStacks||0)+1;
        emit('bishopCorrosion',u,target,0,0,{stacks,strength:Math.min(1,stacks*m.reduction)});
       }});
      });
     }else{
      u.rage=0;
      castWindup(u,.62,()=>startBishopMoon(u,m,hit));
     }
     return;
    }
    if(id==='demon-assassin'){
     const m=card[kind];
     if(kind==='basic'){
      castWindup(u,.30,()=>{
       if(hardStopped(u))return;
       const target=v?.hp&&gap(u,v)<=u.reach+clockEps?v:foes().filter(q=>gap(u,q)<=u.reach+clockEps).sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key)[0];
       if(!target)return;
       // A real released basic uses its pre-stack attack; even a dodged
       // blow counts as a swing, while an interrupted windup does not.
       u.hits++;hit(target,1,{projectileResolved:true});rage(u,rageBudget.attack);
       if(u.hp&&(u.demonStacks||0)<card.passive.maxStacks){
        u.demonStacks=(u.demonStacks||0)+1;
        emit('demonStack',u,u,0,0,{stacks:u.demonStacks,strength:u.demonStacks*card.passive.stackGain});
       }
      });
     }else if(kind==='skill'){
      u.skill=m.cooldown;
      castWindup(u,.53,()=>{
       if(hardStopped(u)||!v?.hp||gap(u,v)>u.reach+clockEps)return;
       hit(v,m.value,{projectileResolved:true,onDamage:q=>applySilence(u,q,m.seconds)});
      });
     }else{
      u.rage=0;
      castWindup(u,.62,()=>{
       if(hardStopped(u))return;
       foes().sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key).slice(0,m.count).forEach((q,i)=>launchDemonDart(u,q,m,hit,i));
      });
     }
     return;
    }
    if(id==='swamp-witch'){
     const m=card[kind];
     if(kind==='basic'){
      u.hits++;rage(u,rageBudget.attack);
      castWindup(u,.30,()=>{
       if(hardStopped(u))return;
       const target=v?.hp?v:foes().sort(by(q=>gap(u,q)))[0];if(!target)return;
       const travel=Math.max(.08,gap(u,target)/8);
       emit('witchShot',u,target,0,0,{travel});
       queue(travel,()=>{
        if(!target.hp)return;
        hit(target,1,{projectileResolved:true,onDamage:q=>{
         if(!q.hp)return;
         const p=card.passive;
         const poison=q.witchVenomEffect?.source===u&&q.witchVenom>t;
         if(witchRng()<(poison?p.poisonChance:p.chance))polymorph(u,q);
        }});
       });
      });
     }else if(kind==='skill'){
      u.skill=m.cooldown;
      castWindup(u,.53,()=>{
       if(hardStopped(u))return;
       for(const q of foes().sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key).slice(0,m.count))applyWitchVenom(u,q,m);
      });
     }else{
      u.rage=0;castWindup(u,.62,()=>{if(!hardStopped(u))serveWitchPotion(u,m)});
     }
     return;
    }
    if(id==='bastion'&&kind==='skill'){
     u.skill=card.skill.cooldown;
     const token=u.bastionSlamCast={};
     queue(.53,()=>{
      if(u.bastionSlamCast!==token)return;
      delete u.bastionSlamCast;
      if(hardStopped(u)||!members(true).length)return;
      const m=card.skill;emit('bastionSlam',u,u,0,0,{radius:m.radius});
      for(const q of foes().filter(q=>gap(u,q)<=m.radius+clockEps)){
       if(!u.hp)break;
       hit(q,m.value,{projectileResolved:true,onDamage:()=>{
        stun(u,q,t+m.seconds);
        // Authored shield amount is the final pre-corrosion value, not the budget.
        shield(u,u,power*m.shieldPerHit/heroBudget.EFFECT_BUDGET.shield,m.shieldSeconds,'bastion-slam');
       }});
      }
     });
     return;
    }
    if(id==='bastion'&&kind==='ult'){
     u.rage=0;beginBastionCharge(u,card.ult,hit);return;
    }
    function effect(m){
     const stop=(q,f=1)=>{if(q?.hp)stun(u,q,t+m.seconds*f)};
     const forGroup=(targets,fn)=>{const f=multiFactor(targets.length);targets.forEach(q=>fn(q,f))};
     switch(m.kind){
      case 'hit':hit(v,m.value);break;
      case 'weak':hit(activeTaunt(u)||foes().sort(low)[0],m.value);break;
      case 'mark':if(m.value)hit(v,m.value);mark(u,v,t+m.seconds,m.amount);break;
      case 'weakness':if(m.value)hit(v,m.value);boon('weakness',u,v,m.seconds,m.amount);break;
      case 'stun':hit(v,m.value);stop(v);break;
      case 'all':foes().forEach(q=>hit(q,m.damagePerTarget));break;
      case 'allstun':foes().forEach(q=>{hit(q,m.damagePerTarget);stop(q)});break;
      case 'area':foes().filter(q=>gap(q,v)<m.seconds).sort(by(q=>gap(q,v))).slice(0,m.count).forEach(q=>hit(q,m.damagePerTarget));break;
      case 'shield':shield(u,u,(m.basis==='attack'?power:u.max)*m.value);break;
      case 'heal':forGroup(team().filter(q=>q.hp<q.max).sort(low).slice(0,m.count),(q,f)=>heal(u,q,power*m.value*f));break;
      case 'selfheal':heal(u,u,power*m.value);break;
      case 'anthem':team().forEach(q=>boon('anthem',u,q,m.seconds,m.amount));break;
     }
    }
    if(kind==='basic'){
     u.hits++;
     const passive=card.skill.every&&u.hits%card.skill.every===0;
     if(passive)castEvent.triggeredSlot='skill';
     // Bonus damage is part of the same hit, so it doesn't double the target's rage gain.
     if(passive&&card.skill.kind==='hit')hit(v,1+card.skill.value);
     else{hit(v,1);if(passive)effect(card.skill)}
     rage(u,rageBudget.attack);
    }else if(kind==='skill'){u.skill=card.skill.cooldown??8;effect(card.skill)}
    else{u.rage=0;effect(card.ult)}
    return;
   }
   if(kind==='ult'){
    u.rage=0;
    const healPct=relicValue(r,'ultHealPct');
    if(healPct>0&&!u.summon){relicCue('cracked_chalice',u);members(true).forEach(v=>relicHeal(u,v,healPct))}
   }
   if(kind==='skill')u.skill=heroBudget.smallCooldown(id,['alchemist','captain','witchdoctor'].includes(id)?m:p);
   if(id==='bard')bardAct(u,v,kind,hit);
   else if(heroBudget.redesign[id])redesignedAct({u,v,kind,hit,foes,team,missed});
   else heroBudget.run({u,v,t,kind,id,p,m,z,power,foes,team,weak,hit,area,mark,stun,heal,shield,
    immune,boon,taunt,gift,rage,later,schedule,emit,units,alive,low,by,gap,damage,r,missed});
   if(kind==='basic')rage(u,rageBudget.attack);
   if(kind==='ult'&&r.lead==='alchemist'&&u.hp&&!u.summon){
    // Refund, not a generic rage gift: blessings cannot increase the fixed 20 points.
    const delta=rage(u,alchemy.rageRefund,true);
    if(delta>0)emit('alchemyRefund',u,u,delta);
   }
  }
  const strongest=u=>alive(!u.ally).sort((a,b)=>b.power-a.power||a.key-b.key)[0];
  const weakest=side=>members(side).sort((a,b)=>low(a,b)||(b.max-b.hp)-(a.max-a.hp)||a.key-b.key)[0];
  const urgentCare=u=>members(u.ally).filter(q=>q.hp<q.max-clockEps||is5(u.skills[1])&&hasDebuff(q)).sort((a,b)=>
   low(a,b)||(b.max-b.hp)-(a.max-a.hp)||(Number(hasDebuff(b))-Number(hasDebuff(a)))||a.key-b.key)[0];
  // The visual horizontal axis is decreasing y for the allied side.
  const front=(u,count,allowMech=true)=>(allowMech?alive(u.ally):members(u.ally)).sort((a,b)=>a.y-b.y||low(a,b)||a.key-b.key).slice(0,count);
  const challenger=u=>alive(!u.ally).filter(q=>!q.tauntImmune&&gap(u,q)<=rules.nightwatchTauntRange+1e-8).sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key)[0];
  const rangeEnemies=(u,n)=>alive(!u.ally).filter(q=>gap(u,q)<=n+1e-8);
  const alchemyNearest=u=>alive(!u.ally).sort((a,b)=>gap(a,u)-gap(b,u)||a.key-b.key)[0];
  const controlReady=(u,kind)=>{
   if(kind==='skill'){
    if(u.id==='nightwatch')return challenger(u);
    if(u.id==='warden')return lowestEnemy(u);
    if(u.id==='blossom')return strongest(u);
    if(u.id==='druid')return front(u,1,false)[0];
    if(u.id==='cleric')return urgentCare(u);
    if(u.id==='swordsman')return u;
    if(u.id==='witchdoctor')return weakest(u.ally);
    if(u.id==='captain')return u;
    if(u.id==='axeman')return rangeEnemies(u,u.reach).sort(by(q=>gap(q,u)))[0];
    if(['stormcaller','frostmage','tinkerer','alchemist'].includes(u.id))return activeTaunt(u)||alive(!u.ally).sort(by(q=>gap(u,q)))[0];
   }else{
    if(u.id==='swordsman')return alive(!u.ally)[0]?u:null;
    if(u.id==='nightwatch')return rangeEnemies(u,rules.nightwatchQuakeRadius)[0];
    if(u.id==='warden'||u.id==='gunslinger')return lowestEnemy(u);
    if(u.id==='hunter'||u.id==='alchemist'||u.id==='captain')return alchemyNearest(u);
    if(u.id==='axeman')return rangeEnemies(u,axeKit.spinRadius+.7).sort(by(q=>gap(q,u)))[0];
    if(['druid','blossom','paladin','cleric','ember','stormcaller','frostmage','tinkerer','witchdoctor'].includes(u.id))return alive(!u.ally)[0];
   }
   return null;
  };
  const independent=(id,kind)=>kind==='skill'?['nightwatch','blossom','druid','cleric','warden','stormcaller','frostmage','tinkerer','alchemist','captain','axeman','witchdoctor','swordsman'].includes(id):!!heroBudget.redesign[id];
  function vine(u,v,seconds,total){
   if(!v?.hp||v.rootImmune)return;
   const duration=debuffDuration(u,v,seconds),effect={until:t+duration};
   Object.assign(effect,statusOrigin(u));v.root=effect.until;v.vine=effect;emit('root',u,v,0,0,{until:v.root});
   for(let n=1;n<=Math.ceil(duration);n++){
    const last=Math.min(n,duration),weight=last-(n-1);
    queue(last,()=>{if(v.vine===effect&&v.hp)damage(u,v,total*weight/duration,{fixed:true,dot:true,projectileResolved:true});});
   }
  }
  function lowestEnemy(u){return alive(!u.ally).sort((a,b)=>a.hp-b.hp||a.key-b.key)[0];}
  function haste(u,v,seconds,value,skill){
   seconds=buffDuration(v,seconds);
   timed('haste',u,v,t+seconds,value);emit('haste',u,v,0,0,{until:t+seconds,skill});
   return seconds;
  }
  function backPoint(u,q){
   // Use the victim's last actual facing, not the angle the assassin approached from.
   const dir=[-(q.facingX??0),-(q.facingY??1)];
   for(const offset of [0,.55,-.55,1.1,-1.1,.4,-.4]){
    const side=Math.abs(offset)>=.4?.55:.68;
    const p={x:q.x+dir[0]*side-dir[1]*offset,y:q.y+dir[1]*side+dir[0]*offset};
    if(insideArena(p.x,p.y)&&units.every(v=>v===u||v===q||!v.hp||gap(v,p)>=.55))return p;
   }
   return null;
  }
  function shadow(u,q,kind){
   const to=q&&backPoint(u,q);if(!to)return false;
   const from={x:u.x,y:u.y};u.x=to.x;u.y=to.y;
   const d=gap(u,q)||1;u.facingX=(q.x-u.x)/d;u.facingY=(q.y-u.y)/d;
   emit('teleport',u,q,0,0,{src:from,dst:to,skill:kind});
   return true;
  }
  function arrowPierce(u,v,m,hit){
   castWindup(u,.53,()=>{
    if(hardStopped(u))return;
    const origin={x:u.x,y:u.y},dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||1;
    const vx=dx/d,vy=dy/d,reach=Math.hypot(arena.x1-arena.x0,arena.y1-arena.y0)+1,speed=12;
    const shot={x:origin.x+vx*reach,y:origin.y+vy*reach};
    const width=heroBudget.duo.pierceHalfWidth*2;
    emit('pierce-arrow',u,v,0,0,{src:origin,dst:shot,travel:reach/speed,width});
    const seen=new Set();
    for(let end=.6;end<=reach+.59;end+=.6){
     const start=end-.6;
     queue(end/speed,()=>{for(const q of alive(!u.ally)){
      const ax=q.x-origin.x,ay=q.y-origin.y,along=ax*vx+ay*vy,dist=Math.abs(ax*vy-ay*vx);
      if(!seen.has(q.key)&&along>=start-.09&&along<=end+.09&&dist<=width/2+1e-8){
       seen.add(q.key);
       hit(q,heroBudget.hunterPierceDamage(m)/heroBudget.effectScale('skill'),{projectileResolved:true,onDamage:is5(m)?v=>stun(u,v,t+2):null});
      }
     }});
    }
   });
  }
  function arrowRain(u,v,z,hit){
   for(let i=0;i<rules.hunterArrowCount;i++)castWindup(u,.62+i*rules.hunterArrowInterval,()=>{
    if(hardStopped(u))return;
    const pool=alive(!u.ally);if(!pool.length)return;
    const q=i===0&&v?.hp?v:pool[Math.floor(combatRng()*pool.length)];
    const travel=.36+gap(u,q)*.055;
    emit('rain-arrow',u,q,0,0,{travel,index:i});
    queue(travel,()=>{if(q.hp)hit(q,heroBudget.hunterRainDamage(z)/heroBudget.effectScale('ult'),{projectileResolved:true,critBonus:is5(z)?rules.hunterCapCrit:0});});
   });
  }
  const windPosition=q=>({x:q.x,y:q.y});
  function windDisplace(v,dx,dy){
   if(v.summon)return;
   // A forced displacement interrupts this moving cast rather than snapping
   // back to a previous rush spline on the next simulation tick.
   if(v.bastionRush&&Math.hypot(dx,dy)>clockEps)cancelBastionActions(v);
   v.x+=dx;v.y+=dy;constrainArena(v);
  }
  function windDrain(u,q,cap){
   const lost=Math.min(cap,q.rage);if(lost<=clockEps)return false;
   q.rage=Math.max(0,q.rage-lost);
   emit('wind-drain',u,q,lost,0,{emptied:q.rage<=clockEps});
   return q.rage<=clockEps;
  }
  function lineGust(u,v,m,hit){
   castWindup(u,.53,()=>{
    if(hardStopped(u))return;
    const origin=windPosition(u),target=v?.hp?v:alive(!u.ally).sort(by(q=>gap(u,q)))[0];
    if(!target)return;
    const d=gap(u,target),dx=d>clockEps?(target.x-u.x)/d:0,dy=d>clockEps?(target.y-u.y)/d:-1;
    const reach=Math.hypot(arena.x1-arena.x0,arena.y1-arena.y0)+wind.gustLength;
    const dst={x:origin.x+dx*reach,y:origin.y+dy*reach},travel=reach/wind.gustSpeed;
    emit('wind-line',u,target,0,0,{src:origin,dst,travel,length:wind.gustLength,width:wind.gustWidth});
    gusts.push({u,origin,dx,dy,reach,travel,time:t,seen:new Set(),prev:new Map(),head:0,action,cast,credited,hit,m});
   });
  }
  // Segment versus a swept rectangle in the gust's own along/across axes.
  function interval(a,b,min,max){
   if(Math.abs(b-a)<clockEps)return a>=min-clockEps&&a<=max+clockEps?[0,1]:null;
   const low=(min-a)/(b-a),high=(max-a)/(b-a);
   return [Math.max(0,Math.min(low,high)),Math.min(1,Math.max(low,high))];
  }
  function advanceWind(){
   for(let i=gusts.length-1;i>=0;i--){
    const w=gusts[i],progress=Math.min(1,(t-w.time)/w.travel),head=w.reach*progress;
    if(head<=clockEps)continue;
    action=w.action;cast=w.cast;credited=w.credited;delayed=true;
    const coord=q=>{const x=q.x-w.origin.x,y=q.y-w.origin.y;return [x*w.dx+y*w.dy,x*w.dy-y*w.dx];};
    for(const q of alive(!w.u.ally)){
     const now=coord(q),old=w.prev.get(q.key)||now;w.prev.set(q.key,now);
     if(w.seen.has(q.key))continue;
     const along=interval(old[0]-w.head,now[0]-head,-wind.gustLength,0);
     const cross=interval(old[1],now[1],-wind.gustWidth/2,wind.gustWidth/2);
     // A gust grows from the caster; the tail can't hit behind its origin.
     const ahead=interval(old[0],now[0],0,w.reach);
     if(!along||!cross||!ahead||Math.max(along[0],cross[0],ahead[0])>Math.min(along[1],cross[1],ahead[1])+clockEps)continue;
     w.seen.add(q.key);w.hit(q,heroBudget.windGustDamage(w.m)/heroBudget.effectScale('skill'),{projectileResolved:true});
     if(!q.hp)continue;
     const from=windPosition(q);
     windDisplace(q,w.dx*wind.gustPush,w.dy*wind.gustPush);
     emit('wind-knock',w.u,q,0,0,{src:from,dst:windPosition(q),direction:[w.dx,w.dy]});
     if(is5(w.m))windDrain(w.u,q,wind.gustDrain);
    }
    action='';credited=null;delayed=false;w.head=head;
    if(progress>=1)gusts.splice(i,1);
   }
  }
  function enemyCenter(qs){
   return {x:qs.reduce((s,q)=>s+q.x,0)/qs.length,y:qs.reduce((s,q)=>s+q.y,0)/qs.length};
  }
  function iceCooling(u,m,hit,foes){
   const targets=foes().sort(by(q=>gap(u,q))).slice(0,2);
   const multiplier=heroBudget.iceTick('skill',m)/heroBudget.effectScale('skill');
   for(const q of targets){
    const active={source:u.key,until:t+ice.coolingSeconds};
    q.iceCoolingEffect=active;q.iceCooling=active.until;
    emit('ice-cooling',u,q,0,0,{until:active.until});
    for(let i=1;i<=ice.coolingSeconds;i++)queue(i,()=>{
     if(!q.hp||q.iceCoolingEffect!==active)return;
     const before=q.hp+q.shield;
     hit(q,multiplier,{projectileResolved:true,dot:true});
     if(before>q.hp+q.shield)emit('ice-cooling-tick',u,q);
     if(i===ice.coolingSeconds&&q.iceCoolingEffect===active){
      q.iceCooling=0;q.iceCoolingEffect=null;
     }
    });
   }
  }
  function iceField(u,z,hit,foes){
   castWindup(u,.62,()=>{
    if(hardStopped(u))return;
    const targets=foes();if(!targets.length)return;
    const center=enemyCenter(targets),seconds=is5(z)?ice.fieldCapstoneSeconds:ice.fieldSeconds;
    const channel={end:t+seconds};u.iceChannel=channel;u.pose='ult';u.until=channel.end;
    emit('ice-field',u,u,0,0,{dst:center,radius:ice.fieldRadius,duration:seconds});
    for(let i=1;i<=seconds;i++)queue(i,()=>{
     if(u.iceChannel!==channel)return;
     if(hardStopped(u)){stopIce(u);return;}
     const inside=foes().filter(q=>gap(center,q)<=ice.fieldRadius+clockEps);
     for(const q of inside){
      const before=q.hp+q.shield;
      hit(q,heroBudget.iceTick('ult',z)/heroBudget.effectScale('ult'),{projectileResolved:true,dot:true});
      if(before>q.hp+q.shield)emit('ice-field-tick',u,q);
     }
     if(i===seconds&&u.iceChannel===channel)u.iceChannel=null;
    });
   });
  }
  function vortex(u,z,hit,foes){
   castWindup(u,.62,()=>{
    if(hardStopped(u))return;
    const targets=foes();if(!targets.length)return;
    const center=enemyCenter(targets);
    const fly=()=>foes().filter(q=>gap(center,q)<=wind.vortexRadius+clockEps);
    const parts=heroBudget.windUltParts(z);
    const apply=(q,x,sustained=false)=>hit(q,x/heroBudget.effectScale('ult'),{projectileResolved:true,sustained});
    emit('wind-vortex',u,u,0,0,{dst:center,radius:wind.vortexRadius,duration:wind.vortexSeconds});
    buffTicks(wind.vortexSeconds,wind.vortexPullTick,(fraction)=>{
     for(const q of fly()){
      const dist=gap(center,q),pull=Math.min(dist,wind.vortexPull*wind.vortexPullTick*fraction);
      if(pull>clockEps)windDisplace(q,(center.x-q.x)*pull/dist,(center.y-q.y)*pull/dist);
     }
    });
    buffTicks(wind.vortexSeconds,wind.vortexTick,(fraction)=>{
     fly().forEach(q=>apply(q,parts.tick*fraction,true));
    });
    queue(wind.vortexSeconds,()=>{
     emit('wind-burst',u,u,0,0,{dst:center,radius:wind.vortexRadius});
     for(const q of fly()){
      const empty=windDrain(u,q,is5(z)?wind.vortexDrainPlus:wind.vortexDrain);
      apply(q,parts.burst);
      if(is5(z)&&empty&&q.hp){
       emit('wind-exhaust',u,q);
       apply(q,parts.extra);
       if(q.hp)stun(u,q,t+wind.vortexStun);
      }
     }
    });
   });
  }
  function buildLocation(ideal,angle){
   const empty=p=>insideArena(p.x,p.y)&&units.every(q=>!q.hp||gap(q,p)>=.53);
   if(empty(ideal))return ideal;
   // Preserve the intended position first; sidestep around occupiers and board edges.
   for(const r of [.25,.45,.62,.82,1.02,1.25]){
    for(const bias of [0,1,-1,2,-2,3,-3,4]){
     const a=angle+bias*Math.PI/4,p={x:ideal.x+r*Math.cos(a),y:ideal.y+r*Math.sin(a)};
     if(empty(p))return p;
    }
   }
   return null;
  }
  function buildMech(u,type,p,hp,power,seconds,m){
   if(!p)return null;
   const bonus=is5(u.skills[0])?mech.extraLife:0,delay=heroes[u.id].delay;
   const q=spawn(type==='guard'?'taunt-mech':'cannon-mech',true,u.cell,u.max*hp,power,delay,type==='guard'?0:fullBoardReach);
   Object.assign(q,p,{summon:type,ownerKey:u.key,at:t,expires:t+seconds+bonus,buildingLevel:m,cd:.13,skill:Infinity,boardReach:type==='tower',facingX:u.facingX||0,facingY:u.facingY||-1,pending:false});
   emit('mech-spawn',u,q,0,0,{type,until:q.expires});
   queue(seconds+bonus,()=>finishMech(q,'expired'));
   return q;
  }
  function finishMech(q,reason){
   if(!q.summon||q.finished)return;
   q.finished=true;const left=q.hp;q.hp=0;
   emit('mech-expire',q,q,0,0,{reason,remaining:left});
   if(q.summon!=='guard'||!is5(q.buildingLevel))return;
   emit('mech-burst',q,q,0,0,{radius:mech.guardBlastRadius});
   const owner=units[q.ownerKey];
   for(const foe of alive(false)){
    if(gap(q,foe)<=mech.guardBlastRadius+clockEps)damage(q,foe,owner.power*mech.guardBlastDamage,{projectileResolved:true});
   }
  }
  function construct(u,v,kind,m,z){
   castWindup(u,kind==='skill'?.53:.62,()=>{
    if(hardStopped(u))return;
    const nearest=alive(false).sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key)[0];
    if(!nearest)return;
    const target=kind==='skill'?nearest:u;
    const length=gap(u,nearest)||1,dx=(nearest.x-u.x)/length,dy=(nearest.y-u.y)/length;
    const heading=Math.atan2(dy,dx),back={x:-dx,y:-dy};
    if(kind==='skill'){
     const rearX=Number.isFinite(target.facingX)?-target.facingX:dx,rearY=Number.isFinite(target.facingY)?-target.facingY:dy;
     const site=buildLocation({x:target.x+rearX,y:target.y+rearY},Math.atan2(rearY,rearX));
     const q=buildMech(u,'guard',site,mech.guardHP[level(m)],0,mech.guardLife,m);
     if(!q)return;
     emit('mech-taunt-pulse',q,q,0,0,{radius:mech.guardRadius});
     for(const foe of alive(false))if(gap(q,foe)<=mech.guardRadius+clockEps)taunt(q,foe,mech.guardTaunt);
     return;
    }
    const count=is5(z)?2:1;
    for(let i=0;i<count;i++){
     const side=count===1?0:(i===0?.6:-.6),rear=count===1?1:.8;
     const p=buildLocation({x:u.x+back.x*rear-dy*side,y:u.y+back.y*rear+dx*side},heading+Math.PI);
     buildMech(u,'tower',p,mech.towerHP,u.power*mech.towerPower[level(z)],count===2?mech.doubleLife:mech.towerLife,z);
    }
   });
  }
  function turretAttack(u,v){
   u.cd=u.delay;u.pending=true;
   skillProc(u,'basic',()=>{
    emit('mech-aim',u,v,0,0,{windup:mech.windup});
    const generation=u.castInterruption??0;
    queue(mech.windup,()=>{
     u.pending=false;
     if((u.castInterruption??0)!==generation||hardStopped(u))return;
     const target=v.hp?v:alive(false).sort(by(q=>gap(q,u)))[0];
     if(!target)return;
     const dist=gap(u,target)||1;u.facingX=(target.x-u.x)/dist;u.facingY=(target.y-u.y)/dist;
     const travel=Math.max(.075,dist/mech.towerSpeed);
     emit('mech-shot',u,target,0,0,{travel});
     queue(travel,()=>{
      if(!target.hp)return;
      damage(u,target,u.power,{projectileResolved:true});
      emit('mech-impact',u,target);
     });
    });
   });
  }
  const alchemyActive=(unit,potion)=>{
   const e=unit.alchemyEffects?.[potion];
   return e&&e.until>t+clockEps?e:null;
  };
  const alchemyEffect=(unit,potion)=>alchemyActive(unit,potion)?.amount??0;
  const alchemyCount=unit=>unit.alchemyEffects?alchemy.types.filter(key=>alchemyActive(unit,key)).length:0;
  function rollPotion(exclude){
   const pool=exclude?alchemy.types.filter(type=>type!==exclude):alchemy.types;
   return pool[Math.floor(brewRng()*pool.length)];
  }
  function tickPotion(target,potion,e){
   if(!target.hp||target.alchemyEffects?.[potion]!==e||t>e.until+clockEps)return;
   if(potion==='toxin')damage(e.source,target,e.amount,{dot:true,projectileResolved:true,alchemyPotion:potion});
   if(potion==='coolant'){
    const spent=Math.min(target.rage,e.amount);
    target.rage-=spent;
    if(spent>0)emit('alchemyDrain',e.source,target,spent);
   }
   // Reapplying a potion refreshes its expiry without resetting its one-second ticks.
   // Keep one timer here even when the currently scheduled tick would just miss expiry;
   // subsequent refreshes can extend the lifetime across it.
   if(target.hp)queue(1,()=>tickPotion(target,potion,e),-1);
  }
  function applyPotion(u,v,potion){
   if(!v?.hp||v.immune>t)return;
   const rank=level(u.skills[0]),values={
    corrosive:alchemy.shieldReduction[rank],toxin:alchemy.toxinDamage[rank]*u.power,
    adhesive:alchemy.speedReduction[rank],frailty:alchemy.basicReduction[rank],coolant:alchemy.rageDrain[rank]
   };
   const timedTick=potion==='toxin'||potion==='coolant',live=alchemyActive(v,potion),amount=values[potion];
   const until=t+debuffDuration(u,v,alchemy.potionSeconds);
   const e=live??{source:u,amount,until,get left(){return Math.max(0,this.until-t)}};
   if(live){
    e.until=until;e.amount=amount;e.source=u;
   }
   e.artSlot=action==='basic'?'passive':action;(v.alchemyEffects??={})[potion]=e;
   if(!live&&timedTick)queue(1,()=>tickPotion(v,potion,e),-1);
   emit('alchemyApply',u,v,0,0,{potion,until});
  }
  function bottle(u,v,potion,index,batchSize,onImpact){
   const flight=Math.max(.13,gap(u,v)/6);
   emit('alchemyBottle',u,v,0,0,{potion,flight,index,batchSize});
   queue(flight,()=>{if(v.hp>0)onImpact(v,potion);});
  }
  function chemistry(u,v,kind,hit){
   if(kind==='basic'){
    u.hits++;
    const potion=rollPotion(is5(u.skills[0])?u.lastBasicPotion:null),duration=.30;
    emit('alchemyMix',u,v,0,0,{potions:[potion],duration});
    castWindup(u,duration,()=>{
     if(hardStopped(u))return;
     const target=v.hp?v:alchemyNearest(u);
     if(!target)return;
     u.lastBasicPotion=potion;
     bottle(u,target,potion,0,1,(q,type)=>{
      hit(q,1,{projectileResolved:true,alchemyPotion:type,onDamage:()=>applyPotion(u,q,type)});
     });
    });
    return;
   }
   if(kind==='skill'){
    const count=is5(u.skills[1])?alchemy.capstoneBottles:alchemy.smallBottles,duration=.44;
    const potions=Array.from({length:count},()=>rollPotion());
    emit('alchemyMix',u,u,0,0,{potions,duration});
    castWindup(u,duration,()=>{
     if(hardStopped(u))return;
     const candidates=alive(!u.ally);
     if(!candidates.length)return;
     // Each bottle uses a separate draw over the whole enemy side, including the far back row.
     // All are released at the same simulation time; travel duration depends on distance.
     potions.forEach((potion,index)=>{
      const target=candidates[Math.floor(bottleTargetsRng()*candidates.length)];
      bottle(u,target,potion,index,count,(q,type)=>applyPotion(u,q,type));
     });
    });
    return;
   }
   castWindup(u,.62,()=>{
    if(hardStopped(u))return;
    const target=alchemyNearest(u);if(!target)return;
    const flight=Math.max(.18,gap(u,target)/6),fallback={x:target.x,y:target.y};
    emit('alchemyBomb',u,target,0,0,{flight});
    queue(flight,()=>{
     const center=target.hp?{x:target.x,y:target.y}:fallback;
     const radius=alchemy.radius;
     emit('alchemyBlast',u,target,0,0,{x:center.x,y:center.y,dst:center,radius});
     const z=u.skills[2],f=heroBudget.effectScale(kind),targets=alive(!u.ally).filter(q=>gap(q,center)<=radius+clockEps);
     for(const q of targets)hit(q,alchemy.bombDamage[level(z)]*(1+alchemy.bonusPerType*alchemyCount(q))/f,{projectileResolved:true});
     if(is5(z))for(const q of targets)for(const p of alchemy.types)applyPotion(u,q,p);
    });
   });
  }
  // All Rum stacks share a single expiration and periodic clock. A
  // refresh must not create another periodic job or delay an already due tick.
  function liveRum(v){
   const layers=v.rum??[];
   if(layers.length&&layers[0].until<=t+clockEps){v.rum=[];return v.rum;}
   return layers;
  }
  function rumPulse(v,layers){
   if(!v.hp||v.rum!==layers||!layers.length)return;
   const until=layers[0].until;
   if(t>until+clockEps){v.rum=[];return;}
   // All layers heal in the same tick. Retain source/rank attribution
   // if the party ever contains more than one giver.
   if(v.hp<v.max-clockEps){
    const bySource=new Map();
    for(const layer of layers)bySource.set(layer.source,(bySource.get(layer.source)||0)+layer.source.power*captainKit.healPerSecond[layer.rank]);
    for(const [u,amount] of bySource)heal(u,v,amount/heroBudget.effectScale(action));
   }
   if(t>=until-clockEps){v.rum=[];return;}
   queue(1,()=>rumPulse(v,layers),-1);
  }
  function serveRum(u,v){
   if(!v?.hp||!v.ally||v.summon)return;
   const layers=liveRum(v),rank=level(u.skills[0]),until=t+buffDuration(v,captainKit.rumSeconds);
   const wasEmpty=layers.length===0,wasFull=layers.length>=captainKit.rumCap;
   if(!wasFull)layers.push({until,rank,source:u});
   // At the cap this simply refreshes all existing stacks.
   for(const layer of layers)layer.until=until;
   v.rum=layers;rememberStatus(v,'rum',u,until);
   if(wasEmpty)queue(1,()=>rumPulse(v,layers),-1);
   const burst=!wasFull&&layers.length===captainKit.rumCap&&!v.summon;
   emit('rumApply',u,v,layers.length,0,{until,burst});
   const gain=rage(v,captainKit.rageGain[rank],true);
   if(gain>0){emit('rumRage',u,v,gain,0,{amount:Number(gain.toFixed(2))});}
   if(burst){
    clean(u,v); // Remove wounded before the immediate heal, and clear all other dispellable effects.
    const amount=u.power*captainKit.burstHeal[rank];
    emit('rumBurst',u,v,amount);
    heal(u,v,amount/heroBudget.effectScale(action));
   }
  }
  function captainAct(u,v,kind,hit){
   if(kind==='basic'){u.hits++;hit(v,1);return;}
   if(kind==='skill'){
    castWindup(u,.44,()=>{
     if(hardStopped(u))return;
     const ally=members(u.ally).filter(q=>q!==u).sort((a,b)=>low(a,b)||a.key-b.key)[0];
     emit('rumChant',u,ally||u);
     serveRum(u,u);if(ally)serveRum(u,ally);
    });
    return;
   }
   castWindup(u,.60,()=>{
    if(hardStopped(u))return;
    const target=v?.hp?v:alchemyNearest(u);if(!target)return;
    // xy() projects world x to screen row, and decreasing world y to screen right.
    // Snapshot the selected row and landing point once; never steer after release.
    const dx=0,dy=u.ally?-1:1;
    const start={x:target.x,y:(dy<0?Math.max(u.y,target.y):Math.min(u.y,target.y))-captainKit.rear*dy};
    const end={x:target.x,y:target.y+captainKit.shipOvershoot*dy};
    const reach=Math.abs(end.y-start.y),duration=Math.max(1.2,reach/5.6)/.7,rank=level(u.skills[2]);
    const route={u,start,dx,dy,reach,duration,time:t,head:0,seen:new Set(),prior:new Map(),action,cast,credited,hit,rank};
    for(const q of units)if(q.hp)route.prior.set(q.key,shipCoords(route,q));
    ships.push(route);
    emit('captainShip',u,target,0,0,{start,end,radius:captainKit.shipRadius,warningRadius:captainKit.warningRadius,width:captainKit.shipWidth,length:captainKit.shipArtLength,hull:captainKit.shipHull,duration,src:start,dst:end});
   });
  }
  function shipCoords(route,q){
   const x=q.x-route.start.x,y=q.y-route.start.y;
   return [x*route.dx+y*route.dy,x*route.dy-y*route.dx];
  }
  // Minimum separation of two moving points between steps: includes tangencies,
  // fast crossings, and the endcaps; subsequent contacts never double-trigger.
  function shipContact(a,b){
   const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
   const k=len?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/len)):0;
   return (a[0]+k*dx)**2+(a[1]+k*dy)**2<=captainKit.shipRadius**2+clockEps;
  }
  function advanceShips(){
   for(let i=ships.length-1;i>=0;i--){
    const w=ships[i],progress=Math.min(1,(t-w.time)/w.duration),head=w.reach*progress;
    if(head<=clockEps)continue;
    action=w.action;cast=w.cast;credited=w.credited;delayed=true;
    for(const q of units){
     if(!q.hp||w.seen.has(q.key))continue;
     const now=shipCoords(w,q),old=w.prior.get(q.key)||now;
     w.prior.set(q.key,now);
     if(!shipContact([old[0]-w.head,old[1]],[now[0]-head,now[1]]))continue;
     w.seen.add(q.key);
     if(q.ally){serveRum(w.u,q);continue;}
     if(q.immune>t)continue;
     emit('captainShipHit',w.u,q);
     w.hit(q,captainKit.shipDamage[w.rank]/heroBudget.effectScale('ult'),{projectileResolved:true});
     if(q.hp)stun(w.u,q,t+captainKit.shipStun[w.rank]);
    }
    action='';credited=null;delayed=false;w.head=head;
    if(progress>=1)ships.splice(i,1);
   }
  }
  // Evaluate the blood curve once per swing so multi-target results won't depend
  // on enemy order or on healing from earlier enemies in the same spin tick.
  function axeStrikes(u,targets,coeff,hit,kind){
   const hp=Math.max(0,Math.min(1,u.hp/u.max)),cap=axeKit.passiveCap[level(u.skills[0])];
   const bonus=cap*(is5(u.skills[0])?1:hp),leech=cap*(1-hp),scale=heroBudget.effectScale(kind);
   let damageDealt=0,kills=0;
   for(const target of targets){
    if(!target?.hp)continue;
    damageDealt+=hit(target,coeff*(1+bonus)/scale,{projectileResolved:true});
    if(target.hp===0)kills++;
   }
   if(leech>0&&damageDealt>0&&u.hp){
    const before=u.hp;
    heal(u,u,damageDealt*leech/scale);
    if(u.hp>before)emit('axeLifesteal',u,u,u.hp-before);
   }
   return kills;
  }
  function stopAxe(u){
   if(!u.axeSpin)return;
   u.axeSpin=null;
   emit('axeSpinEnd',u,u);
  }
  function axeAct(u,v,kind,hit){
   if(kind==='basic'){u.hits++;axeStrikes(u,[v],1,hit,kind);return;}
   if(kind==='skill'){
    castWindup(u,.46,()=>{
     if(hardStopped(u))return;
     const target=v?.hp&&gap(u,v)<=u.reach+clockEps?v:rangeEnemies(u,u.reach).sort(by(q=>gap(q,u)))[0];
     if(!target)return;
     const rank=level(u.skills[1]);
     if(!(target.immune>t))mark(u,target,t+axeKit.cleaveMarkSeconds,axeKit.cleaveVulnerable[rank]);
     emit('axeCleave',u,target);
     axeStrikes(u,[target],axeKit.cleaveDamage[rank],hit,kind);
    });
    return;
   }
   const rank=level(u.skills[2]),radius=axeKit.spinRadius,duration=axeKit.spinDuration;
   const effect={start:t,until:t+duration,kills:0};
   u.axeSpin=effect;u.until=t+duration;u.cd=Math.max(u.cd,duration);
   emit('axeSpin',u,u,0,0,{duration,radius});
   const ticks=Math.round(duration/axeKit.spinTick);
   for(let i=1;i<=ticks;i++)queue(i*axeKit.spinTick,()=>{
    if(u.axeSpin!==effect)return;
    if(hardStopped(u)){stopAxe(u);return;}
    const bonus=is5(rank)?effect.kills*axeKit.spinKillBonus:0;
    emit('axeSpinTick',u,u,0,0,{radius,step:i,bonus});
    const targets=rangeEnemies(u,radius);
    effect.kills+=axeStrikes(u,targets,axeKit.spinDamage[rank]*(1+bonus),hit,kind);
    if(i===ticks)stopAxe(u);
   });
  }
  const bardAttackOrder=(a,b)=>b.power-a.power||a.key-b.key;
  const bardRageFull=v=>v.rage>=rageBudget.cap-clockEps;
  function bardTargets(tone,count,received){
   const order=tone==='attack'?bardAttackOrder:tone==='heal'?(a,b)=>low(a,b)||a.key-b.key:(a,b)=>b.rage-a.rage||a.key-b.key;
   return members(true).filter(v=>received||tone!=='rage'||!bardRageFull(v)).sort((a,b)=>{
    if(received){
     if(tone==='rage'&&bardRageFull(a)!==bardRageFull(b))return Number(bardRageFull(a))-Number(bardRageFull(b));
     if(tone==='attack'&&(a.bardAttack>t)!==(b.bardAttack>t))return Number(a.bardAttack>t)-Number(b.bardAttack>t);
     if(received.has(a.key)!==received.has(b.key))return Number(received.has(a.key))-Number(received.has(b.key));
    }
    return order(a,b);
   }).slice(0,count);
  }
  function bardNote(u,q,tone,power,rank,fromChord=false){
   const chord=fromChord?heroBudget.chordNote(u.skills[2]):null;
   if(fromChord)chordClean(u,q);
   if(tone==='attack'){
    const duration=buffDuration(q,bardKit.toneAttackSeconds),strength=chord?chord.attack:bardKit.attackNote[rank];
    timed('bardAttack',u,q,t+duration,strength,fromChord?'ult':'passive');
    emit('bardNote',u,q,0,0,{tone,strength,duration,until:q.bardAttack});
   }else if(tone==='heal'){
    const healing=power*(chord?chord.heal:bardKit.passiveHealNote(rank));
    emit('bardNote',u,q,healing,0,{tone});heal(u,q,healing/heroBudget.effectScale(action));
   }else{
    const amount=Math.max(0,rage(q,chord?chord.rage:bardKit.rageNote[rank],true));emit('bardNote',u,q,amount,0,{tone});
    if(amount>clockEps)emit('gift',u,q,amount);
   }
  }
  function stopChord(u,interrupted=false){
   if(!u.bardChord)return;
   u.bardChord=null;u.until=t;u.pose='idle';
   if(interrupted)u.cd=0;
   emit('bardChordEnd',u,u,0,0,{interrupted});
  }
  function startChord(u){
   const duration=bardKit.chordDuration[level(u.skills[2])],tick=bardKit.chordTick,count=Math.round(duration/tick),
    received=Object.fromEntries(bardKit.tones.map(tone=>[tone,new Set()])),
    channel={start:t,end:t+duration,duration,received};
   u.bardChord=channel;u.until=channel.end;u.cd=Math.max(u.cd,duration);
   emit('bardChord',u,u,0,0,{duration,until:channel.end});
   for(let i=0;i<count;i++)queue((i+1)*tick,()=>{
    if(u.bardChord!==channel)return;
    if(hardStopped(u)){stopChord(u,true);return;}
    const tone=bardKit.tones[i%bardKit.tones.length],seen=received[tone],rank=level(u.skills[0]),power=u.power;
    for(const q of bardTargets(tone,bardKit.toneCapTargets,seen)){
     seen.add(q.key);bardNote(u,q,tone,power,rank,true);
    }
    if(i===count-1)stopChord(u);
   });
  }
  function bardAct(u,v,kind,hit){
   if(kind==='ult'){startChord(u);return;}
   if(kind==='skill'){
    castWindup(u,.44,()=>{
     if(hardStopped(u))return;
     const other=members(true).filter(q=>q!==u).sort(bardAttackOrder)[0];
     for(const q of other?[u,other]:[u]){
      const duration=haste(u,q,bardKit.hasteSeconds,bardKit.haste[level(u.skills[1])],'bard.skill');
      emit('bardMarch',u,q,0,0,{duration,until:t+duration});
     }
    });
    return;
   }
   u.hits++;hit(v,1);
   if(u.hits%bardKit.basicInterval!==0)return;
   const seq=Math.floor(u.hits/bardKit.basicInterval)-1,tone=bardKit.tones[seq%bardKit.tones.length],
    rank=level(u.skills[0]),power=u.power;
   for(const q of bardTargets(tone,is5(rank)?bardKit.toneCapTargets:1))bardNote(u,q,tone,power,rank);
  }
  function witchPoisonState(v){
   v.witchPoisonStacks=v.witchPoisons?.length??0;
   v.witchPoisonUntil=v.witchPoisons?.reduce((end,p)=>Math.max(end,p.until),0)??0;
  }
  const toxicDamage=(source,target,amount)=>damage(source,target,amount,{
   fixed:true,dot:true,projectileResolved:true,undodgeable:true
  });
  function witchPoison(u,v,fromBasic=false,attacker=u){
   if(!v?.hp||!hostility(u,v))return;
   const rank=level(u.skills[0]),duration=debuffDuration(u,v,is5(rank)?witchKit.poisonCapDuration:witchKit.poisonDuration),
    tick=witchKit.poisonTick,amount=u.power*(fromBasic?witchKit.basicPoisonTick(rank):witchKit.poisonDamage[rank]),layer={source:u,artSlot:attacker!==u?'skill':(fromBasic?'passive':'ult'),until:t+duration,remaining:duration/tick,amount};
   (v.witchPoisons??=[]).push(layer);
   witchPoisonState(v);
   emit('witchPoison',attacker,v,0,0,{until:v.witchPoisonUntil,stacks:v.witchPoisonStacks});
   // Fractional duration modifiers extend the last tick proportionally.
   for(let i=1;i<=Math.ceil(duration/tick);i++){
    const fraction=Math.min(1,(duration-(i-1)*tick)/tick),elapsed=Math.min(i*tick,duration);
    queue(elapsed,()=>{
     if(!v.witchPoisons?.includes(layer))return;
     layer.remaining=Math.max(0,layer.remaining-fraction);
     if(v.hp)toxicDamage(u,v,layer.amount*fraction);
     if(layer.remaining<=clockEps){
      v.witchPoisons=v.witchPoisons.filter(p=>p!==layer);witchPoisonState(v);
     }
    },-1);
   }
  }
  function witchAct(u,v,kind,hit,foes){
   if(kind==='basic'){
    u.hits++;hit(v,1,{onDamage:q=>witchPoison(u,q,true)});return;
   }
   if(kind==='skill'){
    castWindup(u,.44,()=>{
     if(hardStopped(u))return;
     const q=weakest(u.ally);if(!q)return;
     const duration=buffDuration(q,witchKit.rejuvenationDuration),tick=witchKit.rejuvenationTick,
      buff={source:u,until:t+duration},
      amount=u.power*(q===u?witchKit.rejuvenationSelfHeal:witchKit.rejuvenationHeal)[level(u.skills[1])];
     buff.amount=amount;q.witchRegen=buff;
     emit('witchHeal',u,q,0,0,{until:buff.until,duration});
     buffTicks(duration,tick,(fraction,last)=>{
      if(q.witchRegen!==buff||!q.hp)return;
      heal(u,q,amount*fraction/heroBudget.effectScale('skill'));
      if(last)q.witchRegen=null;
     });
    });
    return;
   }
   castWindup(u,.62,()=>{
    if(hardStopped(u))return;
    const rank=level(u.skills[2]);
    for(const q of pick(foes(),combatRng,witchKit.burstTargets)){
     hit(q,witchKit.burstDamage[rank]/heroBudget.effectScale('ult'),{
      projectileResolved:true,onDamage:target=>{
       const owned=target.witchPoisons?.filter(p=>p.source===u)??[];
       const remainder=owned.reduce((sum,p)=>sum+p.amount*p.remaining,0);
       if(owned.length){target.witchPoisons=target.witchPoisons.filter(p=>p.source!==u);witchPoisonState(target);}
       if(remainder>0&&target.hp)toxicDamage(u,target,remainder);
       emit('witchBurst',u,target,0,0,{stacks:owned.length,until:target.witchPoisonUntil??0});
       if(target.hp&&is5(rank))for(let i=0;i<witchKit.burstCapStacks;i++)witchPoison(u,target);
      }
     });
    }
   });
  }
  function swordBasic(u,v,hit,strike){
   const rank=level(u.skills[0]),threshold=is5(rank)?swordKit.healEveryCap:swordKit.healEvery;
   u.hits++;
   hit(v,strike==='flash'?swordKit.flurryDamage[level(u.skills[2])]:1,strike?{swordStrike:strike,projectileResolved:true}:undefined);
   if(u.hp<u.max-clockEps&&u.hp>0&&u.hits%threshold===0){
    const before=u.hp;
    heal(u,u,u.power*swordKit.heal[rank]/heroBudget.effectScale(action));
    if(u.hp>before)emit('swordRenew',u,u,u.hp-before,0,{swordStrike:strike});
   }
  }
  function stopSwordFlurry(u){
   if(!u.swordFlurry)return;
   u.swordFlurry=null;u.swordFinished=t;u.until=t;u.pose='idle';
   emit('swordFlurryEnd',u,u);
  }
  function swordAct(u,v,kind,hit,foes){
   if(kind==='basic'){swordBasic(u,v,hit);return;}
   if(kind==='skill'){
    castWindup(u,.44,()=>{
     if(hardStopped(u))return;
     const duration=buffDuration(u,swordKit.counterDuration[level(u.skills[1])]);u.swordGuardUntil=t+duration;
     emit('swordGuard',u,u,0,0,{duration,until:u.swordGuardUntil,radius:swordKit.counterRadius});
    });
    return;
   }
   const duration=swordKit.flurryCount*swordKit.flurryTick,flurry={start:t,end:t+duration,previous:{x:u.x,y:u.y}};
   u.swordFlurry=flurry;u.until=flurry.end;u.cd=duration;
   emit('swordFlurry',u,u,0,0,{duration,until:flurry.end});
   for(let index=1;index<=swordKit.flurryCount;index++)queue(index*swordKit.flurryTick,()=>{
    if(u.swordFlurry!==flurry)return;
    if(!u.hp){stopSwordFlurry(u);return;}
    const q=pick(foes(),swordRng,1)[0];
    if(q){
     let dx=flurry.previous.x-q.x,dy=flurry.previous.y-q.y,dist=Math.hypot(dx,dy);
     if(dist<clockEps){dx=u.facingX||0;dy=u.facingY||1;dist=Math.hypot(dx,dy);}
     const landing={x:q.x+dx/dist*.34,y:q.y+dy/dist*.34};
     emit('swordFlash',u,q,0,0,{index,from:flurry.previous,landing});
     flurry.previous=landing;
     act(u,q,'basic','flash');
    }
    if(index===swordKit.flurryCount)stopSwordFlurry(u);
   });
  }
  function redesignedAct({u,v,kind,hit,foes,team,missed}){
   const [p,m,z]=u.skills,power=u.power;
   if(u.id==='alchemist')return chemistry(u,v,kind,hit);
   if(u.id==='captain')return captainAct(u,v,kind,hit);
   if(u.id==='axeman')return axeAct(u,v,kind,hit);
   if(u.id==='swordsman')return swordAct(u,v,kind,hit,foes);
   if(u.id==='witchdoctor')return witchAct(u,v,kind,hit,foes);
   if(u.id==='tinkerer'){
    if(kind==='basic'){u.hits++;hit(v,1);return;}
    return construct(u,v,kind,m,z);
   }
   if(u.id==='frostmage'){
    if(kind==='basic'){u.hits++;hit(v,1);return;}
    if(kind==='skill')return iceCooling(u,m,hit,foes);
    if(kind==='ult')return iceField(u,z,hit,foes);
   }
   if(u.id==='stormcaller'){
    if(kind==='basic'){u.hits++;hit(v,1);return;}
    if(kind==='skill')return lineGust(u,v,m,hit);
    if(kind==='ult')return vortex(u,z,hit,foes);
   }
   if(u.id==='gunslinger'){
    if(kind==='basic'){
     u.hits++;u.basicCd=u.cd;addHeat(u,kind);hit(v,1,{ammo:'standard'});return;
    }
    castWindup(u,gunslinger.charge[kind],()=>{
     if(hardStopped(u))return;
     const q=kind==='ult'?lowestEnemy(u):(activeTaunt(u)||farthest(u));
     if(!q?.hp)return;
     if(kind==='skill'&&!u.boardReach&&gap(u,q)>u.reach+clockEps)return;
     addHeat(u,kind);
     const options={fired:true,ammo:kind==='skill'?'silver':'armor-piercing'};
     if(kind==='skill')options.shieldMultiplier=gunslinger.shieldMultiplier;
     else options.onDamage=target=>{
      if(!target.hp)return;
      const end=t+debuffDuration(u,target,gunslinger.woundSeconds);rememberStatus(target,'wounded',u,end);target.wounded=Math.max(target.wounded||0,end);
      emit('wounded',u,target,0,0,{until:target.wounded});
     };
     hit(q,heroBudget.authoredTotal(kind,kind==='skill'?m:z),options);
    });
    return;
   }
   if(kind==='basic'){
    u.hits++;
    if(u.id==='blossom'){
     const targets=[v,...(is5(p)?foes().filter(q=>q!==v&&gap(q,u)<=u.reach+1e-8).sort((a,b)=>gap(a,v)-gap(b,v)||a.key-b.key).slice(0,2):[])];
     targets.forEach((q,i)=>{
      const confirmed=!missed&&q?.hp&&!(q.immune>t);
      hit(q,is5(p)?.5:1);
      if(confirmed&&q.hp)mark(u,q,t+rules.blossomMarkSeconds,heroBudget.blossomVulnerability(p)*(i?.5:1));
     });
    }else{hit(v,1);if(u.id==='cleric')heal(u,weakest(u.ally),power*heroBudget.clericBasicHeal(p));}
    return;
   }
   const strength=sg(kind==='skill'?m:z);
   if(kind==='skill')switch(u.id){
    case 'hunter':return arrowPierce(u,v,m,hit);
    case 'warden':return castWindup(u,.53,()=>{if(hardStopped(u))return;const q=lowestEnemy(u);if(shadow(u,q,'skill'))haste(u,u,heroBudget.duo.wardenHasteSeconds,heroBudget.duo.wardenHaste[level(m)],'warden.skill');});
    case 'paladin':return paladinGuard(u);
    case 'nightwatch':{const q=challenger(u);if(q&&taunt(u,q,rules.nightwatchTauntSeconds))shield(u,u,power*heroBudget.supportAudit.watchActiveWard(m)/heroBudget.effectScale('skill'),undefined,'nightwatch-act',true);return}
    case 'druid':{
     const selected=front(u,is5(m)?2:1,false);
     heal(u,selected[0],power*heroBudget.supportAudit.druidHeal(m)/heroBudget.effectScale('skill'));
     selected.forEach((q,i)=>{q.thorns=t+buffDuration(q,rules.druidThornSeconds);q.thornEffect={source:u,amount:power*(i?heroBudget.supportAudit.druidExtraThorn:heroBudget.supportAudit.druidThorn(m))};emit('thorns',u,q,0,0,{until:q.thorns});});
     return;
    }
    case 'blossom':{const q=strongest(u);if(q)boon('weakness',u,q,rules.blossomWeakSeconds,heroBudget.blossomWeakness(m));return}
    case 'cleric':{
     const q=v;if(!q?.hp)return;
     if(is5(m)&&hasDebuff(q))clean(u,q);
     heal(u,q,power*heroBudget.supportAudit.clericBurst(m)/heroBudget.effectScale('skill'));return;
    }
    case 'ember':{
     if(!v?.hp)return;
     const selected=[v,...pick(foes().filter(q=>q!==v&&gap(q,v)<=rules.emberOrbRadius+1e-8),combatRng,rules.emberOrbCount-1)];
     const multiplier=heroBudget.emberOrbDamage(m)/heroBudget.effectScale('skill');
     castWindup(u,.53,()=>{
      if(!u.hp)return;
      for(const q of selected)if(q.hp){
       const travel=Math.max(.08,gap(u,q)/8);
       emit('fireball',u,q,0,0,{travel});
       queue(travel,()=>{if(q.hp)hit(q,multiplier,{projectileResolved:true});});
      }
     });
     return;
    }
   }
   switch(u.id){
    case 'hunter':return arrowRain(u,v,z,hit);
    case 'warden':return castWindup(u,.62,()=>{
     if(hardStopped(u))return;
     const q=lowestEnemy(u);
     if(!shadow(u,q,'ult'))return;
     hit(q,heroBudget.authoredTotal('ult',Math.min(4,z)),{projectileResolved:true});
     if(is5(z)&&q.hp===0)castWindup(u,.4,()=>{
      const next=lowestEnemy(u);if(hardStopped(u)||!shadow(u,next,'ult'))return;
      emit('execution-chain',u,next,0,0,{previousDst:{x:q.x,y:q.y}});
      hit(next,heroBudget.authoredTotal('ult',4)*.5,{projectileResolved:true});
     });
    });
    case 'paladin':{
     const allies=alive(u.ally),scaled=heroBudget.supportAudit.paladinWard(z)/heroBudget.effectScale('ult');
     allies.forEach(q=>{
      const ward=shield(u,q,power*scaled,undefined,'paladin-ult',true);
      if(is5(z))immune(u,q,t+rules.paladinInvuln);
      if(!ward||q.summon)return;
      const version=ward.generation;
      buffTicks(ward.until-t,rules.paladinHealTick,(fraction)=>{if(q.hp&&ward.generation===version&&ward.left>clockEps&&q.wards.includes(ward))heal(u,q,power*heroBudget.supportAudit.paladinPulse(z)*fraction/heroBudget.effectScale('ult'));},true);
     });return;
    }
    case 'nightwatch':{
     const selected=rangeEnemies(u,rules.nightwatchQuakeRadius).map(q=>[q,Boolean(activeTaunt(q))]);
     selected.forEach(([q,wasTaunted])=>{hit(q,heroBudget.supportAudit.watchQuake(z)/heroBudget.effectScale('ult'));if(q.hp){taunt(u,q,rules.nightwatchQuakeTaunt);if(wasTaunted)stun(u,q,t+rules.nightwatchQuakeStun);}});return;
    }
    case 'druid':{
     const choices=foes(),selected=pick(choices,combatRng,is5(z)?rules.druidVineCapTargets:rules.druidVineTargets);
     const [seconds,total]=heroBudget.druidVines(z);
     const per=power*total*heroBudget.effectScale('ult');
     selected.forEach(q=>vine(u,q,seconds,per));return;
    }
    case 'blossom':foes().forEach(q=>sleep(u,q,heroBudget.blossomSleep(z),true));return;
    case 'cleric':{
     team().forEach(q=>{
      const duration=buffDuration(q,heroBudget.supportAudit.clericRegenSeconds),effect={...statusOrigin(u),until:t+duration,amount:power*heroBudget.supportAudit.clericPulse(z)};q.regenEffect=effect;q.regen=effect.until;emit('regen',u,q,0,0,{until:q.regen});
      buffTicks(duration,rules.clericHealTick,(fraction)=>{if(q.regenEffect===effect)heal(u,q,power*heroBudget.supportAudit.clericPulse(z)*fraction/heroBudget.effectScale('ult'));});
     });return;
    }
    case 'ember':castWindup(u,.62,()=>{
     if(!u.hp)return;
     // The arena rectangle stores tile centers, while walking uses the hex hull.
     // Include the actual far edge (-1.25), not just the last center (-.75).
     const start=u.y,end=Math.min(arena.y0,...cells.map(c=>c.y-.5))-rules.emberWaveRadius,
      travel=Math.max(.08,(start-end)/rules.emberWaveSpeed);
     emit('firewave',u,u,0,0,{travel,radius:rules.emberWaveRadius,width:2*rules.emberWaveRadius,src:{x:u.x,y:start},dst:{x:u.x,y:end}});
     firewaves.push({u,x:u.x,start,end,time:t,travel,front:start,frontTime:t,hit,multiplier:heroBudget.emberWaveDamage(z)/heroBudget.effectScale('ult'),seen:new Set(),prior:new Map(foes().map(q=>[q.key,{x:q.x,y:q.y}])),action,cast,credited});
    });return;
   }
  }
  function paladinGuard(u){
   const l=u.skills[1];shield(u,u,u.power*heroBudget.supportAudit.paladinGuard(l)/heroBudget.effectScale('skill'),undefined,'paladin-skill',true);
   const ally=alive(u.ally).filter(q=>q!==u).sort((a,b)=>a.hp-b.hp||a.key-b.key)[0];
   if(is5(l)&&ally)shield(u,ally,u.power*heroBudget.supportAudit.paladinExtraGuard/heroBudget.effectScale('skill'),undefined,'paladin-capstone',true);
   u.skill=8;
  }
  function skillProc(u,kind,fn){
   action=kind;cast=++serial;credited=new Set;fn();action='';credited=null;
  }
  function advanceFirewaves(){
   for(let i=firewaves.length-1;i>=0;i--){
    const w=firewaves[i];
    const progress=Math.min(1,(t-w.time)/w.travel),next=w.start+(w.end-w.start)*progress;
    action=w.action;cast=w.cast;credited=w.credited;delayed=true;
    for(const v of alive(!w.u.ally)){
     const old=w.prior.get(v.key)||v;
     w.prior.set(v.key,{x:v.x,y:v.y});
     if(w.seen.has(v.key))continue;
     // First intersection of relative target/torso motion with a round disk.
     // A stationary target, a tangent and a fast target crossing between frames
     // all have the same inclusive radius. Wings, muzzle and trail are not colliders.
     const ox=old.x-w.x,oy=old.y-w.front,dx=v.x-old.x,dy=v.y-old.y-(next-w.front);
     const c=ox*ox+oy*oy-rules.emberWaveRadius**2,a=dx*dx+dy*dy,b=ox*dx+oy*dy;
     let enter=0;
     if(c>clockEps){
      const disc=b*b-a*c;
      if(a<=1e-16||b>=0||disc < -clockEps)continue;
      enter=c/(-b+Math.sqrt(Math.max(0,disc))); // stable smaller root
      if(enter>1+clockEps)continue;
     }
     w.seen.add(v.key);
     // Combat stays deterministic on its simulation step; the visual event
     // retains the precise crossing time within that frame for the moving front.
     const nextTime=Math.min(t,w.time+w.travel);
     const visualAt=w.frontTime+(nextTime-w.frontTime)*Math.max(0,Math.min(1,enter));
     w.hit(v,w.multiplier,{projectileResolved:true,visualAt});
    }
    action='';credited=null;delayed=false;w.front=next;w.frontTime=t;
    if(progress>=1)firewaves.splice(i,1);
   }
  }
  function scripted(){
   if(preview)return;
   if(!opened){
    opened=true;
    const captain=alive(true).find(q=>q.id===r.lead);
    const source=captain||members(true)[0];
    if(source){
     const rageStart=relicValue(r,'startRage'),shieldStart=relicValue(r,'startShieldPct');
     const modRage=modifierValue(r,'allyStartRage'),modShield=modifierValue(r,'allyStartShieldPct');
     const vulnerable=modifierValue(r,'enemyStartVulnerable');
     if(rageStart>0)relicCue('brass_pocketwatch',source);
     if(shieldStart>0)relicCue('ash_amulet',source);
     for(const u of members(true)){
      const points=rageStart+modRage;if(points>0){const old=u.rage;rage(u,points,true);emit('gift',source,u,u.rage-old);}
      rawOpeningShield(u,shieldStart+modShield);
     }
     if(vulnerable>0){const previous=action;action='event';for(const v of alive(false))mark(source,v,t+8,vulnerable);action=previous}
    }
    if(captain?.id==='stormcaller')skillProc(captain,'leader',()=>{
     emit('wind-opening',captain,captain);
     for(const q of alive(true))haste(captain,q,wind.openingSeconds,wind.openingRate,'stormcaller.leader');
     for(const q of alive(false))boon('moveSlow',captain,q,wind.openingSeconds,wind.openingRate);
    });
    if(captain?.id==='hunter')skillProc(captain,'leader',()=>{alive(true).forEach(q=>haste(captain,q,heroBudget.duo.hunterHasteSeconds,heroBudget.duo.hunterHaste,'hunter.leader'));});
    if(captain?.id==='warden')skillProc(captain,'leader',()=>{
     for(const q of alive(true)){q.stealthUntil=t+heroBudget.duo.stealthSeconds;rememberStatus(q,'stealthUntil',captain,q.stealthUntil,'leader');emit('stealth',captain,q,0,0,{until:q.stealthUntil,dodgeBonus:heroBudget.duo.stealthRate(heroBudget.duo.stealthSeconds)});}
    });
    if(captain?.id==='captain')skillProc(captain,'leader',()=>{for(const q of alive(true))serveRum(captain,q);});
    if(captain?.id==='nightwatch')skillProc(captain,'leader',()=>{emit('leader',captain,captain);alive(false).forEach(q=>taunt(captain,q,rules.nightwatchLeaderTaunt));});
    for(const u of members(true)){
     // Sea Shanty starts every real battle, regardless of captain selection or rank.
     if(u.id==='captain'&&!skipCaptainOpening){act(u,u,'skill');action='';credited=null;}
     if(u.id==='frostmage'&&is5(u.skills[1])){
      const target=controlReady(u,'skill');
      if(target){act(u,target,'skill');action='';credited=null;}
     }
     if(u.id==='warden'&&is5(u.skills[1])){
      const target=lowestEnemy(u);if(target){act(u,target,'skill');action='';credited=null;}
     }
     if(u.id==='blossom'&&is5(u.skills[1])){
      const target=strongest(u);
      if(target)skillProc(u,'skill',()=>{u.skill=heroBudget.smallCooldown(u);emit('skill',u,target);boon('weakness',u,target,rules.blossomWeakSeconds,heroBudget.blossomWeakness(u.skills[1]));});
     }
    }
   }
   for(const u of members(true)){
    if(u.id==='paladin'&&t+1e-8>=(u.nextGuard??0)){
     u.nextGuard=(u.nextGuard??0)+rules.paladinGuardInterval*(r.lead==='frostmage'?ice.cooldownMultiplier:1);
     if(!polymorphed(u)&&!silenced(u))skillProc(u,'skill',()=>{emit('skill',u,u);paladinGuard(u);});
    }
    if(u.id==='druid'&&t+1e-8>=(u.nextFoliage??rules.druidWardInterval)){
     u.nextFoliage=(u.nextFoliage??rules.druidWardInterval)+rules.druidWardInterval;
     const q=front(u,1)[0];
     if(q)skillProc(u,'passive',()=>{shield(u,q,u.power*heroBudget.supportAudit.druidWard(u.skills[0]),undefined,'druid-foliage',true);if(is5(u.skills[0])&&!q.summon)heal(u,q,u.power*rules.druidCapHeal);});
    }
   }
   if(demon&&!demon.ambushed)demonAmbush(demon);
   if(r.lead==='cleric'){
    const u=units.find(q=>q.ally&&q.id==='cleric');
    if(u)for(const second of rules.clericLeaderTimes)if(t+1e-8>=second&&!settled.has(second)){
     settled.add(second);
     const foes=alive(false);
     if(foes.length&&teamHealing>0)skillProc(u,'leader',()=>{
      emit('leader',u,u,0,0,{second});const each=teamHealing*rules.clericLeaderRatio/foes.length;
      foes.forEach(q=>damage(u,q,each,{fixed:true,projectileResolved:true}));
     });
    }
   }
  }
  function advanceNatural(dt){
   units.forEach(u=>{
    const natural=rageBudget.natural+(u.ally&&r.lead==='ember'?rules.emberLeaderRage:0);
    const reduced=magnitude(u,'rageSuppressed',0);
    const covered=reduced?Math.max(0,Math.min(dt,u.rageSuppressed-t)):0;
    rage(u,natural*dt-Math.min(reduced,natural)*covered);
   });
  }
  function runScheduled(end){
   const execute=e=>{
    cast=e.cast;action=e.action;credited=e.credited;delayed=true;
    e.run();
    delayed=false;action='';credited=null;
   };
   while(true){
    // Pick exact deadlines rather than queue insertion order.
    const nextEvent=later.reduce((n,q)=>Math.min(n,q.at),Infinity);
    const nextWard=units.reduce((n,u)=>u.wards.reduce((m,w)=>Math.min(m,w.until),n),Infinity);
    const next=Math.min(nextEvent,nextWard);
    if(next>end+clockEps)break;
    const deadline=Math.min(end,Math.max(t,next));
    if(exactRageEncounter)advanceNatural(deadline-t);
    t=deadline;
    const due=[],pending=[];
    for(const e of later)(e.at<=t+clockEps?due:pending).push(e);
    later=pending;due.sort((a,b)=>a.at-b.at||a.priority-b.priority||a.order-b.order);
    // A shield's authored terminal heal may run on its last instant.
    for(const e of due)if(e.priority<0)execute(e);
    expireWards();
    for(const e of due)if(e.priority>=0)execute(e);
   }
   if(exactRageEncounter)advanceNatural(end-t);
   t=end;
  }
  function step(dt=.05){
   if(result)return;events.length=0;if(!opened)scripted();
   const end=t+dt;
   if(!exactRageEncounter)advanceNatural(dt);
   units.forEach(u=>{
    if(u.basicCd!==undefined){
     const heated=Math.max(0,Math.min(dt,u.overheat-t));
     u.basicCd-=dt-heated*(1-gunslinger.attackRate);
    }
   });
   runScheduled(end);
   advanceFirewaves();advanceWind();advanceShips();
   scripted();
   for(const u of units){
    if(t>=u.until-1e-7)u.pose='idle';
    u.cd-=dt;u.skill-=dt/(u.ally&&r.lead==='frostmage'?ice.cooldownMultiplier:1);u.walk=false;
    if(u.chillUntil&&u.chillUntil<=t+clockEps){u.chill=0;u.chillUntil=0;}
    if(u.iceChannel&&hardStopped(u))stopIce(u);
    if(u.axeSpin&&hardStopped(u))stopAxe(u);
    const forced=activeTaunt(u);
    if(u.bardChord&&hardStopped(u))stopChord(u,true);
    if(u.bastionRush||u.bastionSlamCast){
     if(hardStopped(u))cancelBastionActions(u);
     else{if(u.bastionRush)u.pose='ult';continue;}
    }
    if(u.bishopMoon){
     if(hardStopped(u)||silenced(u))stopBishopMoon(u,'interrupted');
     else{u.pose='ult';continue;}
    }
    if(immobilized(u)||u.iceChannel||u.bardChord||u.swordFlurry||t-(u.swordFinished??-Infinity)<clockEps)continue;
    if(u.summon){
     if(!polymorphed(u)&&u.summon==='tower'&&u.cd<=clockEps&&!u.pending&&u.root<=t){
      const target=alive(false).sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key)[0];
      if(target)turretAttack(u,target);
     }
     continue;
    }
    const v=forced||(u.ally&&u.id==='gunslinger'?farthest(u):alive(!u.ally).sort(by(q=>gap(u,q)))[0]);if(!v)continue;
    const d=gap(u,v);if(d>1e-8&&(u.pose==='idle'||u.axeSpin)){u.facingX=(v.x-u.x)/d;u.facingY=(v.y-u.y)/d;}
    if(u.axeSpin){
     // This ultimate is the only action allowed to advance while its cast pose
     // is active. Existing movement slow effects still apply.
     if(d>.66){
      const k=Math.min(d-.66,dt*1.45*(1-magnitude(u,'moveSlow',0))*(1-alchemyEffect(u,'adhesive')))/d;
      u.x+=(v.x-u.x)*k;u.y+=(v.y-u.y)*k;u.walk=k>0;constrainArena(u);
     }
     continue;
    }
    if(u.id==='bastion'&&!u.ally&&!polymorphed(u)&&!silenced(u)&&u.cd<=clockEps){
     // The rush has no acquisition range; the slam uses its authored radius,
     // not the considerably shorter basic attack reach.
     const kit=enemies.cards.bastion;
     if(u.rage>=rageBudget.cap-clockEps||u.skill<=0&&alive(true).some(q=>gap(u,q)<=kit.skill.radius+clockEps)){
      act(u,v,u.rage>=rageBudget.cap-clockEps?'ult':'skill');action='';credited=null;continue;
     }
    }
    const inReach=u.boardReach||d<=u.reach;
    if(polymorphed(u)){
     // Retain ordinary locomotion, range preference, terrain and collision;
     // a sheep/frog/sparrow shape does not acquire a different hitbox.
     if(!inReach&&d>clockEps&&u.root<=t){
      const k=Math.min(d-u.reach+.01,dt*walkSpeed(u))/d;u.x+=(v.x-u.x)*k;u.y+=(v.y-u.y)*k;u.walk=k>0;constrainArena(u);
     }
     continue;
    }
    if(!u.ally&&u.id==='demon-assassin'&&!silenced(u)&&u.cd<=clockEps){
     const nearest=alive(true).sort((a,b)=>gap(u,a)-gap(u,b)||a.key-b.key)[0];
     const ultimate=u.rage>=rageBudget.cap-clockEps,small=u.skill<=0&&nearest&&gap(u,nearest)<=u.reach+clockEps;
     if(ultimate||small){act(u,nearest,ultimate?'ult':'skill');action='';credited=null;continue;}
    }
    if(!u.ally&&['swamp-witch','boss'].includes(u.id)&&!silenced(u)&&u.cd<=clockEps){
     // Support and the two closest-target spells have no acquisition range.
     if(u.rage>=rageBudget.cap-clockEps||u.skill<=0){
      act(u,v,u.rage>=rageBudget.cap-clockEps?'ult':'skill');action='';credited=null;continue;
     }
    }
    if(u.cd<=0&&u.ally&&!silenced(u)&&heroBudget.redesign[u.id]){
     let target=null,kind='';
     if(u.rage>=rageBudget.cap-1e-8&&(target=controlReady(u,'ult')))kind='ult';
     else if(u.skill<=0&&(target=controlReady(u,'skill')))kind='skill';
     if(kind){act(u,target,kind);action='';credited=null;continue;}
    }
    if(u.id==='bard'&&u.ally&&!silenced(u)&&u.cd<=0&&(u.skill<=0||u.rage>=rageBudget.cap-clockEps)){
     act(u,u,u.rage>=rageBudget.cap-clockEps?'ult':'skill');action='';credited=null;continue;
    }
    if(!inReach){
     // Voluntary pursuit must not pull a casting hero after a retreating target.
     // Keep the timers advancing; there is no deferred travel to catch up later.
     if((u.ally||u.id==='bastion'||u.id==='swamp-witch'||u.id==='demon-assassin'||u.id==='boss')&&u.pose!=='idle')continue;
     const k=Math.min(d-u.reach+.01,dt*walkSpeed(u))/d;
     u.x+=(v.x-u.x)*k;u.y+=(v.y-u.y)*k;u.walk=true;
     // Units have no body collision and never shove each other unless moved by a skill.
     constrainArena(u);
    }else if(u.cd<=0){
     const canUlt=!silenced(u)&&u.rage>=rageBudget.cap-1e-8&&!(u.ally&&independent(u.id,'ult'));
     const canSkill=!silenced(u)&&u.skill<=0&&(u.ally?!independent(u.id,'skill')&&u.id!=='paladin':!enemies.cards[u.id].skill.every);
     if(canUlt||canSkill||(u.root<=t&&(u.basicCd??0)<=clockEps)){
      act(u,v,canUlt?'ult':canSkill?'skill':'basic');action='';credited=null;
     }
    }
   }
   if(!alive(false).length)result='win';else if(!members(true).length||t>=90)result='loss';
   if(result){
    for(const u of units){if(u.bastionRush||u.bastionSlamCast)cancelBastionActions(u);if(u.bishopMoon)stopBishopMoon(u,'interrupted');}
    for(const d of demonDarts.slice())removeDemonDart(d,'battle-end');
   }
  }
  return {stage:s,bossSlotId:st.boss?chosenBoss.id:null,units,step,events,demonDarts,get time(){return t},get result(){return result}};
 }
 return {eventPages,eventDefinitions,eventCatalog,relicCatalog,chapterBoss,ensureEvent,chooseEventOption,completeEvent,buyShopItem,leaveShop,shopPrice,relicValue,modifierValue,fullBoardReach,enemies,heroBudget,rageBudget,multiFactor,chapterSize,attackIntervalScale,castTime,drawLeads,startSquad,recruitPool,summarizeFight,migrate,isLate,heroes,ids,chapters,names,team,blessings,skillCap,rewardTiers,rewardOdds,offerRarity,boostValue,blessingDelta,attributeUnits,drawRewards,tracks,stages,run,join,place,pool,battle,win,choose,maxHP,heroStats,pos,cells,isAllyCell,insideArena,arena};
})();
if(typeof module!=='undefined')module.exports=Paper;
