'use strict';
(()=>{
const A=PaperCombatStatus,$=s=>document.querySelector(s),dir='assets/combat-status/';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const q=new URLSearchParams(location.search);
const iconFile=id=>dir+'polished/icons/'+id+'.webp'+(['vulnerable','taunt'].includes(id)?'?shape3':'');
const cueFile=id=>dir+'polished/cues/'+id+'.webp'+(id==='shield'?'?shape3':'');
const cueLayer=id=>'<img alt="" class="cue-bitmap" src="'+cueFile(id)+'">';
let selected=A.get(q.get('effect'))??A.get('vulnerable'), timer=null;
const button=a=>'<button type="button" data-effect="'+a.id+'" aria-pressed="false" aria-label="预览 '+a.label+'"><span class="tiles">'+
(a.status?'<img class="larger" alt="" src="'+iconFile(a.id)+'"><img class="tiny" alt="" src="'+iconFile(a.id)+'">':'<img class="larger gain-art" alt="" src="'+cueFile(a.id)+'">')+'</span><span class="pick-name">'+a.label+'</span></button>';
$('#icons').innerHTML=A.assets.filter(a=>a.status).map(button).join('');
$('#gains').innerHTML=A.assets.filter(a=>!a.status).map(button).join('');
function play(){
 const cue=$('#cue'),stage=$('#stage');clearTimeout(timer);stage.dataset.phase=cue.dataset.phase='idle';void cue.offsetWidth;
 if($('#freeze').checked){stage.dataset.phase=cue.dataset.phase='poster';return}
 stage.dataset.phase=cue.dataset.phase='playing';
 timer=setTimeout(()=>{stage.dataset.phase=cue.dataset.phase='idle'},reduce.matches?Math.max(360,selected.ms):selected.ms);
}
function select(a,poster=false){
 selected=a;clearTimeout(timer);
 const m=$('#model'),gain=!a.status, hero=gain||a.id==='haste';
 m.src=a.id==='heal'?'assets/heroes/cleric-idle.webp':hero?'assets/heroes/ember-idle.webp':'assets/enemies/crown-knight.webp';
 m.alt=a.id==='heal'?'神官纸偶':hero?'烬火祭司纸偶':'腐化重骑角色纸偶';
 $('#preview-name').textContent=a.label;
 document.querySelectorAll('[data-effect]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.effect===a.id)));
 const icon=$('#icon-source');icon.hidden=!a.status;if(a.status)icon.href=iconFile(a.id);
 $('#cue-source').href=cueFile(a.id);
 $('#hud-icons').replaceChildren();
 if(a.status){
  const b=document.createElement('img');b.alt=a.label;b.src=iconFile(a.id);$('#hud-icons').append(b);
 }
 const cue=$('#cue'),back=$('#cue-back'),stage=$('#stage');
 stage.dataset.anchor=a.anchor;stage.dataset.effect=a.id;
 stage.style.setProperty('--time',a.ms+'ms');
 for(const layer of [back,cue]){layer.dataset.anchor=a.anchor;layer.innerHTML=cueLayer(a.id)}
 const painted={vulnerable:'暖琥珀细裂光沿身体掠过，与头顶裂心图标分开。',heal:'暖金光粒绕身，少量细小治疗光十字随光雾升起。',rage:'琥珀光屑向上聚散，一次淡出，不显示放大折角。',shield:'角色胸前短暂凝成一面青蓝晶体盾，亮盾沿、清晰的尖底与半透盾面；消散后只保留护盾条。',curse:'暗紫墨雾向内合拢，边缘带冷色微光，不浮出眼睛图案。',haste:'淡金与青绿风带绕过腰身，带一小段定向拖尾。'};

 const anchor={BODY_CENTER:'胸腹挂点',HEAD_EFFECT:'头肩表现挂点',GROUND_FX:'脚底地面挂点'}[a.anchor];
 $('#readout').innerHTML='<strong>'+a.label+'</strong> · '+a.shape+'<p>'+(painted[a.id]??a.cue)+'</p><small>'+anchor+' · '+a.ms+' ms · 单次播放</small>';
 if(poster){stage.dataset.phase=cue.dataset.phase='poster';return}play();
}
document.querySelectorAll('.pick-grid').forEach(g=>g.addEventListener('click',e=>{
 const b=e.target.closest('[data-effect]');if(!b)return;
 select(A.get(b.dataset.effect));
 const u=new URL(location.href);u.searchParams.set('effect',selected.id);history.replaceState(null,'',u.href);
}));
$('#replay').onclick=play;$('#freeze').onchange=play;$('#contrast').onchange=e=>$('#stage').classList.toggle('light',e.target.checked);
select(selected,true);
})();
