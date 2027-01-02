'use strict';
// Paint combat-space fire on the simulation clock. All distances passed in are
// already projected by the caller; this module has no gameplay state.
const PaperEmberWave=(()=>{
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
 // Maintain the authored feet-level front through the last game cell. The
 // visual continues at that screen speed until even the leaning tail is out.
 const backwardTilt=(dir,weight,flutter)=>-dir*(.47+.25*weight+flutter*.08);
 function outsideWave(opts,sceneWidth,sceneHeight){
  const {src,dst,width,seconds}=opts;
  const d=dst[0]-src[0],dir=Math.sign(d)||1;
  const right=dir>0?100:0, tail=Math.max(7,width*sceneHeight/Math.max(1,sceneWidth)*3.0);
  const finish=dir>0?Math.max(dst[0],right+tail):Math.min(dst[0],right-tail);
  const move=Math.abs(finish-src[0]),rate=Math.abs(d)/Math.max(.05,seconds);
  return {...opts,dst:[finish,dst[1]],seconds:seconds+Math.max(0,move-Math.abs(d))/Math.max(12,rate)};
 }
 const rnd=n=>{const x=Math.sin(n*127.1+19.17)*43758.5453;return x-Math.floor(x)};
 const tau=2*Math.PI;
 function glow(c,x,y,w,h,color,opacity=1){
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=opacity;
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'#0000');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function curve(c,x,y,b,h,lean,bend){
  c.beginPath();c.moveTo(x-b*.32,y+1);
  c.bezierCurveTo(x-b*.78,y-h*.24,x+b*.42,y-h*.40,x+lean*.65,y-h*.65);
  c.bezierCurveTo(x+lean*.95,y-h*.85,x+lean*.84+bend,y-h*.91,x+lean+bend,y-h);
  c.bezierCurveTo(x+lean+bend*.76,y-h*.78,x+lean*.83+b*.74,y-h*.56,x+b*.36,y-h*.32);
  c.bezierCurveTo(x+b*.82,y-h*.17,x+b*.47,y+h*.055,x+b*.09,y+h*.025);c.quadraticCurveTo(x-b*.24,y-h*.014,x-b*.32,y+1);c.closePath();
 }
 function tongue(c,x,y,b,h,lean,bend,tone,opacity=1){
  if(h<2||b<1)return;
  c.save();c.globalAlpha*=opacity;
  let g=c.createLinearGradient(x,y-h,x,y);
  if(tone===0){g.addColorStop(0,'#ac291000');g.addColorStop(.21,'#a5260eab');g.addColorStop(.76,'#e54e1bea');g.addColorStop(1,'#7c1a12ae');}
  else{g.addColorStop(0,'#ec631e00');g.addColorStop(.21,'#f9762ce9');g.addColorStop(.49,'#ffb542');g.addColorStop(.8,'#ffe58f');g.addColorStop(1,'#d64d1590');}
  c.fillStyle=g;curve(c,x,y,b,h,lean,bend);c.fill();
  if(tone){
   g=c.createLinearGradient(x,y-h*.72,x,y);g.addColorStop(0,'#ffffcc00');g.addColorStop(.6,'#fff4c9e6');g.addColorStop(1,'#ffb65ba8');
   c.fillStyle=g;curve(c,x+b*.11,y+.7,b*.31,h*.78,lean*.82,bend*.8);c.fill();
   const v=c.createLinearGradient(x,y-h*.8,x,y);
   v.addColorStop(0,'#ffd47800');v.addColorStop(.42,'#ffdb7ac6');v.addColorStop(1,'#ff9f3c18');
   c.strokeStyle=v;c.lineWidth=Math.max(.65,b*.04);c.lineCap='round';
   for(let i=0;i<3;i++){
    const q=(i-1)*.17,top=.55+i*.11;
    c.beginPath();c.moveTo(x+b*q,y-h*.06);
    c.bezierCurveTo(x+b*(q-.26),y-h*.26,x+lean*(.47+q)+b*.42,y-h*.37,x+lean*(.66+q)+bend*.65,y-h*top);c.stroke();
   }
  }
  c.restore();
 }

 // A compact cache of painterly plume cels. Curl the density field as it
 // rises; break both the silhouette and the warm cores rather than outlining
 // each tongue. The same bounded atlas is reused at all battlefield scales.
 const cels=new Map();
 const atlas=typeof Image==='undefined'?null:new Image();
 if(atlas){atlas.decoding='async';atlas.src='assets/skill-production/ember-plume-cels.webp?v=1';}

 const palette=[[58,14,11],[113,26,15],[183,44,15],[238,76,21],[255,131,34],[255,181,62],[255,224,131],[255,245,192]];
 const smooth=(a,b,x)=>{const y=clamp((x-a)/(b-a));return y*y*(3-2*y);};
 function shade(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
  const u=a*a*(3-2*a),v=b*b*(3-2*b),k=ix+171*iy;
  return mix(mix(rnd(k),rnd(k+1),u),mix(rnd(k+171),rnd(k+172),u),v);
 }
 function cel(variant,frame){
  const key=variant*8+frame;if(cels.has(key))return cels.get(key);
  const pic=document.createElement('canvas'),w=64,h=92;pic.width=w;pic.height=h;
  const ctx=pic.getContext('2d'),im=ctx.createImageData(w,h),rgba=im.data;
  const phase=tau*frame/8,z=variant*23.7;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/w*2-1,y=(h-j-.5)/h;
   const r=Math.sin(y*6.1+phase*.21+z),q=Math.sin(y*10.7+phase+z*.7);
   const dx=x-(r*.25+q*.13)*y;
   const n=shade(dx*4+z+y*.31,y*5+.32*Math.sin(phase)),fine=shade(dx*12+z,y*12+Math.cos(phase)*.68);
   const wid=(.43*(1-y)**.56+.055)*(1+.49*(n-.5));
   const fork=dx+.31*Math.sin(y*8.4+z)*smooth(.3,.83,y);
   const signed=Math.max(1-Math.abs(dx)/wid-y*.20, (.76-Math.abs(fork)/(.19+y*.072))*smooth(.19,.54,y));
   const rough=(n-.53)*.78+(fine-.50)*.40;
   const density=smooth(-.23,.24,signed+rough)*smooth(0,.13,y)*(1-smooth(.72,.99,y+(fine-.5)*.16));
   if(density<.008)continue;
   const hot=clamp(.24+.43*signed+(.74-y)*.17+(n-.48)*.48+(fine-.46)*.23);
   const a=clamp((hot-.19)*1.38)*7,lo=Math.floor(a),hi=Math.min(7,lo+1);
   const at=(j*w+i)*4;
   for(let k=0;k<3;k++)rgba[at+k]=mix(palette[lo][k],palette[hi][k],a-lo);
   rgba[at+3]=density*(.51+.46*hot)*255;
  }
  ctx.putImageData(im,0,0);cels.set(key,pic);return pic;
 }
 function plume(c,x,y,w,h,tilt,t,seed,opacity=1,reverse=false){
  if(h<5||w<4||opacity<.02)return;
  const clock=t*23+rnd(seed)*24,n=Math.floor(clock),phase=n%8,blend=clock-n,next=(phase+1)%8,variant=Math.floor(rnd(seed+6)*4);
  c.save();c.translate(x,y);c.rotate(tilt);if(reverse)c.scale(-1,1);
  c.globalAlpha*=opacity;
  if(atlas?.naturalWidth===512){
   const alpha=c.globalAlpha;
   c.globalAlpha=alpha*(1-blend);c.drawImage(atlas,phase*64,variant*92,64,92,-w*.5,-h*.94,w,h);
   c.globalAlpha=alpha*blend;c.drawImage(atlas,next*64,variant*92,64,92,-w*.5,-h*.94,w,h);c.globalAlpha=alpha;
  }else if(atlas&&!atlas.complete){
   // The fallback first frame draws immediately even on a slow asset fetch.
   tongue(c,0,0,w*.36,h*.85,0,w*.09,1,.6);
  }else{const alpha=c.globalAlpha;c.globalAlpha=alpha*(1-blend);c.drawImage(cel(variant,phase),-w*.5,-h*.94,w,h);c.globalAlpha=alpha*blend;c.drawImage(cel(variant,next),-w*.5,-h*.94,w,h);c.globalAlpha=alpha;}
  c.restore();
 }
 function sparks(c,x,y,dx,rise,time,scale,count,seed=0,alpha=1){
  c.save();c.lineCap='round';
  for(let i=0;i<count;i++){
   const a=rnd(seed+i*7), b=rnd(seed+i*19+2), f=(time*(.34+a*.35)+rnd(i+seed))%1;
   const px=x+dx*(.06+f)*(.4+b*.6)+(a-.5)*scale*.55,py=y-rise*f*(.23+a*.77)+(b-.5)*scale*.36+Math.sin(f*5+i)*scale*.07;
   const len=(2+a*6)*scale/80;
   c.strokeStyle=i%4===0?'#fff2b1':'#ff9a46';c.lineWidth=.6+a*1.3;
   c.globalAlpha=alpha*(1-f)*(.45+b*.5);c.beginPath();c.moveTo(px,py);
   c.lineTo(px-Math.sign(dx)*len,py+len*.55);c.stroke();
  }
  c.restore();
 }
 function stain(c,x0,x1,y,b,t,alpha,low){
  const x=(x0+x1)*.5,w=Math.abs(x1-x0)*.5;if(w<1||alpha<=0)return;
  glow(c,x,y,w+small(b*.1),b*.29,'#170a08ab',alpha);
 glow(c,x,y,w+small(b*.1),b*.23,'#8e241a3a',alpha);
  const total=low?30:72;
  c.save();
  for(let i=0;i<(low?12:24);i++){
   const r=rnd(i*33+7),q=rnd(i*29+58),sz=(.08+.17*rnd(i*17))*b;
   const xx=mix(x0,x1,r),yy=y+(q-.5)*b*.56;
   c.globalAlpha=alpha*(.17+.31*rnd(i+57));c.fillStyle=i%4?'#301b16':'#492016';
   c.beginPath();c.moveTo(xx-sz*.7,yy+sz*.1);c.lineTo(xx+sz*.4,yy-sz*.19);
   c.lineTo(xx+sz*.63,yy-sz*.045);c.lineTo(xx+sz*.24,yy+sz*.15);
   c.lineTo(xx-sz*.3,yy+sz*.20);c.fill();
  }
  for(let i=0;i<total;i++){
   const r=rnd(i*6+1),q=rnd(i*5+3),m=rnd(i*11+2),xx=mix(x0,x1,r), yy=y+(q-.5)*b*(.5+.5*r);
   const heat=clamp(1-Math.abs(x1-xx)/(b*1.2));c.globalAlpha=(.22+.63*m)*alpha*(.4+.6*r);
   c.strokeStyle=i%5===0?'#ed6b2e':i%4===0?'#8f3b21':'#301615';
   c.lineWidth=(.7+2.6*q)*(i%5===0?.68:1);
   c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+Math.sign(x1-x0)*(1+5*m)*(1+heat),yy+(m-.45)*b*.055);c.stroke();
   if(heat>.1&&i%8===0)glow(c,xx,yy,3+3*q,2+q,'#ff5d1fa0',alpha*heat*(.6+.4*Math.sin(t*9+i)));
  }
  c.restore();
 }
 const small=n=>Math.max(1,n);
 // Dragon-shaped fire, not an illustrated animal. The geometry only steers
 // animated combustion. Broad bat-wing lobes flare and open; each lobe has
 // its own advecting fire cels and fingering flames, with no scales or armor.
 const fireCells=new Map();
 function fireMaterial(frame){
  const key=frame%12;if(fireCells.has(key))return fireCells.get(key);
  const cv=document.createElement('canvas'),w=176,h=112;cv.width=w;cv.height=h;
  const ct=cv.getContext('2d'),im=ct.createImageData(w,h),phase=tau*key/12;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=(i+.5)/w,v=(j+.5)/h;
   // Advected turbulent ridges, rather than stripes or a tiled scale pattern.
   const curl=shade(u*5.4+Math.cos(phase)*.52,v*5.1+Math.sin(phase)*.5);
   const x=u*8.1+curl*1.8+Math.sin(v*9+phase)*.24;
   const y=v*7.3+Math.sin(u*6-phase)*.54+Math.cos(phase)*.45;
   const large=shade(x,y),fine=shade(x*2.7+12,y*2.2+37),detail=shade(x*7.4+2,y*6.1+22);
   const ribbon=(1-Math.abs(Math.sin((large+fine*.33)*7.6+v*2.1)))*smooth(.29,.69,large);
   const temp=clamp(.24+large*.52+fine*.25+detail*.105+ribbon*.16);
   const ix=clamp((temp-.16)*1.28)*7,lo=Math.floor(ix),hi=Math.min(7,lo+1),k=(j*w+i)*4;
   for(let n=0;n<3;n++)im.data[k+n]=mix(palette[lo][n],palette[hi][n],ix-lo);
   im.data[k+3]=(smooth(.16,.66,large)*.56+.32+fine*.11)*255;
  }
  ct.putImageData(im,0,0);fireCells.set(key,cv);return cv;
 }
 function flowFlame(c,x,y,w,h,tilt,t,seed,a=1){
  if(a<.015||w<.01||h<.01)return;
  const clock=t*23+rnd(seed)*24,n=Math.floor(clock),phase=n%8,blend=clock-n,next=(phase+1)%8,variant=Math.floor(rnd(seed+6)*4);
  c.save();c.translate(x,y);c.rotate(tilt);
  const all=c.globalAlpha*a;
  if(atlas?.naturalWidth===512){
   c.globalAlpha=all*(1-blend);c.drawImage(atlas,phase*64,variant*92,64,92,-w*.5,-h*.94,w,h);
   c.globalAlpha=all*blend;c.drawImage(atlas,next*64,variant*92,64,92,-w*.5,-h*.94,w,h);
  }else{
   // Procedural plume cache also handles slow network and reduced-motion.
   c.globalAlpha=all*(1-blend);c.drawImage(cel(variant,phase),-w*.5,-h*.94,w,h);
   c.globalAlpha=all*blend;c.drawImage(cel(variant,next),-w*.5,-h*.94,w,h);
  }
  c.restore();
 }
 // Material inside each curved volume. Overlapping deep-red combustion,
 // transparent gold billows and turbulent hot filaments preserve actual fire
 // texture even at the smaller scale on mobile.
 let fireLayer=null,fireMask=null;
 function volume(c,path,box,t,seed,opacity,low){
  const [x,y,w,h]=box,pad=.09,sx=x-pad,sy=y-pad,sw=w+pad*2,sh=h+pad*2;
  if(!fireLayer){fireLayer=document.createElement('canvas');fireMask=document.createElement('canvas');}
  const W=low?146:224,H=low?102:154;
  if(fireLayer.width!==W||fireLayer.height!==H){fireLayer.width=fireMask.width=W;fireLayer.height=fireMask.height=H;}
  const l=fireLayer.getContext('2d'),m=fireMask.getContext('2d');
  l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,W,H);l.save();l.setTransform(W/sw,0,0,H/sh,-sx*W/sw,-sy*H/sh);
  const glowPaint=l.createRadialGradient(x+w*.67,y+h*.44,0,x+w*.56,y+h*.51,w*.80);
  glowPaint.addColorStop(0,'#ffae4e99');glowPaint.addColorStop(.35,'#d54a1b70');glowPaint.addColorStop(.72,'#ac250b28');glowPaint.addColorStop(1,'#79221308');
  l.fillStyle=glowPaint;l.fillRect(sx,sy,sw,sh);
  const n=t*17+seed*.23,key=Math.floor(n)%12,blend=n-Math.floor(n),next=(key+1)%12;
  l.globalAlpha=.54*(1-blend);l.drawImage(fireMaterial(key),x-w*.08,y-h*.08,w*1.16,h*1.16);
  l.globalAlpha=.54*blend;l.drawImage(fireMaterial(next),x-w*.08,y-h*.08,w*1.16,h*1.16);l.globalAlpha=1;
  // Independent billows fill only part of the volume, leaving translucent
  // apertures in the wings; the high-contrast tongues curl backwards.
  for(let i=0;i<(low?7:12);i++){
   const q=rnd(seed+i*31),v=rnd(seed+i*71+19),f=rnd(seed+i*13+53);
   flowFlame(l,x+w*(.14+.97*q),y+h*(.10+v*.95),Math.min(.36,w*(.18+.24*f)),Math.min(.66,h*(.29+.76*v)),-.6-.65*f+.17*Math.sin(t*17+i),t+i*.041,seed+89*i,.50+.40*v);
  }
  l.restore();
  // A feathered, actively eroding mask controls volume only; the separately
  // spawned outline plumes are not clipped, so the silhouette is flame.
  m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,W,H);m.save();
  m.setTransform(W/sw,0,0,H/sh,-sx*W/sw,-sy*H/sh);m.fillStyle='white';
  m.filter=low?'blur(3px)':'blur(6px)';m.fill(path);m.restore();
  m.save();m.setTransform(W/sw,0,0,H/sh,-sx*W/sw,-sy*H/sh);m.globalCompositeOperation='destination-out';
  for(let i=0;i<11;i++){
   const a=rnd(seed+i*87+7),v=(t*(.48+.44*a)+rnd(i*23+seed))%1;
   const xx=x+w*(.97-v*.86),yy=y+h*(.12+.79*rnd(seed+i*19)),rx=w*(.025+.05*a),ry=h*(.05+.10*a);
   glow(m,xx,yy,rx,ry,'#ffffffd3',(.22+.58*Math.sin(v*Math.PI))*a);
  }
  m.restore();
  l.save();l.globalCompositeOperation='destination-in';l.drawImage(fireMask,0,0);l.restore();
  c.save();c.globalAlpha*=opacity;c.drawImage(fireLayer,sx,sy,sw,sh);c.restore();
 }
 function wing(c,t,near,low){
  // Two separate asymmetric swept bat wings. The leading edge is strong
  // and the trailing lobes scalloped; their tips and membranes are fire.
  const s=near?1:-1,rootX=near?-.72:-.68,rootY=near?-.04:-.36;
  const lift=Math.sin(t*8.8+(near?.3:1.35)),stretch=1+lift*(near?.13:.10);
  c.save();c.translate(rootX,rootY);c.scale(near?.79:.90,s*stretch*(near?.82:1));
  const p=new Path2D();
  p.moveTo(.08,.04);
  p.bezierCurveTo(-.015,.18,-.105,.41,-.35,.67);
  p.bezierCurveTo(-.56,.65,-.79,.55,-1.06,.43);
  p.bezierCurveTo(-.85,.45,-.64,.36,-.57,.26);
  p.bezierCurveTo(-.74,.31,-.93,.26,-1.10,.20);
  p.bezierCurveTo(-.92,.21,-.76,.11,-.66,.075);
  p.bezierCurveTo(-.84,.11,-.99,.05,-1.07,-.015);
  p.bezierCurveTo(-.90,.003,-.76,-.01,-.56,-.05);
  p.bezierCurveTo(-.35,-.10,-.13,-.06,.08,.04);p.closePath();
  const box=[-1.16,-.12,1.30,.84],fade=near?.88:.82;
  volume(c,p,box,t,near?91:137,fade,low);
  // Confluent tongues stream from each wing's lobe edges. They erode the
  // leading silhouette into wisps, while the three trailing cuts stay legible.
  const edge=[[.015,.08],[-.08,.24],[-.19,.40],[-.30,.55],[-.35,.66],[-.50,.62],[-.61,.58],[-.78,.51],[-1.02,.42],[-.87,.34],[-1.07,.2],[-.98,.065]];
  for(let i=0;i<edge.length;i++){
   const [x,y]=edge[i],q=rnd(23+i*43+(near?17:0));
   flowFlame(c,x,y,.105+.095*q,.25+.18*q,-1.03-.39*q,t+i*.09,i*7+(near?99:71),fade*(.69+.28*q));
  }
  // Bright, broken folds in the hot gas; these bend, refract and break up,
  // unlike the bones of a solid wing membrane.
  const folds=[[-.35,.66],[-.98,.42],[-1.07,.20],[-1.01,.01]];
  for(let j=0;j<folds.length;j++){
   const [ex,ey]=folds[j],q=rnd(j*19+69);
   for(let i=0;i<4;i++){
    const f=(i+1)/5,a=Math.sin(f*Math.PI)*.65;
    const px=mix(-.04,ex,f),py=mix(.095,ey,f)+.045*Math.sin(f*6-t*13+j);
    flowFlame(c,px,py,.12+.06*q,.25+.105*q,-1.11+.12*j,t+.035*i+j*.13,j*41+i*7+11,fade*a);
   }
  }
  c.restore();
 }
 function tail(c,t,low){
  const n=low?12:23,tip=s=>[-.99-s*1.30,-.11+.17*Math.sin(s*Math.PI*1.78-t*3.7)*s+.11*Math.sin(s*Math.PI*.94)-.16*s*s],
   pts=[];
  for(let j=0;j<n;j++){
   const s=j/(n-1),[x,y]=tip(s),q=rnd(j*47+9);
   pts.push({x,y,s,q});
  }
  for(let j=pts.length-1;j>=0;j--){
   const {x,y,s,q}=pts[j],r=.205*Math.pow(1-s,.66)+.025;
   glow(c,x,y,r*.96,r*.62,'#e94b215b',(.60-.36*s));
   flowFlame(c,x,y+r*.16,r*1.17,r*(2.43+.6*q),-1.42+.39*Math.sin(s*8-t*9),t+s*.27,j*17+9,.92-.45*s);
   if(j%2===0)flowFlame(c,x+r*.20,y-r*.15,r*.67,r*1.58,-1.25,t+.1+s*.27,j*11+91,.81-.40*s);
  }
 }
 function torso(c,t,low){
  const p=new Path2D();
  p.moveTo(-.35,-.26);p.bezierCurveTo(-.43,-.39,-.68,-.43,-.82,-.35);
  p.bezierCurveTo(-1.03,-.32,-1.11,-.16,-1.12,-.11);
  p.bezierCurveTo(-.96,.02,-.85,.04,-.71,.07);
  p.bezierCurveTo(-.58,.12,-.40,.02,-.35,-.12);
  p.bezierCurveTo(-.28,-.17,-.31,-.19,-.35,-.26);p.closePath();
  volume(c,p,[-1.13,-.48,.95,.60],t,35,.97,low);
  // Thick rolling shoulder and belly, and backwards flares where feet and
  // tail would be. There are no drawn limbs or anatomical surface details.
  for(let i=0;i<(low?8:13);i++){
   const q=rnd(i*37+51),v=rnd(i*11+19),x=-.47-.57*q,y=-.13+.19*(v-.33);
   glow(c,x,y,.15,.095,'#ff6f27a0',.39);
   flowFlame(c,x,y,.19+.12*v,.32+.24*v,-.68-.64*q,t+i*.053,i*29+55,.60+.30*q);
   if(i%3===0)flowFlame(c,x-.055,y+.095,.13,.23,-1.44,t+i*.19,i*41+4,.79);
  }
 }
 function neck(c,t,low){
  const p=new Path2D();p.moveTo(-.37,-.48);p.bezierCurveTo(-.20,-.39,-.23,-.24,-.35,-.16);
  p.bezierCurveTo(-.46,-.08,-.57,-.06,-.65,-.14);p.bezierCurveTo(-.56,-.20,-.51,-.32,-.52,-.43);
  p.quadraticCurveTo(-.49,-.53,-.37,-.48);p.closePath();
  volume(c,p,[-.67,-.52,.48,.50],t,266,1,low);
  for(let j=0;j<6;j++){
   const f=j/5;
   flowFlame(c,-.52+.14*f,-.19-.28*f,.16+.025*f,.28+.07*f,-.82-.22*f,t+j*.06,266+j*17,.86);
  }
 }
 function head(c,t,low){
  // A horned, opening muzzle is suggested by the flame boundary only.
  // The leading tip stays at x=0 for exact impact-front alignment.
  c.save();
  const bob=.018*Math.sin(t*10.1),jaw=.023*Math.sin(t*15.6);
  c.translate(0,bob-.08);c.scale(1.08,1.08);
  const p=new Path2D();
  p.moveTo(0,-.26);
  p.bezierCurveTo(-.025,-.30,-.06,-.29,-.12,-.30);
  p.bezierCurveTo(-.145,-.345,-.19,-.38,-.30,-.39);
  p.bezierCurveTo(-.33,-.46,-.35,-.56,-.42,-.66);
  p.bezierCurveTo(-.37,-.51,-.40,-.46,-.42,-.43);
  p.bezierCurveTo(-.48,-.53,-.55,-.575,-.60,-.60);
  p.bezierCurveTo(-.55,-.51,-.50,-.425,-.52,-.37);
  p.bezierCurveTo(-.60,-.31,-.60,-.22,-.54,-.15);
  p.bezierCurveTo(-.46,-.065,-.36,-.035,-.26,-.09);
  p.bezierCurveTo(-.18,-.042+jaw,-.065,-.105+jaw,-.023,-.142+jaw);
  p.bezierCurveTo(-.12,-.129+jaw,-.18,-.160+jaw,-.22,-.20);
  p.bezierCurveTo(-.14,-.185,-.066,-.183,-.009,-.207);
  p.quadraticCurveTo(.009,-.22,0,-.26);p.closePath();
  volume(c,p,[-.64,-.68,.65,.65],t,3,.96,low);
  // Two upward-pitched, split jets create rough horns and streaming mane.
  flowFlame(c,-.40,-.34,.105,.34,-.12,t,9,.87);
  flowFlame(c,-.47,-.34,.10,.32,-.46,t+.06,57,.86);
  for(let i=0;i<(low?5:8);i++){
   const q=rnd(i*35+11),v=rnd(i*71+4),x=-.235-.31*q,y=-.26-.12*v;
   flowFlame(c,x,y,.10+.065*v,.17+.19*v,-.66-.74*q,t+i*.07,i*39+103,.60+.27*v);
  }
  // A bright curling muzzle and a lower ember jaw read as a roar. There
  // are deliberately no painted teeth, eyes, scales or solid animal skin.
  flowFlame(c,-.08,-.233,.14,.14,-1.37,t+.12,32,.96);
  flowFlame(c,-.077,-.13+jaw,.105,.15,-1.30,t+.21,64,.90);
  glow(c,-.115,-.26,.075,.048,'#fff4ac95',.8);
  glow(c,-.25,-.31,.09,.072,'#ffba5a95',.46);
  c.restore();
 }
 function dragon(c,f,y,b,t,dir,p,arrive,low,sx){
  const growth=.52+.48*clamp(p*6.0),length=Math.max(.35,Math.min(1,Math.abs(f-sx)/(.82*b)+.30));
  // Feet-level space: actual front from y-b/2 to y+b/2, exactly the
  // incoming world width. Upper-wing flame can rise above this ground band.
  // Distinct low flame filaments extend to both limit rows, not a flat wall.
  const n=low?5:7;
  for(let i=0;i<n;i++){
   const g=i/(n-1)*2-1,v=rnd(i*9+62),gy=y+g*b*.5;
   const lip=1-Math.abs(g)*.29,phase=.58+.23*Math.sin(t*17+i*1.1);
   c.save();
   c.translate(f-dir*b*(.017+.060*(1-Math.abs(g))),gy);c.scale(dir,1);
   glow(c,-b*.034,0,b*.105,b*.042,'#ff8a386f',arrive*lip*.51);
   plume(c,-b*.050,0,b*(.11+.075*v),b*(.058+.060*v),-1.17,t+i*.077,i*29+19,arrive*phase*lip*.61,false);
   c.restore();
  }
  c.save();c.translate(f,y);c.scale(dir*b*length,b*growth);c.globalAlpha*=arrive;
  // Near ground shadow is deliberately not a dragon-shaped solid animal.
  glow(c,-.68,-.13,.83,.48,'#ec4a1b37',.63);
  tail(c,t,low);
  wing(c,t,false,low);
  wing(c,t,true,low);
  torso(c,t,low);
  neck(c,t,low);
  head(c,t,low);
  // Individual anisotropic fire wisps flow off the wings and tail.
  for(let i=0;i<(low?8:16);i++){
   const q=rnd(i*19+8),v=(t*(.57+q*.52)+rnd(i*38+18))%1;
   const px=-.58-v*1.72,py=-.24+(rnd(i*31+41)-.50)*.76-.26*v;
   const a=(1-v)*(.24+.55*q);
   flowFlame(c,px,py,.075+.10*q,.18+.24*q,-1.16,t+i*.045,i*19+777,a);
  }
  c.restore();
  sparks(c,f-dir*b*.50,y+b*.02,-dir*b*1.38,b*.78,t,b,low?20:45,147,arrive);
 }
 function render(c,kind,t,o){
  const {src,dst=src,span,seconds=1,low=false,still=false,anchor=null,dir:direction}=o;
  const [sx,sy]=src,[dx,dy]=dst,dir=direction||Math.sign(dx-sx)||1,b=span;
  if(!Number.isFinite(b)||b<3)return;
  const tick=still?Math.floor(t*7)/7:t;
  if(kind==='charge'){
   const p=clamp(t/seconds),a=Math.sin(p*Math.PI*.86)*.9;
   const [ax,ay]=anchor||[sx+dir*b*.24,sy-b*.52];
   glow(c,ax,ay,b*.23,b*.21,'#ff8d358f',a);glow(c,ax,ay,b*.068,b*.073,'#fff0ad',a);
   c.save();c.globalAlpha=a;c.strokeStyle='#ffae5c';c.lineWidth=Math.max(1,b*.014);
   c.beginPath();c.ellipse(sx+b*.18*dir,sy,b*.36,b*.13,0,dir>0?-1.15:1.98,dir>0?1.15:4.31);c.stroke();c.restore();
   sparks(c,ax,ay,-dir*b*.25,b*.36,tick,b,low?10:23,13,a);
   for(let i=0;i<10;i++){
    const z=(i/9-.5)*2, x=sx+dir*b*(.50-z*z*.22), yy=sy+z*b*.17;
    tongue(c,x,yy,b*.09,b*(.08+.075*rnd(i)),dir*b*.06,dir*b*.025,1,a);
   }
   sparks(c,sx+dir*b*.32,sy+b*.01,-dir*b*.2,b*.22,tick+.2,b,low?7:16,29,a);
   return;
  }
  if(kind==='impact'){
   const p=clamp(t/seconds),alpha=Math.pow(1-p,.92),h=b*(.73+.36*p);
   glow(c,sx,sy-b*.27,b*.5,b*.56,'#ff8a1b8d',alpha);
   // Actual wave contact: a low flare washes through, then the existing
   // layered plumes and falling embers take over. No second wave.
   const heel=b*(.11+p*.58),early=(1-p)**2.6;
   c.save();c.translate(sx,sy);c.scale(dir,1);
   const reflected=c.createLinearGradient(-heel,0,heel,0);
   reflected.addColorStop(0,'#94180900');reflected.addColorStop(.50,'#ec682e9e');reflected.addColorStop(.73,'#ffe3a8e9');reflected.addColorStop(1,'#ffbb4600');
   c.globalAlpha=early;c.fillStyle=reflected;
   c.beginPath();c.moveTo(-heel,0);c.quadraticCurveTo(-heel*.22,-b*.14,heel,-b*.053);
   c.quadraticCurveTo(heel*.22,b*.10,-heel,0);c.fill();c.restore();
   for(let i=0;i<(low?4:9);i++){
    const z=rnd(i*31+9),q=rnd(i*23+7),xx=sx+dir*b*(.07+z*.61)*p,yy=sy-b*(.04+q*.41)*Math.sin(p*Math.PI*.94);
    c.save();c.globalAlpha=(1-p)**1.4*(.42+.52*z);c.lineCap='round';c.strokeStyle=i%4?'#eaa555':'#ffdb92';
    c.lineWidth=Math.max(.6,b*.014*q);c.beginPath();c.moveTo(xx-dir*b*(.047+.07*z)*(1-p),yy+b*.022);c.lineTo(xx,yy);c.stroke();c.restore();
   }
   for(let i=0;i<7;i++)plume(c,sx+(i-3)*b*.095,sy-b*.06,b*(.22+.13*rnd(i)),h*(.64+rnd(i+7)*.57),-dir*.29+(i-3)*.12,tick+.2,i*19,alpha,dir<0);
   sparks(c,sx,sy-b*.3,-dir*b*.8,b*.92,tick+.3,b,low?8:18,49,alpha);
   return;
  }
  const p=clamp(t/seconds),fade=1-clamp((t-seconds)/.76),f=mix(sx,dx,p),y=mix(sy,dy,p),size=b*(.82+.18*clamp(p*5)),arrive=clamp(p*12+.32);
  stain(c,sx,f,y,b,tick,fade,low);
  const trail=Math.min(b*.66,Math.abs(f-sx));
  if(trail>4&&fade>.06){for(let i=0;i<(low?4:7);i++){
   const k=rnd(i+9),v=rnd(i+3),xx=f-dir*trail*(.42+.58*k), yy=y+(v-.5)*b*.76-b*.08;
   glow(c,xx,yy-b*.08,b*(.15+.12*k),b*(.16+.22*v),'#a892774a',fade*.52);
  }}
  if(t>seconds){sparks(c,f,y,-dir*b*.42,b*.48,tick,b,low?8:21,81,fade*.73);return;}
  // f,y is the projected world-space center of the damaging body, not its muzzle.
  // Low fire licks trace its projected circular perimeter; decorative flying wings remain above it.
  const rx=(o.alongSpan||b)/2,ry=b/2;
  for(let j=0;j<(low?12:24);j++){
   const ang=tau*j/(low?12:24)+.026*Math.sin(tick*3+j),cos=Math.cos(ang),sin=Math.sin(ang);
   const px=f+rx*cos,py=y+ry*sin;
   glow(c,px,py,Math.max(1,rx*.075),Math.max(1,ry*.08),'#f18a3969',arrive*(.40+.18*cos*dir));
   tongue(c,px,py,b*.028,b*(.032+.026*rnd(j+17)),-dir*b*.022,0,1,arrive*.68);
  }
  // Preserve the original dragon art scale; its authored torso centroid is (-.73,-.15).
  const body=b*.55,growth=.52+.48*clamp(p*6),length=Math.max(.35,Math.min(1,Math.abs(f-sx)/(.82*body)+.30));
  const offset=dir*.73*body*length;
  dragon(c,f+offset,y+.15*body*growth,body,tick,dir,p,arrive,low,sx+offset);
  // A short trailing layer of individually moving embers follows the dragon,
  // never a full-width rectangular overlay that obscures its silhouette.
  sparks(c,f-dir*b*.16,y,-dir*b*.68,b*.55,tick,b,low?12:29,29,arrive);
 }
 function fit(node,container,low){
  // One bounded render surface per active effect, never device-pixel-ratio sized.
  const w=container.clientWidth,h=container.clientHeight;
  const k=Math.min(low?.82:1.25,(low?660:1100)/Math.max(1,w),(low?500:830)/Math.max(1,h));
  const nx=Math.max(1,Math.round(w*k)),ny=Math.max(1,Math.round(h*k));
  if(node.width!==nx||node.height!==ny){node.width=nx;node.height=ny;}
  return [nx,ny];
 }
 function draw(node,container,kind,opts,t){
  const [w,h]=fit(node,container,opts.low);const ctx=node.getContext('2d');if(!ctx)return;
  if(opts.clear!==false)ctx.clearRect(0,0,w,h);
  const pt=p=>[p[0]*w/100,p[1]*h/100];
  render(ctx,kind,t,{...opts,src:pt(opts.src),dst:pt(opts.dst||opts.src),span:opts.width*h/100,alongSpan:opts.alongWidth*w/100,anchor:opts.anchor?pt(opts.anchor):null});
 }
 function projectWave(board,host,opts){
  const b=board.getBoundingClientRect(),h=host.getBoundingClientRect();
  const x=p=>(b.left-h.left+p[0]*b.width/100)/Math.max(1,h.width)*100;
  const y=p=>(b.top-h.top+p[1]*b.height/100)/Math.max(1,h.height)*100;
  const src=[x(opts.src),y(opts.src)],dst=[x(opts.dst),y(opts.dst)],width=opts.width*b.height/Math.max(1,h.height),alongWidth=opts.alongWidth*b.width/Math.max(1,h.width);
  return outsideWave({...opts,src,dst,width,alongWidth},h.width,h.height);
 }
 function attach(board,kind,at,opts){
  const wave=kind==='wave', host=wave?(board.closest('.world')||board):board;
  const node=document.createElement('canvas');node.className='ember-combat-canvas ember-combat-'+kind;node.dataset.emberFx=kind;node.setAttribute('aria-hidden','true');host.append(node);
  let elapsed=0,drawn=-1,settings=wave?projectWave(board,host,opts):opts;
  let layout=host.clientWidth+':'+host.clientHeight;
  const a={set currentTime(ms){elapsed=Math.max(0,ms/1000);},cancel(){}};
  const follow=()=>{
   const frame=Math.round(elapsed*(opts.still?8:opts.low?30:60)),next=host.clientWidth+':'+host.clientHeight;
   if(frame===drawn&&next===layout)return;
   if(wave&&layout!==next)settings=projectWave(board,host,opts);
   drawn=frame;layout=next;
   draw(node,host,kind,settings,elapsed);
   node.dataset.emberFrame=String(frame);
   if(wave){
    node.dataset.bodyCenter=node.dataset.front=String(mix(settings.src[0],settings.dst[0],clamp(elapsed/settings.seconds)));
    node.dataset.exitTime=String(settings.seconds);
   }
  };
  follow();
  return {node,a,t:at,get end(){return at+settings.seconds+(wave?.50:0);},follow};
 }
 return Object.freeze({render,draw,attach,outsideWave,backwardTilt});

})();
if(typeof module!=='undefined')module.exports=PaperEmberWave;
