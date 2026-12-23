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
  const right=dir>0?100:0, tail=Math.max(7,width*sceneHeight/Math.max(1,sceneWidth)*2.2);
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
 const dragonArt=typeof Image==='undefined'?null:new Image();
 if(dragonArt){dragonArt.decoding='async';dragonArt.src='assets/vfx/ember-dragon-head.webp?v=fire-dragon1';}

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
 // The dragon is not a transformed whole-picture sprite. Only the finely
 // painted head is raster art. A clock-driven curved, tapering spine grows
 // behind it with independent fire filaments, curling cels and hot embers.
 function spine(c,nodes,scale,shift,paint,alpha){
  c.save();c.globalAlpha*=alpha;c.beginPath();
  const edge=(n,side)=>[n.x+n.nx*n.r*(side*scale+shift),n.y+n.ny*n.r*(side*scale+shift)];
  nodes.forEach((n,i)=>{const p=edge(n,1);i?c.lineTo(...p):c.moveTo(...p);});
  for(let j=nodes.length-1;j>=0;j--)c.lineTo(...edge(nodes[j],-1));
  c.closePath();c.fillStyle=paint;c.fill();c.restore();
 }
 function dragonFallback(c,hw,hh,t,a){
  // In renderers with slow asset loading, keep a recognizable roaring
  // head silhouette rather than holding an empty moving body.
  c.save();c.globalAlpha*=a;const g=c.createLinearGradient(-hw*.75,-hh*.45,0,hh*.32);
  g.addColorStop(0,'#a93213');g.addColorStop(.45,'#ff9a31');g.addColorStop(.72,'#fff1a4');g.addColorStop(1,'#b23216');
  c.beginPath();c.moveTo(0,-hh*.025);c.lineTo(-hw*.085,hh*.08);c.lineTo(-hw*.16,hh*.03);
  c.quadraticCurveTo(-hw*.23,hh*.12,-hw*.12,hh*.26);c.lineTo(-hw*.29,hh*.29);
  c.quadraticCurveTo(-hw*.44,hh*.14,-hw*.45,hh*.02);c.lineTo(-hw*.74,hh*.38);
  c.lineTo(-hw*.62,-hh*.20);c.quadraticCurveTo(-hw*.57,-hh*.45,-hw*.82,-hh*.5);
  c.lineTo(-hw*.52,-hh*.30);c.lineTo(-hw*.28,-hh*.15);c.quadraticCurveTo(-hw*.17,-hh*.12,0,-hh*.025);
  c.closePath();c.fillStyle=g;c.fill();
  c.beginPath();c.moveTo(-hw*.04,hh*.075);c.lineTo(-hw*.19,hh*.09);c.lineTo(-hw*.28,hh*.16);c.lineTo(-hw*.15,hh*.23);c.closePath();c.fillStyle='#50200f';c.fill();
  for(let i=0;i<5;i++){const x=-hw*(.07+i*.028);c.fillStyle='#fff1c2';c.beginPath();c.moveTo(x,hh*.075);c.lineTo(x-hw*.013,hh*.13);c.lineTo(x-hw*.024,hh*.075);c.fill();}
  glow(c,-hw*.30,-hh*.075,hw*.028,hh*.03,'#ffffb6',1);c.restore();
 }
 // Cached, shaded molten scale material. Every strip travels on its own
 // spline segment, with lighting across the curved surface and an
 // independent time-varying ember network. This avoids a flat orange ribbon.
 const bodyCells=new Map();
 function bodyCel(variant,frame){
  const key=variant*8+frame;if(bodyCells.has(key))return bodyCells.get(key);
  const cv=document.createElement('canvas'),w=104,h=64;cv.width=w;cv.height=h;
  const c=cv.getContext('2d'),im=c.createImageData(w,h),phase=frame/8*tau,seed=variant*27.47;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=(i+.5)/w,v=(j+.5)/h*2-1,cylinder=Math.sqrt(Math.max(0,1-v*v));
   const grain=shade(u*20+seed,v*12+31),large=shade(u*5+seed+Math.sin(phase)*.7,v*4+22);
   const bands=(v+1)*5.1,row=Math.floor(bands),rowFrac=bands-row;
   const along=u*6.2+(row%2)*.51+.15*Math.sin(row*.8+seed),cell=along-Math.floor(along);
   const curved=Math.abs(rowFrac-(.18+.32*(1-(cell*2-1)**2)));
   const seam=1-smooth(.028,.107,curved),side=1-smooth(.035,.11,Math.min(cell,1-cell));
   const lava=smooth(.53,.84,large+.16*Math.sin(u*18+v*10+phase));
   const normal=.63*cylinder-.27*v;
   const hot=clamp(.25+.37*normal+.29*large+.18*grain+.22*lava+.19*seam+.045*side);
   const p=(j*w+i)*4,blend=clamp((hot-.09)*1.1)*7,lo=Math.floor(blend),hi=Math.min(7,lo+1);
   let alpha=smooth(0,.14,u)*(1-smooth(.86,1,u))*smooth(0,.15,1-Math.abs(v));
   for(let q=0;q<3;q++)im.data[p+q]=mix(palette[lo][q],palette[hi][q],blend-lo);
   im.data[p+3]=alpha*255;
  }
  c.putImageData(im,0,0);bodyCells.set(key,cv);return cv;
 }
 function dragon(c,f,y,b,t,dir,p,arrive,low,sx){
  const grow=.58+.42*clamp(p*6),headW=b*.78*grow,headH=headW*.667,
    bob=Math.sin(t*11)*b*.035,headY=y-b*.12+bob,
    jointX=f-dir*headW*.64,jointY=headY+b*.035;
  const distance=Math.abs(f-sx),length=Math.max(b*.16,Math.min(b*1.38,distance+b*.10-headW*.48));
  const n=low?29:49,nodes=[];
  const curvePoint=s=>{
   const bend=Math.sin(s*2.55*Math.PI-t*8.8),swell=Math.sin(Math.PI*s*.85);
   return {x:jointX-dir*length*s,y:jointY+b*(.29*bend*swell+.08*Math.sin(s*5*Math.PI+t*5)*swell)};
  };
  for(let j=0;j<n;j++){
   const s=j/(n-1),pt=curvePoint(s),before=curvePoint(Math.max(0,s-.004)),after=curvePoint(Math.min(1,s+.004)),
    dx=after.x-before.x,dy=after.y-before.y,d=Math.hypot(dx,dy)||1,
    r=b*.105*grow*Math.pow(1-s,.58)*(1+.075*Math.sin(15*s-t*13)+.09*Math.sin(35*s+t*4))+.001;
   nodes.push({...pt,nx:-dy/d,ny:dx/d,r,s});
  }
  // Broad, faint pressure-fire at the true planar hit front keeps the
  // original 4-unit swept band visually honest. It no longer forms a wall.
  for(let i=0;i<(low?5:8);i++){
   const s=i/((low?5:8)-1)*2-1,v=rnd(i+62),gy=y+s*b*.5,h=b*(.033+.054*v),
    g=.55+.2*Math.sin(t*15+i*1.3);
   glow(c,f-dir*b*.022,gy,b*.074,b*.052,'#fc8b3f70',arrive*g*.56);
   if(i%2===0)plume(c,f-dir*b*.046,gy,b*.10,h,-dir*.68,t+.027*i,i*19+3,arrive*(.24+.25*v),dir<0);
  }
  // Ash and hot feathered flares loosely follow the continuously curved body.
  for(let j=nodes.length-1;j>=0;j-=low?3:2){
   const a=nodes[j],v=rnd(j+33),fade=Math.pow(1-a.s,.46);
   glow(c,a.x,a.y,a.r*2.5+b*.024,a.r*1.72+b*.018,'#fc6d264d',arrive*fade*.72);
   if(j%3===0)glow(c,a.x-dir*b*.055,a.y-b*.08,b*.13,b*.15,'#7b40272a',arrive*fade);
  }
  const minY=Math.min(...nodes.map(q=>q.y-q.r)),maxY=Math.max(...nodes.map(q=>q.y+q.r));
  const bodyPaint=c.createLinearGradient(0,minY,0,maxY);
  bodyPaint.addColorStop(0,'#ffcd68ef');bodyPaint.addColorStop(.25,'#f47924fc');
  bodyPaint.addColorStop(.58,'#a92b13f7');bodyPaint.addColorStop(.81,'#e34b19cf');bodyPaint.addColorStop(1,'#ffb03770');
  spine(c,nodes,1.16,0,'#b6411970',arrive*.52);
  spine(c,nodes,.94,0,bodyPaint,arrive*.57);
  const core=c.createLinearGradient(0,minY,0,maxY);
  core.addColorStop(0,'#fff0ad');core.addColorStop(.42,'#ffbf42b8');core.addColorStop(.72,'#f77c23ee');core.addColorStop(1,'#ffdd6470');
  spine(c,nodes,.37,dir*.26,core,arrive*.19);
  for(let j=nodes.length-2;j>=0;j--){
   const a=nodes[j],prev=nodes[Math.max(0,j-1)],next=nodes[Math.min(n-1,j+1)],dx=next.x-prev.x,dy=next.y-prev.y,
    step=Math.hypot(dx,dy),ww=Math.max(step*1.66,a.r*1.25),hh=Math.max(.5,2*a.r*1.06),v=rnd(j+31);
   if(hh<1)continue;
   c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx)+(dir===1?Math.PI:0));
   c.globalAlpha=arrive*(.73+.23*v);
   const frame=Math.floor(t*20+j*.60)%8,variant=Math.floor(rnd(j+17)*4);
   c.drawImage(bodyCel(variant,frame),-ww*.54,-hh*.5,ww,hh);c.restore();
  }
  // Separate fire material cels and flowing scale-like arcs, not static warping.
  for(let j=nodes.length-1;j>=1;j-=low?3:2){
   const a=nodes[j],v=rnd(j+17),fade=Math.pow(1-a.s,.53),lift=b*(.09+.17*v)*(.60+.40*fade),
    w=Math.max(b*.045,a.r*(1.6+.95*v)),tilt=-dir*(.63+.29*v+.17*Math.sin(13*t+j));
   plume(c,a.x,a.y+a.r*.35,w*1.2,Math.max(a.r*2.5,lift),tilt,t+.07*j,j*41+7,arrive*fade*.79,dir<0);
   if(j%3!==0)plume(c,a.x-dir*w*.24,a.y+a.r*.63,w*.93,Math.max(a.r*1.7,lift*.62),tilt-dir*.16,t+.19+j*.04,j*23+51,arrive*fade*.85,dir<0);
   if(a.s<.92&&j%3===0){
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(a.ny,a.nx)-Math.PI/2);
    c.globalAlpha=arrive*fade*.25;c.strokeStyle=j%4===0?'#fff0ad':'#f9a64a';c.lineWidth=Math.max(.6,a.r*.072);
    c.beginPath();c.moveTo(-a.r*.30,-a.r*.62);c.quadraticCurveTo(a.r*.09,-a.r*.15,-a.r*.22,a.r*.53);c.stroke();c.restore();
   }
  }
  // Long hot whiskers and sparks flow independently at the neck and tail.
  sparks(c,jointX,jointY,-dir*length*.91,b*.40,t,b,low?20:48,147,arrive);
  for(let i=0;i<(low?6:11);i++){
   const s=(i*.203+t*.43)%1,a=nodes[Math.min(n-1,Math.round(s*(n-1)))],v=rnd(i+74);
   glow(c,a.x-dir*b*.044,a.y-a.r*.6,b*.016,b*.022,'#fff6bb',arrive*.64*(1-s)*v);
  }
  // The rightmost muzzle remains exactly on the logical leading front.
  c.save();c.translate(f,headY);c.scale(dir,1);c.rotate(-.036+.046*Math.sin(t*9.1));
  const breathe=1+.025*Math.sin(t*16);
  if(dragonArt?.complete&&dragonArt.naturalWidth){
   c.globalAlpha=arrive;c.drawImage(dragonArt,-headW*.982,-headH*.48*breathe,headW,headH*breathe);
  }else dragonFallback(c,headW,headH,t,arrive);
  c.restore();
  glow(c,f-dir*headW*.24,headY-headH*.075,b*.14,b*.08,'#ffd57336',arrive*.75);
  if(!low){
   for(let i=0;i<5;i++){
    const q=rnd(i+139),a=.43+.38*Math.sin(t*21+i*2);
    plume(c,f-dir*headW*(.54+q*.33),headY+headH*(.20-q*.25),headW*.15,headH*(.48+.2*q),-dir*.79,t+.11*i,211+i*13,arrive*a,dir<0);
   }
  }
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
  dragon(c,f,y,b,tick,dir,p,arrive,low,sx);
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
  render(ctx,kind,t,{...opts,src:pt(opts.src),dst:pt(opts.dst||opts.src),span:opts.width*h/100,anchor:opts.anchor?pt(opts.anchor):null});
 }
 function projectWave(board,host,opts){
  const b=board.getBoundingClientRect(),h=host.getBoundingClientRect();
  const x=p=>(b.left-h.left+p[0]*b.width/100)/Math.max(1,h.width)*100;
  const y=p=>(b.top-h.top+p[1]*b.height/100)/Math.max(1,h.height)*100;
  const src=[x(opts.src),y(opts.src)],dst=[x(opts.dst),y(opts.dst)],width=opts.width*b.height/Math.max(1,h.height);
  return outsideWave({...opts,src,dst,width},h.width,h.height);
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
    node.dataset.front=String(mix(settings.src[0],settings.dst[0],clamp(elapsed/settings.seconds)));
    node.dataset.exitTime=String(settings.seconds);
   }
  };
  follow();
  return {node,a,t:at,get end(){return at+settings.seconds+(wave?.50:0);},follow};
 }
 return Object.freeze({render,draw,attach,outsideWave,backwardTilt});

})();
if(typeof module!=='undefined')module.exports=PaperEmberWave;
