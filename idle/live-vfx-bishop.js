/* The Duskmoon Bishop. One actual continuous channel paints the world sky
   beneath every unit and HUD. Hits and corrosion applications are independent
   event-driven foreground cues, not a full-screen damage reticle. */
(function(g){
 'use strict';
 const ink=g.PaperLiveInk=g.PaperLiveInk||{},boards=new WeakMap(),T=Math.PI*2;
 const moon=new Image();moon.decoding='async';moon.src='assets/combat-vfx/bishop-eclipse-moon.webp?v=moon1';
 function imageMat(name){const im=new Image();im.decoding='async';im.src='assets/combat-vfx/'+name+'.webp?v=eclipse2';return im;}
 const plasma=imageMat('bishop-corona-plasma'),veil=imageMat('bishop-umbra-veil');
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
 function plate(c,img,x,y,w,h,opacity,angle=0){
  if(!img.complete||!img.naturalWidth||opacity<=0)return false;
  c.save();c.globalAlpha=clamp(opacity);c.translate(x,y);if(angle)c.rotate(angle);
  c.drawImage(img,-w/2,-h/2,w,h);c.restore();return true;
 }
 function skyDraw(c,w,h,age,duration,step,still,low){
  const progress=clamp(age/duration),on=clamp(age/.42),chron=still?0:age,
   phase=clamp(age-step),pulse=step?Math.exp(-7*phase):0,
   heart=1+.009*Math.sin(chron*2.8)+.017*pulse,
   x=w*(w<h?.54:.70),y=h*(w<h?.25:.225),R=Math.min(w*.181,h*.173)*heart,
   fold=clamp((progress-.10)/.78),end=clamp((progress-.69)/.31);
  c.clearRect(0,0,w,h);
  c.save();c.globalAlpha=on;
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,rgba('13,9,27',.66+.17*fold));sky.addColorStop(.35,rgba('35,19,56',.55+.13*fold));
  sky.addColorStop(.74,rgba('42,28,57',.21+.10*fold));sky.addColorStop(1,rgba('17,16,28',.10));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  // The halo is a hot turbulent solar atmosphere with cold outer plumes,
  // not concentric UI rings. Two independent optical depths slide past one another.
  haze(c,x,y,R*2.65,R*1.93,'117,72,155',.55);
  haze(c,x+R*.15,y-R*.14,R*1.54,R*1.39,'208,134,126',.28+.24*fold);
  const glow=1.02+.04*fold+.035*pulse;
  plate(c,plasma,x,y,R*4.51*glow,R*4.1*glow,.47*on,.27-.034*chron);
  plate(c,plasma,x,y,R*4,R*4,on,.17+.034*chron);
  // Luminous magnetic arches: fine plasma threads close back on the surface
  // instead of drifting like generic confetti or a looping circular reticle.
  c.save();c.translate(x,y);c.scale(R,R);c.globalCompositeOperation='screen';
  const loops=low?3:7;
  for(let j=0;j<loops;j++){const a=j*2.399+.44+.025*Math.sin(chron*.61+j),s=r(j+21),width=.19+.28*s,
   lift=.07+.11*s+.042*Math.sin(chron*1.5+j)+.065*pulse;
   for(let i=0;i<(low?2:4);i++){
    c.beginPath();
    for(let n=0;n<=18;n++){const u=n/18,env=Math.sin(Math.PI*u),aa=a+u*width+.043*env*Math.sin(u*5+j+chron*.49),
     rr=1.005+env**.72*(lift+.009*i)+.012*env*Math.sin(u*17+j+chron*1.8);
     const xx=Math.cos(aa)*rr,yy=Math.sin(aa)*rr;if(n)c.lineTo(xx,yy);else c.moveTo(xx,yy);}
    c.strokeStyle=rgba(j%3?'249,175,124':'220,197,255',.45-.075*i+.13*pulse);
    c.lineWidth=.0065-.001*i;c.stroke();
   }
  }c.restore();
  c.save();c.beginPath();c.arc(x,y,R,0,T);c.clip();
  if(moon.complete&&moon.naturalWidth)c.drawImage(moon,x-R,y-R,R*2,R*2);
  else{const mat=c.createLinearGradient(x-R,y-R,x+R,y+R);mat.addColorStop(0,'#c6b8da');mat.addColorStop(1,'#454156');c.fillStyle=mat;c.fillRect(x-R,y-R,R*2,R*2);}
  // A real occulting body travels from the upper right, closing the crescent.
  // Earthshine on the unlit face stops totality becoming a flat black stencil.
  const sx=x+R*(1.12-1.11*fold),sy=y-R*(.24-.23*fold),
   shadow=c.createRadialGradient(sx-R*.03,sy+R*.04,R*.03,sx,sy,R*1.015);
  for(const [at,col] of [[0,'rgba(18,14,33,.96)'],[.76,'rgba(19,15,33,.96)'],[.94,'rgba(20,16,33,.94)'],[.983,'rgba(32,23,43,.91)'],[1,'rgba(32,22,45,0)']])shadow.addColorStop(at,col);
  c.fillStyle=shadow;c.fillRect(x-R,y-R,R*2,R*2);c.restore();
  // Beaded crescent and the last warm diamond of light just before totality.
  arc(c,x,y,R*1.001,R*1.001,0,T,'240,180,153',.54+.25*fold,Math.max(.85,R*.013));
  const beadA=2.48+.38*fold,bead=.42+.35*fold+.19*pulse+.045*Math.cos(chron*3);
  const bx=x+Math.cos(beadA)*R,by=y+Math.sin(beadA)*R;
  haze(c,bx,by,R*(.29+.09*pulse),R*.20,'255,188,130',bead);
  haze(c,bx,by,R*.28,R*.027,'255,215,158',bead*.95);
  arc(c,x,y,R*1.004,R*1.004,beadA-.27,beadA+.19,'255,231,192',.95,Math.max(1,R*.021));
  star(c,bx,by,R*(.061+.026*pulse),'255,247,216',.98,-.22);
  // Distinct veil sheets, moving laterally in opposing directions. They clip
  // the lower rim, establishing foreground/background depth in the sky.
  for(let j=0;j<(low?2:3);j++){
   const drift=.07*Math.sin(chron*(.18+.05*j)+j*2.4);
   plate(c,veil,w*(.22+j*.27+drift),y+R*(.80+.17*j),w*(.70-.06*j),R*(.99+.23*j),on*(.57+.12*fold),-.09+.08*j);
  }
  // Ash falls UP toward the disc. On each damage beat a fresh packet crosses
  // the corona, then fans out as distant shafts behind the targets.
  for(let j=0;j<(low?12:28);j++){const q=r(j+119),u=(r(j+67)+chron*(.038+.025*q))%1,
   tip=j%2?-1:1,xx=x+tip*(R*(.23+q*.7)+(1-u)**1.35*w*(.08+.22*r(j+53))),
   yy=y+R*.68+h*(1-u)*(.20+.47*q),sz=(.45+.65*q)*Math.min(1.7,R/70),
   vis=Math.sin(u*Math.PI)*(.33+.32*q+.14*end);
   line(c,[[xx,yy],[xx+tip*(.45+q)*sz,yy+sz*(1.4+q)]],j%4?silver:'244,175,134',vis,sz);}
  if(step){
   const amp=pulse*(.42+.58*progress),swell=phase*(2-phase);
   arc(c,x,y,R*(1.03+swell*.56),R*(1.03+swell*.56),beadA-.82,beadA+.61,'239,204,182',amp*.44,Math.max(.8,R*.010));
   const widths=[.18,.048,.070],dest=[.20,.64,.79];for(let j=0;j<(low?1:3);j++){
    const dx=w*(dest[j]+.045*Math.sin(step*1.7+j)),lx=x+(.17*j-.16)*R,wy=w*widths[j];
    const beam=c.createLinearGradient(lx,y+R*.62,dx,h*.95);beam.addColorStop(0,rgba(lavender,amp*.30));beam.addColorStop(.62,rgba(purple,amp*.14));beam.addColorStop(1,rgba(purple,0));
    // Nested, feathered shafts avoid the hard triangular edge of a GUI spotlight.
    c.save();c.globalAlpha=on*.16;c.fillStyle=beam;
    for(let f=1;f>0;f-=.125){const wing=wy*f;
     c.beginPath();c.moveTo(lx-R*.025*f,y+R*.74);c.lineTo(lx+R*.025*f,y+R*.74);
     c.lineTo(dx+wing,h);c.lineTo(dx-wing,h);c.closePath();c.fill();}
    c.restore();
   }
  }c.restore();
 }
 function sync(board,state,clock,{still=false,low=false}={}){
  if(!board)return;
  const world=board.closest('.world');if(!world)return;let s=boards.get(world);
  if(!state){if(s){s.canvas.remove();boards.delete(world);}return;}
  if(!s){const canvas=document.createElement('canvas');canvas.className='bishop-moon-sky';canvas.setAttribute('aria-hidden','true');world.append(canvas);
   const c=canvas.getContext('2d');if(!c){canvas.remove();return;}boards.set(world,s={canvas,c});}
  const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;const ratio=Math.min(devicePixelRatio||1,low?1:1.4);
  const cw=Math.ceil(w*ratio),ch=Math.ceil(h*ratio);
  if(s.canvas.width!==cw||s.canvas.height!==ch){s.canvas.width=cw;s.canvas.height=ch;s.drawBucket=-1;}
  s.c.setTransform(ratio,0,0,ratio,0,0);
  const age=Math.max(0,clock-state.start),duration=state.until-state.start;
  s.canvas.dataset.step=String(state.step||0);s.canvas.dataset.phase=String(Math.round(age*100)/100);
  // Quality cap applies only to the decorative sky, never simulation, hits, or HUD.
  const bucket=Math.floor(age*(still?8:low?20:30)),stamp=(state.step||0)+'/'+low+'/'+still;
  if(s.drawBucket===bucket&&s.stamp===stamp)return;
  s.drawBucket=bucket;s.stamp=stamp;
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
  const b=f.body,seed=Number(f.key)||1,m=clamp(((f.bonus||.8)-.8)/.95),fade=1-t,
   lean=(r(seed+2)-.5)*.34,cy=-b*.34,shock=1-(1-t)**3,sting=clamp(t/.14);
  // A blade of moonlight strikes through its own shadow. The bright, narrow
  // notch expands at impact then vanishes before the ground rupture settles.
  c.save();c.translate(0,cy);c.rotate(lean);
  const top=-b*(1.24+.30*m),foot=b*.25,edge=b*(.043+.037*m)*(.6+.4*sting),light=(1-t)**1.65;
  const blade=c.createLinearGradient(0,top,0,foot);blade.addColorStop(0,rgba(purple,0));blade.addColorStop(.41,rgba(purple,light*.52));blade.addColorStop(.83,rgba('40,19,60',light*.98));blade.addColorStop(1,rgba(lavender,0));
  c.fillStyle=blade;c.beginPath();c.moveTo(-edge*.35,top);c.lineTo(edge*.54,top*.72);c.lineTo(edge*1.6,top*.19);c.lineTo(0,foot);c.lineTo(-edge*1.22,top*.17);c.closePath();c.fill();
  const core=c.createLinearGradient(0,top,0,foot);core.addColorStop(0,rgba(silver,0));core.addColorStop(.30,rgba(lavender,light*.42));core.addColorStop(.78,rgba('255,232,205',light));core.addColorStop(1,rgba(silver,0));
  c.fillStyle=core;c.beginPath();c.moveTo(edge*.16,top);c.lineTo(edge*1.61,top*.19);c.lineTo(0,foot);c.lineTo(edge*.39,top*.10);c.closePath();c.fill();
  c.restore();haze(c,0,cy,b*(.13+.19*shock),b*.12,'201,149,209',light*.58);
  const n=f.low?6:12;for(let i=0;i<n;i++){
   const a=i*T/n+.23*r(i+seed),p=r(seed+i*17),q=b*shock*(.13+.22*p+.14*m);
   const x=Math.cos(a)*q,yy=Math.sin(a)*q*.47,
    y=cy+yy-b*Math.sin(t*Math.PI)*(.11+.16*p)+b*t*t*.24,
    tip=b*(.039+.041*p)*fade;
   c.save();c.translate(x,y);c.rotate(a+1.5+t*(p-.4)*2);c.fillStyle=rgba(i%3?lavender:'255,201,151',fade*.91);
   c.beginPath();c.moveTo(0,-tip);c.lineTo(tip*.31,0);c.lineTo(0,tip*.4);c.lineTo(-tip*.24,0);c.closePath();c.fill();c.restore();
   if(i%3===0){const rr=b*(.10+.28*shock+.07*m);arc(c,0,-b*.037,rr,rr*.32,a,a+.45+p*.48,'211,174,221',fade*.64,b*.012);}
  }
 }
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
