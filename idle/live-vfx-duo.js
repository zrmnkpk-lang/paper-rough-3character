/* Combat-only brushwork for the nightblade, star archer and musketeer.
 * Canvas coordinates align to actual simulation events. Animation is entirely
 * driven by the combat clock; no ambient CSS timer or random state per frame. */
(function(root){
 'use strict';
 const INK=root.PaperLiveInk||(root.PaperLiveInk={});
 const TAU=Math.PI*2;
 const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=t=>1-Math.pow(1-clamp(t),3);
 const ramp=(t,a,b)=>clamp((t-a)/(b-a));
 const envelope=(t,a,b)=>ramp(t,0,a)*(1-ramp(t,b,1));
 const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 const random=(seed,i)=>{const k=Math.sin((seed+1)*71.143+(i+1)*53.16)*43578.758;return k-Math.floor(k);};
 const palette={
  shadow:['#130e22','#482552','#b170d7','#ffdbfb'],
  jade:['#203c30','#3eac83','#9cecc7','#f2ffe0'],
  star:['#263450','#4f7eba','#b6e5ff','#ffffec'],
  silver:['#2a333b','#7694a2','#d7eeec','#ffffff'],
  muzzle:['#38171c','#b85832','#fac678','#fff5d0']
 };
 function color(hex,alpha){return hex+Math.round(clamp(alpha)*255).toString(16).padStart(2,'0');}
 function line(c,a,b,width,tint,alpha){
  c.strokeStyle=color(tint,alpha);c.lineWidth=Math.max(.5,width);
  c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
 }
 function dust(c,x,y,rx,ry,colors,opacity,rotation=0){
  if(opacity<=.001)return;
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(Math.max(.1,rx),Math.max(.1,ry));
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color(colors[0],opacity));g.addColorStop(.46,color(colors[1],opacity*.51));
  g.addColorStop(1,color(colors[1],0));c.fillStyle=g;
  c.fillRect(-1,-1,2,2);c.restore();
 }
 function spray(c,x,y,b,t,key,colors,n,fan,life=1){
  if(t<0||t>=1)return;
  for(let i=0;i<n;i++){
   const u=random(key,i),v=random(key,i+87),w=random(key,i+113);
   const ang=fan[0]+v*fan[1],speed=b*(.18+u*.57);
   const xx=x+Math.cos(ang)*speed*t,yy=y+Math.sin(ang)*speed*t+b*.27*t*t;
   const trail=b*(.017+.059*w)*(1-t);
   line(c,[xx,yy],[xx-Math.cos(ang)*trail,yy-Math.sin(ang)*trail],b*(.012+u*.013),colors[u>.65?3:2],(1-t)*life*(.35+w*.6));
  }
 }
 // Crescent creates a real tapered edge, not an outline: thick back, hot bevel,
 // and a tiny reflected edge cut across each other at different velocities.
 function crescent(c,x,y,rx,ry,rot,extent,alpha,colors,key){
  if(extent<=0||alpha<=0)return;
  c.save();c.translate(x,y);c.rotate(rot);
  const head=-1.56+2.93*ease(extent), tail=-1.62;
  const coords=(ang,r)=>[Math.cos(ang)*rx*r,Math.sin(ang)*ry*r];
  const grad=c.createLinearGradient(-rx,-ry,rx,ry*.35);
  grad.addColorStop(0,color(colors[0],0));grad.addColorStop(.36,color(colors[1],alpha*.62));
  grad.addColorStop(.72,color(colors[2],alpha*.94));grad.addColorStop(1,color(colors[3],alpha));
  c.fillStyle=grad;c.beginPath();
  for(let j=0;j<=20;j++){
   const k=j/20,a=mix(tail,head,k),w=random(key,58+j);
   const p=coords(a,1+Math.sin(k*Math.PI)*(.1+w*.045));
   j?c.lineTo(...p):c.moveTo(...p);
  }
  for(let j=20;j>=0;j--){
   const k=j/20,a=mix(tail,head,k);
   c.lineTo(...coords(a,1-Math.sin(k*Math.PI)*(.21+.14*k)));
  }
  c.closePath();c.fill();c.strokeStyle=color(colors[3],alpha*.87);
  c.lineWidth=Math.max(.7,rx*.021);c.beginPath();
  for(let j=0;j<=12;j++){
   const k=.41+.59*j/12,p=coords(mix(tail,head,k),1+Math.sin(k*Math.PI)*.097);
   j?c.lineTo(...p):c.moveTo(...p);
  }
  c.stroke();c.restore();
 }
 function filament(c,a,b,width,colors,alpha){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1)return;
  line(c,a,b,width*3.2,colors[1],alpha*.16);
  line(c,a,b,width*1.5,colors[2],alpha*.51);
  line(c,point(a,b,.11),b,width*.53,colors[3],alpha);
 }
 INK.duo=function(c,fx){
  const {cue,p,id}=fx;
  if(!/^(warden|hunter|gunslinger)-/.test(cue))return false;
  const b=clamp(fx.body||65,25,178), t=clamp(fx.phase), x=p[0], y=p[1];
  const src=fx.from||p,dst=fx.to||p, d=fx.dir||Math.sign(dst[0]-src[0])||1;
  const seed=Array.from(String(fx.key??id??cue)).reduce((a,s)=>(a*31+s.charCodeAt(0))%997,1);
  const S=palette.shadow,J=palette.jade,H=palette.star,M=palette.silver,F=palette.muzzle;
  const alive=envelope(t,.11,.52), chest=[x,y-b*.52];
  c.save();c.lineCap='round';c.lineJoin='round';
  switch(cue){
   case 'warden-stealth':{
    for(let i=0;i<8;i++){
     const k=random(seed,i),dt=t*(.8+k*.22);
     dust(c,x+(k-.5)*b*(.37+dt*.56),y-b*(.08+dt*(.43+i%3*.14)),b*(.13+k*.2),b*.095,S,alive*(.32+i%3*.11),k-.5);
    }
    crescent(c,x+d*b*.11,y-b*.62,b*.38,b*.63,-d*.38,Math.min(1,t*2.4),alive*.42,S,seed);
    spray(c,x,y-b*.36,b,t,seed,S,12,[-Math.PI,Math.PI],.62);break;
   }
   case 'warden-dodge':{
    for(let i=0;i<5;i++){
     const h=.1+i*.15;dust(c,x-d*b*(t*.65+h*.22),y-b*h,b*.17,b*.12,S,alive*.57);
    }
    crescent(c,x+d*b*.16,y-b*.54,b*.46,b*.45,-d*.48,t*2.8,alive*.83,S,seed);
    spray(c,x,y-b*.54,b,t,seed,S,11,[d>0?1.8:-1.2,1.4],.75);break;
   }
   case 'warden-step':{
    const aa=[src[0],src[1]-b*.43], bb=[dst[0],dst[1]-b*.43];
    const k=ease(ramp(t,.04,.54)), h=point(aa,bb,k);
    for(let i=0;i<12;i++){
     const u=i/11,xy=point(aa,bb,k*u),wiggle=(random(seed,i)-.5)*b*.15;
     dust(c,xy[0],xy[1]+wiggle,b*(.1+.2*u),b*(.13+.21*u),S,alive*(.38+.4*u),d*.3);
    }
    if(Math.abs(src[0]-dst[0])>6)filament(c,point(aa,bb,k*.29),h,b*.06,S,alive*.81);
    crescent(c,h[0],h[1],b*.40,b*.52,d*.64,ramp(t,.15,.61),alive*.78,S,seed);
    spray(c,bb[0],bb[1],b,ramp(t,.43,1),seed,S,18,[-Math.PI,Math.PI],.9);break;
   }
   case 'warden-execution':
   case 'warden-execution-kill':{
    const fatal=cue.endsWith('kill'),sp=fatal?1.26:1;
    const a=ramp(t,.08,.42), bb=ramp(t,.24,.61);
    dust(c,x,y-b*.19,b*1.09*sp,b*.16,S,alive*.49);
    dust(c,x,y-b*.53,b*.59,b*.46,S,alive*.39);
    crescent(c,x-d*b*.28,y-b*.43,b*1.06*sp,b*.61,d*.55,a,envelope(t,.2,.62)*sp,S,seed);
    crescent(c,x+d*b*.37,y-b*.61,b*.94*sp,b*.43,-d*.72,bb,envelope(t,.31,.67)*.82*sp,S,seed+17);
    const f=envelope(ramp(t,.32,.7),.15,.32);
    dust(c,x,y-b*.56,b*.22,b*.26,[S[3],S[2]],f*.58);
    spray(c,x,y-b*.45,b*sp,ramp(t,.23,1),seed,S,fatal?29:22,[-3,.0+2.9]);break;
   }
   case 'hunter-haste':{
    for(let i=0;i<5;i++){
     const u=i/5,ret=ease(clamp(t*1.32-u*.28)),dx=(i%2?1:-1)*b*(.22+i*.043);
     filament(c,[x+dx,y-b*(.18+ret*.72)],[x+dx*.65,y-b*(.36+ret*.72)],b*.017,J,alive*(.54+u*.36));
    }
    dust(c,x,y-b*.22,b*.44,b*.49,J,alive*.23);
    spray(c,x,y-b*.39,b,t,seed,J,13,[-Math.PI,.9*Math.PI],.89);break;
   }
   case 'hunter-pierce':{
    const a=[src[0],src[1]-b*.55],z=[dst[0],dst[1]-b*.55];
    const bound=Math.max(.1,Math.hypot(z[0]-a[0],z[1]-a[1]));
    z[0]+=(z[0]-a[0])/bound*b*.28;z[1]+=(z[1]-a[1])/bound*b*.28;
    const head=point(a,z,ease(t)),tail=point(a,z,Math.max(0,ease(t)-.48));
    filament(c,tail,head,b*.045,J,alive);
    dust(c,head[0],head[1],b*.25,b*.07,[J[3],J[2]],envelope(t,.09,.5)*.63,Math.atan2(z[1]-a[1],z[0]-a[0]));
    spray(c,a[0],a[1],b,t,seed,J,12,[d>0?2.6:-.55,1.05]);break;
   }
   case 'hunter-rain':{
    // Existing ballistic projectiles retain independently timed hit locations.
    // This is only their accompanying wind/lighting volume, no extra arrows.
    const rx=clamp(fx.rX||b*1.17,b*.52,b*2.7),ry=clamp(fx.rY||b*.32,b*.2,b*.95);
    for(let i=0;i<11;i++){
     const u=random(seed,i),v=random(seed,i+40), tt=ramp(t,.06+v*.38,.59+v*.38);
     if(!tt)continue;
     const px=x+(u-.5)*rx*1.91,py=y+(v-.5)*ry;
     const h=[px+d*b*.47*(1-tt),py-b*1.72*(1-tt)];
     filament(c,[h[0]+d*b*.18,h[1]-b*(.2+.2*u)],h,b*.01,H,envelope(tt,.17,.68)*.63);
    }
    dust(c,x,y,b*.84,b*.12,H,alive*.42);break;
   }
   case 'hunter-impact':
   case 'hunter-critical':{
    const crit=cue.endsWith('critical'),ink=crit?H:J,sz=crit?1.04:.65;
    dust(c,...chest,b*.34*sz,b*.25*sz,[ink[3],ink[2]],envelope(t,.08,.25)*.73);
    filament(c,[chest[0]-d*b*.27*sz,chest[1]+b*.08],[chest[0]+d*b*.36*sz,chest[1]-b*.12],b*.045*sz,ink,alive);
    spray(c,...chest,b*sz,t,seed,ink,crit?18:10,[d>0?-1.35:1.8,2.4]);break;
   }
   case 'gunslinger-silver':
   case 'gunslinger-sniper':{
    const heavy=cue.endsWith('sniper'),ink=heavy?F:M;
    const a=[src[0],src[1]-b*.62],z=[dst[0],dst[1]-b*.53];
    const peak=envelope(t,.045,heavy?.36:.17);
    const head=point(a,z,ease(t*1.8)),tail=point(a,z,Math.max(0,ease(t*1.8)-(heavy?.61:.35)));
    filament(c,tail,head,b*(heavy?.073:.026),ink,peak);
    dust(c,a[0],a[1],b*(heavy?.44:.3),b*(heavy?.25:.12),[ink[3],ink[2]],peak*.96);
    for(let i=0;i<(heavy?9:5);i++){
     const k=random(seed,i);
     dust(c,a[0]+d*b*(.13+i*.045+t*k*.28),a[1]-b*(t*.25+k*.17),b*(.12+t*.16),b*(.06+t*.12),[heavy?'#2b252a':'#847e72','#615d5c'],alive*(heavy?.42:.21),d*.17);
    }
    spray(c,a[0],a[1],b*(heavy?1.15:.76),t,seed,ink,heavy?24:13,[d>0?-1.05:2,1.8]);break;
   }
   case 'gunslinger-impact':{
    dust(c,...chest,b*.37,b*.23,[F[3],F[2]],envelope(t,.07,.21)*.86);
    spray(c,...chest,b,t,seed,F,15,[d>0?-1.55:1.55,2.1]);break;
   }
   case 'gunslinger-overheat':{
    const a=[x+d*b*.26,y-b*.65];
    for(let i=0;i<7;i++){
     const u=random(seed,i),v=ramp(t,i*.035,.7+i*.025);
     dust(c,a[0]+d*b*(u*.09+v*.23),a[1]-b*(v*.62+u*.14),b*(.075+v*.21),b*(.1+v*.16),['#403133','#83706c'],alive*(.34+.15*u),d*.29);
    }
    dust(c,...a,b*.19,b*.11,[F[2],F[1]],alive*.67);
    spray(c,...a,b*.46,t,seed,F,11,[-2.4,1.69],.83);break;
   }
   default:c.restore();return false;
  }
  c.restore();return true;
 };
})(window);
