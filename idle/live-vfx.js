// One simulation-clock canvas per battle; skill effects are never HUD sprites.
(function(global){
 'use strict';
 const layers=global.PaperLiveInk=global.PaperLiveInk||{};
 const boards=new WeakMap(),T=Math.PI*2;
 function add(board,props){
  let s=boards.get(board);
  if(!s){
   const canvas=document.createElement('canvas');
   canvas.className='battle-ink';canvas.setAttribute('aria-hidden','true');board.append(canvas);
   const ctx=canvas.getContext('2d');if(!ctx){canvas.remove();return;}
   boards.set(board,s={canvas,ctx,list:[]});
  }
  if(props.replace)s.list=s.list.filter(f=>f.replace!==props.replace);
  if(s.list.length>=96)s.list.shift();
  s.list.push(props);
 }
 function draw(board,time,still,low){
  const s=boards.get(board);if(!s)return;
  s.list=s.list.filter(f=>time<f.end&&(!f.active||f.active()));
  if(!s.list.length){s.canvas.remove();boards.delete(board);return;}
  const rect=board.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,low?1:1.6);
  const w=rect.width,h=rect.height;
  const scene=s.list.some(f=>f.screen||f.overscan)?board.closest('.world')?.getBoundingClientRect():null;
  const padX=Math.max(Math.min(140,w*.18),scene?rect.left-scene.left:0,scene?scene.right-rect.right:0);
  const padY=Math.max(Math.min(136,h*.23),scene?rect.top-scene.top:0,scene?scene.bottom-rect.bottom:0);
  if(!w||!h)return;
  const cw=Math.ceil((w+padX*2)*ratio),ch=Math.ceil((h+padY*2)*ratio),{canvas,ctx}=s;
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;Object.assign(canvas.style,{left:-padX+'px',top:-padY+'px',width:w+padX*2+'px',height:h+padY*2+'px'});}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);
  ctx.setTransform(ratio,0,0,ratio,padX*ratio,padY*ratio);
  const px=a=>[a[0]*w*.01,a[1]*h*.01],names=new Set(),opticalCache=new Map();
  const optical=effect=>{
   const key=effect.actorKey!=null?'u'+effect.actorKey:effect.id;
   if(!key)return 0;
   if(!opticalCache.has(key)){
    const el=effect.actorKey!=null?board.querySelector('#u'+effect.actorKey):[...board.querySelectorAll('.unit[data-hero]')].find(q=>q.dataset.hero===effect.id);
    opticalCache.set(key,global.PaperFootAnchor?.height(el)||0);
   }return opticalCache.get(key);
  };
  for(const effect of s.list){
   const {cue,id,key,t,end}=effect,age=Math.max(0,time-t),duration=end-t,clip=Math.min(1,age/duration);
   const opticalBody=optical(effect),body=opticalBody||Math.min(148,Math.max(44,(effect.size??1)*Math.min(.235*h,.25*w)));
   const fx={cue,id,key,bonus:effect.bonus,rainPeak:effect.rainPeak,laneSide:effect.laneSide?px(effect.laneSide):null,sceneTop:scene?scene.top-rect.top:-padY,sceneHeight:scene?.height??h+padY*2,edge:effect.edge?px(effect.edge):null,stern:effect.stern?px(effect.stern):null,footprint:effect.footprint?.map(px),potion:effect.potion,potions:effect.potions,index:effect.index,batchSize:effect.batchSize,age,duration,opticalBody,worldLength:effect.worldLength,worldWidth:effect.worldWidth,phase:still&&cue!=='wind-line'&&cue!=='wind-vortex'?.59:effect.settle?Math.min(1,Math.min(clip,age/.9)*.8+clip*.2):clip,body,p:px(effect.anchor?.()||effect.p),from:px(effect.from||effect.p),to:px(effect.toAnchor?.()||effect.to||effect.p),rX:w*.114*(effect.radius??2.8),rY:h*.156/.87*(effect.radius??2.8),dir:effect.dir||1,still,low,w,h};
   if(effect.moving)fx.p=[mix(fx.from[0],fx.to[0],clip),mix(fx.from[1],fx.to[1],clip)];
   if(effect.screen&&scene){fx.p=[scene.left-rect.left+scene.width/2,scene.top-rect.top+scene.height/2];fx.rX=scene.width/2;fx.rY=scene.height/2;}
   ctx.save();
   if(layers.enemyUlt?.(ctx,fx)||layers.rangedRoles?.(ctx,fx)||layers.support?.(ctx,fx)||layers.swordsman?.(ctx,fx)||layers.bard?.(ctx,fx)||layers.witchdoctor?.(ctx,fx)||layers.axeman?.(ctx,fx)||layers.captain?.(ctx,fx)||layers.alchemy?.(ctx,fx)||layers.mech?.(ctx,fx)||layers.ice?.(ctx,fx)||layers.wind?.(ctx,fx)||layers.grove?.(ctx,fx)||layers.nightwatchMaterial?.(ctx,fx)||layers.guard?.(ctx,fx)||layers.duo?.(ctx,fx)||layers.combatSmear?.(ctx,fx)||ember(ctx,fx))names.add(cue);
   ctx.restore();
   ctx.save();
   if(global.PaperVfxV7?.draw(ctx,fx))names.add('v7:'+cue);
   else if(global.PaperMaterialVFX?.draw(ctx,fx))names.add('material:'+cue);
   ctx.restore();
  }
  canvas.dataset.inkCues=[...names].join(' ');
 }
 const mix=(a,b,t)=>a+(b-a)*t;
 function rand(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
 function ember(ctx,f){
  if(!['ember-burn','ember-orb','ember-orb-hit','ember-orb-cast'].includes(f.cue))return false;
  const p=f.cue==='ember-orb'&&f.still?Math.min(1,f.age/f.duration):f.phase,fade=Math.min(1,p*9)*(1-p*.91),b=f.body,fly=f.cue==='ember-orb';
  let [x,y]=f.p;
  if(fly){x=mix(f.from[0],f.to[0],p);y=mix(f.from[1],f.to[1],p)-Math.sin(p*Math.PI)*b*.13;}
  else y-=b*(f.cue==='ember-orb-cast'?.55:.29);
  const r=b*(fly?.20:f.cue==='ember-burn'?.21:.34),s=f.dir;
  ctx.translate(x,y);
  // Translucent smoke sits behind a white-hot core and sharp, emissive strands.
  for(let i=0;i<(f.low?7:13);i++){
   const k=rand(i+4),rise=(p*(.7+k)+rand(i+11))%1;
   const xx=(rand(i+30)-.5)*r*(1+rise*2)-(fly?s*rise*r*2.4:0);
   const yy=-(.3+rise*1.7)*r;
   const size=r*(.32+k*.51),g=ctx.createRadialGradient(xx,yy,0,xx,yy,size);
   g.addColorStop(0,'rgba(57,33,27,'+(.32*fade*(1-rise))+')');g.addColorStop(.45,'rgba(58,34,28,'+(.28*fade*(1-rise))+')');g.addColorStop(1,'rgba(52,31,25,0)');
   ctx.fillStyle=g;ctx.fillRect(xx-size,yy-size,size*2,size*2);
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(0,0,0,0,0,r*1.9);
  g.addColorStop(0,'rgba(255,236,155,'+(.95*fade)+')');g.addColorStop(.36,'rgba(255,129,40,'+(.58*fade)+')');g.addColorStop(1,'rgba(255,53,13,0)');
  ctx.fillStyle=g;ctx.fillRect(-r*2,-r*2,r*4,r*4);
  for(let i=0;i<(f.low?11:21);i++){
   const k=rand(i+1),a=T*rand(i+20),q=(p*(.6+k)+rand(i+48))%1;
   const vx=fly?-s*(.6+k*2):Math.cos(a)*(.4+k),vy=fly?Math.sin(a)*.8:-.35-k*1.6;
   ctx.lineCap='round';ctx.lineWidth=Math.max(.65,(1-q)*b*.024);
   const xx=vx*q*r*2,yy=vy*q*r*2;
   ctx.strokeStyle='rgba(255,'+(96+Math.round(k*149))+',66,'+(fade*(1-q)*.85)+')';
   ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx-vx*r*.12,yy-vy*r*.06,xx-vx*r*.3,yy-vy*r*.16);ctx.stroke();
  }
  if(fly){
   ctx.fillStyle='rgba(255,243,197,'+fade+')';ctx.beginPath();ctx.ellipse(0,0,r*.51,r*.30,0,0,T);ctx.fill();
  }
  ctx.restore();
  return true;
 }
 function endings(board,time){return boards.get(board)?.list.filter(f=>f.finish&&f.end>time).map(f=>f.end)||[];}
 global.PaperBattleInk={add,draw,endings};
})(window);
