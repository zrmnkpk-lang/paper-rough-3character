'use strict';
/* An encounter on the book, not a reward card shelf. The app owns recruitment and saves. */
const PaperCampRecruit=(()=>{
 const states=new WeakMap();
 const layouts={
  wide:{
   pick:[[26,57],[36.5,63],[47,70]],
   home:[[65,66],[81,64],[85,75],[66,81],[78,82]],
   homeLeft:[[34.5,74.5,1.05],[19.5,74.5,1.02],[25.5,58.8,.90],[41.8,62.2,.89],[11.8,61.5,.86]]
  },
  narrow:{
   pick:[[23,49],[35,59],[46,69]],
   home:[[63,58],[80,57],[85,70],[63,79],[79,83]],
   homeLeft:[[42.5,53.5,1],[31.5,53.5,.96],[37.5,43.5,.86],[46.5,45.5,.84],[28.5,44,.82]]
  }
 };
 const layout=()=>matchMedia('(max-width:620px) and (orientation:portrait)').matches?layouts.narrow:layouts.wide;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const flameTexture=new Image();flameTexture.src='assets/skill-production/ember-plume-cels.webp?v=1';
 const walkImages=new Map();
 function preload(id){
  const src=PaperDuo.frame(id,'walk',0)?.src;if(!src||walkImages.has(src))return;
  const i=new Image();i.src=src;walkImages.set(src,i);
 }
 function paw(node,id,t){
  const frame=PaperDuo.frame(id,'walk',t),f=node.querySelector('.camp-walk');
  const img=frame&&walkImages.get(frame.src);if(!img||img.naturalWidth!==512*frame.cols||img.naturalHeight!==320)return;
  if(f.dataset.cell!==String(frame.cell)){
   f.style.backgroundImage='url("'+frame.src+'")';
   f.style.backgroundSize=(frame.cols*100)+'% 100%';
   f.style.backgroundPosition=(frame.cell*100/(frame.cols-1))+'% 0';
   f.dataset.cell=frame.cell;PaperMotionRig.apply(f,frame.src,frame.cell);
  }
  node.dataset.walking='yes';
 }
 const geom=(x,y,s=1)=>'--camp-x:'+x+'%;--camp-y:'+y+'%;--camp-scale:'+s+';--camp-depth:'+Math.round(y);
 const factor=id=>id==='blossom'?.74:({paladin:1.07,nightwatch:1.06,axeman:1.08,alchemist:.90,tinkerer:.92})[id]||1;
 const tr=(k,p)=>typeof PaperI18n!=='undefined'?PaperI18n.t(k,p):k;
 const locHero=(id,h)=>typeof PaperI18n!=='undefined'?PaperI18n.hero(id,h):h;
 function figure(id,rawH,slot,{candidate=false,lead=false,index=0}={}){
  const h=locHero(id,rawH);
  const [x,y,depthScale=1]=slot,n=esc(h.title),role=esc(h.role),name=esc(h.name),key=esc(id);
  const s=+(factor(id)*depthScale).toFixed(3);
  const art='<span class="camp-tab" aria-hidden="true"></span><span class="camp-body" aria-hidden="true"><span class="camp-shadow"></span><img draggable="false" decoding="async" alt="" src="assets/heroes/'+key+'-idle.webp?e1"><span class="camp-walk"></span></span>';
  const label='<span class="camp-tag"><strong>'+(lead?'✦ ':'')+n+'</strong>'+(candidate?'<small>'+role+'</small>':'')+'</span>';
  if(candidate)return '<button type="button" class="camp-person camp-candidate" data-cmd="join:'+key+'" data-camp-hero="'+key+'" style="'+geom(x,y,s)+'" aria-label="'+esc(tr('campInviteAria',{title:h.title,name:h.name,role:h.role}))+'">'+art+label+'</button>';
  return '<div class="camp-person camp-ally'+(lead?' is-lead':'')+(index<2?' is-front':' is-back')+'" data-camp-member="'+key+'" style="'+geom(x,y,s)+';--hero-idx:'+index+';--pdepth:'+(index<2?1.25:.72)+'" aria-label="'+n+'">'+art+label+'</div>';
 }
 const rocks='<svg class="camp-logs" viewBox="0 0 126 67" aria-hidden="true"><defs><linearGradient id="campwood" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#a86437"/><stop offset=".48" stop-color="#723b28"/><stop offset="1" stop-color="#2c1b19"/></linearGradient><radialGradient id="campcoal"><stop stop-color="#f7ad55"/><stop offset=".38" stop-color="#933923"/><stop offset="1" stop-color="#3e2524"/></radialGradient></defs><ellipse cx="63" cy="48" rx="57" ry="14" fill="#171419" opacity=".59"/><path d="M14 48 24 41 35 43 36 50 26 56 11 53zM91 48 98 41 115 44 119 51 108 55 93 53zM36 54 48 48 59 51 64 57 53 61 39 60zM69 53 82 49 92 55 89 60 73 63 67 59z" fill="#64584d" stroke="#a38365" stroke-width="1.6"/><ellipse cx="62" cy="48" rx="32" ry="9" fill="url(#campcoal)"/><g fill="url(#campwood)" stroke="#3b2520" stroke-width="2.2"><path d="M32 49 81 27 95 33 91 42 46 57z"/><path d="M34 34 45 26 96 51 85 58 34 41z"/></g><g fill="none" stroke="#dc8d4c" opacity=".72" stroke-width="1.3"><path d="m40 36 39 19m3-23L46 49m40-15L65 43m-24-7 12 5"/><ellipse cx="86" cy="53" rx="6" ry="3.2"/><ellipse cx="43" cy="52" rx="4.7" ry="2.8"/></g></svg>';
 function fire(node,t){
  const c=node.getContext('2d');if(!c)return;
  c.clearRect(0,0,node.width,node.height);
  if(flameTexture.naturalWidth===512){
   const parts=[[64,108,66,94,-.22,0],[80,105,56,79,.30,2],[85,112,46,59,.42,1],[58,109,46,64,-.48,3]];
   for(const [x,y,w,h,lean,variant] of parts){
    c.save();c.translate(x,y);c.rotate(lean+.06*Math.sin(t*5+variant));c.globalAlpha=1-.08*variant;
    c.drawImage(flameTexture,((Math.floor(t*9)+variant*2)%8)*64,variant*92,64,92,-w*.5,-h,w,h);c.restore();
   }
  }else{
   const g=c.createRadialGradient(72,91,0,72,90,21);g.addColorStop(0,'#ffd995');g.addColorStop(1,'#ff771400');c.fillStyle=g;c.fillRect(42,59,60,65);
  }
  for(let i=0;i<18;i++){
   const p=(t*(.46+i*.012)+i*.19)%1,x=70+Math.sin(i*21+p*3)*(6+p*29),y=103-p*(38+i*2.1);
   c.globalAlpha=(1-p)*.8;c.fillStyle=i%4?'#fa973a':'#ffe1a7';c.fillRect(x,y,1+(i%3)*.5,1+(i%2)*.5);
  }c.globalAlpha=1;
 }
 function show(root,{header,party,offer,hero,late,lead,event,recruit=true,squadSide='right',sceneBackground=null,sceneForeground=null}){
  const names=offer.filter(id=>hero[id]);const lay=layout(),pickSlots=lay.pick,home=squadSide==='left'?lay.homeLeft:lay.home;
  const candidates=names.map((id,i)=>figure(id,hero[id],pickSlots[i]||pickSlots[2],{candidate:true})).join('');
  const members=party.map((p,i)=>figure(p.id,hero[p.id],home[i]||home[home.length-1],{lead:p.id===lead,index:i})).join('');
  const theme=event?.theme||'default',props=sceneForeground||event?.foreground||['assets/popup-pine-left.webp','assets/popup-pine-right.webp'];
  const bg=sceneBackground||event?.background;
  // All coordinates are roots on the printed meadow, not a sky-layer baseline.
  // Grass begins at 53–56% in the picture; the central cobbled path is kept clear.
  const grove=[
   [18,56,34,0],[25,55,32,1],[38,55,31,1],[46,56,34,0],
   [56,55,36,1],[65,56,34,0],[76,55,32,1],[85,56,37,0],
   [15,65,48,0],[42,62,44,1],[53,62,45,0],[72,63,44,0],
   [86,65,46,1],[89,65,49,0]
  ];
  const tree=(x,y,h,i)=>'<span class="camp-rooted-tree" style="--tree-x:'+x+'%;--tree-y:'+y+'%;--tree-h:'+h+'%"><img alt="" draggable="false" src="'+esc(props[i])+'"></span>';
  const canopy=theme==='forest'?'<div class="camp-canopy" aria-hidden="true">'+grove.map(v=>tree(...v)).join('')+'</div>':'';
  root.innerHTML='<section class="camp-recruit'+(recruit?'':' camp-event')+(squadSide==='left'?' squad-left':'')+'" data-event-id="'+esc(event?.id||'')+'">'+header+'<div class="camp-book" data-camp-theme="'+esc(theme)+'" aria-label="'+esc(tr('campBookAria'))+'">'+
   '<img class="camp-shell" draggable="false" alt="" src="assets/book-open-shell.webp"><div class="camp-leaf" aria-hidden="true"></div>'+canopy+
   '<span class="camp-spotlight" aria-hidden="true"></span><img class="camp-pine camp-pine-left" alt="" src="'+esc(props[0])+'"><img class="camp-pine camp-pine-right" alt="" src="'+esc(props[1])+'">'+
   '<div class="camp-fire" aria-hidden="true">'+rocks+'<canvas width="148" height="122"></canvas></div>'+
   '<div class="camp-callout"><p id="camp-invitation" role="status" aria-atomic="true">'+esc(tr(recruit?'campInvitation':'eventPlaceholder'))+'</p>'+
   (recruit&&late?'<small class="camp-level-note">'+esc(tr('campLateNote'))+'</small>':'')+
   (!recruit?'<button type="button" class="gold camp-event-continue" data-cmd="event-continue:'+esc(event?.id)+'">'+esc(tr('eventContinue'))+'</button>':'')+
   '</div><span class="camp-crew-label">'+esc(tr('campCrewLabel'))+'</span>'+
   '<div class="camp-members" role="group" aria-label="'+esc(tr('campMembersAria'))+'">'+members+'</div>'+
   '<div class="camp-candidates" role="group" aria-label="'+esc(tr('campCandidatesAria'))+'" aria-describedby="camp-invitation">'+candidates+'</div>'+
   '</div></section>';
  const scene=root.querySelector('.camp-recruit'), book=scene.querySelector('.camp-book'), fireCanvas=scene.querySelector('canvas');
  if(bg)book.style.setProperty('--event-background','url("'+bg+'")');
  const walk=[...scene.querySelectorAll('.camp-candidate')].map((node,i)=>({node,id:node.dataset.campHero,i,done:false}));
  walk.forEach(o=>preload(o.id));
  const state={scene,book,hero,home,walk,start:performance.now(),joining:false,reduced:reduced()};
  states.set(root,state);
  let lastFlame=-Infinity;
  const step=now=>{
   if(!scene.isConnected)return;
   const t=(now-state.start)/1000;
   if(now-lastFlame>=48){lastFlame=now;fire(fireCanvas,state.reduced?1:t);}
   if(!state.reduced&&!state.joining)for(const o of walk){
    if(o.done)continue;
    const local=t-o.i*.145;
    if(local<0)continue;
    const d=Math.min(1,local/.94),ease=d*d*(3-2*d);
    o.node.style.setProperty('--camp-in-x',(1-ease)*(-11-o.i*2)+'cqw');
    o.node.style.setProperty('--camp-in-y',(1-ease)*(-10-o.i*2)+'cqh');
    o.node.style.setProperty('--camp-approach',.56+.44*ease);
    o.node.style.setProperty('--camp-arrived',d>=.86?1:0);
    if(d<1)paw(o.node,o.id,local);
    else{o.done=true;delete o.node.dataset.walking;o.node.dataset.arrival='complete';}
   }
   if(!state.reduced)requestAnimationFrame(step);
  };
  for(const o of walk){
   if(state.reduced){o.done=true;o.node.dataset.arrival='complete';}
   else{o.node.style.setProperty('--camp-in-x',(-11-o.i*2)+'cqw');o.node.style.setProperty('--camp-in-y',(-10-o.i*2)+'cqh');o.node.style.setProperty('--camp-arrived',0);o.node.style.setProperty('--camp-approach',.56);}
  }
  if(state.reduced){fire(fireCanvas,1);if(!flameTexture.complete)flameTexture.addEventListener('load',()=>{if(scene.isConnected)fire(fireCanvas,1);},{once:true});}
  else requestAnimationFrame(step);
 }
 function join(root,id,commit,then){
  const st=states.get(root);
  if(!st||!st.scene.isConnected)return false;
  if(st.joining)return true;
  const selected=st.walk.find(o=>o.id===id)?.node;
  const landing=st.home[st.scene.querySelectorAll('.camp-ally').length];
  if(!selected||!landing||!commit())return true;
  st.joining=true;
  st.scene.dataset.joining='yes';selected.dataset.chosen='yes';
  const settings=st.scene.querySelector('.settings-btn');if(settings)settings.disabled=true;
  for(const o of st.walk){o.node.disabled=true;if(o.node!==selected)delete o.node.dataset.walking;}
  const label=st.scene.querySelector('#camp-invitation');
  label.textContent=tr('campJoined',{title:locHero(id,st.hero[id]).title});
  const br=st.book.getBoundingClientRect(),r=selected.getBoundingClientRect();
  const x=(r.left+r.width*.5-br.left)/br.width*100,y=(r.bottom-br.top)/br.height*100;
  // Move the same selected figurine from its current feet to the group's open space.
  selected.style.setProperty('--camp-in-x','0px');selected.style.setProperty('--camp-in-y','0px');
  selected.style.setProperty('--camp-approach','1');selected.style.setProperty('--camp-arrived','1');
  const apply=(a,b)=>{selected.style.setProperty('--camp-x',a+'%');selected.style.setProperty('--camp-y',b+'%');selected.style.setProperty('--camp-depth',Math.round(b)+4);};
  const finish=()=>{if(st.scene.isConnected)then();};
  if(st.reduced){apply(...landing);delete selected.dataset.walking;selected.dataset.arrival='joined';setTimeout(finish,220);return true;}
  let start=null;
  const step=now=>{
   if(!st.scene.isConnected)return;
   start??=now;const t=(now-start)/1000,d=Math.min(1,t/.99),ease=d*d*(3-2*d);
   apply(x+(landing[0]-x)*ease,y+(landing[1]-y)*ease+Math.sin(d*Math.PI)*3.6);
   if(d<1){paw(selected,id,t);requestAnimationFrame(step);return;}
   delete selected.dataset.walking;selected.dataset.arrival='joined';setTimeout(finish,260);
  };
  apply(x,y);requestAnimationFrame(step);return true;
 }
 return Object.freeze({show,join});
})();
