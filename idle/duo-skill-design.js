'use strict';
(()=>{
 const $=id=>document.getElementById(id), D=DuoSkillDesign, roster={hunter:'星弦猎手',warden:'夜巡者'};
 const canvas=$('stage'),g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const origin=[220,327], targets=[[485,342],[634,343],[782,345]], rainTargets=[[470,323],[588,362],[728,339],[810,291],[520,393],[671,285],[752,391],[852,363]];
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const alive={t:0,playing:false,raf:0};
 const initial=new URL(location.href).searchParams.get('skill'), images=new Map();
 const assets='assets/', status=assets+'combat-status/polished/icons/';
 const urls={forest:assets+'vista-woods.webp',enemy:assets+'knight.webp',ally:assets+'heroes/paladin-idle.webp',caster:assets+'heroes/cleric-idle.webp'};
 let row=D.rows.find(s=>s.key===initial)??D.rows[0];
 const critCheck=()=>$('outcome').checked, cap=()=>$('rank').checked, mirror=()=>$('mirror').checked;
 function get(path){
  if(images.has(path))return images.get(path);
  const i=new Image();images.set(path,i);i.onload=()=>{if(!alive.playing)render(alive.t)};i.src=path;return i;
 }
 function usable(i){return i.complete&&i.naturalWidth>0}
 function fx(id,x,y,w,h=w,alpha=1,rotate=0){
  const i=get(D.file(id));if(!usable(i)||alpha<=0)return;
  g.save();g.globalAlpha=clamp(alpha);g.translate(x,y);g.rotate(rotate);const scale=Math.min(w/i.naturalWidth,h/i.naturalHeight);const dw=i.naturalWidth*scale,dh=i.naturalHeight*scale;g.drawImage(i,-dw/2,-dh/2,dw,dh);g.restore();
 }
 function text(s,x,y,c='#ffe9b9',px=17){
  g.save();g.translate(x,y);if(mirror())g.scale(-1,1);
  g.font='bold '+px+'px system-ui, sans-serif';g.textAlign='center';g.lineJoin='round';
  g.strokeStyle='#191720';g.lineWidth=4;g.strokeText(s,0,0);g.fillStyle=c;g.fillText(s,0,0);g.restore();
 }
 function ellipse(x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 function icon(id,x,y){const i=get(status+id+'.webp');if(usable(i))g.drawImage(i,x-12,y-12,24,24)}
 const pulse=(t,start,len=.32)=>t<start||t>start+len?0:Math.sin(Math.PI*(t-start)/len);
 function travel(from,to,u,peak){
  const t=clamp(u),dx=to[0]-from[0],dy=to[1]-from[1];
  return {x:from[0]+t*dx,y:from[1]+t*dy-4*peak*t*(1-t),heading:Math.atan2(dy-4*peak*(1-2*t),dx)};
 }
 function dude(path,x,y,h,flip=false,alpha=1,tilt=0,sheet=null,ghost=false){
  if(alpha<=0)return;
  const i=get(path);
  g.save();g.globalAlpha=clamp(alpha);g.translate(x,y);if(flip)g.scale(-1,1);g.rotate(tilt);
  if(ghost)g.filter='sepia(.4) hue-rotate(236deg) saturate(1.6)';
  if(usable(i)){
   if(sheet){
    const s=h/244;
    g.drawImage(i,sheet[0]*512,sheet[1]*320,512,320,-256*s,-300*s,512*s,320*s);
   }else{
    const w=h*i.naturalWidth/i.naturalHeight;
    g.drawImage(i,-w/2,-h,w,h);
   }
  }else{
   g.fillStyle='#41444a';g.strokeStyle='#bab0a4';g.lineWidth=2;
   g.beginPath();g.moveTo(-31,-3);g.lineTo(-20,-h*.73);g.lineTo(0,-h);g.lineTo(24,-h*.71);g.lineTo(35,-3);g.closePath();g.fill();g.stroke();
  }
  g.restore();
 }
 const heroPath=(id,file)=>assets+'heroes/'+id+'-'+file+'.webp';
 function actor(id,x,y,opts={}){
  const {file='idle',cell=null,flip=false,alpha=1,tilt=0,height=157,ghost=false}=opts;
  if(!ghost&&alpha>0)ellipse(x,y+2,49,12,'#0b1114aa');
  dude(heroPath(id,file),x,y,height,flip,alpha,tilt,cell,ghost);
 }
 function enemy(x,y,h=141,dead=false){
  if(dead){ellipse(x,y,40,12,'#0c1014aa');return}
  ellipse(x,y,37,10,'#0b1114bb');dude(urls.enemy,x,y,h,true);
 }
 function field(){
  const i=get(urls.forest);
  g.fillStyle='#354143';g.fillRect(0,0,W,H);
  if(usable(i)){const sc=Math.max(W/i.naturalWidth,H/i.naturalHeight);g.drawImage(i,(W-i.naturalWidth*sc)/2,(H-i.naturalHeight*sc)/2,i.naturalWidth*sc,i.naturalHeight*sc)}
  const dim=g.createLinearGradient(0,0,0,H);dim.addColorStop(0,'#151d24b8');dim.addColorStop(.59,'#19262875');dim.addColorStop(1,'#10181cda');g.fillStyle=dim;g.fillRect(0,0,W,H);
  ellipse(488,353,450,90,'#28352db0');
  g.strokeStyle='#d6b38344';g.lineWidth=2;g.beginPath();g.ellipse(488,353,450,90,0,0,Math.PI*2);g.stroke();
  if(mirror()){g.translate(W,0);g.scale(-1,1)}
 }
 function dotted(x,y,toX,toY,color='#e0d8a177'){
  g.save();g.strokeStyle=color;g.setLineDash([5,8]);g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(toX,toY);g.stroke();g.restore();
 }
 function arrows(t){
  const ult=row.slot==='ult',passive=row.slot==='passive';
  const launch=ult?.62:passive?.30:.53;
  const arch=ult?rainTargets:targets;
  arch.forEach((p,i)=>{
   if(ult)fx('rain-target',p[0],p[1]-10,52,38,pulse(t,.45+i*.045,1.03));
   if(!ult||i<arch.length-1&&i%2===0)enemy(p[0],p[1],ult?106:140);
  });
  const previewTime=t>=launch&&t< (ult?1.36:.89);
  const pose=t<launch?(t<.18?0:2):previewTime?3:4;
  actor('hunter',...origin,t<.07||t>(ult?1.8:1.25)?{}:{file:'duo-basic',cell:[pose,0],tilt:ult?(t<launch?-.20:previewTime?-.16:0):0});
  const start=[origin[0]+49,origin[1]-(ult?123:96)];
  if(ult&&t>.23&&t<.62)dotted(start[0],start[1],start[0]+82,start[1]-82);
  if(ult){
   arch.forEach((end,i)=>{
    const begin=launch+i*.057, duration=.72+i*.048, u=(t-begin)/duration, land=begin+duration;
    const q=travel(start,[end[0],end[1]-23],u,66+i*5);
    if(u>=0&&u<1){
     fx('rain-arrow',q.x,q.y,70,14,1,q.heading);
    }
    if(t>=land){
     const crit=cap()&&[1,5].includes(i);
     fx(crit?'critical-flash':'arrow-hit',end[0],end[1]-32,crit?56:41,crit?56:41,pulse(t,land,.27));
    }
   });
   if(t>=launch&&t<2.09)text('8 支箭 · 独立轨迹',W/2,58);
  }else if(passive){
   const q=travel(start,[targets[0][0],targets[0][1]-74],(t-launch)/.28,0);
   if(t>=launch&&t<.58)fx('rain-arrow',q.x,q.y,72,13,1,q.heading);
   fx(critCheck()?'critical-flash':'arrow-hit',targets[0][0],targets[0][1]-77,104,104,pulse(t,.58,.42));
   if(critCheck()&&t>.60&&t<.98)text('暴击',targets[0][0],targets[0][1]-145,'#ffe095');
   if(cap()){const p=[335,377];ellipse(...p,26,7,'#111a1f88');dude(urls.ally,...p,92);
    fx('critical-gift',p[0],p[1]-49,56,56,pulse(t,.06,.39));
    if(t>.13&&t<.63)text('暴击共享',p[0],p[1]-110,'#eac985',15);
   }
  }else{
   if(t>.19&&t<launch)dotted(start[0],start[1],930,start[1]);
   const speed=600,u=(t-launch)*speed;
   if(u>=0&&start[0]+u<991){
    const x=start[0]+u,y=start[1]+3;
    fx('arrow-wake',x-105,y,115,23,.72);fx('piercing-arrow',x,y,105,18);
   }
   targets.forEach((p,i)=>{
    const arrive=launch+(p[0]-start[0])/speed;
    fx('arrow-hit',p[0],p[1]-95,76,73,pulse(t,arrive,.31));
    fx('arrow-dust',p[0]+13,p[1]-84,80,70,pulse(t,arrive+.08,.42)*.47);
    if(cap()&&t>=arrive&&t<arrive+2)icon('stun',p[0]+2,p[1]-157);
    if(t>=arrive&&t<arrive+.18)text('贯穿',p[0],p[1]-175,'#e5edbc',14);
   });
  }
 }
 function paintApplication(t,start,recipient,[x,y],dy,w,h,head){
  const a=D.applications[row.key], outcome=$('application-outcome').value;
  const cue=D.applied(row.key,{event:'statusApplied',statusId:a.statusId,outcome,recipient});
  if(cue)fx(cue.cue,x,y-dy,w,h,pulse(t,start+cue.delayMs/1000,cue.durationMs/1000));
  // Refresh retains an existing icon; neither refresh nor a blocked application plays the skill cue.
  if(outcome==='refresh'||cue&&t>=start)icon(a.statusId,x,y-head);
 }
 function teamBuff(t,stealth){
  const allies=[[396,352],[575,352],[754,352]];
  const bonus=stealth?Math.round(HeroCombatBudget.duo.stealthRate(HeroCombatBudget.duo.stealthSeconds-t)*100):0;
  const veil=(p,i)=>{
   fx('stealth-fold',p[0],p[1]-62,135,140,pulse(t,.06+i*.045,.43));
   if(bonus>0){fx('stealth-icon',p[0]-19,p[1]-148,24);text('+'+bonus+'%',p[0]+17,p[1]-143,'#e0cdf4',12)}
  };
  actor(stealth?'warden':'hunter',...origin,{});
  if(stealth)veil(origin,0);
  else paintApplication(t,0,'caster',origin,77,141,152,177);
  allies.forEach((p,i)=>{
   const ranged=i===2;
   ellipse(...p,34,10,'#0b1114aa');
   dude(ranged?urls.caster:urls.ally,...p,128,false,stealth&&t<.42?.84:1);
   if(stealth)veil(p,i+1);
   else paintApplication(t,0,'ally-'+i,p,62,135,140,148);
  });
 }
 function dodge(t){
  enemy(654,346);const value=critCheck()?pulse(t,.42,.35):0;
  actor('warden',...origin,{tilt:value*-.08});
  if(value>0){
   actor('warden',origin[0]-22,origin[1],{ghost:true,alpha:value*.58,tilt:-.12});
   fx('dodge-echo',origin[0]-21,origin[1]-69,142,167,value*.68);
   text('闪避',origin[0],origin[1]-178,'#e2cffb');
  }else if(!critCheck())fx('arrow-hit',origin[0],origin[1]-73,50,50,pulse(t,.42,.25));
  if(t>.06&&t<.42)dotted(605,250,270,250,'#d2b4a070');
 }
 function teleport(t){
  const ult=row.slot==='ult',repeat=ult&&cap()&&critCheck(), launch=ult?.62:.53, confirm=launch+.13;
  const first=targets[1], second=targets[2], dest=[first[0]+76,first[1]+6], next=[second[0]+73,second[1]+6],again=1.76;
  const moved=t>=launch,redone=repeat&&t>=again;
  const wait=t< launch&&(t>.43&&ult||t>.35&&!ult);
  const respawn=repeat&&t>=again-.16&&t<again;
  const now=redone?next:moved?dest:origin;
  enemy(...first,142,repeat&&t>=confirm);enemy(...second,132);
  const currentAlpha=wait?clamp((launch-t)/.16):respawn?clamp((again-t)/.16):1;
  actor('warden',...now,{
    file:t<.08||t>(ult?2.25:1.25)?'idle':'duo-basic',cell:t<.08||t>(ult?2.25:1.25)?null:[t<launch?1:ult&&(t<.91||redone&&t<2.04)?3:4,0],
    flip:moved,alpha:currentAlpha,tilt:ult&&moved&&t<.85?-.09:0
  });
  fx('vanish-cut',origin[0],origin[1]-65,154,178,pulse(t,launch-.30,.31));
  fx('arrive-cut',dest[0],dest[1]-60,154,178,pulse(t,launch,.36));
  if(moved&&!redone)fx('shadow-residue',dest[0]+8,dest[1]-51,140,122,pulse(t,launch+.11,.49)*.35);
  if(ult){
   const impact=(p,l)=>{
    fx('execution-slash',p[0]+22,p[1]-82,153,135,pulse(t,l,.39),.12);
    fx('shadow-hit',p[0],p[1]-92,103,96,pulse(t,l+.06,.26)*.86);
   };
   impact(first,launch+.02);
   if(repeat){
    fx('execution-break',first[0],first[1]-78,78,91,pulse(t,confirm,.38));
    if(t>confirm&&t<confirm+.54)text('击杀确认 · 可追加一次',first[0],first[1]-158,'#e5cafa',15);
    fx('vanish-cut',dest[0],dest[1]-65,112,135,pulse(t,again-.23,.24));
    fx('arrive-cut',next[0],next[1]-62,104,122,pulse(t,again,.35));
    impact(second,again+.03);
   }
  }else{
   if(moved)paintApplication(t,launch,'caster',dest,76,149,158,177);
   else if($('application-outcome').value==='refresh')icon(D.applications[row.key].statusId,...[origin[0],origin[1]-177]);
   if(cap()&&t<.42)text('Lv.5 · 开场触发',origin[0],origin[1]-173,'#e5cafa',15);
  }
 }
 function render(time){
  g.save();field();
  if(row.slot==='leader')teamBuff(time,row.hero==='warden');
  else if(row.hero==='hunter')arrows(time);
  else if(row.slot==='passive')dodge(time);
  else teleport(time);
  g.restore();
  $('time').value=time;$('clock').textContent=time.toFixed(2)+' / '+row.length.toFixed(2)+' 秒';
 }
 const outcomeLabels={'hunter.passive':'本次暴击','warden.passive':'此次成功闪避','warden.ult':'首击确认击杀'};
 function stop(){
  alive.playing=false;cancelAnimationFrame(alive.raf);$('play').textContent='从头播放';
 }
 function go(t){stop();alive.t=clamp(t,0,row.length);render(alive.t)}
 function play(){
  if(alive.playing){stop();return}
  if(alive.t>=row.length-.001)alive.t=0;
  alive.playing=true;$('play').textContent='暂停';
  const t0=performance.now()-alive.t*1000;
  const tick=now=>{
   alive.t=clamp((now-t0)/1000,0,row.length);render(alive.t);
   if(alive.t<row.length)alive.raf=requestAnimationFrame(tick);else stop();
  };
  alive.raf=requestAnimationFrame(tick);
 }
 function button(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;
 }
 function applicationSheet(s){
  const a=D.applications[s.key], sheet=$('application-sheet');
  $('application-case').hidden=sheet.hidden=!a;
  $('application-outcome').value='applied';
  sheet.replaceChildren();
  if(!a)return;
  const values=[
   ['事件',a.trigger],['对象',a.target],['挂点','胸腹 · '+a.anchor],
   ['施加素材',D.assets[a.cue][0]],['播放',a.delayMs+' ms 后开始 · '+a.durationMs+' ms · 一次'],
   ['常驻图标','急速 · 与来源技能无关'],['不播放','免疫／未生效不播；刷新只保留已有图标']
  ];
  for(const [k,v] of values){
   const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;sheet.append(dt,dd);
  }
 }
 function choose(s){
  row=s;stop();const url=new URL(location.href);url.searchParams.set('skill',s.key);history.replaceState(null,'',url.href);
  for(const b of $('tabs').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.key===s.key));
  for(const [id,key] of [['name','title'],['notes','notes'],['cues','cues']])$(id).textContent=s[key]??'';
  // This is an art preview, but the accompanying rules must not drift from the current game.
  const current=typeof PaperHeroBudget==='undefined'?null:PaperHeroBudget.describe(s.hero,s.slot,0);
  const capstone=s.slot==='leader'||typeof PaperHeroBudget==='undefined'?null:PaperHeroBudget.describe(s.hero,s.slot,5);
  $('rule').textContent=current?'正式 Lv.0：'+current.mechanic:s.rule;
  $('levels').textContent=capstone?'正式 Lv.5：'+capstone.mechanic:'';
  $('sub').textContent=roster[s.hero]+' / '+s.type;
  $('time').max=s.length;applicationSheet(s);
  $('rank-label').hidden=s.slot==='leader'||s.key==='warden.passive';
  $('case-label').hidden=!outcomeLabels[s.key];$('case-name').textContent=outcomeLabels[s.key]??'';$('outcome').checked=true;
  $('return-skill').href='character-art.html?character='+encodeURIComponent('hero:'+s.hero)+'&asset=skill.'+s.slot+'.overview';
  $('phases').replaceChildren(...s.phases.map(([t,label])=>button(t.toFixed(2)+'s '+label,()=>go(t))));
  $('assets').replaceChildren(...s.art.map(key=>{
   const [name,phase,anchor]=D.assets[key],a=document.createElement('article'),i=document.createElement('img'),p=document.createElement('strong'),m=document.createElement('small'),link=document.createElement('a');
   i.src=D.file(key);i.alt=name;p.textContent=name;m.textContent=phase+' · '+anchor;link.href=i.src;link.download=key+'.webp';link.textContent='下载透明贴图';a.append(i,p,m,link);return a;
  }));
  const poster={'hunter.leader':.22,'hunter.passive':.73,'hunter.skill':.94,'hunter.ult':1.02,
   'warden.leader':.27,'warden.passive':.56,'warden.skill':.72,'warden.ult':.80};
  go(poster[s.key]);
 }
 for(const [id,label] of Object.entries(roster)){
  const section=document.createElement('section'),name=document.createElement('strong');name.textContent=label;section.append(name);
  for(const s of D.rows.filter(s=>s.hero===id)){const b=button(s.title,()=>choose(s));b.dataset.key=s.key;section.append(b)}
  $('tabs').append(section);
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('play').title='默认静态预览，点击后播放一次';
 $('play').onclick=()=>{if(!alive.playing&&alive.t>0)alive.t=0;play()};
 $('time').oninput=e=>go(+e.target.value);
 for(const id of ['rank','outcome','mirror','application-outcome'])$(id).onchange=()=>render(alive.t);
 Object.values(urls).forEach(get);
 for(const id of ['hunter','warden'])for(const file of ['idle','duo-basic'])get(heroPath(id,file));
 Object.keys(D.assets).map(D.file).forEach(get);
 get(status+'haste.webp');get(status+'stun.webp');get(D.file('stealth-icon'));
 choose(row);
})();
