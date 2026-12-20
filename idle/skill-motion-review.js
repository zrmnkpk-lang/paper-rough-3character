/* Interactive visual review only: uses live authored data, never starts a battle or reads saves. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),stage=$('preview'),canvas=$('ink'),ctx=canvas.getContext('2d'),
   caster=$('caster'),target=$('target'),who=$('who'),slots=$('slots'),seek=$('seek'),play=$('play'),
   beatButtons=[...document.querySelectorAll('[data-phase]')],sideButtons=[...document.querySelectorAll('[data-side]')],
   media=matchMedia('(prefers-reduced-motion: reduce)');
 if(typeof Paper==='undefined'||!ctx){$('mechanic').textContent='预览资源未能加载；请刷新或返回工作台。';return;}
 const heroes=Paper.heroes,enemies=Paper.enemies.cards,budget=Paper.heroBudget;
 const labels={leader:'队长',passive:'被动',skill:'小技能',ult:'大招',basic:'普攻'};
 const semantic={hit:'单体伤害',weak:'追击残血',mark:'易伤标记',weakness:'削弱',stun:'伤害与眩晕',area:'近邻范围',all:'全体伤害',allstun:'全体伤害与眩晕',shield:'护盾',heal:'治疗友军',selfheal:'自身治疗',anthem:'全队鼓舞'};
 const phaseSpec=[['windup','01 · 起势',0,.28,.52],['release','02 · 释放',.28,.61,.55],['impact','03 · 命中',.61,1,.43]];
 const phases=Object.fromEntries(phaseSpec.map(q=>[q[0],q]));
 const chapterLabels=['第一章 · 幽林','第二章 · 封城','第三章 · 废宫'];
 const enemyPassiveEvent={hit:'hit',mark:'mark',weakness:'weakness',stun:'stun',shield:'shield',heal:'heal',selfheal:'heal',anthem:'anthem'};
 const travelTypes=new Set(['arrow','fire','shot','wind','wave','potion','venom']);
 const selfEnemy=new Set(['shield','selfheal','anthem']),areaEnemy=new Set(['area','all','allstun']);
 const prescriptiveTargets={
  'paladin:passive':'self','paladin:skill':'self','paladin:ult':'ally','paladin:leader':'ally',
  'cleric:passive':'ally','cleric:skill':'ally','cleric:ult':'ally',
  'druid:passive':'ally','druid:skill':'ally','druid:leader':'ally',
  'bard:leader':'ally','bard:passive':'ally','bard:skill':'ally','bard:ult':'ally',
  'witchdoctor:skill':'ally','tinkerer:ult':'self','tinkerer:passive':'self','tinkerer:leader':'ally',
  'hunter:leader':'ally','warden:leader':'ally','ember:leader':'ally','gunslinger:leader':'ally','frostmage:leader':'ally',
  'swordsman:leader':'ally','swordsman:passive':'self','swordsman:skill':'self',
  'axeman:passive':'self','captain:leader':'ally','captain:passive':'self','captain:skill':'ally',
  'gunslinger:passive':'self','nightwatch:passive':'self','alchemist:leader':'ally'
 };
 const sample=(p)=>p[2]+(p[3]-p[2])*p[4],unit=(x,a,b)=>Math.min(b,Math.max(a,x)),motionDuration={leader:1.6,passive:1.35,skill:1.8,ult:2.25,basic:1.1};
 // Use authored hero art atlases, with passive and leader effects demonstrated from idle.
 const heroIdle=id=>'assets/heroes/'+id+'-idle.webp?e1',heroMotion=id=>'assets/heroes/'+id+'-motion.webp?e1';
 let side='hero',heroId='frostmage',enemyId=Object.keys(enemies)[0],slot='ult',current=null,playing=false,last=0,time=0,raf=0,box={w:0,h:0,ratio:1};
 function heroItem(id,slot){
  const {leader,moves,title}=heroes[id],index={passive:0,skill:1,ult:2}[slot];
  if(slot==='leader'){
   const [name,mechanic]=leader.split('｜');
   return {title,name,mechanic:mechanic||leader,tag:'仅担任队长时生效'};
  }
  return {title,name:moves[index][0],mechanic:budget.describe(id,index,0)?.mechanic||moves[index][1],tag:'实战机制 · 基础等级'};
 }
 function enemyItem(id,slot){
  const card=enemies[id];
  if(slot==='basic')return {title:card.name,name:'普攻',kind:'basic',tag:'普攻 · 动作对照',mechanic:'普攻本体造成 100% 攻击力的伤害。'+(card.skill.every?'另有独立的随击触发效果，可在「被动」查看。':'')};
  const move=slot==='passive'?card.skill:card[slot];
  return {title:card.name,name:move.title,kind:move.kind,tag:(semantic[move.kind]??'战斗效果')+(slot==='passive'?' · 随普攻触发':''),mechanic:move.detail};
 }
 const activeSlots=()=>side==='hero'?['leader','passive','skill','ult']:['basic',enemies[enemyId].skill.every?'passive':'skill','ult'];
 function displayOptions(){
  const list=side==='hero'?Object.values(heroes):Object.values(enemies);
  who.replaceChildren();
  if(side==='hero'){
   list.forEach(h=>who.append(new Option(h.title+' · '+h.name,h.id)));
   who.value=heroId;
  }else{
   for(const [i,name] of chapterLabels.entries()){
    const group=document.createElement('optgroup');group.label=name;
    list.filter(q=>q.ch===i).forEach(q=>group.append(new Option(q.name+(q.tier==='boss'?' · 首领':''),q.id)));
    who.append(group);
   }
   who.value=enemyId;
  }
  $('who-label').textContent=side==='hero'?'英雄':'敌人';
  $('count').textContent=side==='hero'?'18 位英雄 · 72 个技能位':'51 张敌人卡 · 按实际效果类型展示';
  for(const b of sideButtons)b.setAttribute('aria-pressed',String(b.dataset.side===side));
 }
 function renderChoice({moveFocus=false}={}){
  const options=activeSlots();if(!options.includes(slot))slot=options[options.length-1];
  current=side==='hero'?heroItem(heroId,slot):enemyItem(enemyId,slot);
  current.id=side==='hero'?heroId:enemyId;
  current.length=motionDuration[slot];
  current.role=side==='hero'?(prescriptiveTargets[heroId+':'+slot]||'opponent'):
   (selfEnemy.has(current.kind)?'self':current.kind==='heal'?'ally':'opponent');
  current.profile=side==='hero'?window.PaperCastMotion?.profile?.(heroId,slot):null;
  slots.replaceChildren(...options.map(s=>{
   const b=document.createElement('button');b.type='button';b.dataset.slot=s;
   b.textContent=labels[s];b.setAttribute('aria-pressed',String(s===slot));
   return b;
  }));
  $('skill-name').textContent=current.name;
  $('effect-kind').textContent=current.tag;
  $('mechanic').textContent=current.mechanic;
  $('art-note').textContent=current.profile?.detail||'';$('art-note').hidden=!current.profile?.detail;
  caster.querySelector('figcaption').textContent=current.title;
  const art=side==='hero'?heroIdle(heroId):Paper.enemies.sprite(enemies[enemyId]);
  const friend=current.role==='ally';
  caster.querySelector('.actor').style.setProperty('--idle','url("'+art+'")');
  const targetId=side==='hero'?(friend?(heroId==='cleric'?'paladin':'cleric'):'lantern-guard'):(friend?(enemyId==='knight'?'lantern-guard':'knight'):'paladin');
  const targetArt=heroes[targetId]?heroIdle(targetId):Paper.enemies.sprite(enemies[targetId]);
  target.querySelector('.actor').style.backgroundImage='url("'+targetArt+'")';
  target.querySelector('figcaption').textContent=current.role==='self'?'参照':friend?'友方目标':'敌方目标';
  target.style.opacity=current.role==='self'?'.54':'1';
  stage.dataset.side=side;
  stage.dataset.actor=current.id;
  stage.dataset.slot=slot;
  seek.max=String(current.length);seek.step='.01';
  setPlaying(false);go(sample(phases.impact)*current.length);
  if(moveFocus)slots.querySelector('[data-slot="'+slot+'"]')?.focus();
 }
 function view(p){return phaseSpec.find(f=>p>=f[2]&&p<f[3])||phases.impact;}
 function renderActor(phase){
  const actor=caster.querySelector('.actor'),active=side==='hero'&&['skill','ult'].includes(slot),
   frame=slot==='ult'?({windup:4,release:5,impact:6})[phase]:({windup:0,release:3,impact:6})[phase];
  const art='url("'+(active?heroMotion(heroId):(side==='hero'?heroIdle(heroId):Paper.enemies.sprite(enemies[enemyId])))+'")';
  if(actor.dataset.frame===art+frame)return;
  actor.dataset.frame=art+frame;
  actor.classList.toggle('idle',!active);actor.classList.toggle('sheet',active);
  actor.style.backgroundImage=art;
  actor.style.backgroundPosition=active?(frame%4)*100/3+'% '+(frame>=4?100:0)+'%':'center bottom';
 }
 function resize(){
  const {width:w,height:h}=stage.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.65);
  box={w,h,ratio};
  if(w&&h){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
  draw();
 }
 function draw(){
  if(!current)return;
  const q=unit(time/current.length,0,1),phase=view(q),local=unit((q-phase[2])/(phase[3]-phase[2]),.04,.95),still=media.matches;
  renderActor(phase[0]);
  $('clock').textContent=time.toFixed(2)+' / '+current.length.toFixed(2)+' 秒';
  seek.value=String(time);
  if(stage.dataset.phase!==phase[0]){
   stage.dataset.phase=phase[0];$('frame-name').textContent=phase[1];
   for(const b of beatButtons)b.setAttribute('aria-pressed',String(b.dataset.phase===phase[0]));
  }
  const {w,h,ratio}=box;if(!w||!h)return;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(ratio,0,0,ratio,0,0);
  const feet=[w*.26,h*.77],other=[w*.74,h*.75],to=current.role==='self'?feet:other,
   from=feet,body=Math.min(122,w*.21,h*.32),duration=current.length*(phase[3]-phase[2]),
   impact=phase[0]==='impact',windup=phase[0]==='windup',
   fx={id:current.id,slot,p:windup?from:to,from,to,body,age:local*duration,duration,key:23,
    still,low:w<440,phaseName:phase[0],phase:local,dir:1,w,h,rX:Math.min(w*.24,body*1.5),rY:Math.min(h*.17,body*.53)};
  ctx.save();
  if(side==='hero'&&current.profile&&window.PaperCastMotion?.paint){
   const moving=phase[0]==='release'&&current.role!=='self'&&['skill','ult'].includes(slot)&&travelTypes.has(current.profile.type);
   const active=impact?to:from;
   window.PaperCastMotion.paint(ctx,current.profile,{...fx,p:active,move:moving,
    from:moving?[from[0],from[1]-body*.53]:from,to:moving?[to[0],to[1]-body*.38]:to});
   stage.dataset.renderer='hero';
  }else if(side==='enemy'&&window.PaperEnemyMotion?.cue&&window.PaperLiveInk?.enemyMotion&&slot!=='basic'){
   const c=enemies[enemyId],action=slot==='passive'?'basic':slot;
   const phaseName=windup?'cast':impact?'impact':areaEnemy.has(current.kind)?'area':'flight';
   const cue=window.PaperEnemyMotion.cue(c,action,phaseName,enemyPassiveEvent[current.kind]);
   if(cue){
    if(phaseName==='flight'){fx.from=[feet[0],feet[1]-body*.62];fx.to=[to[0],to[1]-body*.50];}
    window.PaperLiveInk.enemyMotion(ctx,{...fx,cue});
   }else if(slot!=='passive')drawFallback(fx,current.kind);
   stage.dataset.renderer='enemy';
  }else{
   drawFallback(fx,current.kind||slot);
   stage.dataset.renderer='sample';
  }
  ctx.restore();
 }
 function drawFallback(f,kind){
  const phase=f.phase,area=areaEnemy.has(kind)||kind==='allstun',aid=selfEnemy.has(kind)||kind==='heal'||kind==='leader',
    alpha=.24+.66*Math.sin(phase*Math.PI),[x,y]=f.p,b=f.body;
  ctx.lineCap='round';ctx.lineWidth=Math.max(1,b*.02);ctx.strokeStyle=aid?'#f4d28f':'#d4caef';ctx.fillStyle='#feefd0';ctx.globalAlpha=alpha;
  if((f.phaseName==='release'&&!area&&!aid&&kind!=='passive')){
   const a=f.from,d=f.to,point=[a[0]+(d[0]-a[0])*phase,a[1]+(d[1]-a[1])*phase-b*.52];
   ctx.beginPath();ctx.moveTo(point[0]-b*.25,point[1]+3);ctx.quadraticCurveTo(point[0]-b*.10,point[1]-b*.12,...point);ctx.stroke();
  }else{
   const s=(area?1.08:.54)*b*(.70+phase*.34),yy=aid?y-b*.08:y-b*.10;
   const gradient=ctx.createRadialGradient(x,yy,0,x,yy,s*1.2);
   gradient.addColorStop(0,aid?'#edbd7780':'#bdb9f673');gradient.addColorStop(1,'#18102000');ctx.fillStyle=gradient;ctx.fillRect(x-s*1.2,yy-s*1.2,s*2.4,s*2.4);
   ctx.beginPath();ctx.ellipse(x,yy,s,s*(aid?.34:.43),0,0,Math.PI*2);ctx.stroke();
   if(f.phaseName==='impact'){
    ctx.beginPath();ctx.ellipse(x,yy,s*.77,s*.27,0,0,Math.PI*2);ctx.stroke();
    if(kind!=='basic')for(let i=0;i<5;i++){
     const a=i*Math.PI*.4,r=s*(.7+phase*.45),px=x+r*Math.cos(a),py=yy+r*.37*Math.sin(a);
     ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(a)*s*.19,py-s*.12);ctx.stroke();
    }
   }
  }
 }
 function go(t){time=unit(t,0,current.length);draw();}
 function setPlaying(next){
  playing=next;window.cancelAnimationFrame(raf);last=0;
  play.replaceChildren();
  const sign=document.createElement('span');sign.setAttribute('aria-hidden','true');sign.textContent=next?'Ⅱ':'▶';
  play.append(sign,next?' 暂停':' 播放');
  stage.dataset.playing=String(next);
  if(next)raf=requestAnimationFrame(frame);
 }
 function frame(now){
  if(!playing)return;
  const dt=last?Math.min(.12,(now-last)/1000):0;last=now;
  go(time+dt*Number($('speed').value));
  if(time>=current.length){setPlaying(false);return;}
  raf=requestAnimationFrame(frame);
 }
 const restart=()=>{go(0);setPlaying(true);};
 function toggle(){if(playing){setPlaying(false);return;}if(time>=current.length){restart();return;}setPlaying(true);}
 play.addEventListener('click',toggle);
 $('replay').addEventListener('click',restart);
 seek.addEventListener('input',()=>{setPlaying(false);go(Number(seek.value));});
 for(const b of beatButtons)b.addEventListener('click',()=>{setPlaying(false);go(sample(phases[b.dataset.phase])*current.length);});
 for(const b of sideButtons)b.addEventListener('click',()=>{
  if(b.dataset.side===side)return;
  side=b.dataset.side;slot='ult';displayOptions();renderChoice();
 });
 who.addEventListener('change',()=>{
  if(side==='hero')heroId=who.value;else enemyId=who.value;
  renderChoice();
 });
 slots.addEventListener('click',e=>{
  const b=e.target.closest('button[data-slot]');if(!b)return;
  slot=b.dataset.slot;renderChoice({moveFocus:true});
 });
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target.matches?.('input,select,button,a,textarea,[contenteditable]'))return;
  if(e.code==='Space'){e.preventDefault();toggle();}
  else if(e.key.toLowerCase()==='r'){e.preventDefault();restart();}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setPlaying(false);go(time+(e.key==='ArrowRight'?.10:-.10));}
 });
 media.addEventListener?.('change',()=>{setPlaying(false);draw();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
 if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
 else window.addEventListener('resize',resize);
 displayOptions();renderChoice();resize();
})();
