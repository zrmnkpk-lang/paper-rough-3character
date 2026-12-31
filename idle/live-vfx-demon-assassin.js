/* The exorcist: tarnished silver/black iron, ocher glints and blood-red
   seals. Distinct from the heroine's violet shadow magic. All marks respond
   to real completed events; missile positions come from the simulation. */
(function(g){
 'use strict';
 const layers=g.PaperLiveInk=g.PaperLiveInk||{},T=Math.PI*2;
 const standee=new Image(),dart=new Image();standee.decoding=dart.decoding='async';
 standee.src='assets/demon-assassin.webp?enemyart4';dart.src='assets/combat-vfx/demon-dart.webp?v=demon1';
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const r=i=>{const x=Math.sin(i*83.431+2.7)*41823.271;return x-Math.floor(x)};
 const rgba=(tone,a)=>'rgba('+tone+','+clamp(a)+')';
 const ash='74,66,59',black='22,18,22',wine='121,41,44',red='202,84,55',hot='249,171,100',silver='249,238,208',iron='142,151,145',gold='208,164,102';
 function glow(c,x,y,rx,ry,tone,strength){
  if(rx<.1||ry<.1||strength<.006)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const gr=c.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,rgba(tone,strength));gr.addColorStop(.41,rgba(tone,strength*.64));gr.addColorStop(1,rgba(tone,0));
  c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
 }
 function star(c,x,y,s,color,alpha=1,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=rgba(color,alpha);c.beginPath();
  c.moveTo(-s,0);c.lineTo(-s*.18,-s*.11);c.lineTo(0,-s*.83);c.lineTo(s*.18,-s*.11);c.lineTo(s,0);c.lineTo(s*.18,s*.11);c.lineTo(0,s*.83);c.lineTo(-s*.18,s*.11);c.closePath();c.fill();c.restore();
 }
 function line(c,x1,y1,x2,y2,tone,a,w){
  c.strokeStyle=rgba(tone,a);c.lineWidth=Math.max(.7,w);c.lineCap='round';
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
 }
 function wisps(c,f,b,t,span=.50){
  const alpha=Math.sin(t*Math.PI)**.67,n=f.low?10:18;
  for(let i=0;i<n;i++){
   const a=(i*2.4+r(f.key+i)*.3)+t*1.2,h=r(f.key+i*7),d=b*t*(.30+.68*h)*span;
   const x=Math.cos(a)*d*1.5,y=-b*.20+Math.sin(a)*d*.61-b*t*.12;
   const rad=b*(.09+.07*h)*(1+.65*t);
   glow(c,x,y,rad*1.3,rad*.88,i%3===0?ash:black,alpha*.44);
   if(i%4===0){glow(c,x,y,rad*.56,rad*.29,wine,alpha*.51);line(c,x,y,x-b*.03,y-b*.035,hot,alpha*.28,b*.009);}
  }
 }
 function slash(c,p,b,angle,span,t,weight=1){
  const f=(1-t)**.65,reach=span*(.55+.45*(1-(1-t)**4)),sway=span*.22;
  c.save();c.translate(...p);c.rotate(angle);
  // Each stroke has a dark base, tapered steel ridge and a narrow pale reflection.
  const grd=c.createLinearGradient(-reach/2,-sway,reach/2,sway);
  grd.addColorStop(0,rgba(wine,0));grd.addColorStop(.26,rgba(wine,.89*f));grd.addColorStop(.57,rgba(iron,.9*f));grd.addColorStop(.72,rgba(silver,.98*f));grd.addColorStop(1,rgba(gold,0));
  c.beginPath();c.moveTo(-reach*.58,sway*.80);c.quadraticCurveTo(-reach*.17,-sway*.53,reach*.59,-sway*.88);
  c.quadraticCurveTo(reach*.09,-sway*.12,-reach*.58,sway*.80);c.fillStyle=grd;c.fill();
  c.beginPath();c.moveTo(-reach*.41,sway*.38);c.quadraticCurveTo(-reach*.03,-sway*.48,reach*.5,-sway*.80);
  c.strokeStyle=rgba(silver,.89*f);c.lineWidth=Math.max(1,b*.012*weight*(1-.4*t));c.stroke();
  for(let i=0;i<5;i++){const d=r(i+b),xx=reach*(d-.45),yy=-sway*(.25+d)+t*b*.07;star(c,xx,yy,b*(.012+.012*d)*weight,gold,f*.76,d*Math.PI)}
  c.restore();
 }
 function shadowPaper(c,x,y,h,dir,alpha){
  if(!standee.complete||!standee.naturalWidth||alpha<=.01)return;
  const w=h*standee.naturalWidth/standee.naturalHeight;
  c.save();c.translate(x,y);c.scale(dir,1);c.globalAlpha=alpha;c.filter='sepia(.58) saturate(.75) brightness(.77)';
  c.drawImage(standee,-w/2,-h,w,h);c.restore();
 }
 function ambush(c,f,t){
  const [x,y]=f.from,[tx,ty]=f.to,b=f.body,dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy)||1;
  c.save();
  // A tangible source silhouette collapses before the landing appears. It is
  // a short-lived impression of the approved paper art, not another actor.
  shadowPaper(c,x,y,b,Math.sign(dx)||f.dir,.49*(1-t)**2);
  c.save();c.translate(x,y);wisps(c,f,b,Math.min(1,t*1.53),.65);c.restore();
  const start=Math.min(1,t*2.8),trailEnd=Math.max(0,start-.75*t);
  for(let i=0;i<(f.low?5:9);i++){
   const q=mix(trailEnd,start,i/8),px=x+dx*q,py=y+dy*q-b*.34;
   let w=b*(.14-.08*i/8);glow(c,px,py,w,w*.62,i%3?black:wine,(1-t)*.40);
   if(i%2===0)line(c,px,py,px-dx/length*b*.13,py-dy/length*b*.13,i%4?ash:red,(1-t)*.48,b*.014);
  }
  c.save();c.translate(tx,ty);wisps(c,f,b,clamp((t-.06)/.94),.48);
  shadowPaper(c,f.dir*b*.07,0,b,f.dir,.24*(1-t));c.restore();
  c.restore();
 }
 function projectile(c,f){
  const [x,y]=f.p,[tx,ty]=f.to,b=f.body,dx=tx-x,dy=ty-y,theta=Math.atan2(dy,dx),len=Math.hypot(dx,dy),age=f.age;
  c.save();c.translate(x,y);c.rotate(Number.isFinite(theta)&&len>.0001?theta:(f.dir>0?0:Math.PI));
  // A brief taper trails the rotating actual metal dart, without replacing it.
  const span=b*Math.min(.46,.06+age*2.1),fade=f.still?.52:.82;
  for(let i=0;i<(f.low?3:7);i++){
   const q=i/(f.low?3:7),j=q*span;glow(c,-j,Math.sin(i*2.15+age*26)*b*.012,b*(.042+.043*q),b*(.028+.026*q),i%2?ash:wine,fade*(1-q)*.33);
   if(i%2===0)line(c,-j,0,-j-span*.18,b*.01,iron,fade*(1-q)*.61,b*.009);
  }
  if(dart.complete&&dart.naturalWidth){
   const w=b*.44,h=w*dart.naturalHeight/dart.naturalWidth;
   glow(c,-w*.17,0,w*.17,Math.max(2,h*1.8),gold,.21);
   c.drawImage(dart,-w*.985,-h*.491,w,h);
   const q=(Math.cos(age*19)+1)*.5;
   line(c,-w*.21,-h*.04,-w*.01,0,silver,.66+.26*q,b*.009);
   star(c,-w*.020,-h*.015,b*(.024+.012*q),silver,.96,q*.7);
   glow(c,-w*.02,0,b*.052,b*.036,silver,.23+.12*q);
  }else{
   // Safe loading-frame fallback only. The shipped icon and actual fight
   // tests require the independently drawn dart asset to decode.
   c.fillStyle='#aeb2b0';c.beginPath();c.moveTo(0,0);c.lineTo(-b*.11,-b*.04);c.lineTo(-b*.30,-b*.012);c.lineTo(-b*.30,b*.012);c.lineTo(-b*.11,b*.04);c.closePath();c.fill();
  }
  c.restore();
 }
 function draw(c,f){
  if(!f.cue.startsWith('demon-'))return false;
  const t=clamp(f.age/f.duration),b=f.body,[x,y]=f.p,fade=1-t;
  c.save();
  if(f.cue==='demon-ambush'){ambush(c,f,t);c.restore();return true;}
  if(f.cue==='demon-dart-flight'){projectile(c,f);c.restore();return true;}
  c.translate(x,y);
  const p=[0,-b*.42],k=f.dir;
  if(f.cue==='demon-edge'){
   slash(c,p,b,k>0?-.73:-2.4,b*.78,t);
  }else if(f.cue==='demon-silence-strike'){
   // A precise close-range diagonal sign, with a red secondary crescent and
   // broken metal sparks. Not a multi-target blast or a static reticle.
   glow(c,p[0],p[1],b*.34,b*.35,wine,fade*.31);
   slash(c,p,b,k>0?-1.02:-2.12,b*1.10,t,1.3);
   if(t>.06)slash(c,[0,p[1]+b*.05],b,k>0?.28:2.85,b*.73,Math.min(1,(t-.06)/.94),.75);
   for(let i=0;i<(f.low?7:16);i++){
    const a=r(f.key+i)*T,s=b*t*(.18+.48*r(i+9)),xx=Math.cos(a)*s,yy=p[1]+Math.sin(a)*s*.68;
    line(c,xx,yy,xx-Math.cos(a)*b*.047*fade,yy-Math.sin(a)*b*.04*fade,hot,fade*.85,b*.011);}
  }else if(f.cue==='demon-silence-seal'){
   // Short ink strips cross the recipient's mouth/upper body; a lasting
   // silence is tracked by the common HUD icon rather than a floating line.
   const cy=-b*.68,e=Math.sin(t*Math.PI),spread=b*.28;
   glow(c,0,cy,b*.34,b*.18,black,e*.45);
   for(const sign of [-1,1]){
    const sx=sign*spread*(1-t);line(c,sx,cy-b*.03,sx*.28,cy+b*.02,wine,e*.93,b*.042);
    line(c,sx,cy-b*.07,sx*.22,cy+b*.03,gold,e*.80,b*.009);
   }
   for(let i=0;i<7;i++){const z=r(f.key+i),a=i*2.4+t,dx=Math.cos(a)*b*t*.23,dy=cy+Math.sin(a)*b*t*.13;star(c,dx,dy,b*(.011+.008*z),i%2?gold:red,e*.72,a);}
  }else if(f.cue==='demon-dart-impact'){
   glow(c,0,p[1],b*.25,b*.21,wine,fade*.58);glow(c,0,p[1],b*.16,b*.12,hot,fade*.52);
   for(let i=0;i<(f.low?8:17);i++){const a=i*2.39+r(f.key+i)*.31,dist=b*t*(.17+.48*r(i+31)),xx=Math.cos(a)*dist,yy=p[1]+Math.sin(a)*dist*.62;
    line(c,xx,yy,xx-Math.cos(a)*b*.08*fade,yy-Math.sin(a)*b*.08*fade,i%3?silver:red,fade*.95,b*.009+.4);if(i%4===0)star(c,xx,yy,b*.016,gold,fade,a);}
   slash(c,p,b,k>0?-.36:-2.78,b*.69,t,.79);
  }else if(f.cue==='demon-stack-gain'){
   // Subtle steel catches light as the counter grows; never a permanent aura.
   const e=Math.sin(t*Math.PI);
   for(let i=0;i<4;i++){let x=k*b*(.16+.035*i),y=-b*(.25+.10*i)+t*.08*b;star(c,x,y,b*.019,gold,e*.62,i*.8);}
  }else if(f.cue==='demon-dart-ready'){
   const e=Math.sin(t*Math.PI);for(let i=0;i<5;i++){const a=2.4*i+t*2.2;star(c,k*b*.27+Math.cos(a)*b*.13,-b*.56+Math.sin(a)*b*.14,b*.026,silver,e*.8,a);}
  }
  c.restore();return true;
 }
 layers.demonAssassin=draw;
})(window);
