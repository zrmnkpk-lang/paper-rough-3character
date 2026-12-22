/* Painted in-world material layers. The actor's paper cels deliberately hold;
   this separate simulation clock continuously advects, warps and disperses VFX. */
(function(root){
 'use strict';
 const T=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const map={
  'axe-cleave':['axe-cleave','slash',1.6,.88], 'axe-spin':['axe-spin','spin',1,.82],
  'paladin-ward':['paladin-ward','ward',1.14,.69],'paladin-dome':['paladin-dome','ward',1.25,.72],
  'paladin-ward-keep':['paladin-ward','ward',1.05,.25],
  'nightwatch-challenge':['nightwatch-challenge','burst',1.4,.74], 'nightwatch-quake':['nightwatch-quake','area',1,.87],
  'ember-orb-hit':['fire-impact','burst',1.05,.9],
  'ice-cooling':['ice-cooling','grow',.95,.58],'ice-cooling-tick':['ice-cooling','burst',.7,.45],
  'ice-field':['ice-blizzard','snow',1,.48],
  'wind-line':['wind-line','line',1.7,.8], 'wind-vortex':['wind-vortex','vortex',1,.85], 'wind-burst':['wind-vortex','area',1,.69],
  'hunter-pierce':['hunter-pierce','line',1.15,.6], 'hunter-rain-land':['hunter-rain-land','fall',.89,.84],
  'gunslinger-impact':['silver-impact','burst',.76,.84],
  'alchemy-apply':['alchemy-splash','potion',.9,.85], 'alchemy-blast':['alchemy-blast','area',1,.78],
  'druid-thorn-aura':['druid-thorn','grow',1.06,.75], 'druid-vines':['druid-vines','grow',1.13,.84],
  'blossom-weak':['blossom-weak','mist',.9,.77], 'blossom-sleep-target':['blossom-sleep','mist',1.0,.70],
  'cleric-skill':['cleric-quick','rise',1.1,.87], 'cleric-regen':['cleric-regen','rain',1.1,.54],
  'witch-rejuvenation':['witch-rejuvenate','grow',1.03,.62], 'witch-burst':['witch-burst','burst',1.5,.89],
  'bard-march':['bard-march','line',1.4,.65], 'bard-chord':['bard-chord','orbit',1.65,.75],
  'mech-deploy':['mech-deploy','burst',1.35,.80], 'mech-muzzle':['mech-muzzle','line',.86,.89],
 };
 const heroes={
  axeman:['axe-cleave','axe-spin'],paladin:['paladin-ward','paladin-dome'],nightwatch:['nightwatch-challenge','nightwatch-quake'],
  ember:['fire-impact','fire-front'],frostmage:['ice-cooling','ice-blizzard'],stormcaller:['wind-line','wind-vortex'],hunter:['hunter-pierce','hunter-rain-land'],
  gunslinger:['silver-impact','sniper-impact'],alchemist:['alchemy-splash','alchemy-blast'],druid:['druid-thorn','druid-vines'],blossom:['blossom-weak','blossom-sleep'],
  cleric:['cleric-quick','cleric-regen'],witchdoctor:['witch-rejuvenate','witch-burst'],bard:['bard-march','bard-chord'],tinkerer:['mech-deploy','mech-muzzle']
 };
 const base='assets/vfx/material-v2/',images=new Map();
 function load(name){
  if(images.has(name))return images.get(name);
  if(typeof Image==='undefined')return null;
  const i=new Image;i.decoding='async';i.src=base+name+'.webp?v=flow1';images.set(name,i);return i;
 }
 const ready=i=>i?.complete&&i.naturalWidth>0;
 const rnd=i=>{const n=Math.sin(i*61.748+93.177)*43758.545;return n-Math.floor(n)};
 const warmParty=ids=>ids.flatMap(id=>(heroes[id]||[]).map(load));
 // Bilinear material advection in overlapping horizontal bands. Displacement
 // varies over time and vertical position; the texture is never a held cel.
 function warp(c,i,w,h,t,amplitude,bands=10,reverse=false){
  const srcW=i.naturalWidth,srcH=i.naturalHeight;const sw=Math.ceil(srcH/bands);
  c.save();if(reverse)c.scale(-1,1);
  for(let j=0;j<bands;j++){
   const y=j*sw,sh=Math.min(sw+2,srcH-y);if(sh<=0)continue;
   const u=(y+sh*.5)/srcH,dx=w*amplitude*Math.sin(t*9.1+u*8.8)*Math.sin(u*Math.PI);
   const dy=h*amplitude*.24*Math.sin(t*7.2+u*6.2);
   c.drawImage(i,0,y,srcW,sh,-w*.5+dx,-h*.5+y/srcH*h+dy,w,sh/srcH*h+1);
  }c.restore();
 }
 function layer(c,i,x,y,w,h,a,t,angle=0,reverse=false,amplitude=.07,low=false){
  if(a<.012||w<1||h<1)return;
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=a;
  warp(c,i,w,h,t,amplitude,low?5:12,reverse);c.restore();
 }
 // Rotation within the projected ellipse, not rotation of the ellipse.
 function rotating(c,i,x,y,w,h,a,t,angle,reverse,low){
  if(a<.012||w<1||h<1)return;
  c.save();c.translate(x,y);c.scale(w,h);c.rotate(angle);c.globalAlpha*=a;
  // Normalized destination coordinates require normalized overlap.
  const sw=Math.ceil(i.naturalHeight/(low?5:12)), bands=low?5:12;
  if(reverse)c.scale(-1,1);
  for(let j=0;j<bands;j++){
   const sy=j*sw,sh=Math.min(sw+2,i.naturalHeight-sy);if(sh<=0)continue;
   const u=(sy+sh*.5)/i.naturalHeight,dx=.06*Math.sin(t*8.8+u*9)*Math.sin(Math.PI*u);
   c.drawImage(i,0,sy,i.naturalWidth,sh,-.5+dx,-.5+sy/i.naturalHeight,1,sh/i.naturalHeight+.003);
  }c.restore();
 }
 function embers(c,x,y,w,h,t,p,color,amount,style,low){
  const n=low?Math.ceil(amount*.45):amount;
  c.save();c.lineCap='round';
  for(let j=0;j<n;j++){
   const seed=rnd(j+13),ang=rnd(j+37)*T,ph=style==='loop'?(t*(.65+seed*.6)+rnd(j+2))%1:clamp(p*(1.1+seed*.3)-rnd(j+2)*.18);
   const radius=(style==='loop'?.32+.38*ph:.12+.7*ph),xx=x+Math.cos(ang+t*(style==='loop'?1.3:.2))*w*radius*.48;
   const yy=y+Math.sin(ang+t*.2)*h*radius*.35-h*ph*.25;
   const a=Math.sin(ph*Math.PI)*(style==='loop'?.55:.85)*(1-ph*.38);if(a<.01)continue;
   c.globalAlpha=a;c.strokeStyle=color;c.lineWidth=1+seed*1.8;
   c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-Math.cos(ang)*w*.025,yy+Math.max(2,h*.043));c.stroke();
  }c.restore();
 }
 const hues={corrosive:62,toxin:0,adhesive:136,frailty:278,coolant:90};
 function draw(c,f){
  const m=map[f.cue];if(!m)return false;
  let [name,mode,scale,opacity]=m;
  if(f.cue==='gunslinger-impact'&&f.bonus>=2)name='sniper-impact';
  const i=load(name);if(!ready(i))return false;
  const flowing=f.cue==='wind-line'||f.cue==='wind-vortex',p=flowing?clamp(f.age/f.duration):f.phase,t=flowing?f.age:f.still?.48:f.age,b=f.body,[x,y]=f.p,low=f.low,aspect=i.naturalHeight/i.naturalWidth;
  const rise=smooth(p*9),fade=smooth((1-p)*4),a=opacity*rise*fade;
  const hold=opacity*smooth(t*5)*smooth((f.duration-f.age)*4);
  const col=mode==='snow'||name.startsWith('wind')||name.startsWith('ice')?'#cef2ff':name.includes('druid')||name.includes('witch')?'#c9e69c':name.includes('blossom')?'#e9b7df':'#ffe1a8';
  let w=b*scale,h=w*aspect;
  c.save();
  if(mode==='potion'&&f.potion&&'filter'in c)c.filter='hue-rotate('+(hues[f.potion]||0)+'deg)';
  if(mode==='area'){
   w=f.rX*2;h=Math.min(f.rY*2,w*aspect);
   const q=.52+.6*smooth(p*2.4);
   layer(c,i,x,y-h*.13,w*q,h*q,a,t,0,f.dir<0,.05,low);
   layer(c,i,x,y,w*(.72+p*.48),h*(.60+p*.34),a*.37,t+1.4,.12*Math.sin(t*5),true,.09,low);
   embers(c,x,y,w,h,t,p,col,18,'burst',low);
  }else if(mode==='vortex'||mode==='spin'){
   w=f.rX*(mode==='spin'?1.9:1.75);h=mode==='spin'?Math.min(f.rY*.8,w*.44):Math.min(f.rY*1.65,w*.84);
   const s=mode==='spin'?1:Math.min(1,.64+t*.72);
   rotating(c,i,x,y-h*.12,w*s,h*s,hold*.87,t,t*(mode==='spin'?5.8:2.6),false,low);
   rotating(c,i,x,y-h*.08,w*s*.78,h*s*.85,hold*.38,t+1.3,-t*3.1,true,low);
   embers(c,x,y-h*.11,w,h,t,p,col,16,'loop',low);
  }else if(mode==='snow'){
   w=f.rX*1.7;h=f.rY*1.65;
   // Separate shifting snow sheets, never pinned to the actor's stepped frame.
   for(let z=0;z<3;z++){
    const q=(t*.82+z/3)%1;
    layer(c,i,x+(q-.5)*w*.22,y-h*(.32-.36*q),w*.85,h*.81,hold*Math.sin(q*Math.PI)*.55,t+z*.61,-.12,z%2!==0,.08,low);
   }
   embers(c,x,y,w,h,t,p,col,22,'loop',low);
  }else if(mode==='ward'){
   h=Math.min(w*aspect,b*1.24);
   const open=.65+.35*smooth(t*5);
   layer(c,i,x,y-h*.44,w*open,h*open,hold,t,0,false,.02,low);
   layer(c,i,x,y-h*.42,w*(.95+.045*Math.sin(t*7)),h,hold*.2,t+1.4,0,true,.035,low);
   embers(c,x,y-h*.5,w,h,t,p,col,8,'loop',low);
  }else if(mode==='grow'||mode==='mist'||mode==='rain'||mode==='orbit'){
   h=Math.min(w*aspect,b*(mode==='rain'?1.45:1.16));
   const emerge=.4+.6*smooth(t*4),center=y-h*(mode==='mist'?.45:.4);
   const drift=mode==='mist'?Math.sin(t*1.8)*w*.10:mode==='orbit'?Math.sin(t*3.2)*w*.12:0;
   layer(c,i,x+drift,center,w*emerge,h*emerge,hold,t,mode==='orbit'?Math.sin(t*2)*.15:0,false,.065,low);
   layer(c,i,x-drift*.75,center-h*.06,w*emerge*.86,h*emerge*.85,hold*.24,t+1.4,0,true,.07,low);
   embers(c,x,center,w,h,t,p,col,10,'loop',low);
  }else if(f.cue==='wind-line'){
   const a0=Math.atan2(f.to[1]-f.from[1],f.to[0]-f.from[0]),sx=f.w*.114,sy=f.h*.156/.87;
   const L=(f.worldLength||3)/Math.sqrt((Math.cos(a0)/sx)**2+(Math.sin(a0)/sy)**2);
   const W=(f.worldWidth||2)/Math.sqrt((Math.sin(a0)/sx)**2+(Math.cos(a0)/sy)**2);
   c.translate(x,y);c.rotate(a0);
   // Multiple independently advected gust tongues, with changing silhouettes
   // and a continuous trailing dissolve, instead of a single travelling decal.
   for(let j=0;j<5;j++){
    const q=(t*(1.65+j*.19)+j*.21)%1,env=Math.sin(Math.PI*q);
    const cx=-L*(.1+.74*(1-q)),cy=Math.sin(t*9+j*1.7)*W*.19+(j-2)*W*.10;
    layer(c,i,cx,cy,L*(.28+.44*env),W*(.28+.35*env),a*env*.82,t+j*.56,Math.sin(t*10+j)*.14,true,.22,low);
   }
  }else if(mode==='line'){
   const angle=Math.atan2(f.to[1]-f.from[1],f.to[0]-f.from[0]);
   const isTravel=f.cue==='wind-line'||f.cue==='hunter-pierce';
   const px=isTravel?f.from[0]+(f.to[0]-f.from[0])*p:x,py=isTravel?f.from[1]+(f.to[1]-f.from[1])*p:y-b*.3;
   h=Math.min(h,b*.8);
   const fac=.75+.25*smooth(t*12);
   layer(c,i,px,py,w*fac,h,Math.min(opacity,a*1.6),t,Number.isFinite(angle)&&isTravel?angle+Math.PI:0,!isTravel&&f.dir<0,.045,low);
   layer(c,i,px-Math.cos(angle)*w*.19,py-Math.sin(angle)*w*.19,w*.69,h*.7,a*.32,t+.72,isTravel?angle+Math.PI:0,!isTravel&&f.dir<0,.07,low);
  }else{
   const q=.42+.65*smooth(p*2.8),peak=Math.pow(Math.sin(Math.PI*clamp(p*1.18)),.66);
   h=Math.min(h,b*1.4);
   const z=mode==='fall'?y-h*(.83-.49*smooth(p*3)):mode==='rise'?y-h*(.2+.24*p):y-h*.26;
   layer(c,i,x,z,w*q,h*q,a*Math.min(1,peak*1.45),t,mode==='slash'?-.16*f.dir:0,mode==='slash'&&f.dir<0,.065,low);
   layer(c,i,x+(f.dir||1)*w*.045*p,z-h*.15*p,w*(q+.18),h*(q+.12),a*.30,t+1.2,0,false,.11,low);
   embers(c,x,z,w,h,t,p,col,13,'burst',low);
  }
  c.restore();return true;
 }
 function flameFront(c,x,y,b,t,dir,alpha,low){
  const i=load('fire-front');if(!ready(i))return false;
  // Follow the actual travelling wave front; each tongue continuously leans
  // backwards. The existing independent plumes/embers remain underneath.
  for(let j=0;j<4;j++){
   const s=(j/3-.5)*2,t1=t+j*.19,h=b*(.24+.13*rnd(j+7));
   layer(c,i,x-dir*b*(.22+.32*s*s),y+s*b*.42-h*.41,b*.46,h,alpha*.59,t1,-dir*.18,dir<0,.12,low);
  }return true;
 }
 root.PaperMaterialVFX=Object.freeze({draw,warmParty,flameFront,heroes,map});
 if(typeof module!=='undefined')module.exports=root.PaperMaterialVFX;
})(typeof window!=='undefined'?window:globalThis);
