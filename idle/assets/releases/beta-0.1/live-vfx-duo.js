/* Combat-only brushwork for the nightblade, star archer and musketeer.
 * Canvas coordinates align to actual simulation events. Animation is entirely
 * driven by the combat clock; no ambient CSS timer or random state per frame. */
(function(root){
 'use strict';
 const INK=root.PaperLiveInk||(root.PaperLiveInk={});
 const TAU=Math.PI*2;
 const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=t=>1-Math.pow(1-clamp(t),3);
 const ramp=(t,a,b)=>clamp((t-a)/(b-a));
 const envelope=(t,a,b)=>ramp(t,0,a)*(1-ramp(t,b,1));
 const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 // Both the arrow carrier and its ink wake share the exact same trajectory.
 // Peak is an absolute projected Y coordinate, not a fixed lift on a short board.
 const peakAt=1/3;
 const rainPoint=(a,b,peak,t)=>{
  t=clamp(t);
  if(!Number.isFinite(peak))return point(a,b,t);
  const q=t<peakAt?t/peakAt:(t-peakAt)/(1-peakAt);
  return [mix(a[0],b[0],t),t<peakAt?mix(a[1],peak,1-(1-q)**2):mix(peak,b[1],q*q)];
 };
 const rainTangent=(a,b,peak,t)=>{
  t=clamp(t);
  return [b[0]-a[0],!Number.isFinite(peak)?b[1]-a[1]:t<peakAt?2*(peak-a[1])*(1-t/peakAt)/peakAt:2*(b[1]-peak)*(t-peakAt)/(1-peakAt)**2];
 };
 const worldPeak=(board,scene,src,dst,index)=>{
  // User reference: the summit lies in the sky at about 6–8% screen height.
  // Stagger eight separate arrows slightly without lowering their visual peak.
  const top=scene?.top??board.top-board.height*.36,height=scene?.height??board.height*1.36;
  const safe=top+Math.max(13,height*.028);
  const ideal=top+Math.max(22,height*(.065-(index%4)*.008));
  const high=Math.min(ideal,board.top+Math.min(src[1],dst[1])*board.height*.01-board.height*.12);
  return (Math.max(safe,high)-board.top)*100/board.height;
 };
 root.PaperRainPath=Object.freeze({point:rainPoint,tangent:rainTangent,worldPeak});
 const random=(seed,i)=>{const k=Math.sin((seed+1)*71.143+(i+1)*53.16)*43578.758;return k-Math.floor(k);};
 const palette={
  shadow:['#130e22','#482552','#b170d7','#ffdbfb'],
  jade:['#203c30','#3eac83','#9cecc7','#f2ffe0'],
  star:['#263450','#4f7eba','#b6e5ff','#ffffec'],
  forest:['#263b20','#557c34','#a6df71','#e5ffd5'],
  silver:['#2a333b','#7694a2','#d7eeec','#ffffff'],
  muzzle:['#38171c','#b85832','#fac678','#fff5d0']
 };
 function color(hex,alpha){return hex+Math.round(clamp(alpha)*255).toString(16).padStart(2,'0');}
 function line(c,a,b,width,tint,alpha){
  c.strokeStyle=color(tint,alpha);c.lineWidth=Math.max(.5,width);
  c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
 }
 function dust(c,x,y,rx,ry,colors,opacity,rotation=0){
  if(opacity<=.001)return;
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(Math.max(.1,rx),Math.max(.1,ry));
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color(colors[0],opacity));g.addColorStop(.46,color(colors[1],opacity*.51));
  g.addColorStop(1,color(colors[1],0));c.fillStyle=g;
  c.fillRect(-1,-1,2,2);c.restore();
 }
 function spray(c,x,y,b,t,key,colors,n,fan,life=1){
  if(t<0||t>=1)return;
  for(let i=0;i<n;i++){
   const u=random(key,i),v=random(key,i+87),w=random(key,i+113);
   const ang=fan[0]+v*fan[1],speed=b*(.18+u*.57);
   const xx=x+Math.cos(ang)*speed*t,yy=y+Math.sin(ang)*speed*t+b*.27*t*t;
   const trail=b*(.017+.059*w)*(1-t);
   line(c,[xx,yy],[xx-Math.cos(ang)*trail,yy-Math.sin(ang)*trail],b*(.012+u*.013),colors[u>.65?3:2],(1-t)*life*(.35+w*.6));
  }
 }
 // Crescent creates a real tapered edge, not an outline: thick back, hot bevel,
 // and a tiny reflected edge cut across each other at different velocities.
 function crescent(c,x,y,rx,ry,rot,extent,alpha,colors,key){
  if(extent<=0||alpha<=0)return;
  c.save();c.translate(x,y);c.rotate(rot);
  const head=-1.56+2.93*ease(extent), tail=-1.62;
  const coords=(ang,r)=>[Math.cos(ang)*rx*r,Math.sin(ang)*ry*r];
  const grad=c.createLinearGradient(-rx,-ry,rx,ry*.35);
  grad.addColorStop(0,color(colors[0],0));grad.addColorStop(.36,color(colors[1],alpha*.62));
  grad.addColorStop(.72,color(colors[2],alpha*.94));grad.addColorStop(1,color(colors[3],alpha));
  c.fillStyle=grad;c.beginPath();
  for(let j=0;j<=20;j++){
   const k=j/20,a=mix(tail,head,k),w=random(key,58+j);
   const p=coords(a,1+Math.sin(k*Math.PI)*(.1+w*.045));
   j?c.lineTo(...p):c.moveTo(...p);
  }
  for(let j=20;j>=0;j--){
   const k=j/20,a=mix(tail,head,k);
   c.lineTo(...coords(a,1-Math.sin(k*Math.PI)*(.21+.14*k)));
  }
  c.closePath();c.fill();c.strokeStyle=color(colors[3],alpha*.87);
  c.lineWidth=Math.max(.7,rx*.021);c.beginPath();
  for(let j=0;j<=12;j++){
   const k=.41+.59*j/12,p=coords(mix(tail,head,k),1+Math.sin(k*Math.PI)*.097);
   j?c.lineTo(...p):c.moveTo(...p);
  }
  c.stroke();c.restore();
 }
 function filament(c,a,b,width,colors,alpha){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1)return;
  line(c,a,b,width*3.2,colors[1],alpha*.16);
  line(c,a,b,width*1.5,colors[2],alpha*.51);
  line(c,point(a,b,.11),b,width*.53,colors[3],alpha);
 }
 // Moss-green pigment underlays are painted as tapered ribbons with irregular
 // folded edges. The steel sprite remains independent and leads the wake.
 function arrowWake(c,fx,b,t,key,src,dst){
  const peak=Number.isFinite(fx.rainPeak)?fx.h*fx.rainPeak*.01:null;
  const bend=q=>rainPoint(src,dst,peak,q);
  const climb=peak===null?0:Math.max(0,src[1]-peak)+Math.max(0,dst[1]-peak);
  const pathDistance=Math.hypot(dst[0]-src[0],dst[1]-src[1])+climb*.56;
  const span=clamp(b*.84/Math.max(30,pathDistance),.14,.34);
  const a=Math.max(0,t-span),z=Math.max(0,t-.018);
  if(z-a<.012)return;
  const start=bend(a),head=bend(z),alpha=envelope(t,.075,.92);
  if(Math.hypot(head[0]-start[0],head[1]-start[1])<1||alpha<.01)return;
  const T=fx.low?9:14,lanes=[];
  for(let i=0;i<=T;i++){
   const u=i/T,q=mix(a,z,u),p=bend(q),q2=bend(Math.min(1,q+.0035));
   const dx=q2[0]-p[0],dy=q2[1]-p[1],l=Math.hypot(dx,dy)||1;
   const w=b*.08*(.025+Math.sin(u*Math.PI)**.70*(.64+.34*random(key,i+61)));
   const drift=b*.018*Math.sin(u*16+key*.32)*Math.sin(u*Math.PI);
   lanes.push({p,u,n:[-dy/l,dx/l],w,drift});
  }
  const edge=(k,sgn,shrink)=>[k.p[0]+k.n[0]*(k.drift+sgn*k.w*shrink),k.p[1]+k.n[1]*(k.drift+sgn*k.w*shrink)];
  const g=c.createLinearGradient(...start,...head);
  g.addColorStop(0,color('#304327',0));g.addColorStop(.22,color('#405e38',alpha*.50));
  g.addColorStop(.64,color('#799958',alpha*.80));g.addColorStop(1,color('#d9e6b8',alpha*.28));
  c.beginPath();lanes.forEach((l,i)=>i?c.lineTo(...edge(l,1,1)):c.moveTo(...edge(l,1,1)));
  lanes.slice().reverse().forEach(l=>c.lineTo(...edge(l,-1,.77)));c.closePath();c.fillStyle=g;c.fill();
  // A split, ragged inner edge and individual traveling ink fragments are
  // deliberately discontinuous, so it reads as brushwork rather than a laser.
  for(let i=1;i<=T;i++){
   const k=lanes[i],j=lanes[i-1],u=k.u,cut=random(key,i+211);
   if(cut<.13)continue;
   const v=alpha*Math.sin(u*Math.PI)**.55;
   line(c,edge(j,1,.35+cut*.32),edge(k,1,.35+cut*.30),b*(.009+cut*.012),'#dbe6b1',v*.73);
   if(i%2===0&&!fx.still){
    const lo=edge(j,-1,1.24+cut),hi=edge(k,-1,1.22+cut*.58);
    line(c,lo,hi,b*(.005+cut*.007),'#b9cf8e',v*.53);
   }
  }
  for(let i=0;i<(fx.low?3:7);i++){
   const u=random(key,i+777),k=lanes[Math.round(u*T)],side=i%2?1:-1,pt=edge(k,side,1.2+.53*random(key,i+40));
   leafChip(c,pt[0],pt[1],Math.atan2(k.n[1],k.n[0])-Math.PI/2,b*(.012+u*.029),i%3?'#91aa64':'#e1e6b4',alpha*Math.sin(u*Math.PI)*.68,false);
  }
 }
 function leafChip(c,x,y,angle,size,tint,alpha,wood){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(-size*.72,0);
  if(wood){c.lineTo(size*.12,-size*.42);c.lineTo(size*.64,-size*.15);c.lineTo(size*.48,size*.43);}
  else{c.quadraticCurveTo(-size*.07,-size*.63,size*.82,0);c.quadraticCurveTo(size*.04,size*.57,-size*.72,0);}
  c.closePath();c.fillStyle=color(tint,alpha);c.fill();
  if(size>3){line(c,[-size*.55,0],[size*.57,-size*.07],.59,wood?'#b99565':'#e2e6b5',alpha*.74);}
  c.restore();
 }
 function arrowGround(c,fx,b,t,key,x,y){
  const foot=y-b*.023,base=[x,foot],lift=Math.sin(Math.PI*t),a=envelope(t,.085,.47);
  const span=b*(.22+t*.29);
  dust(c,x,foot,span,b*(.05+t*.06),['#887455','#655944'],(1-t)*.55);
  dust(c,x,foot-b*.08,b*(.13+t*.16),b*(.075+t*.061),['#dbe1b0','#82945b'],a*.35);
  // A burst of separately painted green swept leaves, cloth-fine splinters
  // and ochre dirt starts at each actual target's feet, never over its HUD.
  for(let i=0;i<(fx.low?9:16);i++){
   const q=random(key,i+95),v=random(key,i+245),side=i%2?1:-1;
   const xx=x+side*b*(.025+t*(.18+q*.39)),yy=foot+b*((v-.5)*.13*t-(.06+v*.30)*lift);
   const size=b*(.016+q*.042)*(1-t*.57),wood=i%3===0;
   leafChip(c,xx,yy,side*(v*.95+.48)+t*1.5,size,wood?(i%2?'#9e8059':'#635141'):(i%4?'#a8bd78':'#e8e7b6'),
    (1-t)*(.59+v*.39),wood);
  }
  for(let i=0;i<3;i++){
   const side=i%2?1:-1,xx=x+side*b*(.15+.06*i)*(1-.16*t),yy=foot-b*(.08+.074*i)*(1-.33*t);
   c.strokeStyle=color(i%2?'#e0e7bb':'#a1b876',a*(.64-i*.08));c.lineWidth=b*(.012+i*.003);
   c.beginPath();c.moveTo(x+side*b*.035,foot);c.quadraticCurveTo(x+side*b*.061,yy+b*.038,xx,yy);c.stroke();
  }
  if(t<.54){
   // The green flash resolves into three raked soil scratches, not a target tile.
   const drag=envelope(t,.065,.25);
   for(let i=0;i<3;i++){
    const j=random(key,i+271),xx=x+fx.dir*b*(i-1)*.064,yy=foot+(i-1)*b*.021;
    const tip=[xx+fx.dir*b*(.15+.11*j)*(1+t),yy+b*(.02+.02*j)];
    line(c,[xx,yy],tip,b*(.009+.009*j),i===0?'#675541':'#a09268',drag*(.63-.095*i));
   }
   const aa=envelope(t,.06,.26),z=b*(.16+.11*t);
   filament(c,[x-fx.dir*z*.52,foot-z*.79],base,b*.027,['#3d4f2a','#809556','#c8d99d','#eef0cd'],aa*.86);
  }
 }
 INK.duo=function(c,fx){
  const {cue,p,id}=fx;
  if(!/^(warden|hunter|gunslinger)-/.test(cue))return false;
  const b=clamp(fx.body||65,25,178);
  const travelling=cue==='hunter-rain'||cue==='hunter-pierce';
  const t=clamp(travelling?fx.age/fx.duration:fx.phase), x=p[0], y=p[1];
  const src=fx.from||p,dst=fx.to||p, d=fx.dir||Math.sign(dst[0]-src[0])||1;
  const seed=Array.from(String(fx.key??id??cue)).reduce((a,s)=>(a*31+s.charCodeAt(0))%997,1);
  const S=palette.shadow,J=palette.jade,H=palette.star,M=palette.silver,F=palette.muzzle;
  const alive=envelope(t,.11,.52), chest=[x,y-b*.52];
  c.save();c.lineCap='round';c.lineJoin='round';
  switch(cue){
   case 'warden-stealth':{
    if(root.WardenVfxV2?.ready()){root.WardenVfxV2.stealth(c,fx);break;}
    for(let i=0;i<8;i++){
     const k=random(seed,i),dt=t*(.8+k*.22);
     dust(c,x+(k-.5)*b*(.37+dt*.56),y-b*(.08+dt*(.43+i%3*.14)),b*(.13+k*.2),b*.095,S,alive*(.32+i%3*.11),k-.5);
    }
    // Stealth is conveyed by the real actor's fade and drifting side mist; no solid cap.
    spray(c,x,y-b*.36,b,t,seed,S,12,[-Math.PI,Math.PI],.62);break;
   }
   case 'warden-dodge':{
    if(root.WardenVfxV2?.ready()){root.WardenVfxV2.dodge(c,fx);break;}
    for(let i=0;i<5;i++){
     const h=.1+i*.15;dust(c,x-d*b*(t*.65+h*.22),y-b*h,b*.17,b*.12,S,alive*.57);
    }
    // The separate upper-body impression is the readable dodge feedback.
    spray(c,x,y-b*.54,b,t,seed,S,11,[d>0?1.8:-1.2,1.4],.75);break;
   }
   case 'warden-step':{
    if(root.WardenVfxV2?.ready()){root.WardenVfxV2.step(c,fx);break;}
    const aa=[src[0],src[1]-b*.43], bb=[dst[0],dst[1]-b*.43];
    const k=ease(ramp(t,.04,.54)), h=point(aa,bb,k);
    for(let i=0;i<12;i++){
     const u=i/11,xy=point(aa,bb,k*u),wiggle=(random(seed,i)-.5)*b*.15;
     dust(c,xy[0],xy[1]+wiggle,b*(.1+.2*u),b*(.13+.21*u),S,alive*(.38+.4*u),d*.3);
    }
    if(Math.abs(src[0]-dst[0])>6)filament(c,point(aa,bb,k*.29),h,b*.06,S,alive*.81);
    crescent(c,h[0],h[1],b*.40,b*.52,d*.64,ramp(t,.15,.61),alive*.78,S,seed);
    spray(c,bb[0],bb[1],b,ramp(t,.43,1),seed,S,18,[-Math.PI,Math.PI],.9);break;
   }
   case 'warden-execution-kill':{
    if(root.WardenVfxV2?.ready()){root.WardenVfxV2.shed(c,fx);break;}
    // Two vanes unzip into separate barbs at the defeated enemy's last feet.
    // It is a spent cloak, not a second blade hitting the new victim.
    const loose=fx.still?.55:ease(t),alpha=envelope(t,.12,.56);
    for(let j=0;j<(fx.low?3:5);j++){
     const sg=j%2?1:-1, v=random(seed,j+34), xx=x+sg*b*loose*(.16+v*.27),
      yy=y-b*(.29+.12*v+.28*Math.sin(loose*Math.PI)-.19*loose);
     c.save();c.translate(xx,yy);c.rotate(sg*(.36+loose*.94+j*.13));
     const len=b*(.12+.11*v),w=len*.21;
     for(let k=0;k<4;k++){
      const q=k/4,tip=len*q,r=w*(1-q*.77);
      c.beginPath();c.moveTo(0,-tip);c.lineTo(-r,-tip-len*.23);c.lineTo(0,-tip-len*.18);
      c.lineTo(r*.77,-tip-len*.26);c.closePath();c.fillStyle=color(j%2?S[2]:S[1],alpha*.82);c.fill();
     }
     line(c,[0,0],[0,-len],Math.max(.65,b*.008),S[3],alpha*.63);c.restore();
    }
    break;
   }
   case 'warden-execution':{
    if(root.WardenVfxV2?.ready()){root.WardenVfxV2.draw(c,fx);break;}
    // At the vacated foot point a tapered seam snaps shut; at the actual
    // victim the two blades turn back from the mapped behind-target landing.
    const close=1-ease(ramp(t,0,.56)),a0=envelope(t,.03,.37);
    if(!fx.still&&Math.hypot(src[0]-dst[0],src[1]-dst[1])>b*.21){
     const xx=src[0],base=src[1]-b*.05,hi=base-b*.78,w=b*.12*close;
     c.beginPath();c.moveTo(xx-w,base);c.quadraticCurveTo(xx+w,base-b*.34,xx,hi);
     c.quadraticCurveTo(xx+w*1.8,base-b*.41,xx+w*.68,base);c.closePath();
     c.fillStyle=color(S[1],a0*.76);c.fill();
     line(c,[xx+w*.68,base],[xx,hi],Math.max(.72,b*.009),S[2],a0*.63);
    }
    const sp=1;
    const a=ramp(t,.08,.42), bb=ramp(t,.24,.61);
    dust(c,x,y-b*.19,b*1.09*sp,b*.16,S,alive*.49);
    dust(c,x,y-b*.53,b*.59,b*.46,S,alive*.39);
    crescent(c,x-d*b*.28,y-b*.43,b*1.06*sp,b*.61,d*.55,a,envelope(t,.2,.62)*sp,S,seed);
    crescent(c,x+d*b*.37,y-b*.61,b*.94*sp,b*.43,-d*.72,bb,envelope(t,.31,.67)*.82*sp,S,seed+17);
    const f=envelope(ramp(t,.32,.7),.15,.32);
    dust(c,x,y-b*.56,b*.22,b*.26,[S[3],S[2]],f*.58);
    spray(c,x,y-b*.45,b*sp,ramp(t,.23,1),seed,S,22,[-3,.0+2.9]);break;
   }
   case 'hunter-haste':{
    for(let i=0;i<5;i++){
     const u=i/5,ret=ease(clamp(t*1.32-u*.28)),dx=(i%2?1:-1)*b*(.22+i*.043);
     filament(c,[x+dx,y-b*(.18+ret*.72)],[x+dx*.65,y-b*(.36+ret*.72)],b*.017,J,alive*(.54+u*.36));
    }
    dust(c,x,y-b*.22,b*.44,b*.49,J,alive*.23);
    spray(c,x,y-b*.39,b,t,seed,J,13,[-Math.PI,.9*Math.PI],.89);break;
   }
   case 'hunter-rain':{arrowWake(c,fx,b,t,seed,src,dst);break;}
   case 'hunter-pierce':{
    const span=.43,path=q=>point(src,dst,q),strength=envelope(t,.06,.85);
    for(let i=0;i<8;i++){
     const a=i/8,v=(i+1)/8,h=path(Math.max(0,t-span*a)),l=path(Math.max(0,t-span*v));
     if(Math.hypot(h[0]-l[0],h[1]-l[1])<.2)continue;
     const size=b*.042*(1-a*.91),op=strength*(1-a*.94);
     line(c,l,h,size*2.4,'#be8b53',op*.33);line(c,l,h,size,'#f3d293',op*.97);
     if(i<3)line(c,l,h,Math.max(.65,size*.41),'#fff0c4',op);
    }
    if(t>.12&&t<.85){
     const dir=Math.atan2(dst[1]-src[1],dst[0]-src[0]),h=path(t);
     dust(c,h[0],h[1],b*.18,b*.045,['#ffe8b1','#b59062'],strength*.44,dir);
    }break;
   }
   case 'hunter-bow-twang':{
    const alpha=envelope(t,.10,.39),h=b*.12,dz=1-t;
    c.strokeStyle=color(fx.bonus?palette.forest[3]:'#fff1c9',alpha*.95);c.lineWidth=Math.max(1,b*.012);
    c.beginPath();c.moveTo(x-d*h*.34,y-h);c.quadraticCurveTo(x+d*h*(.6+dz),y,x-d*h*.34,y+h*.74);c.stroke();
    spray(c,x,y,b*.34,t,seed,fx.bonus?palette.forest:['#3b3020','#ab8f57','#ffe0aa','#fff5ce'],7,d>0?[-1.2,2.25]:[1.7,2.25],.78);
    break;
   }
   case 'hunter-rain-land':{arrowGround(c,fx,b,t,seed,x,y);break;}
   case 'hunter-impact':
   case 'hunter-critical':{
    const crit=cue.endsWith('critical'),ink=crit?(fx.bonus?palette.forest:H):J,sz=crit?1.04:.65;
    if(cue==='hunter-impact'){
     // A narrow puncture, not an area blast: entry pin, splintered exit and
     // corkscrewing leaf fibres. Render only on the engine-confirmed victims.
     const v=ease(t),g=envelope(t,.045,.62),dir=d||1;
     for(let i=0;i<(fx.low?7:14);i++){
      const q=random(seed,i+71),q2=random(seed,i+8),ang=(q2-.5)*.98;
      const dx=dir*b*(.17+.50*q)*v*Math.cos(ang),dy=b*(Math.sin(ang)*v*(.21+q*.33)+.18*t*t);
      const X=chest[0]+dx,Y=chest[1]+dy;
      line(c,[X-dx*.28*(1-t),Y-dy*.26*(1-t)],[X,Y],b*(.009+.012*q),q>.44?'#e1f5be':'#60ad80',g);
      if(i%4===0)leafChip(c,X,Y,ang+dir*t*2,b*(.021+q*.04),'#80c391',g,false);
     }
     dust(c,...chest,b*(.10+.11*v),b*.07,['#f5ffdb','#73b289'],g);
     break;
    }
    dust(c,...chest,b*.34*sz,b*.25*sz,[ink[3],ink[2]],envelope(t,.08,.25)*.73);
    filament(c,[chest[0]-d*b*.27*sz,chest[1]+b*.08],[chest[0]+d*b*.36*sz,chest[1]-b*.12],b*.045*sz,ink,alive);
    spray(c,...chest,b*sz,t,seed,ink,crit?18:10,[d>0?-1.35:1.8,2.4]);break;
   }
   case 'gunslinger-silver':
   case 'gunslinger-sniper':{
    const heavy=cue.endsWith('sniper'),ink=heavy?F:M;
    const a=[src[0],src[1]-b*.62],z=[dst[0],dst[1]-b*.53];
    const peak=envelope(t,.045,heavy?.36:.17);
    const head=point(a,z,ease(t*1.8)),tail=point(a,z,Math.max(0,ease(t*1.8)-(heavy?.61:.35)));
    filament(c,tail,head,b*(heavy?.073:.026),ink,peak);
    dust(c,a[0],a[1],b*(heavy?.44:.3),b*(heavy?.25:.12),[ink[3],ink[2]],peak*.96);
    for(let i=0;i<(heavy?9:5);i++){
     const k=random(seed,i);
     dust(c,a[0]+d*b*(.13+i*.045+t*k*.28),a[1]-b*(t*.25+k*.17),b*(.12+t*.16),b*(.06+t*.12),[heavy?'#2b252a':'#847e72','#615d5c'],alive*(heavy?.42:.21),d*.17);
    }
    spray(c,a[0],a[1],b*(heavy?1.15:.76),t,seed,ink,heavy?24:13,[d>0?-1.05:2,1.8]);break;
   }
   case 'gunslinger-impact':{
    dust(c,...chest,b*.37,b*.23,[F[3],F[2]],envelope(t,.07,.21)*.86);
    spray(c,...chest,b,t,seed,F,15,[d>0?-1.55:1.55,2.1]);break;
   }
   case 'gunslinger-overheat':{
    const a=[x+d*b*.26,y-b*.65];
    for(let i=0;i<7;i++){
     const u=random(seed,i),v=ramp(t,i*.035,.7+i*.025);
     dust(c,a[0]+d*b*(u*.09+v*.23),a[1]-b*(v*.62+u*.14),b*(.075+v*.21),b*(.1+v*.16),['#403133','#83706c'],alive*(.34+.15*u),d*.29);
    }
    dust(c,...a,b*.19,b*.11,[F[2],F[1]],alive*.67);
    spray(c,...a,b*.46,t,seed,F,11,[-2.4,1.69],.83);break;
   }
   default:c.restore();return false;
  }
  c.restore();return true;
 };
})(window);
