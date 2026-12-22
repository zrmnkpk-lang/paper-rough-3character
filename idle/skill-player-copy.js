'use strict';
// Player copy is intentionally lighter than the battle spec shown in the art workbench.
const PaperSkillCopy=(()=>{
 const getI18n=()=>typeof PaperI18n!=='undefined'?PaperI18n:typeof require==='function'?require('./i18n.js'):null;
 const specs={
  warden:['有概率闪避。','闪到生命最低的敌人身后并提高攻速。','闪到生命最低的敌人身后重击。'],
  hunter:['提高自己的暴击率。','直线射出可穿透多个敌人的箭。','仰弓射出 8 支箭，分别结算命中。'],
  ember:['伤害叠加灼烧；每层独立计时。','向当前目标及附近至多两名敌人各发一颗火球。','向前推出贯穿战场的火浪。'],
  paladin:['来自附近敌人的伤害降低。','开战时与之后定期为自己补盾，持续 8 秒。','全队获得 8 秒护盾；盾还在就持续回血。'],
  gunslinger:['全场射程。连续出手会过热，暂时降低攻速。','发射银弹，对护盾造成双倍伤害。','狙击生命最低的敌人，短暂阻止其回血和获得护盾。'],
  frostmage:['伤害累积寒意，满 100 点冻结目标。','使最近两名敌人持续受伤并叠加寒意。','原地引导暴风雪，持续伤害并叠加寒意。'],
  cleric:['普攻治疗生命比例最低的友军。','立刻治疗生命比例最低的友军。','为全队持续回血。'],
  axeman:['血越多攻击越高，血越少吸血越强。','先施加易伤，再重斧劈击同一个敌人。','可以边移动边旋斧，连续伤害周围敌人。'],
  swordsman:['普攻、反击与四星斩共用出手计数，达标即回血。','格挡附近敌人的攻击，有概率立即回击，不占普攻间隔。','无敌并隐去本体，残影随机连斩七次，每击按普攻回怒。'],
  druid:['定期给最前方友军套盾，持续 8 秒，可选自己。','治疗最前方友军；有荆棘时会反击近战攻击者。','用荆棘缴械数名随机敌人并造成持续伤害。'],
  bard:['每三次普攻，依次送出攻击、治疗和回怒音符。','给自己与攻击最高的另一名队友提高攻速。','原地引导，每半秒送出一对音符，各解除一项减益。'],
  nightwatch:['减免被自己嘲讽的敌人造成的伤害，受击时有概率获得 8 秒护盾。','嘲讽最近的敌人；成功后给自己套盾，持续 8 秒。','震击周围并施加嘲讽；已被嘲讽的敌人还会眩晕。'],
  captain:['每层朗姆酒持续 10 秒，减免剩余伤害并持续回血。叠满三层时大量回血，但普攻可能打空。','给自己与生命比例最低的队友各加一层朗姆酒。','幽灵船经过友军时送酒，撞上敌人时造成伤害并眩晕。'],
  alchemist:['普攻随机使用五种药剂之一；不同药剂可同时生效。','一次向随机敌人投出多瓶随机药剂。','投出大型爆弹；目标身上的自制药剂种类越多，伤害越高。'],
  blossom:['普攻让目标受到更多伤害。','使攻击力最高的敌人虚弱 7 秒。','令敌方全体沉睡，受伤不惊醒。'],
  witchdoctor:['普攻叠毒，可无限叠加，每层独立计时。','持续治疗生命比例最低的队友，其普攻命中时施加致命毒药。','随机打击最多三名敌人，并立即结算巫医的剩余毒伤。'],
  tinkerer:['提高自己的最大生命和攻击力。','在最近敌人身后放置嘲讽机甲。','在身后部署可攻击全场的固定炮台。'],
  stormcaller:['命中使敌人的攻速下降。','劲风穿过战场，击退并伤害路径内的敌人。','风团牵引敌人，最后爆炸并扣除怒气。']
 };
 const leaders={
  warden:'开战全队闪避率 +60 个百分点，6 秒内逐步归零。',
  hunter:'开战全队攻速 +20%，持续 8 秒。',
  ember:'全队每秒额外回复 1 点自然怒气。',
  paladin:'全队获盾量 +30%。',
  gunslinger:'远程英雄射程 +1，距离越远伤害越高（最高 +15%）。',
  frostmage:'全队小技能冷却 −20%。',
  cleric:'第 30、45 秒，各将有效治疗量的 50% 转为伤害，均分给敌人。',
  axeman:'全队对易伤敌人额外造成 30% 伤害。',
  swordsman:'己方近战英雄攻击力 +20%。',
  druid:'德鲁伊对精灵的治疗和护盾 +50%。',
  bard:'己方增益持续时间 +25%。',
  nightwatch:'开战嘲讽全体敌人 5 秒。',
  captain:'开战给全队各一层朗姆酒。',
  alchemist:'友军英雄释放大招后，为自己回复 20 点怒气。',
  blossom:'全队施加的控制和减益延长 25%。',
  witchdoctor:'全队造成的持续伤害 +35%。',
  tinkerer:'全队技能和被动产生的护盾 +25%。',
  stormcaller:'开战 6 秒内，友军攻速 +15%，敌人移速 −15%。'
 };
 const leader=(id,detailed)=>{
  const i18n=getI18n();
  if(i18n?.isEn()){
   const e=i18n.HEROES_EN?.[id];
   return e?e.leaderName+': '+e.leaderBrief+(id==='captain'?' Rum lasts 10s per stack.':'')+' No cooldown.':detailed;
  }
  const name=detailed.split('｜')[0];return leaders[id]?name+'：'+leaders[id]+(id==='captain'?' 每层10秒。':'')+' 无独立冷却。':detailed;
 };
 const PERCENT='([0-9.]+%)',NUMBER='([0-9.]+)',SEC='([0-9.]+) 秒',DOT='([0-9.]+) 点';
 const rule=(label,pattern,suffix='')=>({label,pattern:new RegExp(pattern),suffix});
 const pct=(label,pattern)=>rule(label,pattern.replace('@',PERCENT));
 const num=(label,pattern,suffix='')=>rule(label,pattern.replace('@',NUMBER),suffix);
 const dur=(label,pattern)=>rule(label,pattern.replace('@',SEC),' 秒');
 const point=(label,pattern)=>rule(label,pattern.replace('@',DOT),' 点');
 const dmg=pct('伤害','造成 @ 攻击力'),restore=pct('治疗量','回复 (?:相当于[^，；。]*? )?@ 攻击力'),cool=dur('冷却','冷却 @');
 const rules={
  warden:[[pct('闪避率','有 @ 概率')],[pct('攻速','攻击速度 \\+@')],[dmg]],
  hunter:[[pct('普攻暴击率','普攻暴击率 \\+@'),pct('普攻暴伤','普攻暴击伤害 @')], [dmg], [pct('每箭伤害','每支造成 @ 攻击力')]],
  ember:[[pct('普攻灼烧总伤害','本次有效伤害的 @')],[pct('每颗火球伤害','每颗火球造成 @ 攻击力')],[pct('火浪伤害','各受 @ 攻击力')]],
  paladin:[[pct('近身减伤','伤害降低 @')],[pct('自身护盾','给自己 @ 攻击力')],[pct('每人护盾','每人固定 @'),pct('每次治疗','各回复 @ 攻击力')]],
  gunslinger:[[dur('过热时间','持续 @')],[dmg],[dmg]],
  frostmage:[[point('每击寒意','施加 @寒意'),dur('冻结时间','冻结 @')],[pct('每人每跳','每秒各造成 @ 攻击力')],[dur('引导时间','引导 @'),pct('每人每跳','圈内敌人各造成 @ 攻击力')]],
  cleric:[[restore],[pct('治疗量','立即回复 @ 攻击力')],[pct('每秒治疗','每秒各回复 @ 攻击力')]],
  axeman:[[pct('最高吸血率','最多 @'),pct('最高攻击加成','(?:满血时提高 |固定提高 )@')],[pct('易伤','先施加 @ 易伤'),dmg],[pct('每次旋斧伤害','各受 @ 攻击力')]],
  swordsman:[[num('回血所需出手','每出手 @ 次',' 次'),pct('自身治疗量','自身 @ 攻击力的生命')],[pct('反击概率','有 @ 概率'),dur('反击持续时间','基础持续 @')],[num('斩击次数','连斩 @ 次',' 次'),pct('每击伤害','每击造成 @ 攻击力')]],
  druid:[[pct('护盾量','含自身） @ 攻击力护盾')],[restore,pct('荆棘反伤','荆棘反刺 @ 攻击力')],[num('缠绕人数','最多 @ 名',' 人'),dur('缠绕时间','名敌人 @'),pct('每人总伤害','每人累计受到 @ 攻击力')]],
  bard:[[pct('攻击音符','攻击力提高 @'),pct('治疗音符','吟游诗人 @ 攻击力'),point('怒气音符','未满的友军回复 @')],[pct('攻速','攻击速度提高 @')],[dur('演奏时间','原地引导 @'),num('演奏拍数','共 @ 次',' 次'),pct('和弦进攻音','进攻提高 @ 攻击力'),pct('和弦治疗音','治疗为诗人 @ 攻击力'),point('和弦怒气音','怒气恢复 @')]],
  nightwatch:[[pct('受击护盾','概率获得 @ 攻击力护盾')],[pct('嘲讽成功护盾','成功则获得 @ 攻击力护盾')],[pct('震击伤害','各造成 @ 攻击力伤害')]],
  captain:[[pct('每层减免剩余伤害','每层减少 @'),pct('每秒治疗','每秒回复相当于船长 @ 攻击力'),pct('三层即时治疗','立即回复相当于船长 @ 攻击力')],[cool],[pct('撞击伤害','受到 @ 攻击力伤害'),dur('眩晕时间','眩晕 @')]],
  alchemist:[[pct('蚀盾','新获得的护盾减少 @'),pct('每秒毒伤','每秒受到 @ 攻击力'),pct('攻速与移速降低','移动与攻击速度降低 @'),pct('普攻伤害降低','仅普攻造成的伤害降低 @'),point('每秒扣怒','每秒失去 @当前怒气')],[num('瓶数','同时掷出 @ 瓶',' 瓶'),cool],[pct('爆炸伤害','各造成 @ 攻击力')]],
  blossom:[[pct('易伤','易伤 @')],[pct('造成的伤害降低','伤害降低 @')],[dur('沉睡时间','沉睡 @')]],
  witchdoctor:[[dur('每层持续','持续 @'),pct('每秒毒伤','巫医 @ 攻击力的伤害')],[pct('每秒治疗','回复巫医 @ 攻击力')],[pct('直接伤害','各造成 @ 攻击力')]],
  tinkerer:[[pct('生命与攻击提升','各提高 @')],[pct('机甲生命','最大生命的 @')],[pct('炮台攻击力','巧匠 @ 攻击力')]],
  stormcaller:[[pct('攻速降低','降低 @')],[pct('劲风伤害','受到 @ 攻击力的伤害')],[pct('每次牵引伤害','每 0.5 秒受到 @ 攻击力'),pct('爆炸伤害','爆炸，造成 @ 攻击力'),point('爆炸扣怒','每个目标最多 @怒气')]]
 };
 const additions={
  warden:['','开战自动施放一次','击杀后最多追加一斩'],
  hunter:['攻击最高的另一名友军获得 15% 暴击率','贯穿命中后眩晕 2 秒','每支落箭额外 +20 个百分点暴击率'],
  paladin:['','额外为生命最低的队友套盾','全队获得 2 秒无敌'],
  frostmage:['冻结时额外造成 200% 攻击力伤害','开战自动施放一次',''],
  cleric:['自身治疗效果额外提高 15%','治疗前清除目标的全部可净化减益',''],
  axeman:['攻击加成改为常驻，不再受生命比例影响','','旋斧每次击杀后，后续伤害额外提高 20%'],
  druid:['套盾时额外回复 45% 攻击力的生命','额外保护第二名最靠前的友军','扩展覆盖但总伤害不变'],
  bard:['同一种音符送给两名不同的友军','',''],
  alchemist:['不再连续投出同种药剂','','爆炸后给存活目标补上全部五种药剂'],
  blossom:['普攻额外分裂给两名敌人，每发伤害减半','开战自动施放一次',''],
  witchdoctor:['','','引爆后给仍存活的目标各补三层毒'],
  tinkerer:['召唤物各延长 5 秒','机甲消失时额外造成范围伤害','炮台数量 1 → 2；每座持续 25 → 15 秒'],
  stormcaller:['同时使敌人每秒少回 3 点自然怒气','命中时额外扣除最多 30 点怒气','怒气被扣至 0 时，额外伤害并眩晕 3 秒']
 };
 const slotId=s=>typeof s==='number'?s:({passive:0,skill:1,ult:2})[s];
 const get=(r,text)=>text.match(r.pattern)?.slice(1).find(v=>v!==undefined);
 const models=(id,slot)=>rules[id]?.[slot]??[];
 function brief(budget,id,slot,lv){
  const i=slotId(slot),level=budget.level(lv),des=budget.describe(id,i,level),i18n=getI18n(),en=Boolean(i18n?.isEn());
  const base=en?i18n.SKILL_COPY_EN?.specs?.[id]?.[i]:specs[id]?.[i];
  if(!base||!des)return des?.mechanic??'';
  const values=models(id,i).slice(0,2).flatMap(r=>{
   const x=get(r,des.mechanic);
   if(!x)return [];
   const label=en?(i18n.SKILL_COPY_EN.ruleLabels[r.label]||r.label):r.label;
   const suffix=en?(i18n.SKILL_COPY_EN.suffixes[r.suffix]??r.suffix):r.suffix;
   return [label+' '+x+suffix];
  });
  const extra=level===budget.skillCap?(en?i18n.SKILL_COPY_EN?.additions?.[id]?.[i]:additions[id]?.[i]):'';
  const timing=budget.skillTiming?.(id,i,level,en)||'';
  if(en)return base+(values.length?' '+values.join('; ')+'.':'')+(extra?' '+extra+'.':'')+(timing?' '+timing:'');
  return base+(values.length?' '+values.join('；')+'。':'')+(extra?' '+extra+'。':'')+(timing?' '+timing:'');
 }
 function changes(budget,id,slot,upgrade){
  if(!upgrade)return [];
  const i=slotId(slot),{before,after,to}=upgrade,i18n=getI18n(),en=Boolean(i18n?.isEn());
  const lines=models(id,i).flatMap(r=>{
   const a=get(r,before),b=get(r,after);
   if(!a||!b||a===b)return [];
   const label=en?(i18n.SKILL_COPY_EN.ruleLabels[r.label]||r.label):r.label;
   const suffix=en?(i18n.SKILL_COPY_EN.suffixes[r.suffix]??r.suffix):r.suffix;
   return [label+' '+a+' → '+b+suffix];
  });
  const feature=to===budget.skillCap?(en?i18n.SKILL_COPY_EN?.additions?.[id]?.[i]:additions[id]?.[i]):'';
  if(feature)lines.push(feature);
  // Wording-only fallback for new authored effects, never show the entire skill again.
  if(!lines.length){
   const old=new Set(before.split(/[。；]/).map(x=>x.trim()));
   for(const segment of after.split(/[。；]/).map(x=>x.trim()).filter(Boolean))if(!old.has(segment))lines.push(segment);
  }
  return [...new Set(lines)];
 }
 return Object.freeze({brief,changes,leader});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperSkillCopy;
