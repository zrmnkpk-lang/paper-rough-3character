// Stormcaller: wind travels in the playfield projection and is drawn only
// from real engine cues. The simulation clock drives all motion.
(function(scope){
 'use strict';
 const deck=scope.PaperLiveInk=scope.PaperLiveInk||{};
 const T=2*Math.PI;
 const unit=n=>Math.max(0,Math.min(1,n));
 const mix=(a,b,k)=>a+(b-a)*k;
 // Rendering only: the engine has already resolved the legal knockback
 // coordinate. Reconstruct the old foot position with a fading offset,
 // using combat time rather than CSS or wall time. Overlapping pushes add
 // offsets so a second hit never snaps the standee to a new origin.
 let slides=new WeakMap();
 function enqueue(target,event){
  if(!target||!event?.src||!event?.dst)return false;
  const dx=event.src.x-event.dst.x,dy=event.src.y-event.dst.y,dist=Math.hypot(dx,dy);
  if(!Number.isFinite(dist)||dist<1e-6)return false; // blocked at arena edge
  const start=Number.isFinite(event.visualAt)?event.visualAt:event.at;
  if(!Number.isFinite(start))return false;
  const duration=Math.min(.36,.12+.12*dist);
  const list=slides.get(target)||[];
  list.push({dx,dy,start,duration,side:Math.sign(dy)||0});
  slides.set(target,list);return true;
 }
 function sample(target,clock,reduced=false){
  const list=target&&slides.get(target);
  if(!list?.length||reduced)return target;
  const active=list.filter(s=>clock<s.start+s.duration);
  if(!active.length){slides.delete(target);return target}
  if(active.length!==list.length)slides.set(target,active);
  let x=target.x,y=target.y,lean=0;
  for(const s of active){
   const p=unit((clock-s.start)/s.duration);
   // Quick initial recoil, gradual friction at the end of the slide.
   const remaining=(1-p)**2;
   x+=s.dx*remaining;y+=s.dy*remaining;
   lean+=s.side*9*Math.sin(Math.PI*p)*(1-p*.48);
  }
  return {x,y,sliding:true,lean:Math.max(-11,Math.min(11,lean))};
 }
 scope.PaperWindKnockMotion=Object.freeze({enqueue,sample,clear(){slides=new WeakMap();}});
 const ease=x=>{x=unit(x);return x*x*(3-2*x)};
 const rng=i=>{const x=Math.sin(i*127.1+237.32)*43758.5453;return x-Math.floor(x)};
 const tone=(rgb,a)=>'rgba('+rgb+','+unit(a)+')';
 const silver='213,249,244', pale='237,250,218', emerald='125,213,178', deep='31,93,96', shade='61,95,119', amber='240,198,116';
 function mist(c,x,y,rx,ry,rgb,a,angle=0){
  if(rx<.01||ry<.01||a<.006)return;
  c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,tone(rgb,a));g.addColorStop(.43,tone(rgb,a*.53));g.addColorStop(1,tone(rgb,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function ribbon(c,x,y,l,arc,w,a,rgb){
  if(a<.006||w<.04)return;
  const g=c.createLinearGradient(x-l,y,x,y);
  g.addColorStop(0,tone(rgb,0));g.addColorStop(.46,tone(rgb,a*.43));g.addColorStop(.84,tone(rgb,a));g.addColorStop(1,tone(rgb,0));
  c.fillStyle=g;c.beginPath();c.moveTo(x-l,y+arc*.8);
  c.bezierCurveTo(x-l*.65,y+arc*1.12,x-l*.38,y-arc*.66,x,y);
  c.bezierCurveTo(x-l*.32,y-arc*.50+w,x-l*.67,y+arc*.92+w,x-l,y+arc*.8);
  c.fill();
 }
 function leaf(c,x,y,r,rot,opacity,color){
  c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=tone(color,opacity);
  c.beginPath();c.moveTo(-r*.63,0);c.quadraticCurveTo(0,-r*.6,r,0);c.quadraticCurveTo(r*.2,r*.51,-r*.63,0);c.fill();
  c.restore();
 }
 function opening(c,f){
  const {w,h,phase:p,key,low}=f,[x,y]=f.p;
  const rx=f.rX||w*.6, ry=f.rY||h*.5;
  const e=Math.sin(Math.PI*unit(p));
  const head=x+mix(-rx*1.13,rx*1.31,p), span=rx*1.37;
  mist(c,head-rx*.31,y,span*.71,ry*1.10,deep,.36*e);
  mist(c,head-rx*.26,y-ry*.14,span*.74,ry*.80,emerald,.32*e);
  for(let i=0;i<(low?19:38);i++){
   const z=rng(key+i*8+71), a=rng(key+i*8+3), b=rng(key+i*8+7);
   const lane=y+(z-.5)*ry*2.09, tx=head-a*span;
   ribbon(c,tx,lane,span*(.18+b*.64),(a-.46)*ry*.13,
    .4+b*3.3,e*(.18+a*.47),i%6?silver:pale);
   if(i%3===0)mist(c,tx-span*.14,lane,span*(.27+a*.11),ry*(.05+b*.11),i%2?emerald:shade,e*.24);
  }
  for(let i=0;i<(low?20:47);i++){
   const q=rng(key+i*17), z=rng(key+i*17+3), r=rng(key+i*17+5);
   const x1=head-q*span*1.15, y1=y+(z-.5)*ry*2.17+Math.sin(p*8+i)*ry*.068;
   leaf(c,x1,y1,2.3+r*5.3,Math.sin(i+p*9)*1.45,e*(.29+r*.62),i%4===0?amber:i%2?pale:emerald);
  }
 }
 function gust(c,f){
  const [sx,sy]=f.from,[tx,ty]=f.to,[x,y]=f.p,angle=Math.atan2(ty-sy,tx-sx);
  const p=unit(f.age/(f.duration||1)),clock=f.age,k=f.key||1;
  const boardX=f.w*.114,boardY=f.h*.156/.87;
  // Actual ray geometry; only the visual forward flow changes phase.
  const L=(f.worldLength||3)/Math.sqrt((Math.cos(angle)/boardX)**2+(Math.sin(angle)/boardY)**2);
  const W=(f.worldWidth||2)/2/Math.sqrt((Math.sin(angle)/boardX)**2+(Math.cos(angle)/boardY)**2);
  const alive=ease(p*11)*(1-unit((p-.9)/.1)*.65),wave=Math.sin(clock*15);
  c.translate(x,y);c.rotate(angle);
  // Mutable leading crest and trailing, continuously shearing air layers.
  for(let j=0;j<4;j++){
   const d=(clock*(1.9+j*.37)+j*.23)%1,phase=Math.sin(Math.PI*d);
   mist(c,-L*(.09+.67*d),W*Math.sin(d*T+j*2)*.28,L*(.27+.28*phase),W*(.54+.42*phase),j%2?emerald:deep,alive*phase*.42);
  }
  for(let i=0;i<(f.low?15:36);i++){
   const a=rng(k+i*4),b=rng(k+i*4+1),q=rng(k+i*4+2),flow=(q+clock*(1.9+b*2.3))%1;
   const yy=(a-.5)*W*1.74+Math.sin(clock*11+i*.83+flow*6)*W*.17;
   const xx=-L*(1-flow),len=L*(.12+.53*b)*(.65+.35*Math.sin(flow*Math.PI));
   const amp=W*(.22*Math.sin(i*.7+clock*9+flow*4)+.16*wave);
   const envelope=Math.sin(Math.PI*flow);
   ribbon(c,xx,yy,len,amp, .65+b*W*.061,alive*(.24+b*.7)*envelope,i%4?silver:pale);
  }
  for(let i=0;i<(f.low?12:30);i++){
   const q=(rng(k+i*8)+clock*(1.4+rng(i+20)*2.5))%1,a=rng(k+i*8+3),r=rng(k+i*8+6);
   leaf(c,-L*(1-q),(a-.5)*W*1.85+Math.sin(clock*7+i)*W*.15,1+r*5,clock*(3+r*7)+i,alive*Math.sin(q*Math.PI)*.9,i%3?pale:emerald);
  }
 }
 const bite=width=>Math.max(1,Math.min(4,width*.023));
 function vortex(c,f,burst){
  const [x,floor]=f.p,p=f.phase,age=f.age,k=f.key,rx=f.rX,ry=f.rY;
  const grow=ease(p*5.9), collapse=ease((p-.81)/.19), form=burst?mix(.24,1,ease(p*3.4)):grow*(1-collapse*.38);
  const y=floor-ry*(burst?.26:.34), a=burst?Math.pow(Math.max(0,Math.sin(Math.PI*unit(p+.01))),.77):grow*(.84-.22*collapse);
  const tall=ry*.80*form, wide=rx*.78*form;
  if(form<.004)return;
  // The translucent footprint reaches the adjudicated area; the overhead cloud
  // is paler and tighter so it doesn't blank out units inside the spell.
  mist(c,x,floor,rx*form,ry*.91*form,deep,a*.39);
  mist(c,x,floor,rx*form,ry*form,emerald,a*(burst?.26:.15));
  mist(c,x,y,wide,tall,deep,a*.68);
  mist(c,x+wide*.12,y-tall*.11,wide*.87,tall*.85,silver,a*(burst?.71:.23));
  const when=age, turn=when*(burst?6.5:3.45);
  for(let row=0;row<2;row++){
   for(let i=0;i<(f.low?11:20);i++){
    const u=rng(k+i*19+4),v=rng(k+i*19+6),z=rng(k+i*19+7);
    const angle=i*T*.381966+turn+u;
    if((Math.sin(angle)>0)!==(row===1))continue;
    const latitude=(u-.5)*1.94, disk=Math.sqrt(Math.max(.08,1-latitude*latitude));
    const X=x+Math.cos(angle)*wide*disk*(burst?.66+p*.55:.86);
    const Y=y+latitude*tall*.86+Math.sin(angle)*ry*.29*form;
    const o=a*(row===1?.56:.38)*(.31+v*.67), compass=.33*Math.cos(angle);
    mist(c,X,Y,wide*(.17+z*.20),tall*(.17+.22*v),z>.32?silver:shade,o,compass);
    c.save();c.translate(X,Y);c.rotate(compass);
    if(Math.sin(angle)<0)c.scale(-1,1);
    ribbon(c,wide*.12,0,wide*(.18+.29*v),tall*(.13+.16*z),.7+v*2.4,o*1.83,z>.34?silver:pale);
    c.restore();
   }
  }
  if(!burst){
   // Orbiting cloud banks turn over the front of the compressed sphere. Leave
   // gaps in the banks rather than draw a flat circular boundary or reticle.
   const shellX=wide*.83,shellY=tall*.77;
   c.save();c.translate(x,y-tall*.04);c.rotate(-.22);
   for(let i=0;i<(f.low?4:6);i++){
    const z=(i+.75)/(f.low?4.6:6.8),lat=(z-.5)*1.82;
    const rr=Math.sqrt(Math.max(.14,1-lat*lat));
    const sx=shellX*rr, yy=lat*shellY;
    const offset=turn*(.77+i*.08)+i*1.42, sweep=.88+rng(k+i*7)*.9;
    const cols=f.low?12:18;
    for(let j=0;j<cols;j++){
     const f0=j/cols,f1=(j+1)/cols;
     const ang0=offset+f0*sweep,ang1=offset+f1*sweep;
     const front=(Math.sin(ang0)+1)*.5;
     const x0=Math.cos(ang0)*sx,x1=Math.cos(ang1)*sx;
     const y0=yy+Math.sin(ang0)*shellY*.28,y1=yy+Math.sin(ang1)*shellY*.28;
     const tooth=.48+.52*rng(k+17*i+j*3);
     const glow=a*Math.sin(f0*Math.PI)*tooth*(.52+.48*front);
     mist(c,(x0+x1)/2,(y0+y1)/2,wide*(.09+.043*tooth),tall*(.046+.036*tooth),j%3===0?pale:silver,glow*.40,Math.atan2(y1-y0,x1-x0));
     c.strokeStyle=tone(silver,glow*.58);c.lineWidth=(2.5+tooth*wide*.023)*(front*.45+.55);
     c.lineCap='round';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
   }
   c.restore();
  }
  for(let i=0;i<(f.low?16:32);i++){
   const r=rng(k+i*33),q=rng(k+i*33+2),z=rng(k+i*33+12);
   const ang=i*T/13+turn*(.8+r*.78);
   const reach=burst?mix(.20,1,ease(p*1.7))*(.64+q*.36):(.27+q*.70)*(1-collapse*.3);
   const X=x+Math.cos(ang)*rx*reach*form,Y=floor+Math.sin(ang)*ry*reach*form-z*tall*.75;
   leaf(c,X,Y,(.8+z*4.1),ang+1.55,a*(.24+.72*r),i%5?silver:pale);
  }
  if(burst){
   // At the existing collapse event the compressed cloud peels into
   // asymmetrical pressure folds instead of reading as a larger reticle.
   const pulse=1-p;
   for(let i=0;i<(f.low?4:7);i++){
    const q=rng(k+i*41),s=i%2?1:-1;
    c.save();c.translate(x+s*rx*(.07+(.79+.11*q)*ease(p*1.69)),floor-ry*(i*.075+q*.15));
    if(s<0)c.scale(-1,1);c.rotate(-.17+q*.33);
    const span=rx*(.24+.47*q),lift=ry*(.064+.14*q);
    ribbon(c,0,0,span,lift,1+bite(rx)*q,a*pulse*(.52+.42*q),i%3===0?pale:silver);
    ribbon(c,-span*.06,ry*.036,span*.86,-lift*.41,.55+bite(rx)*.48,a*pulse*.27,emerald);
    c.restore();
   }
   const release=ease(p*2.4);
   for(let i=0;i<16;i++){
    const a0=i*T/16+(.25-rng(k+i))*.33;
    c.save();c.translate(x+Math.cos(a0)*rx*release*.91,floor+Math.sin(a0)*ry*release*.91);
    c.rotate(Math.atan2(Math.sin(a0)*ry,Math.cos(a0)*rx));
    ribbon(c,4,0,rx*(.11+.09*rng(k+i+7)),ry*.035,1+2.5*a,a*.89,pale);c.restore();
   }
  }
 }
 function body(c,f){
  const [x,y]=f.p,b=f.body,k=f.key,p=f.phase,age=f.still?.6:f.age;
  const ceiling=f.cue==='wind-attack-slow'||f.cue==='wind-exhaust'?.57:.12;
  const fade=Math.sin(Math.PI*unit(p))**.64;
  const hue=f.cue==='wind-haste'?emerald:f.cue==='wind-exhaust'?pale:f.cue==='wind-slow'?shade:silver;
  const mid=y-b*ceiling;
  mist(c,x,mid,b*.55,b*.32,hue,fade*.49);
  if(f.cue==='wind-knock'||f.cue==='wind-draw'){
   c.save();c.translate(x,mid);
   const [sx,sy]=f.from,[tx,ty]=f.to;
   const ang=Math.hypot(tx-sx,ty-sy)>1?Math.atan2(ty-sy,tx-sx):f.dir===-1?Math.PI:0;
   c.rotate(ang);
   mist(c,-b*.32,0,b*.69,b*.18,shade,fade*.67);
   for(let i=0;i<8;i++){
    const z=rng(k+i*14),r=rng(k+i*14+3);
    ribbon(c,b*(z-.28+p*.41),b*(r-.5)*.32,b*(.29+.66*r),b*.08*(z-.5),.4+z*1.6,fade*(.31+r*.48),silver);
   }
   c.restore();return;
  }
  for(let i=0;i<(f.low?7:13);i++){
   const r=rng(k+i*6),z=rng(k+i*6+1),q=rng(k+i*6+3),helix=i*T/6+age*6;
   const yy=mid+(r-.50)*b*(f.cue==='wind-haste'?.68:.39);
   const xx=x+Math.cos(helix)*b*.39;
   c.save();c.translate(xx,yy);if(i%2)c.scale(-1,1);
   c.rotate(f.cue==='wind-exhaust'?(.25+r*1.95):f.cue==='wind-attack-slow'?(.80-r*1.8):(z-.5)*.54);
   ribbon(c,b*.25,0,b*(.22+q*.54),b*.14*(r-.44),.48+z*1.45,fade*(.34+.58*q),i%3?hue:silver);c.restore();
   if(i%3===0)leaf(c,x+(z-.5)*b*.96,yy,.8+q*3.6,helix,fade*.82,i%2?hue:amber);
  }
 }
 const local=new Set(['wind-haste','wind-slow','wind-attack-slow','wind-exhaust','wind-knock','wind-draw']);
 deck.wind=(c,f)=>{
  if(f.cue==='wind-opening'){opening(c,f);return true}
  if(f.cue==='wind-line'){gust(c,f);return true}
  if(f.cue==='wind-vortex'||f.cue==='wind-burst'){vortex(c,f,f.cue==='wind-burst');return true}
  if(local.has(f.cue)){body(c,f);return true}
  return false;
 };
})(window);
