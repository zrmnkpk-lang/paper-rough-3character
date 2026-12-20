/* Enemy spells are painted on the simulation-clock layer. These cues don't
   affect damage, targeting, immunity, timing or the existing projectile sprites. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{};
 const T=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,p)=>a+(b-a)*p;
 const rgba=(color,a)=>'rgba('+color+','+clamp(a)+')';
 const palettes={
  steel:['48,47,53','178,168,163','247,228,191'],
  rot:['39,47,39','144,153,91','248,229,155'],
  hide:['69,32,36','197,110,93','255,199,150'],
  ash:['40,42,71','150,143,205','241,221,255'],
  fungus:['63,44,35','197,144,93','255,220,166'],
  occult:['53,37,65','181,133,184','255,218,223'],
  bronze:['68,44,28','205,142,75','255,224,154'],
  moon:['38,41,72','140,173,239','242,250,255'],
  regent:['58,31,67','223,117,184','255,224,207']
 };
 const veilByArt={knight:'steel',archer:'rot',hound:'hide',wraith:'ash',lancer:'steel',seer:'occult',moth:'fungus'};
 const runesByArt={knight:4,archer:3,hound:3,wraith:5,lancer:4,seer:6,moth:8};
 const bossById={bastion:'bronze',boss:'moon',regent:'regent'};
 const styleByKind={
  hit:'cut',weak:'seek',mark:'thorn',weakness:'thorn',stun:'snap',
  area:'wave',all:'wave',allstun:'snap',shield:'ward',
  heal:'mend',selfheal:'mend',anthem:'chant'
 };
 const spec=/^enemy-motion-(cast|flight|area|impact)-([a-z]+)$/;
 const attackKinds=new Set(['hit','weak','mark','weakness','stun']);
 const areaKinds=new Set(['area','all','allstun']);
 const passiveEvents={hit:'hit',mark:'mark',weakness:'weakness',stun:'stun',shield:'shield',heal:'heal',selfheal:'heal',anthem:'anthem'};
 function cue(card,action,phase,event){
  const m=action==='basic'?card?.skill:card?.[action];
  if(!m||!styleByKind[m.kind]||!['basic','skill','ult'].includes(action))return null;
  if(action==='basic'&&(!m.every||phase!=='impact'||passiveEvents[m.kind]!==event))return null;
  if(action!=='basic'&&phase==='impact'&&event){
   // Damage plus a status is one visual delivery. Prefer the hit clock to
   // keep travelling effects from showing the status impact before arrival.
   const expected=areaKinds.has(m.kind)||attackKinds.has(m.kind)&&m.value>0?'hit':passiveEvents[m.kind];
   if(event!==expected&&!(expected==='heal'&&event==='vitals'))return null;
  }
  if(phase==='flight'&&(!attackKinds.has(m.kind)||m.value<=0))return null;
  if(phase==='area'&&!areaKinds.has(m.kind))return null;
  if(!['cast','flight','area','impact'].includes(phase))return null;
  return 'enemy-motion-'+phase+'-'+m.kind;
 }
 function hash(id){
  let h=23;for(const ch of String(id??''))h=Math.imul(h,31)+ch.charCodeAt(0)|0;
  return h>>>0;
 }
 function rand(i){const f=Math.sin(i*127.1+78.233)*43758.5453;return f-Math.floor(f);}
 function palette(f){
  const card=scope.PaperEnemies?.cards?.[f.id]??(typeof PaperEnemies==='undefined'?null:PaperEnemies.cards[f.id]);
  const paletteId=bossById[f.id]??veilByArt[card?.art]??'steel';
  return {colors:palettes[paletteId],style:card?.art??'knight',boss:Boolean(bossById[f.id]),tier:card?.ch??0};
 }
 function segment(c,x,y,a,b,color,w,alpha){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=rgba(color,alpha);
  c.lineWidth=Math.max(.7,w);c.lineCap='round';c.stroke();
 }
 function curve(c,x,y,a,b,tx,ty,color,w,alpha){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,tx,ty);c.strokeStyle=rgba(color,alpha);
  c.lineWidth=Math.max(.7,w);c.lineCap='round';c.stroke();
 }
 function ellipse(c,x,y,rx,ry,rot,start,end,color,w,alpha){
  c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,start,end);
  c.strokeStyle=rgba(color,alpha);c.lineWidth=Math.max(.7,w);c.lineCap='round';c.stroke();
 }
 function haze(c,x,y,rx,ry,cs,alpha){
  if(rx<.5||ry<.5||alpha<.01)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,rgba(cs[2],alpha*.9));g.addColorStop(.33,rgba(cs[1],alpha));
  g.addColorStop(.65,rgba(cs[0],alpha*.7));g.addColorStop(1,rgba(cs[0],0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function shard(c,x,y,l,w,a,cs,opacity){
  c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();c.moveTo(l*.8,0);c.lineTo(-l*.38,-w);c.lineTo(-l*.83,0);c.lineTo(-l*.34,w);c.closePath();
  c.fillStyle=rgba(cs[1],opacity*.85);c.fill();
  segment(c,-l*.16,-w*.1,l*.71,0,cs[2],w*.32,opacity*.92);c.restore();
 }
 function petals(c,f,cfg,x,y,rx,ry,p,alpha,form,seed){
  const n=f.still?4:f.low?5:cfg.boss?16:10,phase=f.still?.5:p;
  for(let i=0;i<n;i++){
   const r=rand(seed+i*19),q=rand(seed+i*37+9),angle=T*(i/n+r*.12)+phase*(form==='chant'?1.25:.29);
   const rr=.16+(.62+r*.40)*phase,px=x+Math.cos(angle)*rx*rr,py=y+Math.sin(angle)*ry*rr;
   const m=rx*(form==='ward'?.033:.052)*(.40+q);
   if(form==='thorn'){
    const side=i%2?1:-1;
    segment(c,px,py,px+Math.cos(angle+side*.60)*m*1.8,py+Math.sin(angle+side*.60)*m*1.8,cfg.colors[1],m*.36,alpha*(.31+q*.64));
   }else if(form==='mend'){
    shard(c,px,py-ry*.47*phase,m,m*.63,Math.PI/2,cfg.colors,alpha*(.31+q*.64));
   }else if(form==='snap'){
    const d=m*(1.4+r);curve(c,px-d,py,px,py-d*.45,px+d*.72,py+d*.61,cfg.colors[i%3===0?2:1],m*.45,alpha*.85);
   }else shard(c,px,py,m*1.6,m*.42,angle,cfg.colors,alpha*(.33+q*.64));
  }
 }
 function sigil(c,f,cfg,form,p,seed){
  const [x,y]=f.p,b=f.body,cs=cfg.colors,n=cfg.boss?6:runesByArt[cfg.style]??4;
  const show=clamp(p*5)*clamp((1-p)*7),z=b*(cfg.boss?1.09:.83),inward=1.14-.31*p;
  const rx=z*.62*inward,ry=rx*.28;
  haze(c,x,y-b*.11,rx*1.34,ry*2.1,cs,show*.67);
  for(let i=0;i<n;i++){
   const at=i*T/n+(f.still?.49:p)*.67+rand(seed)*.26;
   ellipse(c,x,y,rx,ry,0,at,at+T/n*.73,cs[i%3===0?2:1],b*(cfg.boss?.020:.014),show*.87);
   if(!f.low&&!f.still&&['thorn','snap','chant'].includes(form)){
    const px=x+rx*Math.cos(at),py=y+ry*Math.sin(at);
    segment(c,px,py,px+rx*.16*Math.cos(at+.23),py+ry*.28*Math.sin(at+.23),cs[2],b*.010,show*.63);
   }
  }
  if(form==='ward'||form==='chant'||cfg.boss)ellipse(c,x,y,rx*.81,ry*.77,0,0,T,cs[1],b*.01,show*.54);
  if(!f.still)petals(c,f,cfg,x,y-b*.14,rx,ry*2.5,.65-p*.26,show*.66,form,seed);
 }
 function flight(c,f,cfg,form,p,seed){
  const b=f.body,cs=cfg.colors,[sx,sy]=f.from,[dx,dy]=f.to;
  const a=clamp(p*9)*clamp((1-p)*10);
  // Follow the projectile's linear route: phase only changes feather wake and trail length.
  if(f.still){
   // A short muted release glint, rather than an additional travelling indicator.
   haze(c,sx,sy,b*.16,b*.12,cs,.22*clamp((1-f.age/f.duration)*2));
   return;
  }
  const tip=[mix(sx,dx,p),mix(sy,dy,p)],tailP=Math.max(0,p-(cfg.boss?.38:.30)),tail=[mix(sx,dx,tailP),mix(sy,dy,tailP)];
  const heading=Math.atan2(dy-sy,dx-sx),nx=-Math.sin(heading),ny=Math.cos(heading);
  const g=c.createLinearGradient(...tail,...tip);
  g.addColorStop(0,rgba(cs[0],0));g.addColorStop(.63,rgba(cs[1],a*.82));g.addColorStop(1,rgba(cs[2],a*.92));
  const width=b*(form==='snap'?.039:cfg.boss?.061:.045);
  c.beginPath();c.moveTo(...tail);
  c.quadraticCurveTo(mix(tail[0],tip[0],.65)+nx*width*1.6,mix(tail[1],tip[1],.65)+ny*width*1.6,tip[0]+nx*width,tip[1]+ny*width);
  c.lineTo(tip[0]-nx*width*.47,tip[1]-ny*width*.47);
  c.quadraticCurveTo(mix(tail[0],tip[0],.45)-nx*width*.94,mix(tail[1],tip[1],.45)-ny*width*.94,...tail);
  c.closePath();c.fillStyle=g;c.fill();
  if(!f.low&&a>.03)for(let i=0;i<(cfg.boss?5:3);i++){
   const k=rand(seed+i*93),step=Math.max(0,p-(i+1)*.069),offset=width*(1.8+i)*((i%2)?-1:1);
   shard(c,mix(sx,dx,step)+nx*offset,mix(sy,dy,step)+ny*offset,width*(1+k),width*.31,heading,cs,a*.66);
  }
 }
 function wave(c,f,cfg,form,p,seed){
  const [x,y]=f.p,b=f.body,cs=cfg.colors,expand=f.still?.79:1-(1-p)**2.15;
  const radiusX=Math.min(f.rX,f.w*.55)*(cfg.boss?1.00:.91),radiusY=Math.min(f.rY,f.h*.54)*.81;
  const rx=Math.max(b*.34,radiusX*(.15+expand*.80)),ry=Math.max(b*.19,radiusY*(.15+expand*.80));
  const alpha=(1-p)**.85*clamp(p*8);
  haze(c,x,y,rx*1.08,ry*1.04,cs,alpha*.31);
  const bands=f.still?1:f.low?2:cfg.boss?4:3;
  for(let i=0;i<bands;i++){
   const q=Math.max(.14,1-.14*i),start=rand(seed+i*21)*T-p*(i%2?-1.3:.67);
   ellipse(c,x,y,rx*q,ry*q,0,start,start+T*(i%2?.78:.94),cs[i%2?1:2],b*(i===0?.020:.014),alpha*(.76-i*.058));
  }
  if(!f.still)petals(c,f,cfg,x,y,rx,ry,p,alpha*.85,form,seed);
  if(cfg.boss&&!f.still&&p>.16){
   const spread=.2+.8*expand;
   for(let i=0;i<6;i++) {
    const a=T*i/6+.21,px=x+Math.cos(a)*rx*.63,py=y+Math.sin(a)*ry*.65;
    segment(c,px,py,px+Math.cos(a)*rx*.13*spread,py+Math.sin(a)*ry*.19*spread,cs[2],b*.020,alpha*.69);
   }
  }
 }
 function impact(c,f,cfg,form,p,seed){
  const [x,y]=f.p,b=f.body,cs=cfg.colors,center=y-b*(form==='ward'?.44:.50);
  const fade=clamp(p*15)*(1-p)**(f.still?.65:1.4),exp=1-(1-p)**2,
   radius=b*(cfg.boss?.80:.65)*(.37+exp*.48);
  haze(c,x,center,radius*1.08,radius*.67,cs,fade*.54);
  if(form==='cut'||form==='seek'){
   const aim=Math.sign(f.to[0]-f.from[0])||f.dir||1;
   const distance=b*(.19+.37*exp),rise=b*(form==='seek'?.27:.37),x0=x-aim*distance,x1=x+aim*distance;
   curve(c,x0,center+rise,x+aim*distance*.10,center-rise*.09,x1,center-rise,cs[1],b*.058,fade*.88);
   curve(c,x0,center+rise*.98,x,center-rise*.12,x1,center-rise,cs[2],b*.025,fade);
   if(!f.still&&form==='seek')ellipse(c,x,center,radius*.74,radius*.74,0,p,3.97+p,cs[1],b*.014,fade);
  }else if(form==='ward'){
   const r=radius,bottom=center+r*1.15;
   c.beginPath();c.moveTo(x,center-r);c.lineTo(x+r*.78,center-r*.56);c.lineTo(x+r*.64,center+r*.47);
   c.quadraticCurveTo(x+r*.28,bottom,x,bottom);c.quadraticCurveTo(x-r*.28,bottom,x-r*.64,center+r*.47);
   c.lineTo(x-r*.78,center-r*.56);c.closePath();c.fillStyle=rgba(cs[0],fade*.49);c.fill();
   c.strokeStyle=rgba(cs[1],fade*.9);c.lineWidth=b*.029;c.stroke();
   segment(c,x,center-r*.71,x,bottom-r*.37,cs[2],b*.011,fade*.84);
  }else if(form==='mend'||form==='chant'){
   const lift=f.still?0:radius*.23*p;
   ellipse(c,x,y-lift,radius,radius*.34,0,0,T,cs[2],b*.018,fade*.86);
   for(let i=0;i<(f.low?2:4);i++){
    const xx=x+radius*(i-1.43)*.30,yy=center+radius*.51;
    curve(c,xx,yy,xx-radius*.15,center,xx+radius*.17,center-radius*(.75+exp*.25),cs[i%2?1:2],b*.014,fade*.73);
   }
  }else if(form==='thorn'){
   for(let i=0;i<3;i++){
    const az=T*i/3+rand(seed)*.77;
    ellipse(c,x,center,radius*.72,radius*.78,.30,az,az+1.13,cs[i===1?2:1],b*.019,fade*.86);
   }
   shard(c,x,center,radius*.25,radius*.20,Math.PI/2,cs,fade*.88);
  }else{
   ellipse(c,x,y,radius,radius*.41,0,0,T,cs[1],b*.018,fade*.94);
   if(form==='snap')for(let i=0;i<3;i++){
    const direction=T*i/3-p,tx=x+Math.cos(direction)*radius,ty=center+Math.sin(direction)*radius;
    curve(c,x,center,x+Math.cos(direction+.5)*radius*.44,center+Math.sin(direction+.5)*radius*.44,tx,ty,cs[2],b*.019,fade);
   }
  }
  if(!f.still)petals(c,f,cfg,x,center,radius,radius*.64,p,fade,form,seed);
 }
 function paint(c,f){
  const match=f.cue?.match(spec);if(!match||!styleByKind[match[2]])return false;
  const cfg=palette(f),phase=match[1],form=styleByKind[match[2]],p=clamp(f.phase),seed=hash(f.id)+(f.key||0)*17+cfg.tier*101;
  if(phase==='cast')sigil(c,f,cfg,form,p,seed);
  else if(phase==='flight')flight(c,f,cfg,form,clamp(f.age/f.duration),seed);
  else if(phase==='area')wave(c,f,cfg,form,p,seed);
  else impact(c,f,cfg,form,p,seed);
  return true;
 }
 layers.enemyMotion=paint;
 scope.PaperEnemyMotion={cue};
 if(typeof module!=='undefined')module.exports={cue,paint};
})(typeof window==='undefined'?globalThis:window);
