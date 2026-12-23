/* V2 proof of concept: real raster material layers, one actual teleport/hit cue. */
(function(root){
 'use strict';
 const K=root.WardenVfxV2={};
 const names=['depart','sweep','reverse','impact','break','residue'];
 const mats={};let pending=null;
 K.load=(resolve=name=>'assets/vfx/warden-v2/'+name+'.webp?v=blade1')=>{
   if(pending)return pending;
   pending=Promise.all(names.map(name=>new Promise((done,fail)=>{
      const img=new Image;img.onload=()=>{mats[name]=img;done()};img.onerror=()=>fail(Error(name));img.src=resolve(name);
   })));return pending;
 };
 const sat=x=>Math.max(0,Math.min(1,x)),ramp=(t,a,b)=>sat((t-a)/(b-a));
 const pulse=(t,a,b,z)=>ramp(t,a,b)*(1-ramp(t,b,z));
 const noise=(seed,j)=>{const v=Math.sin((seed+7)*183.72+j*88.17)*43758.39;return v-Math.floor(v)};
 function mat(c,name,x,y,w,h,a,rot=0,flip=1){
  const img=mats[name];if(!img||a<.006)return;
  c.save();c.globalAlpha=sat(a);c.translate(x,y);c.rotate(rot);c.scale(flip,1);
  const metal=['sweep','reverse','impact','break'].includes(name);
  if(metal)c.filter='brightness(1.52) saturate(.74)';
  c.drawImage(img,-w/2,-h/2,w,h);
  if(metal){c.globalAlpha=sat(a*.52);c.globalCompositeOperation='screen';c.filter='brightness(2.0) saturate(.55)';c.drawImage(img,-w/2,-h/2,w,h);}
  c.restore();
 }
 function light(c,x,y,r,a){
  if(a<.003)return;c.save();c.globalCompositeOperation='screen';
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(246,219,255,'+(a*.70)+')');
  g.addColorStop(.17,'rgba(224,158,235,'+(a*.40)+')');
  g.addColorStop(.45,'rgba(142,53,161,'+(a*.17)+')');g.addColorStop(1,'rgba(80,12,106,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 }
 // The slash sheet is a textured smoke and shear layer, not a filled blade.
 // Small edge filaments occur at the center of the real impact, blend with the source art.
 // Hairline silver bevel follows the textured cutting trail, not a filled geometry.
 function edge(c,x,y,b,t,flip,reverse){
  // Two separately timed cuts: the leading edge traverses in 30ms then dies
  // within about 95ms. Their diagonals cross on the confirmed impact point.
  const begin=reverse?.39:.265,end=reverse?.57:.49,peak=begin+.055;
  const a=pulse(t,begin,peak,end);
  if(a<.01)return;
  const head=ramp(t,begin,begin+.045),path=[];
  c.save();c.translate(x,y);c.scale(flip,1);c.rotate(reverse?-.66:.66);
  for(let i=0;i<=32;i++){
   const u=i/32,q=Math.min(1,u*head),vx=b*(-.95+1.9*q);
   path.push([vx,b*.07*Math.sin(Math.PI*q)*Math.sin(q*4)+Math.sin(q*38)*b*.004]);
  }
  c.globalCompositeOperation='screen';
  for(const [w,col,k] of [[.115,'#784399',.46],[.052,'#bb67f4',.94],[.025,'#fbceff',1],[.009,'#fff9fc',1]]){
   const g=c.createLinearGradient(-b*.95,0,b*.95,0);
   g.addColorStop(0,'rgba(119,53,156,0)');g.addColorStop(.12,col);g.addColorStop(.45,'#fcf0ff');g.addColorStop(.82,col);g.addColorStop(1,'rgba(222,179,246,0)');
   c.strokeStyle=g;c.globalAlpha=a*k;c.lineWidth=Math.max(.55,b*w);c.lineCap='round';c.beginPath();path.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
  }
  c.restore();
 }
 function sparks(c,x,y,b,t,seed,flip){
  const p=ramp(t,.21,.94),a=pulse(t,.21,.33,.94);
  if(a<.02)return;c.save();c.globalCompositeOperation='screen';
  for(let j=0;j<42;j++){
    const dir=noise(seed,j)*Math.PI*2,vel=.22+noise(seed,j+80)*.95,delay=noise(seed,j+120)*.22;
    const u=sat((p-delay)/(1-delay)),xx=x+Math.cos(dir)*b*vel*u*flip,yy=y+Math.sin(dir)*b*vel*u*.69 + b*u*u*.24;
    const len=b*(.012+.074*noise(seed,j+43))*(1-u),fade=Math.pow(1-u,1.7)*a;
    c.strokeStyle=j%3===0?'rgba(255,219,159,'+fade+')':'rgba(228,187,255,'+fade+')';
    c.lineWidth=Math.max(.45,b*(.005+noise(seed,j+3)*.009));c.beginPath();c.moveTo(xx,yy);
    c.lineTo(xx-Math.cos(dir)*len*flip,yy-Math.sin(dir)*len);c.stroke();
  }c.restore();
 }
 K.draw=function(c,fx){
   const t=sat(fx.phase??fx.age/fx.duration),base=fx.body||100,b=base*(fx.opticalBody?1.10:fx.low?1.23:1.35),[x,y]=fx.p,[sx,sy]=fx.from||fx.p;
   const flip=fx.dir||1,seed=Array.from(String(fx.key||'warden')).reduce((n,ch)=>(n*31+ch.charCodeAt(0))%997,1);
   const cx=x+flip*base*.03,cy=y-base*.54;
   c.save();
   // Vacated point and landing trail.
   // Phase 1 (0–0.22s): violet smoke condenses before any blade light.
   const depart=pulse(t,0,.10,.38);
   mat(c,'depart',sx,sy-b*.37,b*1.29,b*1.20,depart*.9,.12*flip,flip);
   mat(c,'depart',cx,cy+b*.08,b*1.67,b*1.2,pulse(t,.045,.20,.42)*.95,.33*flip,-flip);
   mat(c,'residue',cx,cy,b*1.50,b*.84,pulse(t,.015,.19,.43)*.83,-.08*flip,flip);
   light(c,cx,cy,b*.69,pulse(t,.065,.21,.37)*.30);
   // Phase 2 (~0.215s and ~0.316s): two fast crossing diagonal slashes.
   const q1=ramp(t,.265,.315),q2=ramp(t,.39,.44);
   mat(c,'sweep',cx,cy,b*(1.78+.30*q1),b*(.91+.15*q1),pulse(t,.265,.32,.485),.18*flip,flip);
   mat(c,'reverse',cx,cy,b*(1.76+.32*q2),b*(.55+.14*q2),pulse(t,.39,.45,.61),-.12*flip,-flip);
   edge(c,cx,cy,b,t,flip,false);
   edge(c,cx,cy,b,t,flip,true);
   light(c,cx,cy,b*.42,pulse(t,.28,.32,.39)*1.14);
   light(c,cx,cy,b*.52,pulse(t,.40,.44,.52)*1.2);
   const hit=pulse(t,.39,.48,.68);
   mat(c,'impact',cx,cy,b*(.88+.58*ramp(t,.39,.66)),b*(.76+.36*ramp(t,.39,.66)),hit*.91,.18*flip,flip);
   if(!fx.still)sparks(c,cx,cy,b,t,seed,flip);
   // Phase 3: after the second slash, light dies immediately; chips fly out and disappear.
   const shatter=ramp(t,.52,1);
   mat(c,'break',cx+flip*b*.1*shatter,cy-b*.12*shatter,b*(1.12+.92*shatter),b*(.59+.52*shatter),pulse(t,.51,.65,.99),-.16*flip,flip);
   mat(c,'residue',cx,cy,b*(1.5+.35*shatter),b*(.72+.31*shatter),pulse(t,.58,.70,.99)*.51,.21*flip,-flip);
   c.restore();
 };
 // Footwork uses the material cloud without damaging impact cues.
 K.step=(c,fx)=>{
  const t=sat(fx.phase??fx.age/fx.duration),b=fx.body||100,[x,y]=fx.p,[sx,sy]=fx.from||fx.p,flip=fx.dir||1;
  mat(c,'depart',sx,sy-b*.30,b*1.14,b*1.04,pulse(t,0,.15,.54)*.85,.06*flip,flip);
  const motion=ramp(t,.06,.54);
  mat(c,'residue',sx+(x-sx)*motion*.67,sy-b*.32+(y-sy)*motion*.67,Math.max(b*1.04,Math.abs(x-sx)),b*.65,pulse(t,.05,.28,.74),0,flip);
  mat(c,'depart',x,y-b*.36,b*.94,b*.95,pulse(t,.30,.50,.93)*.74,-.12*flip,-flip);
 };
 K.shed=(c,fx)=>{
  const t=sat(fx.age/fx.duration),b=fx.body||100,[x,y]=fx.p,flip=fx.dir||1;
  mat(c,'break',x+flip*b*.07*t,y-b*.52,b*(.9+.85*t),b*(.62+.56*t),pulse(t,0,.16,1),-.12*flip,flip);
  mat(c,'residue',x,y-b*.30,b*(1.1+.38*t),b*.78,pulse(t,.04,.27,1)*.45,0,flip);
 };
 // Team stealth: lightly drifting translucent smoke at the sides and foot,
 // never an enclosing shield bitmap; the actor's own transparency is independent.
 K.stealth=(c,fx)=>{
  const b=fx.body||96,[x,y]=fx.p,t=sat(fx.age/fx.duration),fade=(1-t)**.83*ramp(t,0,.06),clock=fx.still?0:fx.age;
  const orbit=Math.sin(clock*2.9);
  mat(c,'residue',x+b*(.24+.12*orbit),y-b*.54,b*.86,b*.93,fade*.58,.82+.18*orbit,1);
  mat(c,'residue',x-b*(.27-.09*orbit),y-b*.35,b*.74,b*.88,fade*.48,-.90-.14*orbit,-1);
  mat(c,'depart',x-b*.08,y-b*.07,b*1.05,b*.36,fade*.35,.08,1);
  if(!fx.still)for(let j=0;j<8;j++){
    const k=(clock*.26+noise(fx.key||1,j))%1,a=fade*(1-k)*.60;
    c.fillStyle='rgba(198,152,233,'+a+')';c.beginPath();
    c.ellipse(x+Math.sin(k*6.28+j)*b*.42,y-b*(.13+k*.70),.7+b*.009,.55+b*.005,-.4,0,Math.PI*2);c.fill();
   }
 };
 // Dodge mist is restrained; the actual translucent character echo is a DOM
 // sprite at the defender event, not a generic slash or flat shield.
 K.dodge=(c,fx)=>{
  const [x,y]=fx.p,b=fx.body||96,t=sat(fx.age/fx.duration),a=pulse(t,0,.18,1),d=fx.dir||1;
  mat(c,'residue',x-d*b*.17*t,y-b*.49,b*(.55+.42*t),b*.70,a*.55,.22*d,d);
 };
 K.ready=()=>names.every(n=>mats[n]);
})(window);
