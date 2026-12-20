/* Giant Axe, simulation-driven steel and grit painted over real unit coordinates. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const cues=new Set(['axe-windup','axe-cleave','axe-spin','axe-spin-tick','axe-lifesteal']);
 const ivory='255,236,194',steel='179,203,203',cold='95,126,139',blued='49,69,81',soot='40,33,37',umber='112,74,55',copper='225,150,86',rust='146,70,43',mint='157,224,152';
 const clamp=x=>Math.max(0,Math.min(1,x));
 const rgba=(col,a)=>'rgba('+col+','+clamp(a)+')';
 function random(i){const q=Math.sin(i*127.1+12.3)*43758.5453;return q-Math.floor(q);}
 function haze(c,x,y,rx,ry,col,a){
  if(rx<.5||ry<.5||a<.008)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,rgba(col,a));g.addColorStop(.38,rgba(col,a*.58));g.addColorStop(1,rgba(col,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function stroke(c,x,y,xx,yy,ww,col,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=ww;c.lineCap='round';c.strokeStyle=rgba(col,a);c.stroke();
 }
 function chip(c,x,y,s,r,a,k){
  if(s<.24||a<.01)return;
  c.save();c.translate(x,y);c.rotate(r);
  c.beginPath();c.moveTo(-s,-s*.32);c.lineTo(-s*.16,-s*.61);c.lineTo(s,-s*.25);c.lineTo(s*.52,s*.43);c.lineTo(-s*.6,s*.5);c.closePath();
  const g=c.createLinearGradient(-s,-s,s,s);g.addColorStop(0,rgba(copper,a*.88));g.addColorStop(.43,rgba(umber,a));g.addColorStop(1,rgba(soot,a));
  c.fillStyle=g;c.fill();if(k>.57)stroke(c,-s*.16,-s*.61,s,-s*.25,Math.max(.55,s*.09),ivory,a*.5);c.restore();
 }
 function axeHead(c,x,y,s,a,opacity){
  c.save();c.translate(x,y);c.rotate(a);
  stroke(c,-s*.92,s*.42,s*.24,-s*.18,s*.16,umber,opacity*.91);
  stroke(c,-s*.85,s*.35,s*.12,-s*.14,s*.045,copper,opacity*.79);
  c.beginPath();c.moveTo(-s*.24,-s*.32);c.quadraticCurveTo(s*.19,-s*.33,s*.61,-s*.68);c.quadraticCurveTo(s*1.06,0,s*.82,s*.54);
  c.quadraticCurveTo(s*.42,s*.18,-s*.20,s*.24);c.closePath();
  const g=c.createLinearGradient(-s*.4,-s*.1,s*.95,s*.13);g.addColorStop(0,rgba(soot,opacity));g.addColorStop(.49,rgba(blued,opacity));g.addColorStop(.8,rgba(steel,opacity*.97));g.addColorStop(1,rgba(ivory,opacity));
  c.fillStyle=g;c.fill();c.strokeStyle=rgba(ivory,opacity*.63);c.lineWidth=Math.max(.76,s*.045);c.stroke();
  c.beginPath();c.moveTo(s*.60,-s*.66);c.quadraticCurveTo(s*1.003,-s*.01,s*.82,s*.51);c.strokeStyle=rgba(ivory,opacity*.96);c.lineWidth=Math.max(.75,s*.095);c.stroke();
  stroke(c,s*.61,-s*.28,s*.56,s*.28,Math.max(.69,s*.065),cold,opacity*.91);
  stroke(c,-s*.25,-s*.22,-s*.16,s*.18,Math.max(.7,s*.11),copper,opacity*.85);
  c.restore();
 }
 function raise(c,f,p){
  const [x,y]=f.p,b=f.body;
  const a=clamp(Math.min(8*p,(1-p)*3)),s=Math.sin(p*Math.PI),fx=x-f.dir*b*(.28+s*.17),fy=y-b*(.61+s*.46);
  haze(c,fx,fy,b*.39,b*.20,steel,a*.22);
  if(!f.still){
   c.beginPath();c.moveTo(x-f.dir*b*.46,y-b*.36);c.quadraticCurveTo(x-f.dir*b*.78,y-b*.70,fx,fy);
   c.lineWidth=Math.max(1.5,b*.035);c.strokeStyle=rgba(steel,a*.47);c.stroke();
  }
  axeHead(c,fx,fy,b*.21,-f.dir*(.78+p*.74),a*.72);
 }
 function cleave(c,f,p){
  const [x,y]=f.p,b=f.body,dir=f.dir,t=1-(1-p)**3,fade=(1-p)**1.21;
  const height=b*1.10,hx=x-dir*b*.12,ground=y-b*.025;
  haze(c,x,ground,b*(.26+t*.63),b*(.1+t*.1),umber,fade*.67);
  haze(c,hx,y-b*.34,b*.25,b*.60,steel,fade**2*.46);
  // Single heavy downward strand, broken chips and compressed ground fissure.
  const g=c.createLinearGradient(hx,y-height,hx,ground);g.addColorStop(0,rgba(steel,0));g.addColorStop(.22,rgba(cold,fade*.62));g.addColorStop(.65,rgba(steel,fade*.77));g.addColorStop(.89,rgba(ivory,fade*.89));g.addColorStop(1,rgba(copper,0));
  c.beginPath();c.moveTo(hx-dir*b*.52,y-height);
  c.bezierCurveTo(hx+dir*b*.34,y-b*.87,hx+dir*b*.46,y-b*.32,hx,ground);
  c.quadraticCurveTo(hx+dir*b*.19,y-b*.43,hx-dir*b*.35,y-b*.80);c.closePath();c.fillStyle=g;c.fill();
  c.beginPath();c.moveTo(hx-dir*b*.15,y-b*.85);c.quadraticCurveTo(hx+dir*b*.44,y-b*.43,hx,ground);
  c.lineWidth=Math.max(1.15,b*.026);c.strokeStyle=rgba(ivory,fade*.92);c.stroke();
  c.beginPath();c.moveTo(x-b*.64*t,ground+b*.14*t);c.lineTo(x-b*.25*t,ground-b*.093*t);c.lineTo(x-b*.04*t,ground+.025*b*t);
  c.lineTo(x+b*.34*t,ground-b*.105*t);c.lineTo(x+b*.61*t,ground-b*.02*t);c.lineWidth=Math.max(.78,b*.02);c.strokeStyle=rgba(soot,fade*.89);c.stroke();
  for(let i=0;i<(f.low?10:21);i++){
   const a=random(f.key+i*5),z=random(f.key+i*19),v=(a-.5)*2,xx=x+v*b*t*(.24+z*.83),yy=ground+b*(z-.54)*t*.19-b*Math.sin(p*Math.PI)*(.14+a*.54);
   chip(c,xx,yy,b*(.012+z*.050),a*6+p*3,fade*.87,z);
   if(i%2===0)stroke(c,xx,yy,xx-v*b*.123,yy+b*.068,.7+z,ivory,fade*.69);
  }
 }
 function ellipseArc(c,x,y,rx,ry,a,b){
  if(rx<1||ry<1)return false;
  c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);return true;
 }
 function spin(c,f,p){
  const [x,y]=f.p,b=f.body,dir=f.dir||1;
  const life=clamp(Math.min(f.age*10+.24,(f.duration-f.age)*6+.12));
  // Four turns at half-second cadence. Visibility does not change the gameplay ring.
  const phase=f.age*2*T*dir,ax=f.rX*.78,ay=f.rY*.54,cy=y-b*.21;
  const [px,py]=[x+Math.cos(phase)*ax,cy+Math.sin(phase)*ay];
  haze(c,x,y,f.rX*.69,f.rY*.31,umber,life*.32);haze(c,px,py,b*.37,b*.25,steel,life*.37);
  // The back of the axe drags a broad, beveled steel shaving. The head
  // remains at the actual moving caster and the four tick events stay separate.
  if(!f.still){
   const width=b*(.075+.032*(.5+.5*Math.sin(phase))),n=f.low?7:11,outer=[],inner=[];
   for(let i=0;i<=n;i++){
    const q=i/n,ang=phase-dir*(1-q)*1.55,spread=width*Math.sin(q*Math.PI)**.8;
    outer.push([x+Math.cos(ang)*(ax+spread),cy+Math.sin(ang)*(ay+spread*.48)]);
    inner.push([x+Math.cos(ang)*(ax-spread*.33),cy+Math.sin(ang)*(ay-spread*.25)]);
   }
   const g=c.createLinearGradient(...outer[0],px,py);g.addColorStop(0,rgba(blued,0));
   g.addColorStop(.45,rgba(cold,life*.55));g.addColorStop(.86,rgba(steel,life*.83));g.addColorStop(1,rgba(ivory,life*.8));
   c.beginPath();outer.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));
   for(let i=n;i>=0;i--)c.lineTo(...inner[i]);c.closePath();c.fillStyle=g;c.fill();
  }
  const count=f.low?12:22;
  for(let i=0;i<count;i++){
   const t=i/(count-1),lag=(.035+t*1.55)*dir,w=Math.max(.76,b*(.047*(1-t)+.009));
   const a=phase-lag,beta=a+.106;
   if(!ellipseArc(c,x,cy,ax,ay,a,beta))continue;
   c.lineWidth=w;c.lineCap='round';c.strokeStyle=rgba(i%3===0?steel:i%3===1?ivory:cold,life*(1-t)**1.46*(f.still?.56:.89));c.stroke();
   if(i%4===2){
    const xx=x+Math.cos(a)*ax,yy=cy+Math.sin(a)*ay;
    stroke(c,xx,yy,xx-Math.cos(a+.7)*b*.13,yy-Math.sin(a+.7)*b*.09,.8+t,ivory,life*(1-t)*.78);
   }
  }
  if(!f.still)for(let i=0;i<(f.low?7:15);i++){
   const k=random(f.key+i*12),z=random(f.key+i*22),a=i*T/15-phase*.44+k*.67,xx=x+Math.cos(a)*f.rX*(.42+k*.43),yy=y+Math.sin(a)*f.rY*(.30+z*.34);
   haze(c,xx,yy,b*(.075+k*.18),b*(.040+z*.08),umber,life*(.13+k*.18));
  }
  axeHead(c,px,py,b*(f.still?.115:.145),Math.atan2(Math.cos(phase)*ay,-Math.sin(phase)*ax)+(dir<0?Math.PI:0),life*.94);
 }
 function tick(c,f,p){
  const [x,y]=f.p,b=f.body,hot=f.bonus?1.22:1,t=1-(1-p)**2,fade=(1-p)**1.6,rx=f.rX*(.6+t*.38),ry=f.rY*(.60+t*.38);
  haze(c,x,y,rx,ry,umber,fade*.41*hot);
  const n=f.low?10:19;
  for(let i=0;i<n;i++){
   const k=random(f.key+i*4),z=random(f.key+i*13+4),a=i*T/n+k*.46,cos=Math.cos(a),sin=Math.sin(a),r=.68+.29*k;
   const xx=x+cos*rx*r,yy=y+sin*ry*r;
   haze(c,xx,yy,b*(.075+z*.14),b*(.05+k*.10),i%3?umber:rust,fade*.36*hot);
   chip(c,xx,yy-b*(.11+z*.32)*Math.sin(p*Math.PI),b*(.013+k*.027),a+p*4,fade*.76*hot,z);
   if(i%3===0)stroke(c,xx,yy,xx+cos*b*.14,yy+sin*b*.09,1.1+k,steel,fade*.74*hot);
  }
 }
 function lifesteal(c,f,p){
  const [x,y]=f.p,b=f.body,fade=(1-p)**1.28,t=p*.5;
  haze(c,x,y-b*(.34+t),b*.36,b*.36,mint,fade*.48);
  for(let i=0;i<(f.low?5:9);i++){
   const a=i*T/9+p*2,k=random(f.key+i*7),xx=x+Math.cos(a)*b*(.39-t*.52),yy=y-b*(.24+t+k*.25)+Math.sin(a)*b*.11;
   stroke(c,xx,yy,xx+Math.cos(a)*b*.065,yy+b*.065,.85+k,mint,fade*.91);
  }
 }
 layers.axeman=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const p=clamp(f.age/f.duration);
  if(f.cue==='axe-windup')raise(c,f,p);
  else if(f.cue==='axe-cleave')cleave(c,f,p);
  else if(f.cue==='axe-spin')spin(c,f,p);
  else if(f.cue==='axe-spin-tick')tick(c,f,p);
  else lifesteal(c,f,p);
  return true;
 };
})(window);
