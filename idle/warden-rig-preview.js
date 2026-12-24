'use strict';
(async()=>{
 const $=id=>document.getElementById(id), W=512,H=320,root=[256,300],DELAY=150;
 const d=globalThis.WardenRigPreview;
 if(!d?.clips?.basic){$('error').hidden=false;$('error').textContent='动作样片配置未加载。';return;}
 const clips=d.clips, assets=new Map();
 const initial=new URLSearchParams(location.search).get('mode');let kind=clips[initial]?initial:'basic',clip=null,time=0,span=0,lead=0,dir=1,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0,last=0,ready=false,revision=0,buttonList=[],shown=-99;
 const oldCanvas=$('oldCanvas'),newCanvas=$('newCanvas'),labels={basic:'普攻',walk:'移动',skill:'小技能',ult:'终结技'};
 const oldIdle={src:'assets/heroes/warden-motion.webp?e1',cell:2,cols:4},newIdle={src:d.idle||oldIdle.src,cell:d.idle?0:2,cols:d.idle?1:4};
 const preload=src=>{if(!assets.has(src)){const img=new Image();img.src=src;assets.set(src,img.decode().then(()=>img));}return assets.get(src);};
 const img=src=>loaded.get(src),loaded=new Map();
 function oldFrame(t){return makeFrame('old',t)}
 function newFrame(t){return makeFrame('new',t)}
 function makeFrame(side,t){
  if(kind!=='walk'&&(t<0||t>=clip.duration))return side==='old'?oldIdle:newIdle;
  const times=side==='old'?(clip.oldTimes||clip.times):clip.times;
  const end=times.at(-1);if(kind==='walk')t=((t%end)+end)%end;
  let i=Math.max(0,times.findLastIndex(v=>v<=t));i=Math.min(i,times.length-2);
  return {src:side==='old'?clip.old:clip.new,cols:times.length-1,cell:i};
 }
 function renderOne(canvas,frame,{guide=false,bones=false,facing=dir,side='old'}={}){
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(guide){ctx.strokeStyle='#94d9ca35';ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(root[0],14);ctx.lineTo(root[0],H);ctx.moveTo(30,root[1]);ctx.lineTo(W-30,root[1]);ctx.stroke();ctx.setLineDash([]);}
  ctx.save();ctx.translate(root[0],root[1]);ctx.scale(facing,1);ctx.translate(-root[0],-root[1]);
  const pic=img(frame.src);if(pic){
   const [s,dx,dy]=side==='old'?PaperMotionRig.registration(frame.src,frame.cell):[1,0,0];
   ctx.translate(root[0]+dx,root[1]+dy);ctx.scale(s,s);ctx.translate(-root[0],-root[1]);
   ctx.drawImage(pic,(frame.cell%frame.cols)*W,Math.floor(frame.cell/frame.cols)*H,W,H,0,0,W,H);
  }
  ctx.restore();
  if(guide){ctx.strokeStyle='#a3f5e5';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(248,300);ctx.lineTo(264,300);ctx.moveTo(256,292);ctx.lineTo(256,308);ctx.stroke();}
  if(bones&&side==='new'&&clip.joints&&frame.src===clip.new){
   const j=clip.joints[frame.cell];if(j){const pt=p=>[root[0]+facing*(p[0]-root[0]),p[1]];
   ctx.strokeStyle='#a9fff2';ctx.lineWidth=1.5;for(const [a,b] of (d.links||[])){if(!j[a]||!j[b])continue;const u=pt(j[a]),v=pt(j[b]);ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.stroke();}
   ctx.fillStyle='#ffd694';for(const p of Object.values(j)){if(!Array.isArray(p)||p.length!==2)continue;const q=pt(p);ctx.beginPath();ctx.arc(...q,2.8,0,Math.PI*2);ctx.fill();}}
  }
 }
 function render(){
  if(!ready)return;const t=time-lead,old=oldFrame(t),newF=newFrame(t);
  const isIdle=kind!=='walk'&&(t<0||t>=clip.duration);
  const status=isIdle?(t<0?'起手前 · 待机':'收势后 · 待机'):(clip.labels?.[newF.cell]||'动作 '+(newF.cell+1));
  renderOne(oldCanvas,old,{guide:$('guide').checked,side:'old'});renderOne(newCanvas,newF,{guide:$('guide').checked,bones:$('bones').checked,side:'new'});
  $('oldBadge').textContent=isIdle?'待机':(old.cell+1)+' / '+old.cols;
  $('newBadge').textContent=isIdle?'待机':(newF.cell+1)+' / '+newF.cols;
  $('reading').textContent=isIdle?(t<0?'待机':'结束'):(Math.max(0,t)/1000).toFixed(2)+' s';
  $('state').textContent=status;$('seek').value=Math.floor(time);
  const select=isIdle?(t<0?-2:-1):newF.cell;
  if(shown!==select){for(const b of buttonList)b.button.setAttribute('aria-pressed',String(b.cell===select));shown=select;}
 }
 function stop(){playing=false;cancelAnimationFrame(raf);last=0;$('play').textContent='▶ 播放';$('play').setAttribute('aria-label','播放');}
 function start(){if(!ready)return;playing=true;cancelAnimationFrame(raf);last=0;$('play').textContent='Ⅱ 暂停';$('play').setAttribute('aria-label','暂停');raf=requestAnimationFrame(tick);}
 function tick(now){if(!playing||!ready)return;if(last)time=(time+(now-last)*Number($('speed').value))%span;last=now;render();raf=requestAnimationFrame(tick);}
 function gotoT(t){stop();time=Math.max(0,Math.min(span,t));render();}
 function rebuildCards(){
  const stage=$('frames');stage.replaceChildren();buttonList=[];shown=-99;
  const marks=clip.times.slice(0,-1).map((t,i)=>({t:t+lead,cell:i,label:clip.labels?.[i]||'第'+(i+1)+'帧',stamp:(t/1000).toFixed(2)+'s'}));
  if(lead)marks.unshift({t:0,cell:-2,label:'起手前待机',stamp:'−0.15s'});
  if(kind!=='walk'&&lead)marks.push({t:clip.duration+lead,cell:-1,label:'收势后待机',stamp:(clip.duration/1000).toFixed(2)+'s'});
  stage.style.setProperty('--count',marks.length);
  for(const mark of marks){const b=document.createElement('button');b.className='frame';const label=document.createElement('strong');label.textContent=mark.label;const a=document.createElement('canvas'),c=document.createElement('canvas');for(const v of [a,c]){v.width=W;v.height=H;}
   renderOne(a,oldFrame(mark.t-lead),{side:'old'});renderOne(c,newFrame(mark.t-lead),{side:'new'});const code=document.createElement('small');code.textContent=mark.stamp;b.append(label,a,c,code);b.onclick=()=>gotoT(mark.t);stage.append(b);buttonList.push({...mark,button:b});}
 }
 function step(delta){const marks=buttonList.map(x=>x.t);if(kind!=='walk'&&!lead)marks.push(clip.duration);const at=(delta>0?marks.find(p=>p>time+.01):marks.findLast(p=>p<time-.01))??(delta>0?marks[0]:marks.at(-1));gotoT(at);}
 function configure(){lead=kind!=='walk'&&$('idle').checked?DELAY:0;span=clip.duration+2*lead;time=0;$('seek').max=span;$('idle').disabled=kind==='walk';$('duration').textContent='/ '+(clip.duration/1000).toFixed(2)+' s';$('details').textContent=clip.details||'固定画幅 · 相同攻速';$('bonesWrap').hidden=!clip.joints;rebuildCards();render();}
 async function select(k){const rev=++revision;const was=playing;stop();ready=false;kind=k;clip=clips[k];$('error').hidden=true;for(const b of $('modes').children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
   $('state').textContent='载入动作资源…';try{for(const src of [oldIdle.src,newIdle.src,clip.old,clip.new]){loaded.set(src,await preload(src));}
   if(rev!==revision)return;ready=true;configure();if(was)start();
   }catch(err){if(rev===revision){$('error').hidden=false;$('error').textContent='动作资源加载失败，请刷新。';console.error(err)}}}
 for(const k of Object.keys(clips)){const b=document.createElement('button');b.textContent=labels[k]||k;b.dataset.kind=k;b.onclick=()=>select(k);$('modes').append(b);}
 $('play').onclick=()=>playing?stop():start();$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('seek').oninput=()=>gotoT(Number($('seek').value));
 $('facing').onclick=()=>{dir*=-1;$('facing').textContent=dir>0?'朝右 →':'← 朝左';if(ready){rebuildCards();render();}};
 $('guide').onchange=$('bones').onchange=render;$('idle').onchange=()=>{const was=playing;stop();configure();if(was)start();};
 document.addEventListener('keydown',e=>{if(!ready||e.target.matches('input,select,button,a'))return;if(e.code==='Space'){e.preventDefault();playing?stop():start();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
 await select(kind);
})();
