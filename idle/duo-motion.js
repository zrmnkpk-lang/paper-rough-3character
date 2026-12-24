'use strict';
// Paper stills: 512 × 320 each, common foot pin (256,300), warm white cut edge.
// Keep the fourth basic still identical to the old release art for projectile anchors.
const PaperDuo=(()=>{
 const swings=['ready','lift','windup','strike','recover'];
 const attack=Object.freeze({times:Object.freeze([0,.08,.15,.30,.67,.80]),poses:swings,labels:['起手','蓄势','前摇','出手','收势']});
 // Populated at release from individually decoded source sheets; a hero may still use legacy art.
 const natural=/* NATURAL */{"basic":["alchemist","axeman","bard","blossom","captain","cleric","druid","ember","frostmage","gunslinger","hunter","nightwatch","paladin","stormcaller","swordsman","tinkerer","warden","witchdoctor"],"skill":["alchemist","axeman","bard","blossom","captain","cleric","druid","ember","frostmage","gunslinger","hunter","nightwatch","paladin","stormcaller","swordsman","tinkerer","warden","witchdoctor"],"ult":["alchemist","axeman","bard","blossom","captain","cleric","druid","ember","frostmage","gunslinger","hunter","nightwatch","paladin","stormcaller","swordsman","tinkerer","warden","witchdoctor"],"walk":{"warden":{"times":[0,0.15,0.31,0.47,0.63],"labels":["左脚触地","轻换重心","右脚触地","收步换重"],"note":"短步警戒，膝部微屈，刀不离身"},"druid":{"times":[0,0.18,0.3,0.44,0.62,0.74,0.88],"labels":["前脚接地","脚掌承重","迈步过脚","后脚接地","稳身换重","收步过脚"],"note":"保持角色站姿，脚步自然交替"},"witchdoctor":{"times":[0,0.15,0.25,0.39,0.54,0.64,0.78],"labels":["拄杖落步","缓移重心","脚尖过步","换脚着地","收杖移重","后跟离地"],"note":"轻拄蛇杖，重心随步缓移，不高抬腿"},"stormcaller":{"times":[0,0.12,0.21,0.34,0.46,0.55,0.68],"labels":["前脚接地","脚掌承重","迈步过脚","后脚接地","稳身换重","收步过脚"],"note":"保持角色站姿，脚步自然交替"},"captain":{"times":[0,0.2,0.32,0.47,0.64,0.76,0.91],"labels":["前脚接地","脚掌承重","迈步过脚","后脚接地","稳身换重","收步过脚"],"note":"保持角色站姿，脚步自然交替"},"bard":{"times":[0,0.14,0.24,0.38,0.52,0.62,0.76],"labels":["脚跟着地","轻移重心","脚尖过步","换脚着地","琴身随步","自然并步"],"note":"持琴自然走步，膝盖不过度抬高"},"hunter":{"times":[0,0.12,0.21,0.35,0.47,0.56,0.7],"labels":["前脚落地","重心前移","迈步换脚","后脚着地","轻步承重","收弓过步"],"note":"持弓巡视，直立微屈膝"},"alchemist":{"times":[0,0.14,0.26,0.35,0.5,0.61,0.74],"labels":["前脚接地","脚掌承重","迈步过脚","后脚接地","稳身换重","收步过脚"],"note":"保持角色站姿，脚步自然交替"}}}/* END NATURAL */;
 const isNatural=(id,kind)=>kind==='walk'?Object.hasOwn(natural.walk,id):natural[kind]?.includes(id);
 const attackSix=Object.freeze({times:Object.freeze([0,.08,.15,.30,.55,.67,.80]),poses:['ready','lift','windup','strike','follow-through','recover'],labels:['起手','蓄力','前摇','出手','随势','收势']});
 const steps=['walk-contact','walk-load','walk-pass','walk-contact-back','walk-load-back','walk-pass-back'];
 const guard=['guard-plant','guard-weight','guard-slide','guard-plant-back','guard-weight-back','guard-slide-back'];
 const wings=['hover-rise','hover-upstroke','hover-rest','hover-downstroke','hover-dip','hover-gather'];
 // The two accepted sheets keep their original timings and URLs. Each added
 // character has its own six stills and holds; tempo does not change unit speed.
 const walks={
  warden:     [[0,.10,.22,.31,.42,.53,.63],['低身探步','收跟蓄足','蹲身换脚','贴地跨步','蹲低落脚','抬眼并步'],'弯刀贴身，低重心潜步'],
  hunter:     [[0,.12,.21,.35,.47,.56,.70],['潜步接地','缩身抬跟','贴弓过步'],'弓贴身稳肩，低身潜行'],
  ember:      [[0,.12,.24,.36,.48,.60,.72],['落脚','承重','过步'],'扶杖轻步，披风随步摆动'],
  paladin:    [[0,.19,.34,.45,.64,.79,.90],['踏地','压盾','贴地过步'],'前盾后剑，重装短步',guard],
  gunslinger: [[0,.16,.28,.43,.59,.71,.85],['巡步着地','稳住枪身','跟步'],'持枪贴胸，谨慎巡步'],
  frostmage:  [[0,.16,.28,.42,.58,.70,.84],['探靴落脚','稳杖承重','提裙过步','换脚轻点','后跟离地','拢袍抬膝'],'竖握冰杖，提裙缓行'],
  cleric:     [[0,.16,.30,.44,.60,.74,.87],['低头展卷','落步读经','提膝翻页','抬眼迈步','沉步落页','收步再读'],'护着经书边走边翻'],
  axeman:     [[0,.21,.35,.47,.68,.82,.94],['重斧踏地','沉肩承重','抬靴过步'],'单手扛双刃巨斧，沉肩宽步'],
  swordsman:  [[0,.13,.23,.36,.49,.59,.72],['错步落脚','收胯换重','低剑过步'],'尾持低剑，侧身轻步'],
  druid:      [[0,.18,.30,.44,.62,.74,.88],['杖脚并落','扶杖承重','提膝过杖','抬杖迈步','前送花杖','伸杖探路'],'花杖点地，踏实换步'],
  bard:       [[0,.14,.24,.38,.52,.62,.76],['踏拍','踢跟扫弦','提膝扬琴','换步','后踢拨弦','跳步回拍'],'持琴随节拍踢跟、换步'],
  nightwatch: [[0,.16,.33,.47,.64,.81,.94],['提灯后摆','沉肩垂灯','提膝前荡','换脚前送','落步垂灯','抬膝回灯'],'盾在前，链灯随步来回摆荡'],
  captain:    [[0,.20,.32,.47,.64,.76,.91],['阔步踏地','稳住刀身','沉身过步'],'沉身稳肩，宽距重踏'],
  alchemist:  [[0,.14,.26,.35,.50,.61,.74],['抱瓶赶步','低头扶瓶','提膝接稳','撑臂平衡','收瓶踢跟','护瓶抬膝'],'抱瓶赶步，用空手找平衡'],
  blossom:    [[0,.09,.18,.32,.41,.50,.64],['高展','开翼','压翼滑翔','收翼','回张','上振'],'振翅悬飞，不以脚踏地',wings],
  witchdoctor:[[0,.15,.25,.39,.54,.64,.78],['低探蛇杖','拄杖换重','屈膝摇肩','收杖落脚','俯身赶步','高抬膝'],'肩鸟随步晃动，屈身高低错步'],
  tinkerer:   [[0,.10,.23,.34,.44,.56,.67],['短步点地','稳住齿轮','赶步'],'护住齿轮，小碎步快赶'],
  stormcaller:[[0,.12,.21,.34,.46,.55,.68],['迎风跨步','后跟离地','提膝掠步','换脚迎风','抬跟扬袍','举杖高步'],'单手短杖，披风扬起快步']
 };
 const ids=Object.freeze(Object.keys(walks));
 const sheets=new Map();
 for(const id of ids){
  let [times,labels,note,poses=steps]=walks[id];
  if(isNatural(id,'walk')){
   const meta=natural.walk[id];times=meta.times;labels=meta.labels;note=meta.note;
   poses=meta.poses||times.slice(0,-1).map((_,j)=>'walk-step-'+j);
  }
  const walk={times:Object.freeze(times),poses,labels:labels.length===3?[...labels,...labels]:labels,note};
  for(const [kind,plan] of [['basic',isNatural(id,'basic')?attackSix:attack],['walk',walk]]){
   const old=id==='ember'||id==='paladin';
   const version=isNatural(id,kind)?'natural678a':old?(id==='paladin'&&kind==='walk'?'duo2':'duo1'):'allmotion1';
   const src='assets/heroes/'+id+'-duo-'+kind+'.webp?v='+version;
   const frames=plan.poses.map((pose,cell)=>Object.freeze({src,cols:plan.poses.length,rows:1,cell,pose}));
   sheets.set(id+':'+kind,{...plan,labels:Object.freeze(plan.labels),frames});
  }
 }
 // Each listed source has a validated physical 512×320-cell atlas.
 // Missing/failed art retains the original runtime fallback.
 const shipped={skill:new Set(["alchemist","axeman","bard","blossom","captain","cleric","druid","ember","frostmage","gunslinger","hunter","nightwatch","paladin","stormcaller","swordsman","tinkerer","warden","witchdoctor"]),ult:new Set(["alchemist","axeman","bard","blossom","captain","cleric","druid","ember","frostmage","gunslinger","hunter","nightwatch","paladin","stormcaller","swordsman","tinkerer","warden","witchdoctor"])};
 const castPlans={
  skill:{times:[0,.10,.19,.53,.68,.89,1.06,1.20],labels:['起势','移重','蓄势','释放','随势','回收','归位'],poses:['skill-ready','skill-ready','skill-windup','skill-cast','skill-cast','skill-settle','skill-settle']},
  ult:{times:[0,.12,.28,.46,.62,.83,1.12,1.36,1.50],labels:['起势','移重','提势','蓄势','释放','随势','余势','归位'],poses:['charge','charge','charge','charge','cast','cast','cast','settle']}
 };
 for(const [kind,spec] of Object.entries(castPlans))for(const id of shipped[kind]){
  if(!ids.includes(id))throw Error('Unknown motion id: '+id);
  const cols=spec.poses.length,src='assets/heroes/'+id+'-'+kind+cols+'.webp?v='+(isNatural(id,kind)?'natural678a':'cast578a');
  let times=[...spec.times],poses=[...spec.poses];
  if(kind==='skill'&&['captain','swordsman','witchdoctor','bard','alchemist'].includes(id))times[3]=.44;
  if(kind==='skill'&&id==='axeman')times[3]=.46;
  if(kind==='ult'&&['captain','alchemist'].includes(id))times[4]=.60;
  // Anticipation and impact are aligned to the actual authored pose, not
  // forced through a generic release index.
  if(kind==='skill'&&['captain','axeman','nightwatch','warden'].includes(id)){
   const release=id==='captain'?.44:id==='axeman'?.46:.53;
   times=[0,.08,.17,.30,release,.83,1.06,1.20];
   poses=['skill-ready','skill-ready','skill-windup','skill-windup','skill-cast','skill-settle','skill-settle'];
   if(id==='captain')times[5]=.66;
  }
  if(kind==='ult'&&id==='nightwatch'){
   times=[0,.10,.22,.37,.49,.62,1.05,1.36,1.50];
   poses=['charge','charge','charge','charge','charge','cast','cast','settle'];
  }
  if(kind==='ult'&&id==='warden'){
   times=[0,.11,.27,.62,.76,.97,1.18,1.36,1.50];
   poses=['charge','charge','charge','cast','cast','cast','cast','settle'];
  }
  const frames=poses.map((pose,cell)=>Object.freeze({src,cols,rows:1,cell,pose}));
  const motionLabels=poses.map((pose,j)=>({ 'skill-ready':j?'移重':'起势','skill-windup':'蓄势','skill-cast':'释放／随势','skill-settle':'收势',charge:j?'蓄势':'起势',cast:'释放／随势',settle:'归位'}[pose]||spec.labels[j]));
  sheets.set(id+':'+kind,Object.freeze({...spec,times:Object.freeze(times),labels:Object.freeze(motionLabels),poses,frames}));
 }
 function held(id,age,left,still=false){
  const p=shipped.ult.has(id)&&sheets.get(id+':ult');if(!p||!Number.isFinite(age)||!Number.isFinite(left)||left<=0)return null;
  const t=Math.max(0,age);let i;
  if(still)i=4;
  else if(id==='frostmage')i=[4,5,6,5][Math.floor((t+1e-8)/.18)%4];
  else if(id==='bard')i=left<=.13?7:left<=.27?6:t<.20?Math.min(1,Math.floor(t/.10)):[2,3,4,5][Math.floor((t-.20+1e-8)/.125)%4];
  else if(id==='axeman')i=left<=.14?7:t<.16?Math.min(1,Math.floor(t/.08)):[2,3,4,5][Math.floor((t-.16+1e-8)/.125)%4];
  else i=left<=.19?7:t<.25?Math.min(3,Math.floor(t*16)):[4,5,6,5][Math.floor((t-.25+1e-8)/.16)%4];
  return p.frames[i];
 }
 function frame(id,kind,seconds){
  const plan=sheets.get(id+':'+kind);
  if(!plan||!Number.isFinite(seconds)||seconds<0)return null;
  const {times,frames}=plan,end=times[frames.length];
  const t=kind==='walk'?(seconds+1e-9)%end:seconds+1e-9;
  if(t>=end)return null;
  let cell=0;
  while(t>=times[cell+1])cell++;
  return frames[cell];
 }
 const get=(id,kind)=>sheets.get(id+':'+kind);
 return Object.freeze({
  ids,held,isNatural,has:id=>Object.hasOwn(walks,id),travel:id=>id==='blossom'?'hover':'walk',
  times:(id,kind)=>get(id,kind)?.times,phaseLabels:(id,kind)=>get(id,kind)?.labels,
  description:id=>get(id,'walk')?.note,frame
 });
})();
if(typeof module!=='undefined')module.exports=PaperDuo;
