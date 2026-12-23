/* Swordsman combat ink. A white ghost is an optical accent; the model never moves here. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const cues=new Set(['sword-guard','sword-flurry','sword-counter','sword-counter-cut','sword-flash']);
 const white='255,247,222',warm='245,199,126',mist='190,215,227',steel='118,160,179',indigo='68,92,113',shadow='34,45,61';
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const rgba=(col,a)=>'rgba('+col+','+clamp(a)+')';
 function rand(i){const x=Math.sin(i*127.1+12.3)*43758.5453;return x-Math.floor(x);}
 function haze(c,x,y,rx,ry,col,a){
  if(rx<.5||ry<.5||a<.01)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(col,a));g.addColorStop(.37,rgba(col,a*.45));g.addColorStop(1,rgba(col,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,xx,yy,ww,col,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=ww;c.lineCap='round';c.strokeStyle=rgba(col,a);c.stroke();
 }
 function shard(c,x,y,s,a,rot,col){
  if(s<.4||a<.01)return;
  c.save();c.translate(x,y);c.rotate(rot);
  c.beginPath();c.moveTo(-s*.9,s*.1);c.lineTo(s*.52,-s*.52);c.lineTo(s*.87,-s*.34);c.lineTo(s*.04,s*.45);c.closePath();
  const g=c.createLinearGradient(-s,0,s,-s*.2);g.addColorStop(0,rgba(steel,a*.43));g.addColorStop(.47,rgba(col,a));g.addColorStop(1,rgba(white,a*.93));
  c.fillStyle=g;c.fill();c.restore();
 }
 function guard(c,f,p){
  const [x,y]=f.p,b=f.body,dir=f.dir,fade=Math.sin(p*Math.PI)**.82;
  haze(c,x,y-b*.37,b*.43,b*.56,indigo,fade*.42);
  haze(c,x+dir*b*.14,y-b*.48,b*.37,b*.33,mist,fade*.32);
  for(let j=0;j<3;j++){
   const t=j*b*.052;
   c.beginPath();c.moveTo(x-dir*b*.41,y-b*.19+t);
   c.bezierCurveTo(x-dir*b*.10,y-b*.32-t,x+dir*b*.48,y-b*.54+t,x+dir*b*.53,y-b*.72+j*b*.06);
   c.lineWidth=Math.max(.75,b*(.018-j*.004));c.strokeStyle=rgba(j?mist:white,fade*(.83-j*.17));c.stroke();
  }
  for(let i=0;i<(f.low?6:13);i++){
   const k=rand(f.key+i*9),a=i*T/13,z=(.13+p*.47)*b,xx=x+Math.cos(a)*z,yy=y-b*(.18+k*.60+p*.14)+Math.sin(a)*z*.24;
   shard(c,xx,yy,b*(.012+k*.022),fade*(.46+k*.36),a+p*2,mist);
  }
 }
 function vanish(c,f,p){
  const [x,y]=f.p,b=f.body,fade=clamp(Math.min(f.age*10+.1,(f.duration-f.age)*9+.1)),s=f.still?0:f.age*2.7;
  haze(c,x,y-b*.32,b*.40,b*.49,indigo,fade*.24);
  for(let i=0;i<(f.low?7:14);i++){
   const a=rand(f.key+i*7),k=(rand(f.key+i*15)+s*.49)%1,ang=i*T/14+s*.67,
    xx=x+Math.cos(ang)*b*(.23+k*.19),yy=y-b*(.13+k*.71)+Math.sin(ang)*b*.15;
   line(c,xx,yy,xx+b*(a-.5)*.09,yy-b*(.02+a*.07),.65+a,mist,fade*(1-k)*.66);
  }
 }
 function parry(c,f,p){
  const [x,y]=f.p,b=f.body,dir=f.dir,fade=(1-p)**1.22,t=1-(1-p)**3;
  const xx=x+dir*b*.26,yy=y-b*.52;
  haze(c,xx,yy,b*(.25+t*.29),b*(.24+t*.20),warm,fade*.54);
  haze(c,xx,yy,b*.24,b*.19,white,fade**2*.73);
  // Relatively rigid crossguard snap. The white blink cuts use thinner, longer lines.
  line(c,xx-dir*b*.35,yy+b*.24,xx+dir*b*.41,yy-b*.29,Math.max(1.3,b*.037),steel,fade*.88);
  line(c,xx-dir*b*.21,yy+b*.15,xx+dir*b*.40,yy-b*.30,Math.max(.9,b*.019),white,fade*.95);
  line(c,xx-dir*b*.095,yy-b*.15,xx+dir*b*.13,yy+b*.18,1.2,white,fade*.86);
  for(let i=0;i<(f.low?8:17);i++){
   const k=rand(f.key+i*13),a=i*T/17+k*.53,dx=Math.cos(a)*b*t*(.18+k*.62),dy=Math.sin(a)*b*t*(.11+k*.41);
   shard(c,xx+dx,yy+dy,b*(.014+k*.027),fade*(.56+k*.31),a+p*1.6,warm);
  }
 }
 function blink(c,f,p){
  const [fx,fy]=f.from,[tx,ty]=f.to,b=f.body,d=Math.hypot(tx-fx,ty-fy);
  if(d<2||p>.66)return;
  const strike=clamp(p*6.4+.28),endX=mix(fx,tx,strike),endY=mix(fy,ty,strike);
  const lift=f.still?0:b*.16,fade=(1-p/.68)**1.3;
  for(let i=0;i<3;i++){
   const grad=c.createLinearGradient(fx,fy,endX,endY);
   grad.addColorStop(0,rgba(steel,0));grad.addColorStop(.51,rgba(mist,fade*(i? .23:.55)));grad.addColorStop(.84,rgba(white,fade*(i?.45:.90)));grad.addColorStop(1,rgba(white,0));
   c.beginPath();c.moveTo(fx,fy-b*(.31+i*.105));
   c.quadraticCurveTo(mix(fx,tx,.52),mix(fy,ty,.52)-b*(.39+i*.09)-lift,endX,endY-b*(.35+i*.1));
   c.lineWidth=Math.max(.7,b*(i?.012:.029));c.strokeStyle=grad;c.stroke();
  }
 }
 function slash(c,f,p,counter){
  const [x,z]=f.p,b=f.body,y=z-b*(counter?.44:.38),dir=f.dir;
  const t=counter?p:clamp((p-.115)/.885),fade=(1-t)**1.25*(counter?1:clamp(p*14)),wave=.49+(1-(1-t)**3)*.53;
  // The ghost appears immediately beside the target, not as a flying beam between targets.
  if(!counter&&p<.035)return;
  const beat=Number(f.bonus)||1;
  // Read successive real strikes as draw / return strokes, even when they all
  // land on the same unit. No extra slash is scheduled between events.
  const tilt=(counter?-.52:(beat%2?-.38:.45)+.11*(rand(f.key+6)-.5))*dir,len=b*(counter?.82:1.18)*wave;
  haze(c,x,y,b*(.28+wave*.32),b*.28,counter?warm:mist,fade*.50);
  c.save();c.translate(x,y);c.scale(dir,1);c.rotate(tilt);
  const g=c.createLinearGradient(-len,0,len,0);
  g.addColorStop(0,rgba(steel,0));g.addColorStop(.24,rgba(counter?warm:steel,fade*.54));g.addColorStop(.67,rgba(white,fade*.99));g.addColorStop(.96,rgba(white,fade*.55));g.addColorStop(1,rgba(white,0));
  c.beginPath();c.moveTo(-len,b*.15);
  c.bezierCurveTo(-len*.56,b*.13,len*.20,-b*.10,len,-b*.22);
  c.bezierCurveTo(len*.49,-b*.055,-len*.19,b*.23,-len,b*.15);c.closePath();c.fillStyle=g;c.fill();
  c.beginPath();c.moveTo(-len*.66,b*.13);
  c.quadraticCurveTo(-len*.02,b*.075,len*.84,-b*.192);c.strokeStyle=rgba(white,fade*.99);c.lineWidth=Math.max(1.1,b*.022);c.stroke();
  if(!f.still&&!counter){
   // The bright edge runs along a wet-ink blade and lifts off its tip.
   const k=clamp(t*2.4),head=mix(-len*.68,len*.94,k),tail=head-len*(.06+.23*(1-k)),
    height=v=>b*(.13-(v/len+.68)*.21),a=fade*(1-k*.68);
   line(c,tail,height(tail),head,height(head),Math.max(.9,b*.030),white,a);
   line(c,-len*.51,b*.22,len*.51,-b*.016,Math.max(.8,b*.010),mist,fade*.64);
  }
  c.restore();
  for(let i=0;i<(f.low?7:14);i++){
   const q=rand(f.key+i*21),a=i*T/14+q*.74,d=b*wave*(.12+q*.46);
   shard(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.58,b*(.012+q*.021),fade*(.72+q*.15),a,counter?warm:mist);
  }
 }
 layers.swordsman=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const p=clamp(f.age/f.duration);
  if(f.cue==='sword-guard')guard(c,f,p);
  else if(f.cue==='sword-flurry')vanish(c,f,p);
  else if(f.cue==='sword-counter')parry(c,f,p);
  else slash(c,f,p,f.cue==='sword-counter-cut');
  return true;
 };
})(window);
