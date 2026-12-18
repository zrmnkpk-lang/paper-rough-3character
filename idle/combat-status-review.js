'use strict';
(()=>{
const A=PaperCombatStatus,$=s=>document.querySelector(s),dir='assets/combat-status/';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const q=new URLSearchParams(location.search);
let selected=A.get(q.get('effect'))??A.get('vulnerable'), timer=null;
const button=a=>'<button type="button" data-effect="'+a.id+'" aria-pressed="false" aria-label="预览 '+a.label+'"><span class="tiles">'+
(a.status?'<img class="larger" alt="" src="'+dir+'icons/'+a.id+'.svg"><img class="tiny" alt="" src="'+dir+'icons/'+a.id+'.svg">':A.icon(a.id,false))+'</span><span class="pick-name">'+a.label+'</span></button>';
$('#icons').innerHTML=A.assets.filter(a=>a.status).map(button).join('');
$('#gains').innerHTML=A.assets.filter(a=>!a.status).map(button).join('');
function play(){
 const cue=$('#cue');clearTimeout(timer);cue.dataset.phase='idle';void cue.offsetWidth;
 if($('#freeze').checked){cue.dataset.phase='poster';return}
 cue.dataset.phase='playing';
 timer=setTimeout(()=>{cue.dataset.phase='idle'},reduce.matches?Math.max(360,selected.ms):selected.ms);
}
function select(a,poster=false){
 selected=a;clearTimeout(timer);
 const m=$('#model'),gain=!a.status, hero=gain||a.id==='haste';
 m.src=hero?'assets/heroes/ember-idle.webp':'assets/enemies/crown-knight.webp';
 m.alt=hero?'烬火祭司纸偶':'腐化重骑角色纸偶';
 $('#preview-name').textContent=a.label;
 document.querySelectorAll('[data-effect]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.effect===a.id)));
 const icon=$('#icon-source');icon.hidden=!a.status;if(a.status)icon.href=dir+'icons/'+a.id+'.svg';
 $('#cue-source').href=dir+'cues/'+a.id+'.svg';
 $('#hud-icons').replaceChildren();
 if(a.status){
  const b=document.createElement('img');b.alt=a.label;b.src=dir+'icons/'+a.id+'.svg';$('#hud-icons').append(b);
 }
 const cue=$('#cue');cue.dataset.anchor=a.anchor;cue.style.setProperty('--time',a.ms+'ms');cue.innerHTML=A.cue(a.id);
 const anchor={BODY_CENTER:'胸腹挂点',HEAD_EFFECT:'头肩表现挂点',GROUND_FX:'脚底地面挂点'}[a.anchor];
 $('#readout').innerHTML='<strong>'+a.label+'</strong> · '+a.shape+'<p>'+a.cue+'</p><small>'+anchor+' · '+a.ms+' ms · 单次播放</small>';
 if(poster){cue.dataset.phase='poster';return}play();
}
document.querySelectorAll('.pick-grid').forEach(g=>g.addEventListener('click',e=>{
 const b=e.target.closest('[data-effect]');if(!b)return;
 select(A.get(b.dataset.effect));
 const u=new URL(location.href);u.searchParams.set('effect',selected.id);history.replaceState(null,'',u.href);
}));
$('#replay').onclick=play;$('#freeze').onchange=play;$('#contrast').onchange=e=>$('#stage').classList.toggle('light',e.target.checked);
select(selected,true);
})();
