/* Engine-synchronized paint, not damage. The object sprites remain separate. */
(function(scope){
 'use strict';
 const ink=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const P={
  gold:['101,57,42','244,169,87','255,239,198'], silver:['58,78,104','136,201,230','240,254,252'],
  moss:['34,76,59','148,223,168','240,255,218'], stars:['47,74,116','153,208,250','242,252,255'],
  wine:['71,37,62','216,108,130','255,211,196'], hot:['53,40,43','221,125,72','255,213,148'],
  corrosive:['86,52,40','219,155,67','255,231,170'],toxin:['47,85,56','145,208,94','218,246,165'],
  adhesive:['38,66,89','103,170,198','203,246,251'],frailty:['86,39,57','211,118,145','248,205,215'],
  coolant:['63,46,95','163,133,212','233,215,252'],
 };
 const clamp=v=>Math.min(1,Math.max(0,v)),mix=(a,b,p)=>a+(b-a)*p;
 const rgba=(s,a)=>'rgba('+s+','+clamp(a)+')';
 function noise(i){const s=Math.sin(i*129.993+6.35)*43758.5453;return s-Math.floor(s)}
 function haze(c,x,y,w,h,g,a){
  if(w<.35||h<.35||a<.01)return;
  c.save();c.translate(x,y);c.scale(w,h);
  const gr=c.createRadialGradient(0,0,0,0,0,1);
  gr.addColorStop(0,rgba(g[2],a*.63));gr.addColorStop(.23,rgba(g[1],a));gr.addColorStop(.60,rgba(g[0],a*.45));gr.addColorStop(1,rgba(g[0],0));
  c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,tx,ty,w,col,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.strokeStyle=rgba(col,a);c.lineWidth=Math.max(.65,w);c.lineCap='round';c.stroke();
 }
 function arc(c,x,y,w,h,a,z,tilt,r,col,alpha){
  c.beginPath();c.ellipse(x,y,Math.max(.1,w),Math.max(.1,h),tilt,a,z);c.strokeStyle=rgba(col,alpha);c.lineCap='round';c.lineWidth=Math.max(.75,r);c.stroke();
 }
 function lens(c,x,y,w,h,r,c0,a){
  c.save();c.translate(x,y);c.rotate(r);c.beginPath();
  c.moveTo(-w,0);c.quadraticCurveTo(-w*.19,-h,w,0);c.quadraticCurveTo(w*.30,h,-w,0);c.fillStyle=rgba(c0,a);c.fill();c.restore();
 }
 function flakes(c,f,x,y,b,p,pal,mode){
  const n=f.low?8:15,spread=1-(1-p)**2,alpha=(1-p)**1.44;
  for(let i=0;i<n;i++){
   const q=noise(f.key+i*29),a=(i/n)*T+q*.5,d=b*spread*(.16+q*.53),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.65+b*p*p*.1;
   if(mode==='glass'&&i%3===0){
    const s=b*(.023+q*.02);
    c.beginPath();c.moveTo(xx-s,yy+s*.42);c.lineTo(xx+s*.36,yy-s*.75);c.lineTo(xx+s*.69,yy+s*.36);c.closePath();c.fillStyle=rgba(pal[1],alpha);c.fill();
    line(c,xx-s,yy+s*.42,xx+s*.36,yy-s*.75,.82,pal[2],alpha);
   }else{
    const z=b*(.031+q*.1)*alpha;
    line(c,xx,yy,xx-Math.cos(a)*z,yy-Math.sin(a)*z*.63,.65+q*1.3,pal[i%3===0?2:1],alpha*.92);
   }
  }
 }
 function aimed(c,f,p,sniper){
  const [x,y]=f.p,b=f.body,d=f.dir,pal=sniper?P.gold:P.silver,
   xx=x+d*b*(sniper?.38:.32), yy=y-b*(sniper?.55:.51), show=clamp(p*5)*clamp((1-p)*8);
  const r=b*(.17-.11*p);
  haze(c,xx,yy,r*1.45,r*.9,pal,show*(.22+p*.51));
  if(!f.still){
   for(let i=0;i<3;i++)arc(c,xx,yy,r*(i===1?1.13:1),r*(sniper?.59:.32),i*2.2+p*1.6,i*2.2+1.15+p*1.6,-.18*d,b*.014,pal[i===1?2:1],show*.66);
  }else arc(c,xx,yy,r,r*.45,0,T,-.18*d,1,pal[1],show*.69);
 }
 // Warm polished-metal glints hug the barrel; never show a crosshair over the victim.
 function sniperTell(c,f,p){
  const b=f.body,[x,y]=f.p,alpha=clamp(p*6)*clamp((1-p)*11);
  c.save();c.translate(x,y);if(f.dir<0)c.scale(-1,1);
  const along=f.still?.49:clamp((p-.13)/.62),xx=-b*.26*(1-along),yy=b*.36*(1-along);
  haze(c,xx,yy,b*.085,b*.080,P.gold,alpha*.57);
  line(c,xx-b*.083,yy+b*.091,xx+b*.012,yy-b*.024,b*.014,P.gold[1],alpha*.89);
  line(c,xx-b*.046,yy+b*.053,xx,yy,b*.008,P.gold[2],alpha*.93);
  c.restore();
 }
 function heavyTrail(c,f,p){
  if(p<=0||p>=1)return;
  const b=f.body,a=f.from,z=f.to,lead=[mix(a[0],z[0],p),mix(a[1],z[1],p)];
  const reach=Math.hypot(z[0]-a[0],z[1]-a[1]);if(reach<1)return;
  const ang=Math.atan2(z[1]-a[1],z[0]-a[0]),len=Math.min(reach*p,b*(.73+p*.32));
  const sh=clamp(p*12)*clamp((1-p)*10);
  c.save();c.translate(...lead);c.rotate(ang);
  const g=c.createLinearGradient(-len,0,0,0);
  g.addColorStop(0,rgba(P.gold[0],0));g.addColorStop(.37,rgba(P.gold[0],sh*.48));
  g.addColorStop(.80,rgba(P.gold[1],sh*.84));g.addColorStop(1,rgba(P.gold[2],sh));
  c.beginPath();c.moveTo(-len,b*.017);c.quadraticCurveTo(-len*.43,-b*.043,0,-b*.013);
  c.lineTo(0,b*.018);c.quadraticCurveTo(-len*.38,b*.075,-len,b*.017);c.fillStyle=g;c.fill();
  line(c,-len*.48,b*.004,-b*.032,0,b*.009,P.gold[2],sh*.78);
  for(let i=0;i<(f.low?2:5);i++){
   const q=noise(f.key+i*23),x=-len*(.29+.13*i),y=(i%2?1:-1)*b*(.043+.091*q)*(1+i*.16);
   line(c,x-b*.12,y-b*.015,x,y,b*.007,P.gold[1],sh*(.77-.12*i));
  }
  c.restore();
 }
 function muzzle(c,f,p,heavy){
  const b=f.body,pal=heavy?P.gold:P.silver;
  const angle=Math.atan2(f.to[1]-f.from[1],f.to[0]-f.from[0]);
  c.save();c.translate(...f.p);c.rotate(angle);
  const a=(1-p)**2,reach=b*(heavy?.53:.37);
  haze(c,reach*.31,0,reach*(.67+.43*p),b*(heavy?.21:.15),pal,a*.95);
  lens(c,reach*.32,0,reach*(.66+p*.25),b*(heavy?.125:.075),0,pal[2],a);
  line(c,0,0,reach*(1+p*.63),0,b*(heavy?.03:.023),pal[2],a*.89);
  if(heavy&&!f.still){
   for(const side of [-1,1]){
    lens(c,reach*.48,side*b*.055,reach*.54,b*.036,side*.16,pal[1],a*.92);
    line(c,reach*.17,side*b*.027,reach*.83,side*b*(.11+p*.16),b*.009,pal[2],a*.87);
   }
   const breath=Math.sin(Math.PI*p)**1.04;
   for(let i=0;i<(f.low?2:4);i++){
    const v=noise(f.key+i*12),xx=reach*(.08+.55*v+.68*p),yy=-b*(.041+i*.035+.23*p);
    haze(c,xx,yy,b*(.125+.08*p),b*(.061+.03*p),P.hot,breath*(.26-.042*i));
   }
  }
  flakes(c,f,reach*.44,0,b*.62,p,pal,'sparks');c.restore();
 }
 function sniperImpact(c,f,p){
  const b=f.body,sh=f.bonus===3,pal=sh?P.silver:P.gold;
  const aa=Math.atan2(f.to[1]-f.from[1],f.to[0]-f.from[0]),t=f.still?.27:p,spread=1-(1-t)**3;
  c.save();c.translate(...f.p);c.rotate(aa);
  haze(c,0,0,b*(.22+spread*.26),b*(.14+spread*.16),pal,(1-p)**2*.85);
  if(sh){
   for(const s of [-1,1]){
    const y=s*b*(.06+.39*spread),a=(1-p)**2;
    c.beginPath();c.moveTo(-b*.034,0);c.quadraticCurveTo(b*.013,y*.63,-b*.22*spread,y);
    c.strokeStyle=rgba(pal[2],a*.91);c.lineWidth=b*(.026-.013*p);c.stroke();
   }
  }else{
   lens(c,b*.09,-b*.018,b*(.24+spread*.15),b*.083,0,pal[1],(1-p)**2);
   line(c,-b*.10,0,b*(.20+.21*spread),0,b*.022,pal[2],(1-p)**2);
  }
  const N=f.still?3:f.low?7:13;
  for(let i=0;i<N;i++){
   const q=noise(f.key+i*17),v=noise(f.key+i*39+2),ang=(sh?Math.PI:0)+(q-.5)*(sh?2.96:2.55);
   const d=b*(.16+.68*v)*spread,xx=Math.cos(ang)*d,yy=Math.sin(ang)*d+b*.17*t*t;
   const tail=b*(.06+.087*q)*(1-t);
   line(c,xx-tail*Math.cos(ang),yy-tail*Math.sin(ang),xx,yy,b*(.007+.011*v),pal[i%4?1:2],(1-p)**1.29);
  }
  c.restore();
 }
 function gunImpact(c,f,p){
  const [x,y]=f.p,b=f.body,heavy=f.bonus===2,shield=f.bonus===1;
  const col=heavy?P.gold:P.silver,bodyY=y-b*.46;
  haze(c,x,bodyY,b*(.23+p*.39),b*(.18+p*.24),col,(1-p)**3*.94);
  const outer=b*(.13+p*.59);
  if(shield){
   arc(c,x,bodyY,outer*.85,outer,1.92,5.3,-f.dir*.27,b*.019,col[1],(1-p)*.85);
   arc(c,x,bodyY,outer*.86,outer*1.02,2.1,3.82,-f.dir*.27,b*.010,col[2],(1-p)*.85);
  }else if(heavy){
   line(c,x-f.dir*b*.31,bodyY+b*.09,x+f.dir*b*.34,bodyY-b*.11,b*.037,col[2],(1-p)**2);
  }
  flakes(c,f,x,bodyY,b*(heavy?1.18:.86),p,col,shield?'glass':'sparks');
 }
 function heat(c,f,p){
  const b=f.body,[x,y]=f.p,d=f.dir,mx=x+d*b*.26,my=y-b*.6,
   fader=clamp((f.duration-f.age)*5)*clamp(f.age*18),heat=f.still?.4:.55+Math.sin(f.age*6)*.15;
  haze(c,mx,my,b*.23,b*.10,P.hot,heat*fader*.74);
  for(let i=0;i<(f.low?3:6);i++){
   const k=noise(f.key+i*9),s=f.still?.2+i*.11:(f.age*(.51+k*.27)+i*.177)%1;
   haze(c,mx+d*b*(s*.23+(k-.5)*.15),my-b*(s*.72+.05+Math.sin(s*3)*.10),b*(.11+s*.14),b*(.079+s*.18),P.hot,
    fader*(1-s)*(i===0?.33:.21));
  }
 }
 function wounded(c,f){
  const [x,y]=f.p,b=f.body,d=f.dir,p=f.still?.49:f.age,
   a=clamp((f.duration-f.age)*5)*(.23+Math.exp(-p*4)*.49);
  const z=y-b*.44;
  haze(c,x,z,b*.35,b*.36,P.wine,a*.52);
  for(let i=0;i<2;i++){
   const yy=z+b*(i*.14-.07);
   line(c,x-d*b*.22,yy+b*.10,x+d*b*.23,yy-b*.08,b*.021,P.wine[1],a*.69);
   line(c,x-d*b*.04,yy+b*.025,x+d*b*.17,yy-b*.05,b*.013,P.wine[2],a*.78);
  }
 }
 function arrowPath(a,z,p,lift){
  // Same two linear flight legs and mid-point height as the authored arrow carrier.
  return [mix(a[0],z[0],p),mix(a[1],z[1],p)-Math.min(2*p,2*(1-p))*lift];
 }
 function arrowWake(c,f,p,rain){
  const b=f.body,src=f.from,dst=f.to, pal=rain?P.stars:P.moss;
  const lift=rain&&!f.still?f.h*.15:0;
  const h=arrowPath(src,dst,p,lift),l=arrowPath(src,dst,Math.max(0,p-(rain?.15:.17)),lift);
  if(p<.01||p>.999)return;
  const a=clamp(p*18)*clamp((1-p)*14);
  if(Math.hypot(h[0]-l[0],h[1]-l[1])>=.8){
   const g=c.createLinearGradient(...l,...h);g.addColorStop(0,rgba(pal[0],0));g.addColorStop(.58,rgba(pal[1],a*.66));g.addColorStop(1,rgba(pal[2],a*.96));
   const dx=h[0]-l[0],dy=h[1]-l[1],q=Math.hypot(dx,dy)||1,nx=dy/q,ny=-dx/q,r=b*(rain?.029:.050);
   c.beginPath();c.moveTo(...l);c.quadraticCurveTo(h[0]*.43+l[0]*.57+nx*r*.4,h[1]*.43+l[1]*.57+ny*r*.4,h[0]+nx*r,h[1]+ny*r);
   c.lineTo(h[0]-nx*r,h[1]-ny*r);c.quadraticCurveTo(h[0]*.43+l[0]*.57-nx*r*.22,h[1]*.43+l[1]*.57-ny*r*.22,...l);
   c.closePath();c.fillStyle=g;c.fill();
   if(!rain&&!f.low)line(c,...l,...h,b*.013,pal[2],a*.6);
  }
  haze(c,h[0],h[1],b*(rain?.095:.155),b*(rain?.063:.105),pal,a*(rain?.49:.69));
 }
 // Project the actual world-space collision corridor, not the actor sprite.
 // Both edges are displaced by the projected normal, including oblique shots.
 function projectLane(src,dst,width,xy){
  const dx=dst.x-src.x,dy=dst.y-src.y,D=Math.hypot(dx,dy)||1,half=width/2;
  const p=xy(src),q=xy({x:src.x-dy/D*half,y:src.y+dx/D*half});
  return [q[0]-p[0],q[1]-p[1]];
 }
 function laneBasis(from,to,side,fallback){
  const dx=to[0]-from[0],dy=to[1]-from[1],D=Math.hypot(dx,dy)||1,ux=dx/D,uy=dy/D;
  if(!side||Math.hypot(...side)<.01)side=[-uy*fallback,ux*fallback];
  const R=Math.hypot(...side);
  return {D,R,ux,uy,lx:side[0]/R,ly:side[1]/R};
 }
 scope.PaperPierceLane=Object.freeze({project:projectLane,basis:laneBasis});
 // The sharpened metal arrow stays slender. A broad emerald, silvery
 // pressure envelope and independently peeling trails delineate the hit lane.
 function cloudPiercer(c,f,p){
  const b=f.body,{D,R,ux,uy,lx,ly}=laneBasis(f.from,f.to,f.laneSide,b*.32);
  if(D<.5||p<=0||p>=1)return;
  const a=clamp(p*25)*clamp((1-p)*24),s=D*p,tail=Math.min(s,Math.max(b*1.30,R*3.1)),k=f.key||0;
  c.save();c.transform(ux,uy,lx,ly,f.from[0],f.from[1]);
  // Transparent outer wake: the widest parts reach the actual ±half tile.
  const g=c.createLinearGradient(s-tail,0,s,0);
  g.addColorStop(0,rgba(P.moss[0],0));g.addColorStop(.32,rgba(P.moss[0],a*.45));g.addColorStop(.72,rgba(P.moss[1],a*.67));g.addColorStop(1,rgba(P.moss[2],a*.16));
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(s-tail,0);c.bezierCurveTo(s-tail*.84,side*R*.49,s-tail*.45,side*R,s-tail*.18,side*R*.91);
   c.quadraticCurveTo(s-tail*.03,side*R*.53,s,0);
   c.bezierCurveTo(s-tail*.22,side*R*.24,s-tail*.66,side*R*.25,s-tail,0);c.closePath();c.fillStyle=g;c.fill();
   // Thin sharp emerald pressure fronts, distinct from the soft inner vapor.
   for(let j=0;j<3;j++){
    const t=(f.age*8+j*.32)%1,q=.50+.23*j,back=s-tail*(.17+t*.64),y=side*R*q;
    c.beginPath();c.moveTo(Math.max(0,back-tail*.28),y*.50);
    c.bezierCurveTo(back-tail*.03,y*1.02,back+tail*.13,y*.90,Math.min(s,back+tail*.20),y*.30);
    c.strokeStyle=rgba(j===2?P.moss[2]:P.moss[1],a*(.59+.18*j)*(1-t*.6));c.lineWidth=Math.max(.9,b*(.010+j*.003));c.stroke();
   }
   c.beginPath();c.moveTo(s-tail*.34,side*R);c.quadraticCurveTo(s-tail*.045,side*R*.84,s,0);
   c.strokeStyle=rgba(P.moss[2],a*.83);c.lineWidth=Math.max(1.1,b*.018);c.stroke();
   c.beginPath();c.moveTo(s-tail*.64,side*R*.72);c.quadraticCurveTo(s-tail*.30,side*R*.30,s-b*.025,0);
   c.strokeStyle=rgba(P.moss[2],a*.76);c.lineWidth=Math.max(.8,b*.012);c.stroke();
  }
  haze(c,s-tail*.22,0,tail*.27,R*.71,P.moss,a*.40);
  // Leaves, glints and split vortex streaks evolve independently along
  // the wake; their breadth is constrained to the collision corridor.
  const count=f.low?12:28;
  for(let j=0;j<count;j++){
   const q=noise(k+j*37+9),z=noise(k+j*17+4),t=(p*3.1+q)%1,side=j%2?1:-1;
   const xx=Math.max(0,s-tail*(.08+t*.88)),yy=side*R*(.12+z*.82)*(.35+.65*Math.sin(Math.PI*t)),op=a*Math.sin(Math.PI*t)*(.35+.65*z);
   if(j%4===0)lens(c,xx,yy,b*(.022+.022*q),b*(.009+.011*z),side*(.45+q*1.5)+t*3,P.moss[1],op*.9);
   else{
    line(c,xx-b*(.045+.11*q),yy+side*R*.04,xx,yy,Math.max(.6,b*.009),j%5?P.moss[1]:P.moss[2],op*.8);
    if(j%5===0)haze(c,xx,yy,b*.04,b*.018,P.moss,op*.55);
   }
  }
  // The intense, narrow steel-green arrow core is layered above the wake.
  const inner=c.createLinearGradient(s-tail,0,s,0);
  inner.addColorStop(0,rgba(P.moss[0],0));inner.addColorStop(.75,rgba(P.moss[1],a*.82));inner.addColorStop(1,rgba(P.moss[2],a));
  c.beginPath();c.moveTo(s-tail,0);c.quadraticCurveTo(s-tail*.39,-R*.075,s,0);c.quadraticCurveTo(s-tail*.35,R*.075,s-tail,0);c.fillStyle=inner;c.fill();
  haze(c,s-b*.06,0,b*.21,R*.12,P.moss,a*.88);
  c.restore();
 }
 function haste(c,f){
  const [x,y]=f.p,b=f.body,pal=P.moss,a=clamp((f.duration-f.age)*5);
  const bloom=f.still?.21:Math.exp(-Math.max(0,f.age-.15)*3.8);
  haze(c,x,y-b*.26,b*.45,b*.53,pal,a*bloom*.34);
  for(let i=0;i<4;i++){
   const z=f.still?.32+i*.11:(f.age*.66+i*.24)%1,dx=(i%2?1:-1)*(b*(.29+noise(f.key+11*i)*.16));
   const h=y-b*(.16+z*.55);
   lens(c,x+dx,h,b*(.028+z*.02),b*.026,-1.13,pal[1],a*(1-z)*(.30+bloom*.64));
  }
 }
 function potionHold(c,f){
  const [x,y]=f.p,b=f.body, type=f.potion,p=P[type]||P.corrosive;
  const fade=clamp((f.duration-f.age)*5)*clamp((f.age+.01)*4);
  if(fade<.008)return;
  for(let i=0;i<3;i++){
   const sign=i%2?1:-1,z=noise(i*732+f.key),phase=f.still?.21+i*.24:(f.age*(.55+z*.10)+i*.29)%1,xx=x+sign*b*(.28+z*.19);
   const a=fade*(1-phase)*.51;
   if(type==='adhesive'){
    // Laced wax strands grip the feet, rather than imitating stun.
    arc(c,x,y-b*.066,b*(.38+i*.043),b*.099,sign===1?0:2.54,sign===1?1.7:4.4,.08*sign,b*.012,p[1],fade*.29);
   }else if(type==='toxin'){
    haze(c,xx,y-b*(.23+phase*.53),b*(.066+phase*.11),b*.08,p,a*.69);
    lens(c,xx,y-b*(.23+phase*.53),b*.025,b*.036,0,p[1],a*.68);
   }else if(type==='coolant'){
    const yy=y-b*(.5-phase*.34);
    lens(c,xx,yy,b*.036,b*.047,.86,p[2],a*.69);
   }else if(type==='frailty'){
    const yy=y-b*(.43-phase*.13+i*.12);
    line(c,xx+sign*b*.04,yy,xx-sign*b*.12,yy+b*.044,b*.012,p[1],a*.82);
   }else{
    const yy=y-b*(.64-phase*.44);
    lens(c,xx,yy,b*.035,b*.051,sign*1.05,p[1],a*.87);
   }
  }
 }
 function coolantTick(c,f,p){
  const [x,y]=f.p,b=f.body,ink=P.coolant,ys=y-b*.50;
  haze(c,x,ys,b*.29,b*.43,ink,(1-p)*.32);
  for(let i=0;i<5;i++){
   const q=noise(f.key+i*13),xx=x+(i-2)*b*.11,yy=ys+p*b*(.26+q*.35);
   lens(c,xx,yy,b*.050,b*.049,q-.25,ink[2],(1-p)*(.61+q*.25));
   line(c,xx,yy-b*.13,xx,yy,b*.01,ink[1],(1-p)*.44);
  }
 }
 function clockwork(c,f,p){
  const [x,y]=f.p,b=f.body,tower=f.bonus===1,col=tower?P.silver:P.gold,fade=Math.sin(p*Math.PI)**.72,
   t=1-(1-p)**3;
  haze(c,x,y,b*(.38+.44*t),b*.16,col,fade*.58);
  if(tower){
   // A pair of telescoping outriggers settle into the real spawn pad. Pin,
   // piston and planted shoe have separate travel; never resize the standee.
   const extend=f.still?.84:clamp(p/.50),lock=f.still?1:clamp((p-.32)/.29);
   for(const side of [-1,1]){
    const ax=x+side*b*.08,ay=y-b*.35,ex=x+side*b*(.10+.23*extend),ey=y-b*(.31-.18*extend),
     foot=x+side*b*(.17+.32*extend),fy=y+b*.02*lock;
    line(c,ax,ay,ex,ey,Math.max(2.2,b*.047),col[0],fade*.95);
    line(c,ax,ay-b*.011,ex,ey-b*.011,Math.max(1,b*.017),col[2],fade*.91);
    line(c,ex,ey,foot,fy,Math.max(1.35,b*.033),col[1],fade*.94);
    line(c,foot-side*b*.035,fy,foot+side*b*.065,fy+b*.009,Math.max(1.8,b*.034),col[2],fade*.9);
    lens(c,ex,ey,b*.039,b*.031,0,col[2],fade*.88);
    if(!f.still&&lock>.01){const q=clamp((p-.36)/.56);haze(c,foot+side*b*q*.13,fy-b*q*.05,b*(.06+q*.16),b*(.028+q*.033),P.gold,Math.sin(q*Math.PI)*.42);}
   }
  }else{
   for(let i=0;i<2;i++){
    const dx=(i?1:-1)*b*t*.35;
    const g=c.createLinearGradient(x,y-b*.43,x+dx,y-b*.03);
    g.addColorStop(0,rgba(col[0],0));g.addColorStop(.66,rgba(col[1],fade*.4));g.addColorStop(1,rgba(col[2],fade*.78));
    c.beginPath();c.moveTo(x,y-b*.47);c.lineTo(x+dx,y-b*.34);c.lineTo(x+dx*.72,y-b*.10);c.lineTo(x,y-b*.035);c.closePath();c.strokeStyle=g;c.lineWidth=1.5;c.stroke();
   }
   arc(c,x,y,b*(.20+t*.67),b*(.065+t*.12),0,Math.PI,0,b*.024,col[2],fade*.8);
  }
  flakes(c,f,x,y-b*.16,b*.84,p,col,'sparks');
 }
 ink.rangedRoles=(c,f)=>{
  const p=clamp(f.age/f.duration);
  switch(f.cue){
   case 'gunslinger-silver':aimed(c,f,p,false);break;
   case 'gunslinger-sniper':sniperTell(c,f,p);break;
   case 'gunslinger-heavy-flight':heavyTrail(c,f,p);break;
   case 'gunslinger-muzzle-silver':muzzle(c,f,p,false);break;
   case 'gunslinger-muzzle-heavy':muzzle(c,f,p,true);break;
   case 'gunslinger-impact':if(f.bonus>=2)sniperImpact(c,f,p);else gunImpact(c,f,p);break;
   case 'gunslinger-overheat':heat(c,f,p);break;
   case 'gunslinger-wound':wounded(c,f);break;
   case 'hunter-haste':haste(c,f);break;
   case 'hunter-pierce':cloudPiercer(c,f,p);break;
   case 'alchemy-potion-hold':potionHold(c,f);break;
   case 'alchemy-coolant-tick':coolantTick(c,f,p);break;
   case 'mech-deploy':clockwork(c,f,p);break;
   default:return false;
  }
  return true;
 };
})(window);
