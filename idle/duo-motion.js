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
 // Full-character redraws come from locked key poses plus adjacent-pose inbetweens.
 // Old sheets stay accessible only for before/after review and failed-load fallback.
 const legacySheets=new Map(sheets);
 const redraw=/* REDRAW */{"bard":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["举腕","落腕","拨弦","回腕","收手"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,[267.1,154.3],null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.44,0.68,0.89,1.06,1.2],"labels":["提琴","引息","开掌","放歌","回引","拢掌","收声"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,[326.3,94.0],null,null,null],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["提琴","拈弦","上拍","切弦","下拍","回弹","回腕","落音"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,[277.0,161.7],[254.7,167.8],[276.0,163.7],[282.5,162.7],null,null],"releaseCell":4,"loop":[2,3,4,5],"loopStep":0.125,"startCells":[0,1],"finishCells":[6,7]}},"warden":{"basic":{"times":[0.0,0.15,0.3,0.5,0.67,0.8],"labels":["起手","蓄力","上挑","回势","收刀"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0.0,0.08,0.17,0.3,0.53,0.83,1.06,1.2],"labels":["起手","移重","蓄足","低身","闪身落地","起身","回防"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":4},"ult":{"times":[0.0,0.11,0.27,0.62,0.76,0.97,1.18,1.36,1.5],"labels":["护刀起手","压低重心","双刃交叠","下斩命中","交叉换势","反向上挑","回收双刃","稳定回防"],"poses":["charge","charge","charge","cast","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":3}},"witchdoctor":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提杖","倾杖","送毒","回引","收杖"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,[405.4,153.8],null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.44,0.68,0.89,1.06,1.2],"labels":["按心","展掌","引药","回春","收拢","归心","回防"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,[355.3,115.9],null,null,null],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["蓄毒","引杖","举杖","起挥","蚀毒爆发","余势","回杖","收势"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,[407.5,207.5],null,null,null],"releaseCell":4}},"ember":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["拢杖","举杖","平指出火","卸力","收杖"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,[380.73,115.45],null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.36,0.53,0.82,1.06,1.2],"labels":["拢火","抬掌","凝火","引火","三簇分射","收掌","护杖"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,[338.1,97.4],null,null],"releaseCell":4},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["侧身提杖","转肩","双手高举","前劈","火龙出阵","压杖","回提","归位"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,[381.82,225.75],null,null,null],"releaseCell":4}},"frostmage":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提晶杖","前送","冰矢出手","卸劲","收杖"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,[361.07,120.5],null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.36,0.53,0.82,1.06,1.2],"labels":["启寒","翻掌","凝晶","抬腕","双指急冻","回掌","收势"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,[326.88,86.95],null,null],"releaseCell":4},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["立稳","引风","高擎","引雪","展开领域","维持冰暴","风雪回旋","解除施法"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,[198.62,56.23],null,null,null],"releaseCell":4}},"stormcaller":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["蓄风","抬腕","顺势点出","轻回腕","收杖"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,[374.6,113.25],null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.36,0.53,0.82,1.06,1.2],"labels":["缩势","引息","向后引风","重心前移","贯阵推风","风尾","回肩"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,[389.34,125.82],null,null],"releaseCell":4},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["引风","举杖","划弧","卷风","凝聚涡旋","旋腕","引回","收势"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,[322.12,98.28],null,null,null],"releaseCell":4}},"axeman":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提斧","举斧下挥","砸落","拔斧","稳身"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0,0.08,0.17,0.3,0.46,0.83,1.06,1.2],"labels":["横持","举臂","高举","下压","斧刃落下","拔斧","架斧"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":4},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["拧身","沉胯","摆斧向右","转向后侧","背转挥斧","侧转回身","减速收斧","回架"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":4}},"paladin":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["举剑","斜上挥剑","斩落","回腕","收剑"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["开盾","转肩","并盾","举盾坚守","松膝","回身","归防"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["举剑宣誓","提腕","剑竖胸前","仰首举剑","高举庇护","屈肘","回肩","收势"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":4}},"swordsman":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提剑","前踏","直刺","回抽","收卫"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.44,0.68,0.89,1.06,1.2],"labels":["探手","凝视","提剑","斜挡","卸力","转腕","持卫"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["蓄剑","向后提腕","压身","绷弦","破空斩","过势","回剑","归位"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":4}},"alchemist":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["摇瓶","抬瓶","脱手","随势","回手"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[292,127],[239,109],[369,115],[364,122],[269,168]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.44,0.68,0.89,1.06,1.2],"labels":["聚拢药瓶","收瓶","速酿","三瓶齐掷","展掌","收臂","归位"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[[282,158],[280,157],[310,113],[374,111],[371,116],[292,187],[291,184]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.6,0.83,1.12,1.36,1.5],"labels":["捧起重瓶","发力","扛瓶","举高","掷出爆弹","手臂随势","回收","站定"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[[309,192],[311,191],[258,110],[258,109],[400,98],[402,98],[279,165],[274,163]],"releaseCell":4}},"gunslinger":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["上膛","举枪瞄准","发射后坐","卸力","复位"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[349,112],[367,110],[352,91],[355,85],[357,180]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["持枪立势","移重","蓄能","快速飞弹","枪身回震","撤臂","下枪"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[[377,177],[370,166],[405,138],[445,131],[433,128],[367,144],[368,149]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["举枪","立肩","锁定","屏息","穿甲狙击","肩部卸力","枪口回落","归位"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[[365,93],[369,92],[423,112],[418,109],[390,78],[382,69],[380,179],[385,181]],"releaseCell":4}},"hunter":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["搭箭","拉弓","放箭","弓臂随势","收弓"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[318,172],[355,130],[388,137],[368,135],[331,173]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["展步搭箭","抬弓","拉满","贯穿放箭","弦回","压弓","收势"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-cast","skill-settle","skill-settle"],"anchors":[[387,186],[379,184],[390,142],[413,154],[428,162],[395,164],[376,151]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["仰望","举弓","仰角蓄力","拉弦","仰射","弓臂随势","落弓","归位"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[[326,120],[316,105],[331,71],[330,70],[340,62],[325,57],[326,150],[330,145]],"releaseCell":4}},"blossom":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["侧收花杖","展腕","花蕾释矢","松腕","回浮"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[336.84,103.14],[345.51,107.43],[383.74,108.51],[374.07,112.86],[364.63,111.29]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["提手","收翅","聚粉","挥杖衰弱","轻压","散势","收手"],"poses":["start","gather","aim","release","follow-through","lower","recover"],"anchors":[[323.4,119.66],[320.86,123.61],[315.13,124.14],[363.46,97.63],[336.67,111.41],[331.42,118.5],[195.31,173.79]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["举花噤声","收翅","伸展","仰身","扬翼沉眠","舒翼","缓落","轻收"],"poses":["start","unfold","gather","drive","release","follow-through","lower","recover"],"anchors":[[320.24,117.72],[320.6,116.78],[357.02,58.64],[375.78,115.0],[355.68,51.46],[394.83,102.67],[329.2,132.8],[317.75,120.45]],"releaseCell":4}},"cleric":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["持经","托书","展掌圣光","回腕","收指"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[230.2,195.57],[291.5,154.2],[367.84,114.56],[352.36,114.59],[322.79,133.59]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["开经","托页","循文","举掌速愈","合指","缓落","拢书"],"poses":["start","gather","aim","release","follow-through","lower","recover"],"anchors":[[286.97,153.0],[290.12,139.62],[298.12,134.08],[346.53,101.06],[327.68,108.46],[322.96,123.83],[294.12,130.18]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["捧书","敛袖","举经","昂首","高举颂祷","散祝","下举","回经"],"poses":["start","unfold","gather","drive","release","follow-through","lower","recover"],"anchors":[[277.68,147.5],[279.92,146.77],[308.22,101.8],[317.7,96.2],[289.09,88.85],[330.67,82.42],[283.62,151.16],[282.01,150.56]],"releaseCell":4}},"druid":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提杖","前挥","指杖放芽","随势","收杖"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[366.76,80.42],[360.49,86.01],[454.97,116.32],[439.06,122.38],[385.91,103.17]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["拢叶","扶杖","引蔓","开掌荆棘","收掌","垂杖","归根"],"poses":["start","gather","aim","release","follow-through","lower","recover"],"anchors":[[311.2,84.24],[305.93,84.26],[336.36,112.57],[368.12,118.96],[346.75,104.8],[335.9,131.64],[205.9,136.52]],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["返杖","蓄力","翻腕","转杖","植杖缠根","引根松手","落臂","归势"],"poses":["start","unfold","gather","drive","release","follow-through","lower","recover"],"anchors":[[205.58,82.63],[206.22,83.88],[355.62,114.35],[366.66,100.8],[355.28,107.77],[353.22,75.22],[347.0,158.8],[343.0,156.82]],"releaseCell":4}},"captain":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["拔刀","举刀过肩","横扫","压锋","收刀"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0,0.08,0.17,0.3,0.44,0.66,1.06,1.2],"labels":["取杯","托杯","扬杯","甩腕","脱手掷杯","随势","空手回落"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[[256.0,168.8],[253.5,161.9],[212.0,108.7],[224.4,110.2],[331.3,90.5],[334.8,89.0],[252.8,177.1]],"releaseCell":4},"ult":{"times":[0,0.12,0.28,0.46,0.6,0.83,1.12,1.36,1.5],"labels":["定足","横握刀柄","拔刀高举","转身","挥令舰队","送刀","收刀","举手行礼"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":4}},"nightwatch":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["提灯","扬灯过肩","砸落","借势提腕","归防"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[null,null,null,null,null],"releaseCell":2},"skill":{"times":[0,0.08,0.17,0.3,0.53,0.83,1.06,1.2],"labels":["持盾沉肩","重心下压","吸气高举","挺身吸气","挺胸怒吼","平息收灯","归防"],"poses":["skill-ready","skill-ready","skill-windup","skill-windup","skill-cast","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":4},"ult":{"times":[0,0.1,0.22,0.37,0.49,0.62,1.05,1.36,1.5],"labels":["蓄势","沉腰","提灯","重心后移","擎灯","顿足震地","余势卸力","提盾归位"],"poses":["charge","charge","charge","charge","charge","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":5}},"tinkerer":{"basic":{"times":[0,0.15,0.3,0.5,0.67,0.8],"labels":["拾扳手","引臂","脱手","随掷","回腰"],"poses":["ready","windup","strike","follow-through","recover"],"anchors":[[217.7,189.9],[221.3,97.3],[368.0,116.2],[367.9,115.4],[249.5,191.6]],"releaseCell":2},"skill":{"times":[0,0.1,0.19,0.53,0.68,0.89,1.06,1.2],"labels":["取控制器","抬腕","拧开调节轮","放出机甲","留手指引","落手","收起控制器"],"poses":["skill-ready","skill-ready","skill-windup","skill-cast","skill-settle","skill-settle","skill-settle"],"anchors":[null,null,null,null,null,null,null],"releaseCell":3},"ult":{"times":[0,0.12,0.28,0.46,0.62,0.83,1.12,1.36,1.5],"labels":["转身","举起部署器","摇动手柄","调节准星","压下控制柄","收回手臂","回身","整备"],"poses":["charge","charge","charge","charge","cast","cast","cast","settle"],"anchors":[null,null,null,null,null,null,null,null],"releaseCell":4}}}/* END REDRAW */;
 const redrawSource=new Map();
 for(const [id,actions] of Object.entries(redraw))for(const [kind,plan] of Object.entries(actions)){
  if(!ids.includes(id)||!['basic','skill','ult'].includes(kind))throw Error('Unknown whole-body redraw: '+id+':'+kind);
  const src='assets/heroes/redraw/'+id+'-'+kind+'.webp?v=wholebody1';
  const cols=plan.times.length-1;
  if(cols!==({basic:5,skill:7,ult:8}[kind])||plan.poses.length!==cols||plan.labels.length!==cols)throw Error('Invalid whole-body motion: '+id+':'+kind);
  redrawSource.set(src.split('?')[0],plan);
  const frames=plan.poses.map((pose,cell)=>Object.freeze({src,cols,rows:1,cell,pose,redraw:true}));
  sheets.set(id+':'+kind,Object.freeze({...plan,times:Object.freeze(plan.times),frames}));
 }
 function isRedrawn(id,kind){return !!redraw[id]?.[kind];}
 function anchorAt(src,cell){
  const p=redrawSource.get(src?.split('?')[0])?.anchors?.[cell];
  return p?{x:p[0]/512,y:p[1]/320}:null;
 }
 function held(id,age,left,still=false){
  const p=shipped.ult.has(id)&&sheets.get(id+':ult');if(!p||!Number.isFinite(age)||!Number.isFinite(left)||left<=0)return null;
  const t=Math.max(0,age);let i;
  const channel=redraw[id]?.ult,loop=channel?.loop;
  if(loop?.length){
   const start=channel.startCells||[],finish=channel.finishCells||[],step=channel.loopStep||.18,startTime=start.length*.10,finishTime=finish.length*.14;
   if(finish.length&&left<=finishTime)i=finish[Math.min(finish.length-1,Math.max(0,Math.floor((finishTime-left+1e-8)/.14)))];
   else if(left<=.14)i=7;
   else if(still)i=loop[0];
   else if(start.length&&t<startTime)i=start[Math.min(start.length-1,Math.floor(t/.10))];
   else i=loop[Math.floor((Math.max(0,t-startTime)+1e-8)/step)%loop.length];
  }else if(still)i=4;
  else if(id==='frostmage')i=[4,5,6,5][Math.floor((t+1e-8)/.18)%4];
  else if(id==='bard')i=left<=.13?7:left<=.27?6:t<.20?Math.min(1,Math.floor(t/.10)):[2,3,4,5][Math.floor((t-.20+1e-8)/.125)%4];
  else if(id==='axeman')i=left<=.14?7:t<.16?Math.min(1,Math.floor(t/.08)):[2,3,4,5][Math.floor((t-.16+1e-8)/.125)%4];
  else i=left<=.19?7:t<.25?Math.min(3,Math.floor(t*16)):[4,5,6,5][Math.floor((t-.25+1e-8)/.16)%4];
  return p.frames[i];
 }
 function from(source,id,kind,seconds){
  const plan=source.get(id+':'+kind);
  if(!plan||!Number.isFinite(seconds)||seconds<0)return null;
  const {times,frames}=plan,end=times[frames.length];
  const t=kind==='walk'?(seconds+1e-9)%end:seconds+1e-9;
  if(t>=end)return null;
  let cell=0;
  while(t>=times[cell+1])cell++;
  return frames[cell];
 }
 const frame=(id,kind,seconds)=>from(sheets,id,kind,seconds);
 const legacyFrame=(id,kind,seconds)=>from(legacySheets,id,kind,seconds);
 const get=(id,kind)=>sheets.get(id+':'+kind);
 return Object.freeze({
  ids,held,isNatural,isRedrawn,anchorAt,legacyFrame,has:id=>Object.hasOwn(walks,id),travel:id=>id==='blossom'?'hover':'walk',
  times:(id,kind)=>get(id,kind)?.times,phaseLabels:(id,kind)=>get(id,kind)?.labels,
  description:id=>get(id,'walk')?.note,frame
 });
})();
if(typeof module!=='undefined')module.exports=PaperDuo;
