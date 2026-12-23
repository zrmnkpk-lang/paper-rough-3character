'use strict';
// Player copy is intentionally lighter than the battle spec shown in the art workbench.
const PaperSkillCopy=(()=>{
 const getI18n=()=>typeof PaperI18n!=='undefined'?PaperI18n:typeof require==='function'?require('./i18n.js'):null;
 const specs={
  warden:['有概率闪避。','闪到生命最低的敌人身后并提高攻速。','闪到生命最低的敌人身后重击。'],
  hunter:['提高自己的暴击率。','直线射出可穿透多个敌人的箭。','仰弓射出箭雨，分别结算命中。'],
  ember:['伤害叠加灼烧；每层独立计时。','向当前目标及附近至多两名敌人各发一颗火球。','召唤火龙横贯战场，扫中敌人时造成伤害。'],
  paladin:['来自附近敌人的伤害降低。','开战时与之后定期为自己补盾。','全队获得护盾；盾还在就持续回血。'],
  gunslinger:['全场射程。连续出手会过热，暂时降低攻速。','发射银弹，对护盾造成双倍伤害。','狙击生命最低的敌人，短暂阻止其回血和获得护盾。'],
  frostmage:['伤害累积寒意，达到阈值冻结目标。','使最近两名敌人持续受伤并叠加寒意。','原地引导暴风雪，持续伤害并叠加寒意。'],
  cleric:['普攻治疗生命比例最低的友军。','立刻治疗生命比例最低的友军。','为全队持续回血。'],
  axeman:['血越多攻击越高，血越少吸血越强。','先施加易伤，再重斧劈击同一个敌人。','可以边移动边旋斧，连续伤害周围敌人。'],
  swordsman:['普攻、反击与四星斩共用出手计数，达标即回血。','格挡附近敌人的攻击，有概率立即回击，不占普攻间隔。','无敌并隐去本体，残影随机连斩七次，每击按普攻回怒。'],
  druid:['定期给最前方友军套盾，可选自己。','治疗最前方友军；有荆棘时会反击近战攻击者。','用荆棘缴械数名随机敌人并造成持续伤害。'],
  bard:['每三次普攻，依次送出攻击、治疗和回怒音符。','给自己与攻击最高的另一名队友提高攻速。','原地引导，每半秒送出一对音符，各解除一项减益。'],
  nightwatch:['减免被自己嘲讽的敌人造成的伤害，受击时有概率获得护盾。','嘲讽最近的敌人；成功后给自己套盾。','震击周围并施加嘲讽；已被嘲讽的敌人还会眩晕。'],
  captain:['每次获得朗姆酒立即回复怒气，每层持续回血。叠满三层时大量回血并净化负面状态。','给自己与生命比例最低的另一名队友各加一层朗姆酒，效果按被动等级结算。','幽灵船经过友军时送酒，撞上敌人时造成伤害并眩晕。'],
  alchemist:['普攻随机使用五种药剂之一；不同药剂可同时生效。','向全场随机敌人掷出药剂，可重复选中；仅施加被动等级对应的药剂效果，不造成额外直接伤害。','投出大型爆弹；目标身上的自制药剂种类越多，伤害越高。'],
  blossom:['普攻让目标受到更多伤害。','使攻击力最高的敌人虚弱。','令敌方全体沉睡，受伤不惊醒。'],
  witchdoctor:['普攻叠毒，可无限叠加，每层独立计时。','持续治疗生命比例最低的非机械友军，其普攻命中时施加与巫医被动等级相同的致命毒药；自施改为更高治疗，不重复叠毒。','随机打击最多三名敌人，并立即结算巫医的剩余毒伤。'],
  tinkerer:['提高自己的最大生命和攻击力。','在最近敌人身后放置嘲讽机甲。','在身后部署可攻击全场的固定炮台。'],
  stormcaller:['命中使敌人的攻速下降，刷新持续时间。','劲风穿过战场，击退并伤害路径内的敌人。','风团牵引敌人，最后爆炸并扣除怒气。']
 };
 const leader=(id,detailed,budget)=>{
  const i18n=getI18n(),en=Boolean(i18n?.isEn());
  const name=en?i18n.HEROES_EN?.[id]?.leaderName:detailed.split('｜')[0];
  const desc=budget?.leaderSummary(id,en);
  return desc?name+(en?': ':'：')+desc+(en?' No cooldown.':' 无独立冷却。'):detailed;
 };
 const slotId=s=>typeof s==='number'?s:({passive:0,skill:1,ult:2})[s];
 const basis=(n,en)=>({casterATK:en?' ATK':'攻击力',casterHP:en?' caster Max HP':'施法者最大生命',hit:en?' of hit DMG':'本次命中伤害'}[n.basis]||'');
 const shown=(n)=>Number((n.unit==='%'?n.value*100:n.value).toFixed(2))+(n.unit==='%'?'%':'');
 function brief(budget,id,slot,lv){
  const i=slotId(slot),level=budget.level(lv),des=budget.describe(id,i,level),i18n=getI18n(),en=Boolean(i18n?.isEn());
  const base=en?i18n.SKILL_COPY_EN?.specs?.[id]?.[i]:specs[id]?.[i];
  if(!base||!des)return des?.mechanic??'';
  const values=budget.skillNumbers(id,i,level).map(r=>{
   const label=en?(i18n.SKILL_COPY_EN.ruleLabels[r.label]||r.label):r.label;
   const unit=r.unit==='%'?'':r.unit,suffix=en?(i18n.SKILL_COPY_EN.suffixes[unit]??unit):unit;
   return label+' '+shown(r)+suffix+basis(r,en);
  });
  const extra=level===budget.skillCap?budget.capstoneSummary(id,i,en):'';
  const timing=budget.skillTiming?.(id,i,level,en)||'';
  if(en)return base+(values.length?' '+values.join('; ')+'.':'')+(extra?' '+extra+'.':'')+(timing?' '+timing:'');
  return base+(values.length?' '+values.join('；')+'。':'')+(extra?' '+extra+'。':'')+(timing?' '+timing:'');
 }
 function changes(budget,id,slot,upgrade){
  if(!upgrade)return [];
  const i=slotId(slot),{before,after,to}=upgrade,i18n=getI18n(),en=Boolean(i18n?.isEn());
  const previous=new Map(budget.skillNumbers(id,i,upgrade.from).map(r=>[r.label,r]));
  const lines=budget.skillNumbers(id,i,to).flatMap(r=>{
   const old=previous.get(r.label);if(!old){const label=en?(i18n.SKILL_COPY_EN.ruleLabels[r.label]||r.label):r.label;const unit=r.unit==='%'?'':r.unit;return [(en?'New: ':'新增：')+label+' '+shown(r)+(en?(i18n.SKILL_COPY_EN.suffixes[unit]??unit):unit)+basis(r,en)];}
   const a=shown(old),b=shown(r);if(a===b)return [];
   const label=en?(i18n.SKILL_COPY_EN.ruleLabels[r.label]||r.label):r.label;
   const unit=r.unit==='%'?'':r.unit,suffix=en?(i18n.SKILL_COPY_EN.suffixes[unit]??unit):unit;
   return [label+' '+a+' → '+b+suffix+basis(r,en)];
  });
  const feature=to===budget.skillCap?budget.capstoneSummary(id,i,en):'';
  if(feature)lines.push(feature);
  // Wording-only fallback for new authored effects, never show the entire skill again.
  if(!lines.length&&en){
   const fromTiming=budget.skillTiming(id,i,upgrade.from,true),toTiming=budget.skillTiming(id,i,to,true);
   if(fromTiming!==toTiming)lines.push(toTiming);else lines.push('Skill effect improved.');
  }
  if(!lines.length){
   const old=new Set(before.split(/[。；]/).map(x=>x.trim()));
   for(const segment of after.split(/[。；]/).map(x=>x.trim()).filter(Boolean))if(!old.has(segment))lines.push(segment);
  }
  return [...new Set(lines)];
 }
 return Object.freeze({brief,changes,leader});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperSkillCopy;
