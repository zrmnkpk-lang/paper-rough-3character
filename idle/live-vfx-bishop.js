/* The Duskmoon Bishop. One actual continuous channel paints the world sky
   beneath every unit and HUD. Hits and corrosion applications are independent
   event-driven foreground cues, not a full-screen damage reticle. */
(function(g){
 'use strict';
 const ink=g.PaperLiveInk=g.PaperLiveInk||{},boards=new WeakMap(),T=Math.PI*2;
 const moon=new Image();moon.decoding='async';moon.src='assets/combat-vfx/bishop-eclipse-moon.webp?v=moon1';
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const r=i=>{const x=Math.sin(i*67.341+6.51)*31293.17;return x-Math.floor(x)};
 const rgba=(tone,a)=>'rgba('+tone+','+clamp(a)+')';
 const dusk='47,31,68',black='22,19,33',purple='132,85,175',lavender='190,154,227',silver='238,232,251',silverStone='161,156,184',rust='123,76,117',amber='225,190,140';
 function haze(c,x,y,rx,ry,tone,s){
  if(rx<.25||ry<.25||s<.007)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const gr=c.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,rgba(tone,s));gr.addColorStop(.50,rgba(tone,s*.48));gr.addColorStop(1,rgba(tone,0));
  c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
 }
 function star(c,x,y,s,tone,a=1,tilt=0){
  c.save();c.translate(x,y);c.rotate(tilt);c.fillStyle=rgba(tone,a);c.beginPath();
  c.moveTo(-s,0);c.lineTo(-s*.17,-s*.18);c.lineTo(0,-s*.8);c.lineTo(s*.17,-s*.18);c.lineTo(s,0);c.lineTo(s*.17,s*.18);c.lineTo(0,s*.8);c.lineTo(-s*.17,s*.18);c.closePath();c.fill();c.restore()
 }
 function line(c,points,tone,a,w){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=rgba(tone,a);c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()
 }
 function arc(c,x,y,rx,ry,begin,end,color,alpha,width){
  c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,begin,end);
  c.strokeStyle=rgba(color,alpha);c.lineWidth=width;c.lineCap='round';c.stroke()
 }
 function skyDraw(c,w,h,age,duration,step,still,low){
  const t=clamp(age/duration),rise=Math.min(1,age/.4),phase=Math.max(0,age-step),pulse=step>0?Math.exp(-phase*6):0;
  const intensity=rise*(.70+.30*t),x=w*.53,y=h*(w<h?.24:.23),R=Math.min(w*.18,h*.20);
  // Scene wash and lunar corona are below the board, so bars stay at their normal contrast.
  c.clearRect(0,0,w,h);
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,rgba(black,intensity*(.36+.08*t)));
  bg.addColorStop(.42,rgba(dusk,intensity*(.28+.05*pulse)));
  bg.addColorStop(.78,rgba(dusk,intensity*.19));
  bg.addColorStop(1,rgba(black,intensity*.10));
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  const corona=R*(1.56+.16*t+.06*pulse);
  haze(c,x,y,corona*1.45,corona*1.34,purple,intensity*(.24+.07*pulse));
  haze(c,x,y,corona*1.06,corona*1.02,lavender,intensity*.18);
  // Broken, slowly orbiting penumbra strands; not constant animation of a single image.
  for(let i=0;i<(low?18:32);i++){
   const a=i*2.399+(still?0:age*.12)*(i%2?1:-1),q=r(i*17+8),rr=R*(1.01+q*.25+.045*Math.sin(age*1.7+i));
   const xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.99;
   haze(c,xx,yy,R*(.08+.13*q),R*(.037+.085*q),i%3===0?silverStone:lavender,intensity*(.08+.09*q));
   if(i%5===0)star(c,xx,yy,R*(.013+.020*q),silver,intensity*.67*(.4+.6*Math.sin(a+age)**2),a);
  }
  c.save();c.globalAlpha=intensity;c.beginPath();c.arc(x,y,R,0,T);c.clip();
  if(moon.complete&&moon.naturalWidth)c.drawImage(moon,x-R,y-R,R*2,R*2);
  else{const gr=c.createRadialGradient(x-R*.32,y-R*.40,0,x,y,R);gr.addColorStop(0,'#a2a0bb');gr.addColorStop(1,'#262535');c.fillStyle=gr;c.fillRect(x-R,y-R,R*2,R*2);}
  // One slowly moving shadow progressively eclipses the detailed moon surface.
  const shadowX=x+R*(1.44-1.54*t),shadowY=y+R*(.40-.29*t),shadow=c.createRadialGradient(shadowX,shadowY,R*.62,shadowX,shadowY,R*1.06);
  shadow.addColorStop(0,rgba(black,.98));shadow.addColorStop(.75,rgba(dusk,.97));shadow.addColorStop(.92,rgba(black,.76));shadow.addColorStop(1,rgba(dusk,0));c.beginPath();c.arc(shadowX,shadowY,R*1.06,0,T);c.fillStyle=shadow;c.fill();
  c.restore();
  arc(c,x,y,R,R,.0,T,lavender,intensity*(.33+.13*pulse),Math.max(1,R*.015));
  arc(c,x,y,R*1.013,R*1.013,Math.PI*.98,Math.PI*1.68,silver,intensity*(.62+.19*pulse),Math.max(1.4,R*.018));
  arc(c,x,y,R*1.02,R*1.02,.22*Math.PI,.76*Math.PI,purple,intensity*.6,Math.max(1,R*.011));
  // Thin corona tongues curl outwards as later pulses become more intense.
  for(let i=0;i<(low?7:13);i++){
   const a=i*T/(low?7:13)+(still?0:age*.12),q=r(i+36);
   const ps=[];for(let j=0;j<=8;j++){const k=j/8,a2=a+Math.sin(k*1.7+q)*.2,rr=R*(.99+k*(.12+q*.10+t*.10*pulse));ps.push([x+rr*Math.cos(a2),y+rr*Math.sin(a2)])}
   line(c,ps,i%3?lavender:silver,intensity*(.17+q*.18+pulse*.11),Math.max(.6,R*.009*(1+q)));
  }
  // Real volumetric purple mist drifts across the field. A transparent wash
  // never hides silhouettes or the status/health rows above them.
  for(let i=0;i<(low?8:14);i++){
   const q=r(i*13+8),a=r(i*29+6),v=r(i+13),px=w*((a+age*(still?0:.017+v*.006))%1),py=h*(.42+.51*q);
   haze(c,px,py,w*(.12+.085*v),h*(.040+.045*q),i%3?dusk:purple,intensity*(.13+.04*t+.035*pulse)*(1-.20*q));
  }
  if(step>0){
   const p=clamp(phase/.95),alpha=(1-p)**1.6*intensity;
   // Each actual hit beat pushes its own atmospheric ring from sky to field.
   arc(c,x,y,R*(1.08+p*.78),R*(1.08+p*.78),0,T,silver,alpha*.38,Math.max(.6,R*.010*(1-p)));
   const beam=c.createLinearGradient(x,y+R,x,h);beam.addColorStop(0,rgba(lavender,alpha*.18));beam.addColorStop(.50,rgba(purple,alpha*.09));beam.addColorStop(1,rgba(dusk,0));
   c.fillStyle=beam;c.beginPath();c.moveTo(x-R*.71,y+R*.25);c.lineTo(x+R*.75,y+R*.25);c.lineTo(w*.93,h);c.lineTo(w*.08,h);c.closePath();c.fill();
  }
 }
 function sync(board,state,clock,{still=false,low=false}={}){
  if(!board)return;
  const world=board.closest('.world');if(!world)return;let s=boards.get(world);
  if(!state){if(s){s.canvas.remove();boards.delete(world);}return;}
  if(!s){const canvas=document.createElement('canvas');canvas.className='bishop-moon-sky';canvas.setAttribute('aria-hidden','true');world.append(canvas);
   const c=canvas.getContext('2d');if(!c){canvas.remove();return;}boards.set(world,s={canvas,c});}
  const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;const ratio=Math.min(devicePixelRatio||1,low?1:1.4);
  const cw=Math.ceil(w*ratio),ch=Math.ceil(h*ratio);
  if(s.canvas.width!==cw||s.canvas.height!==ch){s.canvas.width=cw;s.canvas.height=ch;}
  s.c.setTransform(ratio,0,0,ratio,0,0);
  const age=Math.max(0,clock-state.start),duration=state.until-state.start;
  s.canvas.dataset.step=String(state.step||0);s.canvas.dataset.phase=String(Math.round(age*100)/100);
  skyDraw(s.c,w,h,age,duration,state.step||0,still,low);
 }
 function corrosion(c,f,t){
  const b=f.body,fade=1-t,spread=b*(.15+.23*t),cx=0,cy=-b*.42;
  haze(c,cx,cy,b*.30,b*.37,dusk,Math.sin(t*Math.PI)*.58);
  // The target's gear appears to split under a crawling silver-violet etch.
  for(let i=0;i<(f.low?5:9);i++){
   const a=i*T/(f.low?5:9)+r(f.key+i)*.35,h=r(i*17+3),end=spread*(.68+.38*h),pts=[];
   for(let j=0;j<=6;j++){const u=j/6,q=u*end,th=a+(j%2?.17:-.17)*h;pts.push([Math.cos(th)*q,cy+Math.sin(th)*q*.71]);}
   line(c,pts,black,fade*.92,b*.024*(1-.35*h));line(c,pts,i%2?rust:lavender,fade*.91,b*.009+.3);
   const x=Math.cos(a)*spread,y=cy+Math.sin(a)*spread*.62-b*Math.sin(t*Math.PI)*.12*h;
   star(c,x,y,b*(.012+.012*h),i%3?silverStone:amber,fade*.76,a);
  }
  for(let i=0;i<(f.low?7:14);i++){
   const a=r(i+f.key)*T,h=r(f.key+i*37),xx=Math.cos(a)*spread,yy=cy+Math.sin(a)*spread*.60+t*b*.34;
   haze(c,xx,yy,b*(.028+.04*h),b*.055,black,fade*.41);
   line(c,[[xx,yy],[xx+.012*b,yy+b*.07*(1-h)]],rust,fade*.73,b*.012);}
 }
 function hit(c,f,t){
  const b=f.body,fade=1-t,m=Math.min(1,Math.max(.2,(f.bonus||1)/1.8)),cx=0,cy=-b*.36;
  // The localized silver-dark ray visibly resolves at each credited recipient.
  const beam=c.createLinearGradient(0,-b*1.35,0,cy+b*.3);
  beam.addColorStop(0,rgba(lavender,0));beam.addColorStop(.48,rgba(lavender,fade*.25*m));beam.addColorStop(.78,rgba(silver,fade*.69*m));beam.addColorStop(1,rgba(dusk,0));
  const w=b*(.04+.034*m)*(1-t*.45);
  c.beginPath();c.moveTo(-w*.35,-b*1.42);c.lineTo(w*.75,-b*1.35);c.lineTo(w*1.42,cy+b*.21);c.lineTo(-w*1.14,cy+b*.17);c.closePath();c.fillStyle=beam;c.fill();
  haze(c,cx,cy,b*.26,b*.34,purple,fade*.37*m);haze(c,cx,cy,b*.12,b*.16,silver,fade*.48*m);
  for(let i=0;i<(f.low?7:14);i++){const a=i*2.4+hRand(f.key+i),h=r(f.key+i*17),q=b*t*(.10+.42*h),x=Math.cos(a)*q,y=cy+Math.sin(a)*q*.65-b*t*.17;
   line(c,[[x,y],[x-Math.cos(a)*b*.06*fade,y-Math.sin(a)*b*.07*fade]],i%3?silver:lavender,fade*(.75+.24*m),Math.max(.7,b*.012*m));if(i%4===0)star(c,x,y,b*.023*m,silver,fade,a);}
 }
 const hRand=i=>r(i)*.35;
 function draw(c,f){
  if(!f.cue.startsWith('bishop-'))return false;
  const t=clamp(f.age/f.duration),b=f.body,fade=1-t,[x,y]=f.p;c.save();c.translate(x,y);
  if(f.cue==='bishop-corrosion')corrosion(c,f,t);
  else if(f.cue==='bishop-moon-strike')hit(c,f,t);
  else if(f.cue==='bishop-moon-chant'){
   // The source's staff/upper body briefly answers each real pulse. Small
   // crescent fragments alternate, while the actual world eclipse is separate.
   const a=fade*.75,m=Math.min(1,(f.bonus||1)/1.5);
   haze(c,0,-b*.68,b*.29,b*.23,lavender,a*.33);
   for(let i=0;i<4;i++){const ang=-2.29+i*.35+t*.62;arc(c,0,-b*.58,b*(.20+t*.12),b*(.20+t*.10),ang,ang+.27,i%2?silver:purple,a*(.7+.3*m),b*.016);}
  }else if(f.cue==='bishop-moon-rise'){
   haze(c,f.dir*b*.1,-b*.64,b*.34,b*.35,lavender,Math.sin(t*Math.PI)*.49);
   for(let i=0;i<6;i++){let a=i*T/6+t*2;star(c,Math.cos(a)*b*.27,-b*.71+Math.sin(a)*b*.20,b*.026,silver,Math.sin(t*Math.PI)*.78,a);}
  }
  c.restore();return true;
 }
 ink.bishop=draw;g.PaperBishopSky={sync};
})(window);
