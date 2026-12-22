'use strict';
const PaperArtCatalog=(()=>{
 const node=typeof module!=='undefined'&&!!module.exports;
 const Engine=node?require('./engine.js'):Paper;
 const duo=node?require('./duo-motion.js'):PaperDuo;
 const Enemies=node?Engine.enemies:PaperEnemies;
 const skills=node?require('./skill-library-data.js'):PaperSkillLibrary;
 let projectiles;
 if(node){try{projectiles=require('./projectile-manifest.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND'||!e.message.includes("'./projectile-manifest.js'"))throw e}}
 else projectiles=typeof PaperProjectiles==='undefined'?null:PaperProjectiles;
const nameTier={weak:'弱怪',strong:'强怪',boss:'首领'};
const roster=[
 ...Engine.ids.map(id=>{const h=Engine.heroes[id]; return {id:'hero:'+id,slug:id,kind:'hero',name:h.title,meta:h.role,detail:h.name+'。'+h.leader+'。普攻「'+h.basic+'」。'}}),
 ...Object.values(Enemies.cards).map(q=>({id:'enemy:'+q.id,slug:q.id,kind:'enemy',name:q.name,meta:'第 '+(q.ch+1)+' 章 · '+nameTier[q.tier]+' · '+(q.far?'远程':'近战'),detail:q.design+'。'+q.skill.title+' / '+q.ult.title+'。',q}))
];
const byId=new Map(roster.map(q=>[q.id,q]));
const art=(id,label,url,kind='',extras={})=>({id,key:id,label,url,path:url.split("?")[0],kind,...extras});
function assets(characterId){
 const q=byId.get(characterId);if(!q)return [];
 const i=q.slug, a=[];
 if(q.kind==='hero'){
  const stem='assets/heroes/'+i,release=duo.frame(i,'basic',.30),walk=duo.frame(i,'walk',0);
  a.push(art('standing','全身白边剪纸',stem+'-idle.webp?e1'),art('avatar','头像裁切',stem+'-idle.webp?e1','avatar',{relatedPaths:['portrait-ui.js']}),art('bookmark','胸像裁切',stem+'-idle.webp?e1','bookmark',{relatedPaths:['portrait-ui.js']}),
  art('portrait.normal','普通战斗立绘','assets/battle-portraits/'+i+'-normal.webp'+(i==='swordsman'?'?proportion2':'')),
  art('portrait.ultimate','大招玻璃立绘','assets/battle-portraits/'+i+'-ultimate.webp'+(i==='swordsman'?'?proportion2':'')),
  art('frame.normal','旧批注：普通战斗卡金框（通用）','assets/battle-gilt-frame.svg?v=1','',{shared:true,legacyShared:true}),
  art('frame.ultimate','旧批注：玻璃战斗框（通用）','assets/frames/battle-glass-frame.svg','',{shared:true,legacyShared:true}),
  art('portrait.fallback.normal','普通立绘备用图',stem+'-portrait.webp'),art('portrait.fallback.ultimate','大招备用图','assets/glass/ult-'+i+'.webp'),
  art('atlas.basic',release?'普攻五帧图集':'普攻三帧图集',release?.src||stem+'-basic.webp','atlas',{cols:release?.cols||3,cell:release?.cell??2,relatedPaths:release?['assets/heroes/motion-anchors.js','duo-motion.js']:['assets/heroes/motion-anchors.js']}),
  art('atlas.motion','通用动作图集',stem+'-motion.webp?e1','atlas',{relatedPaths:['assets/heroes/motion-anchors.js']}));
  if(i==='frostmage')a.push(art('atlas.ult-hold','极寒领域 · 引导双帧纸偶',stem+'-ult-hold.webp?v=icehold1','atlas',{cols:2,relatedPaths:['app.js','live-vfx-ice.js'],motionDetail:'双脚固定，持杖至实际引导结束；只抬掌与短袍微动'}));
  if(i==='captain'){a.push(art('atlas.rum-throw','朗姆酒 · 投杯释放帧',stem+'-rum-throw.webp?v=rum-throw1','atlas',{cols:1,relatedPaths:['app.js','live-vfx-captain.js']}));for(const [name,label] of [['tankard','木杯弹体'],['splash','啤酒泡沫及液体溅射'],['bubbles','尾部泡沫气泡']])a.push(art('vfx.captain.'+name,'朗姆酒 · '+label,'assets/vfx/captain-rum/'+name+'.webp?v=foam1','',{relatedPaths:['live-vfx-captain.js','app.js']}));}
  if(i==='warden')for(const [name,label] of [['depart','暗影云'],['sweep','主剪切'],['reverse','交叉斩'],['impact','命中爆发'],['break','碎片'],['residue','残烟']])a.push(art('vfx.warden.'+name,'影袭处决 · '+label,'assets/vfx/warden-v2/'+name+'.webp?v=blade1','',{relatedPaths:['live-vfx-warden-v2.js','live-vfx-duo.js']}));
  const dynamic={"axeman":[["axe-cleave","裂斧斩铜色刃流"],["axe-spin","旋斧旋转刃流"]],"paladin":[["paladin-ward","金色晶甲"],["paladin-dome","金色群体光穹"]],"nightwatch":[["nightwatch-challenge","长灯震荡"],["nightwatch-quake","碎岩震击"]],"ember":[["fire-impact","火球爆燃"],["fire-front","浪峰真实火焰"]],"frostmage":[["ice-cooling","冷却碎冰薄雾"],["ice-blizzard","暴风雪冰锥阵"]],"stormcaller":[["wind-line","穿阵风刃"],["wind-vortex","旋压风眼"]],"hunter":[["hunter-pierce","绿风贯穿箭"],["hunter-rain-land","森林箭雨撞地"]],"gunslinger":[["silver-impact","银弹火花"],["sniper-impact","重弹金属爆发"]],"alchemist":[["alchemy-splash","彩色药剂溅射"],["alchemy-blast","多色催化剂爆发"]],"druid":[["druid-thorn","荆棘护身"],["druid-vines","敌方藤蔓缠绕"]],"blossom":[["blossom-weak","虚弱花雾"],["blossom-sleep","沉睡花粉云"]],"cleric":[["cleric-quick","速愈圣光上升"],["cleric-regen","慢疗圣光雨"]],"witchdoctor":[["witch-rejuvenate","回春盘绕"],["witch-burst","毒爆雾团"]],"bard":[["bard-march","进攻音波"],["bard-chord","和弦流光"]],"tinkerer":[["mech-deploy","机甲部署齿轮"],["mech-muzzle","炮台喷焰"]]};
  for(const [name,label] of dynamic[i]||[])a.push(art("vfx.material."+name,label+" · 动态材质","assets/vfx/material-v2/"+name+".webp?v=flow1","",{relatedPaths:["live-vfx-material-v2.js","live-vfx.js","app.js"]}));
  if(i==='swordsman')a.push(
   art('atlas.ult-ghost-a','四星斩 · 残影攻击 A（突刺）',stem+'-flash-1.webp?v=two-strikes1','',{relatedPaths:['app.js','live-vfx.css']}),
   art('atlas.ult-ghost-b','四星斩 · 残影攻击 B（下斩）',stem+'-flash-2.webp?v=two-strikes1','',{relatedPaths:['app.js','live-vfx.css']}));
  if(i==='hunter')a.push(art('atlas.ult-release','箭雨 · 仰弓松弦',stem+'-rain-release.webp?v=1','atlas',{cols:1,relatedPaths:['app.js','live-vfx-ranged-roles.js'],motionDetail:'只用于箭雨的八次发射；与抬弓起势、远程普攻分开'}));
  if(walk)a.push(art('atlas.walk',duo.travel(i)==='hover'?'悬飞六帧图集':'行走六帧图集',walk.src,'atlas',{relatedPaths:['assets/heroes/motion-anchors.js','duo-motion.js'],cols:walk.cols,timing:duo.times(i,'walk'),motionDetail:duo.description(i)}));
 }else a.push(art('standing','实机待机纸偶',Enemies.sprite(q.q)));
 const p=projectiles?.[q.kind==='hero'?'heroes':'enemies']?.[i];
 const bolt=projectiles?.types?.[p?.weapon];
 if(bolt?.src){
  a.push(art('projectile.basic',bolt.label||'普攻弹道',bolt.src+'?v=storybook2','',{shared:true,fallbackUrl:bolt.fallbackSrc+'?v=flight2',relatedPaths:['projectile-manifest.js',bolt.fallbackSrc]}));
  const origin=q.kind==='hero'?a.find(a=>a.id==='atlas.basic'):a[0];
  a.push(art('projectile.anchor','普攻发射锚点','projectile-manifest.js','anchor',{image:origin.url,sheet:q.kind==='hero',cols:origin.cols,cell:origin.cell,point:p,relatedPaths:[origin.path]}));
 }
 return [...a,...skills.assets(characterId)];
}
 return {roster,get:characterId=>byId.get(characterId),assets,skills:skills.forCharacter};
})();
if(typeof module!=='undefined')module.exports=PaperArtCatalog;
