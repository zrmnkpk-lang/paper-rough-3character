'use strict';
const PaperArtCatalog=(()=>{
 const node=typeof module!=='undefined'&&!!module.exports;
 const Engine=node?require('./engine.js'):Paper;
 const duo=node?require('./duo-motion.js'):PaperDuo;
 const Enemies=node?Engine.enemies:PaperEnemies;
 const enemyMotion=node?require('./enemy-motion.js'):(typeof PaperEnemyMotion==='undefined'?null:PaperEnemyMotion);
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
  art('atlas.basic','普攻 · '+(release?.cols||3)+'帧动作',release?.src||stem+'-basic.webp','atlas',{cols:release?.cols||3,cell:release?.cell??2,motionKind:release?'basic':undefined,timing:release?duo.times(i,'basic'):undefined,phaseLabels:release?duo.phaseLabels(i,'basic'):undefined,relatedPaths:release?['assets/heroes/motion-anchors.js','duo-motion.js']:['assets/heroes/motion-anchors.js']}),
  art('atlas.motion','通用备用／旧版动作图集',stem+'-motion.webp?e1','atlas',{relatedPaths:['assets/heroes/motion-anchors.js']}));
  for(const [k,label] of [['skill','小技能'],['ult','大招']]){
   const f=duo.frame(i,k,0),t=duo.times(i,k);
   if(!f||!Array.isArray(t))continue;
   a.push(art('atlas.'+k,label+' · '+(t.length-1)+'帧动作',f.src,'atlas',{cols:f.cols,rows:f.rows,timing:[...t],motionKind:k,phaseLabels:duo.phaseLabels(i,k),motionDetail:k==='ult'&&i==='swordsman'?'七次闪斩保留两种专属残影与本体隐去；此八帧用于动作分镜验收。':k==='ult'&&['frostmage','bard','axeman'].includes(i)?'按真实引导/旋转事件循环，不按普通1.5秒截断。':undefined,relatedPaths:['duo-motion.js','app.js','assets/heroes/motion-anchors.js']}));
  }
  if(i==='ember')a.push(art('vfx.ember.dragon-head','燎原火浪 · 火龙龙首透明材质','assets/vfx/ember-dragon-head.webp?v=fire-dragon1','',{relatedPaths:['ember-wave.js','assets/skill-production/ember-plume-cels.webp'],motionDetail:'龙首材质与实时生成的龙身、火焰材质分层；动画按实际推进前沿播放，宽4单位。'}));
  if(i==='frostmage')a.push(art('atlas.ult-hold','历史 · 极寒领域双帧纸偶',stem+'-ult-hold.webp?v=icehold1','atlas',{cols:2,relatedPaths:['app.js','live-vfx-ice.js'],motionDetail:'双脚固定，持杖至实际引导结束；只抬掌与短袍微动'}));
  if(i==='frostmage')a.push(art('atlas.ult-channel','极寒领域 · 原实战持续引导',stem+'-ult-channel.webp?v=1','atlas',{cols:4,rows:1,relatedPaths:['app.js','live-vfx-ice.js'],motionDetail:'前三格按实际引导循环，第4格收势；专属图集未就绪时继续使用。'}));
  if(i==='captain'){a.push(art('atlas.rum-throw','朗姆酒 · 投杯释放帧',stem+'-rum-throw.webp?v=rum-throw1','atlas',{cols:1,relatedPaths:['app.js','live-vfx-captain.js']}));for(const [name,label] of [['tankard','木杯弹体'],['splash','啤酒泡沫及液体溅射'],['bubbles','尾部泡沫气泡']])a.push(art('vfx.captain.'+name,'朗姆酒 · '+label,'assets/vfx/captain-rum/'+name+'.webp?v=foam1','',{relatedPaths:['live-vfx-captain.js','app.js']}));}
  if(i==='warden')for(const [name,label] of [['depart','暗影云'],['sweep','主剪切'],['reverse','交叉斩'],['impact','命中爆发'],['break','碎片'],['residue','残烟']])a.push(art('vfx.warden.'+name,'影袭处决 · '+label,'assets/vfx/warden-v2/'+name+'.webp?v=blade1','',{relatedPaths:['live-vfx-warden-v2.js','live-vfx-duo.js']}));
  const dynamic={"hunter":[["hunter-rain-land","森林箭雨撞地"]],"tinkerer":[["mech-deploy","机械部署"],["mech-muzzle","机械炮口"]]};
  for(const [name,label] of dynamic[i]||[])a.push(art("vfx.material."+name,label+" · 动态材质","assets/vfx/material-v2/"+name+".webp?v=flow1","",{relatedPaths:["live-vfx-material-v2.js","live-vfx.js","app.js"]}));
  if(i==='swordsman')a.push(
   art('atlas.ult-ghost-a','四星斩 · 残影攻击 A（突刺）',stem+'-flash-1.webp?v=two-strikes1','',{relatedPaths:['app.js','live-vfx.css']}),
   art('atlas.ult-ghost-b','四星斩 · 残影攻击 B（下斩）',stem+'-flash-2.webp?v=two-strikes1','',{relatedPaths:['app.js','live-vfx.css']}));
  if(i==='hunter')a.push(art('atlas.ult-release','箭雨 · 仰弓松弦',stem+'-rain-release.webp?v=1','atlas',{cols:1,relatedPaths:['app.js','live-vfx-ranged-roles.js'],motionDetail:'只用于箭雨的八次发射；与抬弓起势、远程普攻分开'}));
  if(walk)a.push(art('atlas.walk',(duo.travel(i)==='hover'?'悬飞':'行走')+' · '+walk.cols+'帧动作',walk.src,'atlas',{relatedPaths:['assets/heroes/motion-anchors.js','duo-motion.js'],cols:walk.cols,rows:1,phaseLabels:duo.phaseLabels(i,'walk'),motionKind:'walk',timing:duo.times(i,'walk'),motionDetail:duo.description(i)}));
 }else{
  a.push(art('standing','实机待机纸偶',Enemies.sprite(q.q)));
  if(i==='boss'){
   a.push(art('vfx.bishop.eclipse','暗月 · 高细节动态月蚀原材质','assets/combat-vfx/bishop-eclipse-moon.webp?v=moon1','',{relatedPaths:['app.js','live-vfx-bishop.js','bishop-moon.css']}));
   a.push(art('vfx.bishop.corona','暗月 · 日冕等离子流光','assets/combat-vfx/bishop-corona-plasma.webp?v=eclipse2','',{relatedPaths:['live-vfx-bishop.js','../tools/build-bishop-corona.py']}));
   a.push(art('vfx.bishop.umbra','暗月 · 月面前景雾纱','assets/combat-vfx/bishop-umbra-veil.webp?v=eclipse2','',{relatedPaths:['live-vfx-bishop.js','../tools/build-bishop-corona.py']}));
   a.push(art('vfx.bishop.taint','玷污 · 常驻状态标记','assets/combat-status/polished/icons/bishop-taint.svg','',{relatedPaths:['app.js','enemy-data.js']}));
   a.push(art('vfx.bishop.corrosion','腐蚀 · 永久计数状态标记','assets/combat-status/polished/icons/bishop-corrosion.svg','',{relatedPaths:['app.js','enemy-data.js']}));
   const f=enemyMotion?.channelFrame?.(i,'ult',0),channel=enemyMotion?.channel?.(i,'ult');
   if(f&&channel)a.push(art('atlas.ult-channel','暗月 · 8秒持续施法：4帧循环动作',f.src,'atlas',{enemyMotion:true,channelMotion:true,motionKind:'ult',cols:f.cols,rows:f.rows,timing:channel.times,phaseLabels:channel.labels,motionDetail:'1.2秒循环维持8秒实战引导，由bishopMoon真实生效和退出事件控制；不是8帧单次大招。',relatedPaths:['enemy-motion.js','app.js','live-vfx-bishop.js']}));
  }
  if(i==='demon-assassin'){
   const f=enemyMotion?.frame(i,'ult',.62);
   a.push(art('vfx.demon.dart','封喉 · 实体追踪飞镖','assets/combat-vfx/demon-dart.webp?v=demon1','',{relatedPaths:['app.js','live-vfx-demon-assassin.js']}));
   if(f){const pin=enemyMotion?.point(f.src,f.cell);if(pin)a.push(art('projectile.ultimate-anchor','封喉 · 实际掷镖腕部锚点','enemy-motion.js','anchor',{image:f.src,sheet:true,cols:f.cols,cell:f.cell,point:pin,relatedPaths:[f.src.split('?')[0],'app.js','live-vfx-demon-assassin.js']}));}
  }
  if(i==='swamp-witch'){
   for(const [asset,label] of [['frog','青蛙'],['rabbit','兔子'],['sparrow','麻雀'],['snake','毒蛇']])
    a.push(art('vfx.witch.'+asset,label+(asset==='snake'?' · 实体召唤':' · 变形纸偶'),'assets/combat-vfx/witch-'+asset+'.webp?v=witch1','',{relatedPaths:['app.js','live-vfx-swamp-witch.js','swamp-witch.css']}));
   a.push(art('vfx.witch.potion','魔药实体投瓶','assets/projectiles/vial-storybook.webp?v=storybook2','',{relatedPaths:['app.js','live-vfx-swamp-witch.js']}));
  }
  for(const [k,label] of [['basic','普攻'],['skill',q.q.skill.every?'被动触发动作':'小技能'],['ult','大招']]){
   const f=enemyMotion?.frame(i,k,0),t=enemyMotion?.times(i,k);if(!f||!t)continue;
   a.push(art('atlas.'+k,label+' · '+f.cols+'帧动作',f.src,'atlas',{enemyMotion:true,motionKind:k,cols:f.cols,rows:1,timing:t,phaseLabels:enemyMotion.phaseLabels(i,k),motionDetail:q.q.skill.every&&k==='skill'?'被动只在真实普攻触发时替换动作，不产生额外施法锁。':undefined,relatedPaths:['enemy-motion.js','app.js']}));
  }
 }
 let p=projectiles?.[q.kind==='hero'?'heroes':'enemies']?.[i];
 if(p&&q.kind==='hero'){const f=duo.frame(i,'basic',.30),pin=duo.anchorAt?.(f?.src,f?.cell);if(pin)p={...p,...pin};}
 if(p&&q.kind==='enemy'){const f=enemyMotion?.frame(i,'basic',.30),pin=enemyMotion?.point(f?.src,f?.cell);if(pin)p={...p,...pin};}
 const bolt=projectiles?.types?.[p?.weapon];
 if(bolt?.src){
  a.push(art('projectile.basic',bolt.label||'普攻弹道',bolt.src+'?v=storybook2','',{shared:true,fallbackUrl:bolt.fallbackSrc+'?v=flight2',relatedPaths:['projectile-manifest.js',bolt.fallbackSrc]}));
  const motionAnchor=q.kind==='enemy'?enemyMotion?.frame(i,'basic',.30):null;const origin=q.kind==='hero'?a.find(a=>a.id==='atlas.basic'):motionAnchor?{url:motionAnchor.src,path:motionAnchor.src.split('?')[0],cols:motionAnchor.cols,cell:motionAnchor.cell}:a[0];
  a.push(art('projectile.anchor','普攻发射锚点','projectile-manifest.js','anchor',{image:origin.url,sheet:q.kind==='hero'||!!motionAnchor,cols:origin.cols,cell:origin.cell,point:p,relatedPaths:[origin.path]}));
 }
 return [...a,...skills.assets(characterId)];
}
 return {roster,get:characterId=>byId.get(characterId),assets,skills:skills.forCharacter};
})();
if(typeof module!=='undefined')module.exports=PaperArtCatalog;
