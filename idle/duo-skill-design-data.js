'use strict';
/* Art preview tracks only. The combat engine owns all rules and timing. */
const DuoSkillDesign=(()=>{
 const a='assets/duo-skill-fx/polished/';
 const assets={
  'quick-string':['急弦·金绿弓弦双纹','apply','受益者 BODY_CENTER'],
  'critical-flash':['暴击·琥珀锐星','impact','受击者 BODY_CENTER'],
  'critical-gift':['暴击共享·薄金羽纹','apply','受益者 BODY_CENTER'],
  'piercing-arrow':['贯穿·长箭实体','projectile','武器 WEAPON_RELEASE'],
  'arrow-wake':['贯穿·独立短尾迹','trail','沿箭矢方向'],
  'arrow-hit':['箭矢·层叠纸屑命中','impact','实际命中者 BODY_CENTER'],
  'rain-arrow':['箭雨·独立轻箭','projectile','各自的 WEAPON_RELEASE'],
  'rain-target':['箭雨·落点预兆','ground','目标格 WORLD_POINT'],
  'stealth-fold':['潜行·暗紫折纸披影','apply','全体友军（含自己）BODY_CENTER'],
  'stealth-icon':['潜行·状态图标','status','HEAD_STATUS；头顶同状态一枚'],
  'dodge-echo':['闪避·虚影的纸边与残切','react','受影响者 BODY_CENTER'],
  'vanish-cut':['瞬移·起点收拢','departure','施放者原 ROOT'],
  'arrive-cut':['瞬移·终点展开','arrival','终点 ROOT'],
  'shadow-haste':['影步·冷紫急速短环','apply','施放者 BODY_CENTER'],
  'execution-slash':['处决·独立月刃','impact','实际命中者 BODY_CENTER'],
  'shadow-hit':['处决·冷紫命中锐光','impact','实际命中者 BODY_CENTER'],
  'shadow-residue':['瞬移·墨雾余韵','settle','终点 ROOT'],
  'arrow-dust':['箭击·细碎余光','settle','实际命中者 BODY_CENTER'],
  'execution-break':['击杀连发·断开的墨羽','confirm','确认击杀目标 BODY_CENTER']
 };
 // A skill chooses its cue. Status IDs select a HUD icon, never a cue.
 const applications=Object.freeze({
  'hunter.leader':Object.freeze({statusId:'haste',event:'statusApplied',trigger:'开场急速成功施加',target:'每名实际获得急速的友军（含施放者）',anchor:'BODY_CENTER',cue:'quick-string',delayMs:80,durationMs:360}),
  'warden.skill':Object.freeze({statusId:'haste',event:'statusApplied',trigger:'影步落位后，自身急速成功施加',target:'施放者本人',anchor:'BODY_CENTER',cue:'shadow-haste',delayMs:40,durationMs:400})
 });
 // The preview supplies events; this never changes combat rules or state.
 function applied(skill,{statusId,event,outcome,recipient}){
  const a=applications[skill];
  return a&&a.statusId===statusId&&a.event===event&&outcome==='applied'&&recipient?a:null;
 }
 const rows=[
  {key:'hunter.leader',hero:'hunter',slot:'leader',title:'急弦',type:'队长技能',length:2.1,
   rule:'星弦猎手任队长时，开场全体友军获得急速：攻击速度 +20%，持续 8 秒。',
   notes:'队长不用做主动施法，也不要求友军停手。开场只提示一次；自然攻速变化、重复刷新不播满场闪光。',
   cues:'每名受益者胸前一道金绿拨弦纹，急速图标仍用通用双尖。开场多名同时生效，短提示可微错时，实际生效时间不变。',
   phases:[[0,'开场生效'],[.09,'受益者弓弦短纹'],[.42,'短纹消散，保留急速状态']],
   art:['quick-string']},
  {key:'hunter.passive',hero:'hunter',slot:'passive',title:'暴击强化',type:'被动',length:1.7,
   rule:'自身基础暴击率 +15%。Lv.5 时，攻击力最高的其他队友也获得一半效果。',
   levels:'建议 Lv.0–5：+15%、+18.75%、+22.5%、+26.25%、+30%、+30%；Lv.5 给最高攻击力的队友 +15%。Lv.5 的收益放在共享，不再提高自身面板。试测暴击伤害为普通伤害的 150%。',
   notes:'不新增施法动作，普攻仍按原关键帧。普通命中和暴击用同一套出手，只有实际暴击才出现锐星；共享按当下存活的队友重新选定。',
   cues:'共享生效时在受益者身上闪一次薄金羽纹；实际暴击在命中者身上用琥珀双尖星，不把暴击当成每次命中必亮的常驻状态。',
   phases:[[0,'沿用普攻'],[.3,'松弦'],[.58,'真实暴击时显示锐星']],
   art:['critical-flash','critical-gift','rain-arrow']},
  {key:'hunter.skill',hero:'hunter',slot:'skill',title:'贯穿',type:'小技能',length:1.75,
   rule:'向选定目标射出一支箭，沿同一条直线穿过战场，对接触到的敌人造成范围伤害，不设命中人数上限。Lv.5 命中敌人时眩晕 2 秒。',
   notes:'拉弓蓄力幅度比普攻大。箭不能撞到第一个人就消失；同一支箭对同一个敌人只结算一次；沿用原小技能的主命中成长，Lv.5 保持 Lv.4 每次命中伤害并附带眩晕。',
   cues:'长箭约为同画面普攻箭的 1.45 倍，保留木杆、金属箭簇和短尾迹。每名实际命中者单独起纸屑，Lv.5 眩晕成功才显示通用星轨图标。',
   phases:[[0,'转肩搭箭'],[.19,'长弓拉满，箭尖亮'],[.53,'平放一箭贯穿'],[.89,'收弓']],
   art:['piercing-arrow','arrow-wake','arrow-hit','arrow-dust']},
  {key:'hunter.ult',hero:'hunter',slot:'ult',title:'箭雨',type:'大招',length:2.45,
   rule:'以约 45° 向上射出 8 支箭；每支造成 65% 攻击力伤害。Lv.5 时这些箭额外提高 20 个百分点暴击率。',
   notes:'八支箭共享一次朝上拉满的动作，但每支单独确定起点时刻、抛物线、落点和暴击结果。实际落点和目标由战斗事件给出，预览用固定目标演示，不擅自改成八人各一箭。',
   cues:'落点用细金短刻痕，不画成持续法阵；命中才出纸屑，只有各自暴击才显示琥珀锐星。',
   phases:[[0,'抬弓至斜上约 45°'],[.33,'拉满并短停'],[.62,'分时射出 8 支'],[1.36,'角色收势，飞行仍按轨迹完成']],
   art:['rain-arrow','rain-target','arrow-hit','critical-flash']},
  {key:'warden.leader',hero:'warden',slot:'leader',title:'潜行',type:'队长技能',length:6.3,
   rule:'夜巡者任队长时，开局为全体友军（包括自己和远程）提供额外 60 个百分点闪避率，每秒降低 10 个百分点，第 6 秒归零。',
   notes:'不做全队施法动作。每次可闪避伤害独立判定，不消耗次数；夜巡者自身原有的 25% 闪避保留，与潜行加成相加。',
   cues:'每名受益者展开一次紫灰纸边披影；之后只显示头顶潜行图标及当前额外闪避率。潜行用独立状态图标，不复用闪避虚影，也不把披影做成长亮全身罩。',
   phases:[[0,'全队获得 +60%'],[1,'+50%'],[2,'+40%'],[3,'+30%'],[4,'+20%'],[5,'+10%'],[6,'潜行结束']],
   art:['stealth-fold','dodge-echo','stealth-icon']},
  {key:'warden.passive',hero:'warden',slot:'passive',title:'闪避',type:'被动',length:1.45,
   rule:'自身基础 25% 闪避，可躲避任意伤害；仅实际触发时表现。',
   notes:'短暂侧身与纸偶残像错开半个身宽，真身不改变棋盘位置。不新增主动施法，也不把闪避做成无敌护罩。升级的闪避百分点与 Lv.5 质变未在本条确定。',
   cues:'原地留下角色自身轮廓的紫灰虚影，边缘裂成两三片纸屑，同时出现短「闪避」提示；不显示受伤跳字或失血闪红。不常驻头顶图标。',
   phases:[[0,'等待受击'],[.42,'实际闪避，留下角色虚影'],[.76,'虚影碎散，真身复位']],
   art:['dodge-echo']},
  {key:'warden.skill',hero:'warden',slot:'skill',title:'影步',type:'小技能',length:1.55,
   rule:'瞬移至全场当前生命值最低的敌人身后，并提高自身攻击速度，持续 5 秒。Lv.5 开场触发一次。',
   notes:'出手时目标血量按实际剩余生命值，而非生命比例；从目标面向取身后。脚点只在实际位移事件变更，不画跨屏冲刺，也不凭表现新增伤害。攻速 +25% 为首版试测值。',
   cues:'起点收成冷紫纸缝，终点从脚下展开薄墨；同一角色出现且只有一个真身。落位后身体淡紫双弧短闪，头顶继续使用通用急速图标。',
   phases:[[0,'低身收双刀'],[.19,'起点影纸内折'],[.53,'从目标身后展开'],[.89,'收势并挂急速']],
   art:['vanish-cut','arrive-cut','shadow-haste','shadow-residue']},
  {key:'warden.ult',hero:'warden',slot:'ult',title:'影袭处决',type:'大招',length:2.5,
   rule:'瞬移至全场当前生命值最低的敌人身后，造成一次重击。Lv.5 仅在确认击杀后追加触发一次，最多追加一次。',
   notes:'小技能同款起点和终点瞬移，可共用素材；现身后增加停顿和斩击动作，和只得急速的小技能区分。第二段只在击杀事件、仍有存活目标且有合法落点时演出；Lv.1 重击造成 625% 攻击力伤害；Lv.5 首击 1000%，确认击杀后可再对新目标造成 500%（首版试测值）。',
   cues:'终点展开之后才出现明确的紫白月刃和目标处锐光；追加时先露出短断羽确认信号，再按新目标拼一轮消失→落位→斩。未击杀的分支不出现追加提示。',
   phases:[[0,'低身交叉双刀'],[.32,'起点向内收拢'],[.62,'目标身后现身重斩'],[1.36,'结束收势；若确认击杀可追加']],
   art:['vanish-cut','arrive-cut','execution-slash','shadow-hit','execution-break','shadow-residue']}
 ];
 return {assets,rows,applications,applied,dir:a,file:id=>a+id+'.webp'};
})();
if(typeof module!=='undefined')module.exports=DuoSkillDesign;
