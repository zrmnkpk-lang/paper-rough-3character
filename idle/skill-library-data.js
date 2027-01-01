'use strict';
const PaperSkillLibrary=(()=>{
 const node=typeof module!=='undefined'&&!!module.exports;
 const P=node?require('./engine.js'):(typeof Paper==='undefined'?null:Paper);
 const preview=node?require('./skill-live-preview.js'):(typeof PaperSkillPreview==='undefined'?null:PaperSkillPreview);
 const visual=node?require('./skill-visual.js'):PaperSkillVisual;
 const hero=node?require('./skill-hero-data.js'):PaperHeroSkills;
 const roleArt=node?require('./skill-role-art.js'):(typeof PaperRoleArt==='undefined'?null:PaperRoleArt);
 const enemy=node?require('./skill-enemy-data.js'):PaperEnemySkills;
 const overrides=node?require('./skill-visual-overrides.js'):PaperSkillVisualOverrides;
 const slots=Object.freeze({leader:'队长技能',main:'普攻',passive:'被动技能',skill:'小技能',ult:'大招'});
 const frames=Object.freeze([
  {phase:'prepare',label:'01 · 起势'},
  {phase:'release',label:'02 · 释放'},
  {phase:'resolve',label:'03 · 收束'}
 ]);
 // Keep the old 'main' asset IDs: they have always pointed to basic attacks.
 const leaderMotif={warden:'mark',hunter:'wind',ember:'fire',paladin:'ward',gunslinger:'impact',
  frostmage:'ice',cleric:'heal',axeman:'quake',swordsman:'blade',druid:'root',bard:'music',
  nightwatch:'ward',captain:'ward',alchemist:'vial',blossom:'petal',witchdoctor:'spirit',tinkerer:'gear',stormcaller:'control'};
 const leaderFrames=[
  {phase:'prepare',label:'01 · 队长标记'},
  {phase:'release',label:'02 · 生效示意'},
  {phase:'resolve',label:'03 · 效果提示'}
 ];
 const all={...hero,...enemy};
 for(const id of Object.keys(hero)){
  const slug=id.slice(5), leader=P?.heroes[slug]?.leader;
  if(!leader)continue;
  const [name,authored]=leader.split('｜');
  const mechanic=P.heroBudget.leaderSummary(slug)||authored;
  all[id]={leader:{name,copy:'仅选为队长时生效。',mechanic:mechanic.replace(/。$/,'')+'。',status:'live',
   motif:leaderMotif[slug]??'ward',palette:hero[id].main.palette,
   phases:['用队长印记标识能力来源。',mechanic.replace(/。$/,'')+'。','示意队长效果，不代表存在独立施法动作。']},...hero[id]};
 }
 const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 const fixedKeys=Object.keys(slots);
 const skillDataPath=characterId=>characterId.startsWith('hero:')?'skill-hero-data.js':'skill-enemy-data.js';
 const color=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
 const palette=x=>Array.isArray(x)&&x.length===3&&x.every(color);
 function specFor(id,slot,assetId){
  const q=all[id]?.[slot];if(!q)return null;
  const mod=overrides[id+'/'+assetId];
  const overlay=mod&&typeof mod==='object'?mod:{};
  const colors=palette(overlay.palette)?overlay.palette:q.palette;
  return {id:id+'/'+slot,name:q.name,slot,seed:typeof overlay.seed==='string'||Number.isFinite(overlay.seed)?overlay.seed:id+'/'+slot,
   motif:overlay.motif||q.motif,colors:[colors[2],colors[1],colors[0]],shape:overlay.shape};
 }
 function paint(characterId,assetId){
  const match=/^skill\.(leader|main|passive|skill|ult)\.(icon|fx\.(prepare|release|resolve))$/.exec(assetId);
  if(!match)return null;
  const spec=specFor(characterId,match[1],assetId);
  if(!spec)return null;
  return match[2]==='icon'?visual.icon(spec):visual.frame(spec,match[3]);
 }
 function heroLevels(slug,slot){
  if(slot==='main'||slot==='leader')return [];
  const budget=P?.heroBudget;
  if(!budget?.describe)return [];
  return budget.factors.map((_,level)=>({level,capstone:budget.isCapstone(level),mechanic:budget.describe(slug,slot,level)?.mechanic,
     unchanged:level>0&&budget.describe(slug,slot,level)?.mechanic===budget.describe(slug,slot,level-1)?.mechanic}))
   .filter(q=>q.mechanic);
 }
 function mechanicFor(id,slot,q,levels){
  const [kind,slug]=id.split(':');
  if(kind==='hero'){
   if(slot==='main'){const h=P.heroes[slug];return q.mechanic+' 基础攻击间隔 '+Number((h.delay*P.attackIntervalScale).toFixed(3))+' 秒；攻击距离 '+(slug==='gunslinger'?'全场':h.reach+' 单位')+'。';}
   if(slot==='leader')return q.mechanic+' 队长技无独立冷却。';
   return levels[0]?.mechanic??q.mechanic;
  }
 const card=P?.enemies.cards[slug];
  if(!card||q.status==='concept')return q.mechanic;
  if(slot==='main')return '普攻造成攻击力 100% 的伤害；基础攻击间隔 '+Number((card.delay*P.attackIntervalScale).toFixed(3))+' 秒；攻击距离 '+card.reach+' 单位。';
  if(slot==='passive')return card.passive?.detail||q.mechanic;
  const latest=slot==='ult'?card.ult:card.skill;
  if(['bastionSlam','bastionCharge','witchVenom','witchPotion','demonSilence','demonDart','bishopCorrosion','bishopMoon'].includes(latest?.kind))return latest.detail+(slot==='ult'?' 满100怒气释放。':'');
  if(!latest?.detail)return q.mechanic;
  const trigger=slot==='ult'?'怒气达到100时，下次可出招时自动施放。':latest.every?'随普攻自动触发，无独立冷却。':'首次约3.5秒后可施放，冷却'+(latest.cooldown??8)+'秒。';
  const range=latest.kind==='area'?'，以当前目标为中心，半径 '+latest.seconds+' 单位':'';
  return latest.detail.replace(/。$/,'')+range+'。'+trigger;
 }
 function forCharacter(id){
  return all[id]?fixedKeys.filter(slot=>all[id][slot]).map(slot=>{
   const q=all[id][slot],base='skill.'+slot;
   const levels=id.startsWith('hero:')?heroLevels(id.slice(5),slot):[];
   return {slot,label:slots[slot],name:q.name,copy:q.copy,mechanic:mechanicFor(id,slot,q,levels),levels,status:q.status,motif:q.motif,palette:q.palette,
    overviewId:base+'.overview',iconId:base+'.icon',copyId:base+'.copy',frames:(slot==='leader'?leaderFrames:frames).map((f,i)=>({...f,id:base+'.fx.'+f.phase,description:q.phases[i]}))};
  }):[];
 }
 // Materialize images only for the character opened in the browser. Agent lookup needs paths, not payloads.
 const memo=new Map();
 function assets(id){
  if(memo.has(id))return memo.get(id);
  const out=forCharacter(id).flatMap(row=>{
   const leader=row.slot==='leader',copyPath=leader?'engine.js':skillDataPath(id);
   const logicPath=leader?'skill-library-data.js':id.startsWith('hero:')?'hero-combat-budget.js':'enemy-data.js';
   const artUrl=roleArt?.url(id,row.slot),slug=id.slice(5);
   const livePaths=id.startsWith('hero:')&&preview?.canPlay(slug,row.slot)?
    ['app.js',preview.scenes[slug],...preview.assets(slug,row.slot)]:id==='enemy:bastion'&&row.slot!=='main'?
    ['app.js','live-vfx-enemy-ults.js','assets/combat-vfx/gatekeeper-tower-shield.webp']:id==='enemy:swamp-witch'?
    ['app.js','live-vfx-swamp-witch.js','swamp-witch.css',...(['passive','ult'].includes(row.slot)?['assets/combat-vfx/witch-frog.webp','assets/combat-vfx/witch-rabbit.webp','assets/combat-vfx/witch-sparrow.webp']:row.slot==='skill'?['assets/combat-vfx/witch-snake.webp']:[])]:id==='enemy:demon-assassin'?
    ['app.js','live-vfx-demon-assassin.js',...(row.slot==='ult'?['assets/combat-vfx/demon-dart.webp']:row.slot==='passive'?['assets/demon-assassin.webp','assets/combat-status/polished/icons/demon-stacks.svg']:[])]:id==='enemy:boss'?
    ['app.js','live-vfx-bishop.js','bishop-moon.css',...(row.slot==='ult'?['assets/combat-vfx/bishop-eclipse-moon.webp','assets/combat-vfx/bishop-corona-plasma.webp','assets/combat-vfx/bishop-umbra-veil.webp','assets/enemies/motion-abc/boss-ult-channel.webp']:row.slot==='passive'?['assets/combat-status/polished/icons/bishop-taint.svg']:row.slot==='skill'?['assets/combat-status/polished/icons/bishop-corrosion.svg']:[])]:[];
   const asset=(assetId,part,label,phase)=>({
    id:assetId,key:assetId,label:row.label+' · '+row.name+' · '+label,kind:part,group:'skill',skillSlot:row.slot,
    sourceKey:id+'/'+assetId,
    path:part==='skill-copy'?copyPath:part==='skill-icon'&&artUrl?artUrl.split('?')[0]:'skill-visual-overrides.js',
    relatedPaths:part==='skill-copy'?[]:[copyPath,'skill-visual.js',...(part==='skill-fx'?livePaths:[])],
    url:part==='skill-icon'&&artUrl?artUrl:node||part==='skill-copy'?'':uri(paint(id,assetId)),
    ...(phase?{phase}:{}),
    ...(part==='skill-copy'?{text:row.copy}:{}),
    ...(part!=='skill-copy'?{fileName:part==='skill-icon'&&artUrl?artUrl.split('?')[0].split('/').at(-1):id.replace(':','-')+'-'+assetId.replaceAll('.','-')+'.svg'}:{})
   });
   const overview={
    id:row.overviewId,key:row.overviewId,label:row.label+' · '+row.name+' · 整招',
    kind:'skill-overview',group:'skill',skillSlot:row.slot,sourceKey:id+'/'+row.overviewId,
    path:copyPath,relatedPaths:[...new Set(['engine.js',logicPath,'skill-visual-overrides.js','skill-visual.js',...livePaths])].filter(path=>path!==copyPath),
    componentAssetIds:[row.iconId,row.copyId,...row.frames.map(f=>f.id)],url:''
   };
   return [overview,asset(row.iconId,'skill-icon','图标'),asset(row.copyId,'skill-copy','说明文案'),
    ...row.frames.map(frame=>asset(frame.id,'skill-fx',frame.label,frame.phase))];
  });
  if(memo.size>=8)memo.delete(memo.keys().next().value);
  memo.set(id,out);return out;
 }
 return {slots,frames,forCharacter,assets,paint,characterIds:Object.keys(all)};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperSkillLibrary;
