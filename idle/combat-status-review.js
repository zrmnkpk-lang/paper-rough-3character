'use strict';
(()=>{
const A=PaperCombatStatus,$=s=>document.querySelector(s),dir='assets/combat-status/';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const q=new URL(window.__BOARD_URL__||location.href).searchParams;
const skillIcons=[
 {id:'bishop-taint',label:'玷污',status:true,shape:'断裂的银白药滴被紫墨玷污。主教存活时敌方治疗量降低35%，不影响护盾；死亡即解除。'},
 {id:'bishop-corrosion',label:'腐蚀',status:true,shape:'黯银短刃被紫色腐蚀裂纹侵蚀。每层降低10%造成伤害（最多降至0），永久叠加至本战结束，亦会增加受到暗月伤害的倍率。'},
 {id:'demon-stacks',label:'击弱叠层',status:true,shape:'银色短刃和暗红斜光。猎魔刺客每次普攻累计攻击力，最多10层；图标右上显示实时层数。'},
 {id:'polymorph',label:'变形',status:true,shape:'青蛙轮廓与紫色魔力星光。单位呈现随机动物，仍可移动，但不能获得怒气、普攻或释放技能。'},
 {id:'invulnerable',label:'无敌',status:true,shape:'透明护甲环抱亮点，持续期间免受伤害。'},
 {id:'wounded',label:'重伤',status:true,shape:'裂口与包扎带，表示治疗失效。'},
 {id:'overheat',label:'过热',status:true,shape:'炽热的炉芯，表示暂时降低开火频率。'},
 {id:'damage-reduction',label:'减伤',status:true,shape:'盾上双折线，表示受到伤害降低，不是额外护盾量。'},
 {id:'damage-up',label:'鼓舞',status:true,shape:'暖色斜刃，表示造成伤害增加；与提升攻击力区分。'},
 {id:'thorn-ward',label:'荆棘庇护',status:true,shape:'绿色荆棘围住护符，受到近战攻击时反伤。'},
 {id:'steady-heal',label:'持续治疗',status:true,shape:'嫩芽与药滴，表示按时回复，不是瞬时回血。'},
 {id:'sword-guard',label:'反击架势',status:true,shape:'交合剑锋，表示有机会格挡并立即反击。'},

 {id:'attack-up',label:'攻击提高',status:true,shape:'金色剑尖与上箭头。提升攻击力，和提高普攻频率的急速分别显示。'},
 {id:'chill',label:'寒意',status:true,shape:'青蓝冰晶。实战左下显示当前寒意值；累计 100 点触发冻结。'},
 {id:'ice-cooling',label:'极速冷却',status:true,shape:'冰晶沙漏，表示定时寒霜伤害，不代表目标已冻结。'},
 {id:'attack-slow',label:'攻击速度降低',status:true,shape:'青银剑与下箭头。降低普攻频率，不改变移速；施加提示随具体技能播放。'},
 {id:'rage-suppressed',label:'自然回怒降低',status:true,shape:'暗金火焰与下箭头。降低自然怒气回复，不影响攻击或受击回怒。'},
 {id:'shield-erosion',label:'蚀盾',status:true,shape:'正在溶蚀的盾。只降低之后获得的护盾量，不削掉原有护盾。'},
 {id:'rage-drain',label:'冷却药剂',status:true,shape:'冷色小瓶与向下箭头。每秒扣除当前怒气，而非降低自然回怒速度。'},
 {id:'rum',label:'朗姆酒',status:true,shape:'琥珀酒瓶。每次获得立即回怒，每层持续回血；叠满三层时立即回血并净化负面状态。'}
];
const iconList=[...A.assets.filter(a=>a.status),...skillIcons];
const iconFile=id=>dir+'polished/icons/'+id+(skillIcons.some(x=>x.id===id)?'.svg':'.webp')+(['vulnerable','taunt'].includes(id)?'?shape3':'');
const cueFile=id=>dir+'polished/cues/'+id+'.webp'+(id==='shield'?'?shape3':'');
const cueLayer=id=>'<img alt="" class="cue-bitmap" src="'+cueFile(id)+'">';
const defaults={icon:A.get('vulnerable'),effect:A.get('vulnerable')};
const requestedIcon=iconList.find(x=>x.id===q.get('icon'));
if(requestedIcon?.status)defaults.icon=requestedIcon;
if(A.get(q.get('effect')))defaults.effect=A.get(q.get('effect'));
let mode=q.has('effect')?'effect':'icon', selected=defaults[mode], timer=null;
const button=(a,type)=>'<button type="button" data-'+type+'="'+a.id+'" aria-pressed="false" aria-label="'+(type==='icon'?'查看图标 ':'预览短效 ')+a.label+'"><span class="tiles">'+
(type==='icon'?'<img class="larger" alt="" src="'+iconFile(a.id)+'"><img class="tiny" alt="" src="'+iconFile(a.id)+'">':'<img loading="lazy" class="larger gain-art" alt="" src="'+cueFile(a.id)+'">')+'</span><span class="pick-name">'+a.label+'</span></button>';
$('#asset-count').textContent=iconList.length+' 个精绘状态图标 · '+A.assets.length+' 个短效样张';
$('#icons').innerHTML=iconList.map(a=>button(a,'icon')).join('');
$('#applications').innerHTML=A.assets.filter(a=>a.status).map(a=>button(a,'effect')).join('');
$('#gains').innerHTML=A.assets.filter(a=>!a.status).map(a=>button(a,'effect')).join('');
function play(){
 if(mode!=='effect')return;
 const cue=$('#cue'),stage=$('#stage');clearTimeout(timer);stage.dataset.phase=cue.dataset.phase='idle';void cue.offsetWidth;
 if($('#freeze').checked){stage.dataset.phase=cue.dataset.phase='poster';return}
 stage.dataset.phase=cue.dataset.phase='playing';
 timer=setTimeout(()=>{stage.dataset.phase=cue.dataset.phase='idle'},reduce.matches?Math.max(360,selected.ms):selected.ms);
}
function select(a,poster=false){
 defaults[mode]=selected=a;clearTimeout(timer);
 const icons=mode==='icon', stage=$('#stage');
 $('#preview-name').textContent=a.label;
 $('#icons').hidden=!icons;
 $('#effect-index').hidden=icons;
 $('#icon-preview').hidden=!icons;
 stage.hidden=icons;
 $('.playbar').hidden=icons;
 $('.preview-head .eyebrow').textContent=icons?'01 / 图标预览':'01 / 角色短效预览';
 $('#browser-title').textContent=icons?'通用底图 · 非技能源备用':'短效素材样张';
 $('#library-note').textContent=icons?'以下仅为状态语义与备用底图；实战以施加状态的技能图标为准。点击只看图标，不播放角色特效。':'历史样张，仅用于查看画法；实际播放由技能指定。';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 document.querySelectorAll('button[data-icon],button[data-effect]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[mode]===a.id)));
 const icon=$('#icon-source');icon.hidden=!icons;
 const cueSource=$('#cue-source');cueSource.hidden=icons;
 if(icons){
  stage.dataset.phase=$('#cue').dataset.phase='idle';
  $('#cue').replaceChildren();$('#cue-back').replaceChildren();
  for(const id of ['large','medium','small'])$('#'+id+'-icon').src=iconFile(a.id);
  $('#large-icon').alt=a.label+'状态图标';
  icon.href=iconFile(a.id);
  $('#readout').textContent=a.shape;
  return;
 }
 const m=$('#model'),gain=!a.status, hero=gain||a.id==='haste';
 m.src=a.id==='heal'?'assets/heroes/cleric-idle.webp':hero?'assets/heroes/ember-idle.webp':'assets/enemies/crown-knight.webp';
 m.alt=a.id==='heal'?'神官纸偶':hero?'烬火祭司纸偶':'腐化重骑角色纸偶';
 cueSource.href=cueFile(a.id);
 const cue=$('#cue'),back=$('#cue-back');
 stage.dataset.anchor=a.anchor;stage.dataset.effect=a.id;
 stage.style.setProperty('--time',a.ms+'ms');
 for(const layer of [back,cue]){layer.dataset.anchor=a.anchor;layer.innerHTML=cueLayer(a.id)}
 const painted={vulnerable:'暖琥珀细裂光沿身体掠过。',heal:'暖金光粒绕身，少量细小治疗光十字随光雾升起。',rage:'琥珀光屑向上聚散，一次淡出，不显示放大折角。',shield:'角色胸前短暂凝成一面青蓝晶体盾，亮盾沿、清晰的尖底与半透盾面；消散后只保留护盾条。',curse:'暗紫墨雾向内合拢，边缘带冷色微光，不浮出眼睛图案。',haste:'淡金与青绿风带绕过腰身，带一小段定向拖尾。'};

 const anchor={BODY_CENTER:'胸腹挂点',HEAD_EFFECT:'头肩表现挂点',GROUND_FX:'脚底地面挂点'}[a.anchor];
 $('#readout').innerHTML='<strong>'+a.label+'</strong><p>'+(painted[a.id]??a.cue)+'</p><small>'+anchor+' · '+a.ms+' ms · 单次播放</small>';
 if(poster){stage.dataset.phase=cue.dataset.phase='poster';return}play();
}
function link(){
 const u=new URL(window.__BOARD_URL__||location.href);u.searchParams.delete('icon');u.searchParams.delete('effect');
 u.searchParams.set(mode,selected.id);if(window.__BOARD_REPLACE__)window.__BOARD_REPLACE__(u.href);else history.replaceState(null,'',u.href);
}
document.querySelector('.mode-bar').addEventListener('click',e=>{
 const b=e.target.closest('[data-mode]');if(!b||mode===b.dataset.mode)return;
 mode=b.dataset.mode;select(defaults[mode],true);link();
});
document.querySelectorAll('.pick-grid').forEach(g=>g.addEventListener('click',e=>{
 const b=e.target.closest('[data-'+mode+']');if(!b)return;
 select(mode==='icon'?iconList.find(x=>x.id===b.dataset.icon):A.get(b.dataset.effect));link();
}));
$('#replay').onclick=play;$('#freeze').onchange=play;$('#contrast').onchange=e=>$('#stage').classList.toggle('light',e.target.checked);
// These examples share the battle icon registry. Sampled seconds illustrate
// badge grammar only; the links run the real combat simulation.
const rail=document.createElement('section');rail.className='source-samples';
rail.innerHTML='<div><p class="eyebrow">战斗通用 / 实装显示规范</p><h2>看图认来源，看角标读状态</h2><p>左下：效果值　右下：剩余秒数　右上：层数。常驻不倒计时，不能叠层不标层数。超过 8 项时战斗栏显示前 7 项及 +N，点击查看全部实时效果。数字为排版示例。</p></div><div class="sample-badges"></div>';
$('.mode-bar').before(rail);
function renderSourceSamples(){
 const examples=[
  ['blossom','passive','花仙子 · 易伤','25%','5s',''],
  ['axeman','skill','巨斧手 · 易伤','30%','8s',''],
  ['boss','skill','暮月主教 · 腐蚀','30%','','3'],
  ['captain','skill','船长 · 朗姆酒','','8s','2']
 ];
 for(const [id,slot,title,value,seconds,stacks] of examples){
  const card=document.createElement(id==='boss'?'div':'a');card.className='sample-card';
  if(id!=='boss'){card.href='index.html?balance=official&skillPreview='+id+'.'+slot;card.target='_blank';card.rel='noopener';card.title='在实战测试台查看 '+title;}
  const badge=document.createElement('span');badge.className='sample-emblem';
  const img=document.createElement('img');img.alt=title;img.src=PaperRoleArt.url(id,slot);badge.append(img);
  for(const [type,content] of [['value',value],['seconds',seconds],['stacks',stacks]])if(content){const v=document.createElement('b');v.className='sample-'+type;v.textContent=content;badge.append(v)}
  const caption=document.createElement('small');caption.textContent=title;card.append(badge,caption);rail.querySelector('.sample-badges').append(card);
 }
}
if(typeof PaperRoleArt!=='undefined')renderSourceSamples();else{const script=document.createElement('script');script.src='skill-role-art.js?v=jan02-skillstate1';script.onload=renderSourceSamples;document.head.append(script)}
select(selected,true);
})();
