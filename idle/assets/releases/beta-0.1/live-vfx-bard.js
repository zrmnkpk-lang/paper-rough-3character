/* Bard notes are physical moving effects. Status badges are separate UI. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const notes={
  attack:{glow:'193,70,77',shade:'89,37,43',line:'219,148,91',core:'255,215,139'},
  heal:{glow:'147,205,127',shade:'53,100,68',line:'225,184,92',core:'255,236,161'},
  rage:{glow:'116,146,219',shade:'72,57,119',line:'176,142,237',core:'211,229,255'}
 };
 const clip=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const rgba=(col,a)=>'rgba('+col+','+clip(a)+')';
 function rand(i){const n=Math.sin(i*83.71+12.1)*43758.5453;return n-Math.floor(n);}
 function haze(c,x,y,rx,ry,col,a){
  if(rx<.5||ry<.5||a<.013)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(col,a));g.addColorStop(.38,rgba(col,a*.55));g.addColorStop(1,rgba(col,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,xx,yy,w,rgb,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=w;c.lineCap='round';c.strokeStyle=rgba(rgb,a);c.stroke();
 }
 function bead(c,x,y,w,h,a,tone){
  c.beginPath();c.ellipse(x,y,w,h,-.40,0,T);
  const g=c.createLinearGradient(x-w,y-h,x+w,y+h);
  g.addColorStop(0,rgba(tone.core,a));g.addColorStop(.49,rgba(tone.line,a*.95));g.addColorStop(1,rgba(tone.shade,a));
  c.fillStyle=g;c.fill();c.strokeStyle=rgba(tone.core,a*.68);c.lineWidth=Math.max(.7,w*.10);c.stroke();
 }
 function note(c,x,y,s,tilt,mode,tone,a){
  if(a<=.02)return;
  c.save();c.translate(x,y);c.rotate(tilt);
  if(mode==='attack'){
   // One pointed, heavy note with a forked brass pennant.
   bead(c,-s*.25,s*.22,s*.30,s*.18,a,tone);
   line(c,-s*.03,s*.15,-s*.03,-s*.62,Math.max(1.3,s*.13),tone.core,a*.94);
   c.beginPath();c.moveTo(-s*.02,-s*.64);c.quadraticCurveTo(s*.46,-s*.48,s*.56,-s*.16);c.lineTo(s*.30,-s*.19);
   c.lineTo(s*.51,-s*.04);c.quadraticCurveTo(s*.15,-s*.03,-s*.02,-s*.33);c.closePath();
   c.fillStyle=rgba(tone.line,a*.96);c.fill();
   line(c,s*.13,-s*.52,s*.45,-s*.30,.8,tone.core,a*.74);
  }else if(mode==='heal'){
   // Two joined round notes carried by leaf-green and gold.
   bead(c,-s*.54,s*.24,s*.26,s*.16,a,tone);bead(c,.12*s,s*.08,s*.26,s*.16,a,tone);
   line(c,-s*.34,s*.18,-s*.34,-s*.43,Math.max(1.1,s*.094),tone.core,a*.95);
   line(c,s*.32,s*.036,s*.32,-s*.57,Math.max(1.1,s*.098),tone.core,a*.95);
   line(c,-s*.34,-s*.44,s*.32,-s*.57,Math.max(1.2,s*.19),tone.line,a);
   line(c,-s*.31,-s*.49,s*.29,-s*.61,.8,tone.core,a*.77);
  }else{
   // A pale hollow diamond with a dotted flag, unlike the round healing notes.
   c.beginPath();c.moveTo(-s*.61,s*.14);c.lineTo(-s*.20,-s*.10);c.lineTo(s*.10,s*.08);c.lineTo(-s*.29,s*.33);c.closePath();
   c.fillStyle=rgba(tone.shade,a*.91);c.fill();c.strokeStyle=rgba(tone.core,a);c.lineWidth=Math.max(1.2,s*.11);c.stroke();
   line(c,s*.07,s*.08,s*.07,-s*.58,Math.max(1.2,s*.101),tone.core,a*.89);
   c.beginPath();c.moveTo(s*.06,-s*.58);c.quadraticCurveTo(s*.34,-s*.51,s*.45,-s*.39);
   c.strokeStyle=rgba(tone.line,a*.88);c.lineWidth=Math.max(1.2,s*.12);c.stroke();
   bead(c,s*.43,s*.09,s*.10,s*.095,a*.83,tone);
  }
  c.restore();
 }
 function route(f,t,mode){
  const dx=f.to[0]-f.from[0],dy=f.to[1]-f.from[1],b=f.body,wide=Math.hypot(dx,dy),q=clip(t),lift=f.still?.07:mode==='rage'?.48:mode==='heal'?.32:.25;
  if(wide<4)return [f.from[0]+f.dir*b*.25*Math.sin(q*Math.PI),f.from[1]-b*lift*Math.sin(q*Math.PI)];
  return [lerp(f.from[0],f.to[0],q),lerp(f.from[1],f.to[1],q)-b*lift*Math.sin(q*Math.PI)];
 }
 // A note drags three vibrating filaments. Sample the actual curved flight path,
 // offset in its tangent frame and taper the tail; never stretch a note sprite.
 function flightStrings(c,f,t,mode,tone){
  const b=f.body,start=Math.max(0,t-.37),count=f.low?7:13;
  for(let j=-1;j<=1;j++){
   const [sx,sy]=route(f,start,mode),[ex,ey]=route(f,t,mode);
   const pigment=c.createLinearGradient(sx,sy,ex+.001,ey+.001);
   pigment.addColorStop(0,rgba(tone.shade,0));pigment.addColorStop(.37,rgba(tone.glow,.50));pigment.addColorStop(.85,rgba(tone.line,.86));pigment.addColorStop(1,rgba(tone.core,.98));
   c.beginPath();
   for(let i=0;i<=count;i++){
    const u=i/count,q=lerp(start,t,u),curr=route(f,q,mode),next=route(f,Math.min(1,q+.008),mode);
    const dx=next[0]-curr[0],dy=next[1]-curr[1],len=Math.hypot(dx,dy)||1,
     spread=Math.sin(u*Math.PI)*b*(.034+.045*Math.sin(t*9+u*7+j*.78));
    const xx=curr[0]-dy/len*j*spread,yy=curr[1]+dx/len*j*spread;
    if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy);
   }
   c.strokeStyle=pigment;c.lineWidth=Math.max(.7,b*(j?.011:.026));c.lineCap='round';c.stroke();
  }
 }
 function spell(c,f,p,mode){
  const tone=notes[mode],b=f.body,fly=.43,t=clip(p/fly);
  if(p<fly){
   const [x,y]=route(f,t,mode),strength=.61+t*.39;
   if(!f.still)flightStrings(c,f,t,mode,tone);
   haze(c,x,y,b*.27,b*.21,tone.glow,strength*.51);
   if(!f.still)for(let j=0;j<(f.low?4:8);j++){
    const q=clip(t-j*.056),[xx,yy]=route(f,q,mode),offset=(j%3-1)*b*.045;
    line(c,xx-b*.043*f.dir,yy+offset+b*.032,xx+b*.072*f.dir,yy+offset-b*.022,Math.max(.63,b*.015),j%2?tone.core:tone.line,strength*(1-j*.103)*.63);
   }
   note(c,x,y,b*.27,(f.still?0:Math.sin(t*T)*.26)*f.dir,mode,tone,strength);
   return;
  }
  const q=(p-fly)/(1-fly),a=(1-q)**1.24,[x,y]=f.to,grow=.3+q*.7;
  haze(c,x,y-b*q*.16,b*(.23+grow*.28),b*(.16+grow*.37),tone.glow,a*.63);
  // Different beat endings: a struck brass tongue, soft upward leaves, snapped blue sparks.
  if(!f.still&&q<.88){for(let j=0;j<3;j++){
   const u=clip(q*1.35-j*.11),ener=Math.sin(u*Math.PI);
   if(ener<.001)continue;
   const dir=j%2?-1:1,spread=b*(.16+.37*u),rise=b*(.09+.48*u),ox=x+dir*b*.035;
   c.save();c.globalAlpha*=ener*.85;
   if(mode==='attack'){
    c.beginPath();c.moveTo(ox,y);c.quadraticCurveTo(ox+dir*spread*.35,y-rise*.85,ox+dir*spread,y-rise*.52);
    c.quadraticCurveTo(ox+dir*spread*.45,y-rise*.94,ox,y+b*.025);c.fillStyle=rgba(tone.line,.85);c.fill();
   }else if(mode==='heal'){
    c.save();c.translate(ox+dir*spread*.56,y-rise*.78);c.rotate(-dir*(.26+.65*u));
    bead(c,0,0,b*.044,b*.073,ener,tone);c.restore();
   }else{
    c.beginPath();c.moveTo(ox,y);c.lineTo(ox+dir*spread*.35,y-rise*.49);c.lineTo(ox+dir*spread*.18,y-rise*.45);c.lineTo(ox+dir*spread*.58,y-rise);
    c.lineWidth=Math.max(.75,b*.014);c.strokeStyle=rgba(tone.core,.94);c.stroke();
   }c.restore();
  }}
  const n=f.low?7:14;
  for(let i=0;i<n;i++){
   const k=rand(f.key+i*17),theta=i*T/n+k*.53,dx=Math.cos(theta)*b*grow*(.21+k*.31),dy=Math.sin(theta)*b*grow*(.17+k*.33),xx=x+dx,yy=y+dy-b*q*(.31+k*.20);
   if(mode==='rage'){
    line(c,xx,yy,xx+b*.035,yy-b*.085,k+1,tone.line,a*.86);
    if(i%3===0)bead(c,xx,yy,b*.014,b*.016,a*.78,tone);
   }else if(mode==='heal'){
    if(i%2)bead(c,xx,yy,b*(.012+k*.017),b*(.019+k*.019),a*.82,tone);
    else haze(c,xx,yy,b*.091,b*.13,tone.glow,a*.56);
   }else{
    line(c,xx,yy,xx+Math.cos(theta)*b*.095,yy+Math.sin(theta)*b*.077,k+1,tone.line,a*.84);
    if(i%4===0)line(c,xx-b*.022,yy,xx+b*.022,yy,.9,tone.core,a*.91);
   }
  }
  if(!f.still&&mode==='heal')note(c,x+b*.12,y-b*q*.52,b*.18,0,mode,tone,a*.89);
  if(!f.still&&mode==='rage')note(c,x-b*.10,y-b*q*.57,b*.17,-.16,mode,tone,a*.83);
 }
 function PI2(u,p,j){return T*(u*1.52-p*2.6+j*.20);}
 function march(c,f,p){
  const [x,y]=f.p,b=f.body,fade=(1-p)**1.1,rise=1-(1-p)**2,dir=f.dir||1;
  // The local gust is a plucked instrument string with moving antinodes,
  // not a static line passing across the target.
  if(!f.still)for(let row=0;row<3;row++){
   c.beginPath();
   for(let j=0;j<=16;j++){
    const u=j/16,xx=x+b*dir*(u-.50),center=y-b*(.22+row*.067+u*.20);
    const yy=center+Math.sin(PI2(u,p,row))*Math.sin(u*Math.PI)*b*.079*fade;
    if(j)c.lineTo(xx,yy);else c.moveTo(xx,yy);
   }
   c.strokeStyle=rgba(row===1?'240,220,151':'119,193,159',.78*fade);c.lineWidth=Math.max(.7,b*(row===1?.019:.010));c.stroke();
  }
  const jade='136,200,166',gold='231,199,113',bright='250,237,184',base='85,116,91';
  // Paired forward-pointing ankle ribbons, not an orbit or another floating note.
  haze(c,x,y-b*.09,b*(.56+.27*rise),b*.24,base,fade*.59);
  for(let j=0;j<3;j++){
   const m=j-1,d=m*b*.075,ax=x-dir*b*(.67-.10*m),bx=x+dir*b*(.41+rise*.46);
   const yy=y+b*(m*.10-.25),lift=b*(.11+rise*.15);
   const g=c.createLinearGradient(ax,0,bx,0);
   g.addColorStop(0,rgba(jade,0));g.addColorStop(.39,rgba(jade,fade*.60));g.addColorStop(.79,rgba(gold,fade*.81));g.addColorStop(1,rgba(bright,fade*.93));
   c.beginPath();c.moveTo(ax,yy+b*.08);c.bezierCurveTo(x-dir*b*.30,yy+b*.05,x+dir*b*.24,yy+d,bx,yy-lift);
   c.quadraticCurveTo(bx-dir*b*.14,yy-lift+b*.08,bx-dir*b*.43,yy+b*.059);
   c.quadraticCurveTo(x-dir*b*.20,yy+b*.13,ax,yy+b*.08);c.closePath();c.fillStyle=g;c.fill();
   line(c,bx-dir*b*.17,yy-lift+b*.06,bx,yy-lift,Math.max(.82,b*.021),bright,fade*.86);
  }
  for(let i=0;i<(f.low?6:12);i++){
   const n=rand(f.key+i*13),a=rand(f.key+i*22),xx=x+dir*b*(n-.44+rise*.49),yy=y-b*(a*.26+p*.27);
   line(c,xx-dir*b*(.049+n*.11),yy+b*.032,xx,yy,.72+n,jade,fade*.72);
  }
 }
 function chord(c,f){
  const [x,z]=f.p,b=f.body,age=f.age,rise=clip(age*4+.16),tail=clip((f.duration-age)*4+.04),fade=rise*tail,y=z-b*.31;
  const beat=(age*2)%1,accent=(1-beat)**2,roll=f.still?0:age*T*.58;
  const pearl='245,230,178',brass='227,172,99',sky='171,202,232',plum='103,80,125';
  haze(c,x,y+b*.07,b*.75,b*.30,plum,fade*.27);
  haze(c,x,y-b*.26,b*.58,b*.46,brass,fade*(.19+.12*accent));
  // A curved, travelling score rather than a rectangular icon strip.
  for(let pass=0;pass<2;pass++){
   const left=pass===0,flip=left?-1:1,scale=left?.93:1.04,shift=Math.sin(roll+pass*Math.PI)*b*.073,cy=y+shift+(left?.14:-.095)*b;
   for(let i=0;i<5;i++){
    const k=(i-2)*b*.057;
    c.beginPath();c.moveTo(x+flip*b*.63,cy+b*.04+k);
    c.bezierCurveTo(x+flip*b*.13,cy+b*.34+k*1.25,x-flip*b*.70,cy-b*.34+k,x-flip*b*.86,cy-b*.13+k*.68);
    const g=c.createLinearGradient(x-b,0,x+b,0);
    g.addColorStop(0,rgba(sky,0));g.addColorStop(.23,rgba(sky,fade*.51));
    g.addColorStop(.53,rgba(pearl,fade*(i===2?.76:.53)));g.addColorStop(.78,rgba(brass,fade*.67));g.addColorStop(1,rgba(brass,0));
    c.strokeStyle=g;c.lineWidth=Math.max(.65,b*(i===2?.015:.009))*scale;c.lineCap='round';c.stroke();
   }
  }
  // A pulse physically propagates across the score at the half-second cadence;
  // recipient notes are still emitted only by the simulation and never faked.
  if(!f.still){
   const phases=[['attack','heal','rage'][Math.floor(age*2)%3],['rage','attack','heal'][Math.floor(age*2)%3]];
   for(let i=0;i<2;i++){
    const tone=notes[phases[i]],dir=i?-1:1;
    c.beginPath();
    for(let j=0;j<=24;j++){
     const u=j/24,win=Math.exp(-Math.pow((u-beat)*8,2)),xx=x+dir*b*(u*1.51-.74);
     const yy=y+b*(.11*Math.sin(2*Math.PI*u+i*.7)-.08+i*.14)+b*.12*Math.sin((u-beat)*22)*win;
     if(j)c.lineTo(xx,yy);else c.moveTo(xx,yy);
    }
    c.strokeStyle=rgba(tone.core,fade*.74);c.lineWidth=Math.max(.9,b*.017);c.stroke();
   }
  }
  const tones=Object.keys(notes);
  for(let i=0;i<4;i++){
   const a=i*T*.25+roll,mode=tones[i%3],d=f.still?0:Math.sin(a)*b*.08;
   const xx=x+Math.cos(a)*b*(.58+.03*i),yy=y+Math.sin(a)*b*.29+d;
   const shadow=i%2===0?.91:.74;
   haze(c,xx,yy,b*.20,b*.22,notes[mode].glow,fade*.34*shadow);
   note(c,xx,yy,b*(.15+.037*accent),f.still?0:Math.cos(a)*.18,mode,notes[mode],fade*shadow);
  }
  if(!f.still)for(let i=0;i<(f.low?8:15);i++){
   const r=rand(f.key+i*11),q=(rand(f.key+i*43)+age*(.39+r*.18))%1,a=i*T/14 +roll*.65;
   const xx=x+Math.cos(a)*b*(.49+q*.34),yy=y+Math.sin(a)*b*(.25+q*.19)-q*b*.18;
   line(c,xx,yy,xx+(r-.5)*b*.085,yy-b*(.031+r*.036),.7+r,i%3?pearl:sky,fade*(1-q)*.70);
  }
 }
 function resonantBeat(c,f,p,isEnd){
  const [x,z]=f.p,b=f.body,y=z-b*.52,dir=f.dir;
  const mode=['attack','heal','rage'][f.bonus]||'attack',tone=notes[mode];
  const a=Math.sin(Math.PI*p)**.76,spread=1-(1-p)**3,cut=isEnd&&f.bonus;
  const range=isEnd?.57:.36;
  for(let i=0;i<(f.low?3:5);i++){
   const v=i/4,q=(v-.5)*b*.36,origin=x+dir*b*.18;
   const xx=origin+dir*b*spread*(range*(.72+v*.28)),yy=y+q-b*spread*(cut?.05:.21);
   c.save();c.globalAlpha*=a*(.88-v*.29);
   c.beginPath();c.moveTo(origin,y+q*.56);c.quadraticCurveTo(origin+dir*b*range*.39,y+q+.12*b*Math.sin(p*10+i*.4),xx,yy);
   c.strokeStyle=rgba(cut?'158,123,151':tone.glow,1);c.lineWidth=Math.max(.75,b*(.014-v*.005));c.stroke();
   c.restore();
   if(isEnd&&!cut)bead(c,xx,yy,b*.022,b*.033,a*.67,tone);
  }
 }
 function cleanse(c,f,p){
  const [x,y]=f.p,b=f.body,fade=(1-p)**1.34,opening=1-(1-p)**2;
  const pearl='254,238,206',silver='177,220,231',dark='44,61,81';
  haze(c,x,y,b*(.16+.37*opening),b*(.21+.43*opening),silver,fade*.48);
  haze(c,x,y-b*.02,b*.25,b*.28,pearl,fade**2*.58);
  for(let i=0;i<(f.low?8:15);i++){
   const z=rand(f.key+i*9),a=i*T/14+z*.48,dx=Math.cos(a)*b*opening*(.24+.40*z),dy=Math.sin(a)*b*opening*(.25+.34*z),s=b*(.017+z*.023);
   const xx=x+dx,yy=y+dy-b*p*.32;
   c.save();c.translate(xx,yy);c.rotate(a+p*2);c.beginPath();c.moveTo(-s,-s*.52);c.lineTo(s*.74,-s*.31);c.lineTo(s*.2,s*.71);c.closePath();
   c.fillStyle=rgba(i%2?silver:dark,fade*.87);c.fill();c.strokeStyle=rgba(pearl,fade*.88);c.lineWidth=.74;c.stroke();c.restore();
   if(i%3===1)line(c,xx,yy,xx-dx*.21,yy-dy*.12,.83,pearl,fade*.72);
  }
 }
 layers.bard=(c,f)=>{
  if(f.cue==='bard-chord'){chord(c,f);return true;}
  if(f.cue==='bard-chord-beat'||f.cue==='bard-chord-coda'){
   resonantBeat(c,f,f.still?.56:clip(f.age/f.duration),f.cue==='bard-chord-coda');return true;
  }
  if(f.cue==='bard-cleanse'){cleanse(c,f,clip(f.age/f.duration));return true;}
  if(f.cue==='bard-march'){march(c,f,clip(f.age/f.duration));return true;}
  if(!f.cue.startsWith('bard-note-'))return false;
  const mode=f.cue.slice('bard-note-'.length);
  if(!notes[mode])return false;
  spell(c,f,clip(f.age/f.duration),mode);return true;
 };
})(window);
