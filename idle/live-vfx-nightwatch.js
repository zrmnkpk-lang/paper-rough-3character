/* Nightwatch material V8: shaded stone, wind pressure and lantern fire.
 * Every particle has an independent ballistic trajectory or pressure age.
 * All ground locations use the exact radius passed by the battle renderer. */
(() => {
'use strict';
const PI=Math.PI,T=PI*2,clamp=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=x=>1-(1-clamp(x))**3,
 rnd=(i,k=0)=>{const x=Math.sin(i*127.1+k*19.17)*43758.5453123;return x-Math.floor(x)},
 rgba=(r,g,b,a)=>'rgba('+[r,g,b,clamp(a)].join(',')+')';
const palette={gold:[255,178,73],cream:[255,239,191],copper:[192,103,48],smoke:[76,59,48],dust:[157,127,94],cool:[100,105,123]};
const col=(p,a)=>rgba(...p,a);
const hash=(x,y,k)=>rnd(x*13.73+y*83.17,k);
function fbm(x,y,k){
 let sum=0,amp=.54;
 for(let l=0;l<4;l++){const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,s=u*u*(3-2*u),t=v*v*(3-2*v);
 sum+=amp*lerp(lerp(hash(ix,iy,k+l),hash(ix+1,iy,k+l),s),lerp(hash(ix,iy+1,k+l),hash(ix+1,iy+1,k+l),s),t);
 x*=2.05;y*=2.05;amp*=.47;}return sum;
}
const materials=new Map();
function tex(type,index){
 const key=type+':'+index;if(materials.has(key))return materials.get(key);
 const side=96,cv=document.createElement('canvas');cv.width=cv.height=side;const c=cv.getContext('2d'),im=c.createImageData(side,side);
 const base=type==='smoke'?palette.smoke:type==='dust'?palette.dust:type==='pressure'?palette.cream:palette.copper;
 const edges=Array.from({length:8},(_,i)=>.69+rnd(i+5,index)*.25);
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const x=(i+.5-side/2)/(side/2),y=(j+.5-side/2)/(side/2),d=Math.hypot(x,y),ang=(Math.atan2(y,x)+T)%T;
  const n=fbm(x*3.7+17,y*3.7+37,index+8),fine=hash(i,j,index),p=(j*side+i)*4;
  let a=0,r=0,g=0,b=0;
  if(type==='rock'||type==='slab'){
   const sector=ang/T*8,q=Math.floor(sector),f=sector-q,
    // straight-sided solid fragment silhouette with chips on its edge
    edge=lerp(edges[q],edges[(q+1)%8],f)*(.94+.06*n)-.045*(1-Math.abs(2*f-1));
   a=clamp((edge-d)*46);
   const face=(Math.sin(ang*2+index*.9)>-.08?1:0),shade=.64+(.25*face)+Math.max(0,-y*.32-x*.17)+n*.32;
   const grain=(fine-.5)*27+(n-.5)*46;
   const seam=Math.abs(Math.sin(ang*3+.3+n))<.055&&d>.22?-.17:0;
   r=(121+grain)*(shade+seam);g=(104+grain)*(shade+seam);b=(88+grain)*(shade+seam);
   if(edge-d<.049&&(-x-y)>.12){r+=48;g+=30;b+=14}
  }else if(type==='flame'){
   const rise=1-(y+1)*.5,center=.14*Math.sin(rise*10+index)+.11*(n-.5);
   const width=(.83*(1-rise)**.78+.07)*(1-.20*Math.sin(rise*14+index));
   const rim=1-Math.abs(x-center)/Math.max(.03,width);
   a=clamp(rim*2.6)*clamp((1-d)*5)*clamp((n+.24)*1.5)*(1-rise*.35);
   const hot=clamp(rim*.93+(1-rise)*.44+n*.28);
   r=255;g=lerp(94,244,hot);b=lerp(22,176,hot*hot);
  }else{
   const boundary=.87+(n-.49)*.35,edge=clamp((boundary-d)*2.6);
   a=Math.pow(edge,1.55)*clamp(.18+n*.99)*(.76+fine*.24);
   const light=.60+n*.67+Math.max(0,-y*.38),v=(fine-.5)*11;
   r=base[0]*light+v;g=base[1]*light+v;b=base[2]*light+v;
   if(type==='pressure'){a*=.95;r=248+n*7;g=226+n*22;b=188+n*53;}
  }
  im.data[p]=r;im.data[p+1]=g;im.data[p+2]=b;im.data[p+3]=Math.round(clamp(a)*255);
 }
 c.putImageData(im,0,0);materials.set(key,cv);return cv;
}
function stamp(c,type,i,x,y,w,h,a,rot=0){
 if(a<.006||w<.2||h<.2)return;
 c.save();c.globalAlpha*=clamp(a);c.translate(x,y);c.rotate(rot);
 c.drawImage(tex(type,i%6),-w/2,-h/2,w,h);c.restore();
}
function glow(c,x,y,w,h,p,a){
 if(a<=.005||w<.1||h<.1)return;
 c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col(p,a));g.addColorStop(.32,col(p,a*.49));g.addColorStop(1,col(p,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function spark(c,x,y,dx,dy,w,a){
 if(a<.01)return;
 const d=Math.hypot(dx,dy)||1,ox=-dy*w/d,oy=dx*w/d,g=c.createLinearGradient(x,y,x-dx,y-dy);
 g.addColorStop(0,col(palette.cream,a));g.addColorStop(.23,col(palette.gold,a*.94));g.addColorStop(1,col(palette.copper,0));
 c.fillStyle=g;c.beginPath();c.moveTo(x+ox,y+oy);c.lineTo(x+dx*.08,y+dy*.08);c.lineTo(x-ox,y-oy);c.lineTo(x-dx,y-dy);c.closePath();c.fill();
}
// Wide irregular refractive air sheets; NOT thin vector lines. Opening uses
// a radial bellow, challenge uses the target-facing mouth/face position.
function pressure(c,x,y,h,t,k,f,opening){
 const side=f.dir||1,headY=y-h*.77,mouthX=x+(opening?0:side*h*.12),burst=clamp((t-.055)/.18),fade=1-clamp((t-.28)/.72);
 const target=f.to&&Math.hypot(f.to[0]-x,f.to[1]-y)>h*.2?f.to:null;
 const dx=target?(target[0]-x):side*h*1.8,dy=target?(target[1]-y)*.45:0,theta=opening?0:Math.atan2(dy,dx);
 glow(c,mouthX,headY,h*.35,h*.32,palette.gold,burst*fade*.76);
 glow(c,mouthX,headY,h*.22,h*.19,palette.cream,Math.sin(clamp(t/.30)*PI)*.87);
 // Three advancing compression sheets that shear apart and dissolve. Each
 // band has a different age, radial thickness, smoky edge and lit core.
 for(let j=0;j<3;j++){
  const q=clamp((t-.025-j*.115)/.65);
  if(q<=0||q>=1)continue;
  const p=ease(q),a=Math.sin(q*PI)**.65*(1-q*.48),range=h*(opening?(.3+1.9*p):(.2+1.65*p));
  const tall=h*(.48+.92*p),wide=h*(.20+.24*p),cx=mouthX+Math.cos(theta)*range*.64,cy=headY+Math.sin(theta)*range*.64;
  c.save();c.translate(cx,cy);c.rotate(opening?0:theta);
  const grad=c.createLinearGradient(-wide,0,wide,0);
  grad.addColorStop(0,col(palette.dust,0));grad.addColorStop(.36,col(palette.dust,a*.18));grad.addColorStop(.68,col(palette.cream,a*.60));grad.addColorStop(.85,col(palette.gold,a*.16));grad.addColorStop(1,col(palette.gold,0));
  c.beginPath();
  for(let n=0;n<=24;n++){const z=n/24,ang=-1.15+2.3*z,noise=.89+.10*rnd(n+j*31,k);
   const px=Math.cos(ang)*wide*1.45*noise,py=Math.sin(ang)*tall*.6;
   n===0?c.moveTo(px,py):c.lineTo(px,py);}
  for(let n=24;n>=0;n--){const z=n/24,ang=-1.15+2.3*z;c.lineTo(Math.cos(ang)*wide*.44,Math.sin(ang)*tall*.51);}
  c.closePath();c.fillStyle=grad;c.fill();c.restore();
  for(let n=0;n<(f.low?8:13);n++){
   const s=(n/(f.low?7:12)-.5)*2,v=rnd(n+17*j,k),rx=opening?mouthX+Math.cos(n*T/13)*range:cx+Math.cos(theta)*wide*.74-Math.sin(theta)*s*tall*.46,
    ry=opening?headY+Math.sin(n*T/13)*range*.40:cy+Math.sin(theta)*wide*.74+Math.cos(theta)*s*tall*.46;
   stamp(c,'pressure',n+j,rx,ry,h*(.25+v*.37),h*(.14+v*.27),a*(.72+.27*v),theta+v*.6);
  }
 }
 // Breath condenses along the pressure flow, with free-moving embers and soot.
 for(let i=0;i<(f.low?18:33);i++){
  const v=rnd(i+8,k),p=rnd(i+40,k),q=clamp((t-.018-v*.09)/(.58+p*.31));
  if(q<=0||q>=1)continue;
  const ang=opening?p*T:theta+(p-.5)*1.40,travel=h*(.45+v*1.55)*ease(q),xx=mouthX+Math.cos(ang)*travel,yy=headY+Math.sin(ang)*travel*.65+(q*q)*h*.16;
  const alpha=Math.sin(q*PI)*(1-q*.40);
  if(i%3===0)stamp(c,i%2?'dust':'smoke',i,xx,yy,h*(.24+.44*q),h*(.17+.32*q),alpha*.40,ang);
  else spark(c,xx,yy,Math.cos(ang)*h*(.07+v*.13),Math.sin(ang)*h*(.07+v*.13),h*(.006+v*.009),alpha*.8);
 }
 // Secondary ground reaction makes the bellow feel forceful without falsely
 // drawing a damaging area. Small skill is still a single-target taunt.
 for(let i=0;i<10;i++){const a=i*T/10,p=ease(t),v=rnd(i+71,k);stamp(c,'dust',i,x+Math.cos(a)*h*p*.75,y+Math.sin(a)*h*p*.22-h*.014,h*(.19+v*.22+p*.21),h*.19,fade*p*.6,a);}
}
function marked(c,x,y,h,t,k,f){
 const fade=(1-t)**.63,b=ease(t*5);
 glow(c,x,y-h*.70,h*.45,h*.31,palette.gold,.46*fade*b);
 for(let n=0;n<12;n++){const a=n*T/12+0.6*t,v=rnd(n,k),r=h*(1-b*.56),xx=x+Math.cos(a)*r*.49,yy=y-h*.72+Math.sin(a)*r*.35;
 stamp(c,'pressure',n,xx,yy,h*(.14+v*.19),h*(.08+v*.13),fade*.65*b,a);}
 // A shrinking corona of warm sparks around the head: one application cue.
 for(let n=0;n<13;n++){const a=rnd(n+9,k)*T,v=rnd(n+27,k),r=h*(.21+.51*ease(t));spark(c,x+Math.cos(a)*r,y-h*.7+Math.sin(a)*r*.49,Math.cos(a)*h*.10,Math.sin(a)*h*.08,h*.009,fade*b*v);}
}
function quake(c,x,y,h,t,k,f,impact){
 const rx=impact?h*.62:f.rX,ry=impact?h*.25:f.rY;if(!(rx>0&&ry>0))return;
 const front=ease(t*3.5),decay=1-clamp((t-.14)/.86),flash=clamp(t*24)*(1-clamp(t/.27)),
  floorFade=clamp(t*16)*(1-clamp((t-.64)/.36));
 // The lantern ground point flares FIRST. The flash does not fill the field.
 glow(c,x,y,rx*.40*(.22+front*.78),ry*.52,palette.gold,flash*.89);
 glow(c,x,y-h*.12,h*.38,h*.42,palette.cream,flash*.95);
 if(!impact){stamp(c,'flame',3,x,y-h*.37,h*.59,h*.94,flash*.93,-.08);glow(c,x,y-h*.24,h*.42,h*.58,palette.gold,flash*.42);}
 // Dense mineral shadow at the floor, fading as stones fall back.
 glow(c,x,y,rx*front,ry*front,palette.smoke,floorFade*.38);
 // Uneven slabs rise from the board and split apart, revealing dark
 // recesses and mineral surfaces. There are no drawn spokes/line-network.
 if(!impact)for(let i=0;i<(f.low?15:24);i++){
  const angle=(i*.61803398875%1)*T,v=rnd(i+87,k),d=rnd(i+17,k),start=.015+.13*d,
   p=clamp((t-start)/(.55+.16*v));if(p<=0||p>=1)continue;
  const r=(.15+.71*v)*front,xx=x+Math.cos(angle)*rx*r,yy=y+Math.sin(angle)*ry*r,
    lift=h*(.05+.16*d)*Math.sin(p*PI),width=rx*(.09+.10*d),height=ry*(.055+.07*v);
  glow(c,xx,yy,width*.62,height*.67,palette.smoke,floorFade*.82);
  stamp(c,'slab',i,xx+Math.cos(angle)*width*.12*p,yy-lift,width,height*1.36,floorFade*(1-p*.43),angle*.08);
  if(i%4===0)stamp(c,'dust',i,xx,yy-lift*.24,width*1.18,height*1.42,floorFade*.32,0);
 }
 // Rolling raised shock front with material billows, irregular segment heights,
 // a hot lower edge and independent dark upper dust, all within ground radius.
 const count=impact?12:(f.low?24:42);
 const rim=ease(t*3.5);
 for(let i=0;i<count;i++){
  const a=(i+rnd(i+13,k)*.82)*T/count,v=rnd(i+53,k),z=clamp((t-v*.10)/(.74+v*.17));
  const r=Math.min(.97,rim*(.84+v*.15)),gx=x+Math.cos(a)*rx*r,gy=y+Math.sin(a)*ry*r;
  const width=Math.min(h*(.36+v*.39+z*.33),rx*.22),height=h*(.22+v*.39+z*.18);
  const a0=clamp(t*15)*(1-z)**.77;
  stamp(c,'smoke',i,gx,gy-height*.28,width*1.20,height,a0*.70,a*.13);
  stamp(c,'dust',i+2,gx,gy-height*.11,width*1.06,height*.68,a0*.85,a*.09);
  if(!impact&&i%4!==1&&i%4!==2){
   const flare=clamp(z*10)*(1-z)**2;
   stamp(c,'flame',i,gx,gy-height*.45,width*(.65+v*.31),height*(.72+v*.78),flare*.84,(rnd(i+18,k)-.5)*.8);
   glow(c,gx,gy,width*.6,height*.25,palette.gold,flare*.45);
  }
 }
 // Solid fractured stones. Planar contact shadows, gravity, spinning silhouettes,
 // lit edges and actual material texture. The dust path and debris arc differ.
 const stones=impact?12:(f.low?28:48);
 for(let i=0;i<stones;i++){
  const a=rnd(i+41,k)*T,v=rnd(i+9,k),d=rnd(i+35,k),delay=.025+v*.11,
    p=clamp((t-delay)/(.47+.37*d));if(p<=0||p>=1)continue;
  const r=Math.min(.97,(.14+d*.30)+(.38+d*.23)*ease(p)),gx=x+Math.cos(a)*rx*r,gy=y+Math.sin(a)*ry*r,
    lift=4*p*(1-p)*h*(.17+.89*v),size=h*(.048+.19*d)*(impact?.64:1),alpha=Math.sin(p*PI)**.40*(1-p*.43);
  glow(c,gx,gy,size*1.15,size*.26,palette.smoke,alpha*.43);
  stamp(c,'rock',i,gx,gy-lift,size*1.25,size*.94,alpha, a+(p-.3)*(v-.5)*9);
  if(i%4===0)stamp(c,'dust',i,gx,gy-lift*.46,size*2.4,size*1.45,alpha*.32,p);
 }
 for(let i=0;i<(impact?13:f.low?27:52);i++){
  const a=rnd(i+75,k)*T,v=rnd(i+17,k),z=clamp((t-.015-v*.12)/(.47+.50*v));if(z<=0||z>=1)continue;
  const r=front*(.21+v*.72),xx=x+Math.cos(a)*rx*r,yy=y+Math.sin(a)*ry*r-h*4*z*(1-z)*(.16+v*.71);
  const alpha=Math.sin(z*PI)**.45*(1-z)*.92;
  spark(c,xx,yy,Math.cos(a)*h*(.07+v*.16),Math.sin(a)*h*.1-h*.08*(1-z),h*(.003+.009*v),alpha);
 }
 // Lingering material ash drifts slowly after the impact front has passed,
 // revealing the underlying board and heroes instead of leaving a flat decal.
 for(let i=0;i<(impact?6:12);i++){
  const a=(i+.4)*T/(impact?6:12),v=rnd(i+92,k),p=clamp((t-.21)/.79);
  if(p<=0)continue;
  const gx=x+Math.cos(a)*rx*(.38+.43*v)*front,gy=y+Math.sin(a)*ry*(.38+.43*v)*front-p*h*.36;
  stamp(c,'smoke',i,gx,gy,h*(.30+.60*p+v*.26),h*(.21+.35*p),Math.sin(p*PI)*.48,a*.1);
 }
}
// A physical iron shield briefly resolves out of warm lantern light.
function shield(c,x,y,h,t,k,f){
 const p=ease(t*4),a=p*(1-clamp((t-.32)/.68)),s=f.dir||1,cx=x+s*h*.26,cy=y-h*.46,w=h*.24*p,hh=h*.34*p;
 if(w<.1||hh<.1)return;
 glow(c,cx,cy,w*1.55,hh*1.25,palette.gold,a*.48);
 c.save();c.translate(cx,cy);c.rotate(s*.13);
 const g=c.createLinearGradient(-w,-hh,w,hh);
 g.addColorStop(0,rgba(245,212,154,a*.92));g.addColorStop(.31,rgba(126,101,69,a*.91));g.addColorStop(.57,rgba(49,51,53,a*.88));g.addColorStop(.86,rgba(139,114,79,a*.91));g.addColorStop(1,rgba(251,219,151,a*.9));
 c.beginPath();c.moveTo(-w,-hh*.78);c.quadraticCurveTo(0,-hh*1.15,w,-hh*.78);c.lineTo(w*.80,hh*.29);c.quadraticCurveTo(w*.5,hh*.70,0,hh);c.quadraticCurveTo(-w*.5,hh*.7,-w*.80,hh*.29);c.closePath();c.fillStyle=g;c.fill();c.lineWidth=Math.max(1,h*.025);c.strokeStyle=col(palette.gold,a*.87);c.stroke();
 c.save();c.clip();for(let i=0;i<7;i++){const xx=(rnd(i+8,k)-.5)*w*1.6,yy=(rnd(i+32,k)-.5)*hh*1.6;stamp(c,'rock',i,xx,yy,w*.78,hh*.48,a*.25,.45*i);}
 glow(c,-w*.3,-hh*.28,w*.64,hh*.64,palette.cream,a*.45);c.restore();
 c.beginPath();c.moveTo(0,-hh*.78);c.lineTo(w*.13,-hh*.13);c.lineTo(0,hh*.68);c.lineTo(-w*.13,-hh*.13);c.closePath();c.fillStyle=col(palette.gold,a*.67);c.fill();
 c.restore();
 for(let i=0;i<16;i++){const ang=rnd(i+50,k)*T,v=rnd(i+33,k),r=h*(.21+t*.43);spark(c,cx+Math.cos(ang)*r,cy+Math.sin(ang)*r,Math.cos(ang)*h*.10,Math.sin(ang)*h*.10,h*.009,a*v);}
}
function stunned(c,x,y,h,t,k,f){
 const a=Math.sin(t*PI)**.70;
 glow(c,x,y-h*.8,h*.42,h*.21,palette.cream,a*.33);
 for(let i=0;i<8;i++){
  const theta=(i/8+t*.47)*T,xx=x+Math.cos(theta)*h*.34,yy=y-h*.79+Math.sin(theta)*h*.095;
  stamp(c,'rock',i,xx,yy,h*.055,h*.041,a*.85,theta*2);
  spark(c,xx,yy,Math.cos(theta)*h*.04,Math.sin(theta)*h*.035,h*.009,a);
 }
}
const cues=new Set(['nightwatch-opening','nightwatch-challenge','nightwatch-mark','nightwatch-quake','nightwatch-quake-hit','nightwatch-shield','nightwatch-stun-latch']);
(window.PaperLiveInk=window.PaperLiveInk||{}).nightwatchMaterial=(c,f)=>{
 if(!cues.has(f.cue))return false;
 if(!f.p?.every(Number.isFinite))return true;
 const [x,y]=f.p,h=Math.max(26,f.body||58),t=clamp(f.phase||0),k=String(f.key??'').split('').reduce((n,s)=>(n*31+s.charCodeAt(0))|0,17);
 c.save();
 if(f.cue==='nightwatch-quake'||f.cue==='nightwatch-quake-hit')quake(c,x,y,h,t,k,f,f.cue==='nightwatch-quake-hit');
 else if(f.cue==='nightwatch-mark')marked(c,x,y,h,t,k,f);
 else if(f.cue==='nightwatch-shield')shield(c,x,y,h,t,k,f);
 else if(f.cue==='nightwatch-stun-latch')stunned(c,x,y,h,t,k,f);
 else pressure(c,x,y,h,t,k,f,f.cue==='nightwatch-opening');
 c.restore();return true;
};
})();