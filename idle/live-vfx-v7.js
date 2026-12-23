/* V7 - physically separate secondary emission, on the actual battle clock.
 * Existing bespoke silhouettes remain the primary layer. This module supplies
 * distinct material particles at release, contact, motion and dissipation;
 * it never applies gameplay or changes the range/target of an attack. */
(function(root){
 'use strict';
 const T=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>1-(1-clamp(v))**3;
 const r=n=>{const v=Math.sin(n*71.729+9.31)*43758.5453;return v-Math.floor(v)};
 const rgba=(rgb,a)=>'rgba('+rgb.join(',')+','+clamp(a)+')',rgb=(...a)=>a;
 const gold=rgb(232,188,99),white=rgb(255,242,207),steel=rgb(177,207,218),silver=rgb(235,248,251),rose=rgb(189,119,160),violet=rgb(150,94,215),deepViolet=rgb(68,36,100),emerald=rgb(104,181,123),lime=rgb(196,233,155),moss=rgb(52,100,70),teal=rgb(123,220,223),blue=rgb(78,142,209),ice=rgb(175,234,255),amber=rgb(246,160,67),fire=rgb(236,84,35),copper=rgb(166,111,67);
 const tiles=new Map();
 function hash(x,y,k){return r(x*13.7+y*31.9+k*103.3)}
 function noise(x,y,k){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (1-b)*((1-a)*hash(i,j,k)+a*hash(i+1,j,k))+b*((1-a)*hash(i,j+1,k)+a*hash(i+1,j+1,k))}
 function texture(col,type){
  const key=col.join(',')+'|'+type;if(tiles.has(key))return tiles.get(key);
  if(!root.document)return null;
  const s=root.document.createElement('canvas');s.width=s.height=64;const cx=s.getContext('2d'),im=cx.createImageData(64,64);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const xx=(x-31.5)/31.5,yy=(y-31.5)/31.5,dist=Math.hypot(xx,yy),n=.48*noise(x/11,y/10,1)+.33*noise(x/5,y/5,2)+.19*noise(x/2.4,y/2.4,3),z=type==='mist'?clamp((1-dist+.43*(n-.48))*2.1)*clamp(n*1.3):clamp(1-dist)*(.45+.55*n);
   const highlight=clamp(.20+.64*n-.23*yy+.24*(1-dist)),i=(y*64+x)*4;
   for(let k=0;k<3;k++)im.data[i+k]=Math.round(clamp((col[k]*(.52+.60*highlight)+45*highlight)/255)*255);
   im.data[i+3]=Math.round(255*z*(type==='mist'?.90:1));
  }
  cx.putImageData(im,0,0);tiles.set(key,s);return s;
 }
 function puff(c,x,y,w,h,col,a,angle=0,kind='mist'){
  if(a<.015||w<.5||h<.5)return;const s=texture(col,kind);if(!s)return;
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=clamp(a);c.drawImage(s,-w/2,-h/2,w,h);c.restore();
 }
 function flash(c,x,y,rx,ry,col,alpha){if(alpha<.01||rx<1||ry<1)return;c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(col,alpha));g.addColorStop(.27,rgba(col,alpha*.7));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
 function line(c,x,y,xx,yy,w,col,a){if(a<.02)return;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=rgba(col,a);c.lineCap='round';c.lineWidth=Math.max(.65,w);c.stroke()}
 function metal(c,x,y,z,angle,col,a,leaf=false){
  if(z<.45||a<.02)return;c.save();c.translate(x,y);c.rotate(angle);const g=c.createLinearGradient(-z,-z*.4,z,z*.4);g.addColorStop(0,rgba(col,a*.23));g.addColorStop(.4,rgba(col,a));g.addColorStop(.6,rgba(white,a*.82));g.addColorStop(1,rgba(col,a*.37));c.fillStyle=g;c.beginPath();c.moveTo(-z,0);
  if(leaf){c.quadraticCurveTo(0,-z*.62,z,0);c.quadraticCurveTo(0,z*.41,-z,0)}else{c.lineTo(z*.3,-z*.46);c.lineTo(z,z*.16);c.lineTo(-z*.22,z*.46)}
  c.closePath();c.fill();c.restore();
 }
 function local(f){return {x:f.p[0],y:f.p[1],b:Math.max(18,f.body||60),p:clamp(f.phase??f.age/f.duration),k:f.key||1,dir:f.dir||1,n:f.low?7:16}}
 function burst(c,f,o){
  const {x,y,b,p,k,dir,n}=local(f),centerY=y-(o.ground?0:b*(o.lift??.38)),rx=o.area?f.rX:b*(o.spread??.85),ry=o.area?f.rY:b*(o.ry??.40);
  const start=o.start??0,t=clamp((p-start)/(1-start)),hot=1-clamp(t/.24),cols=o.cols||[white];
  if(t<=0&&p<=start||t>=1)return;
  if(hot>0)flash(c,x,centerY,b*(o.flash??.55),b*(o.flash??.55)*.64,cols[0],hot*.58);
  for(let i=0;i<(f.low?Math.ceil((o.count??18)*.49):(o.count??18));i++){
   const q=r(k+13*i),z=r(k+31*i+5),s=clamp((t-q*.13)/(.65+z*.34)),angle=i*2.39996+q*.65;
   if(s<=0||s>=1)continue;
   const a=(1-s)**.95,reach=(.28+.70*z)*ease(s),px=x+Math.cos(angle)*rx*reach,py=centerY+Math.sin(angle)*ry*reach-(o.height??.46)*b*4*s*(1-s)*q,col=cols[i%cols.length],sz=b*(.026+.045*z);
   if(o.smoke&&i%3===0)puff(c,px,py,sz*7*(.6+s),sz*5.4*(.7+s),col,a*.68,angle+s,'mist');
   if(o.leaf)metal(c,px,py,sz*1.35,angle+s*(z-.5)*8,col,a*.94,true);
   else if(o.shard)metal(c,px,py,sz,angle+s*(q-.5)*8,col,a*.96);
   else {puff(c,px,py,sz*1.2,sz*1.05,col,a,0,'grain');}
   if(o.sparks&&s<.8){const xx=px-Math.cos(angle)*rx*.11*(1-s),yy=py-Math.sin(angle)*ry*.10*(1-s)+b*.045;line(c,xx,yy,px,py,b*.012,col,a*.86);line(c,px,py,px-Math.cos(angle)*sz*.6,py+sz*.23,b*.006,white,a*.8)}
  }
 }
 // Sword contact: small metallic micro-particles separated in time from the
 // parent blade silhouette. No second hit, and no duplicate glowing sword.
 function cut(c,f,cols,heavy){
  const {x,y,b,p,k,dir}=local(f),q=clamp((p-.12)/.88),cx=x,cy=y-b*.42;
  if(q<=0||q>=1)return;
  if(q<.32)flash(c,cx,cy,b*(heavy?.55:.35),b*.28,cols[0],.72*(1-q/.32));
  burst(c,{...f,phase:q},{cols,shard:true,sparks:true,smoke:heavy,spread:heavy?.98:.65,height:heavy?.55:.35,flash:.24,count:heavy?28:17});
 }
 function breeze(c,f,mode){
  const {x,y,b,p,k,dir,n}=local(f),continuous=mode==='vortex'||mode==='field',rx=mode==='vortex'||mode==='burst'?f.rX:mode==='line'&&f.worldLength?f.w*.114*f.worldLength/2:b*.75,ry=mode==='vortex'||mode==='burst'?f.rY:mode==='line'&&f.worldWidth?f.h*.156/.87*f.worldWidth/2:b*.34;
  for(let i=0;i<(f.low?8:22);i++){
   const q=r(k+i*19),z=r(k+i*39+3),t=continuous?(f.age*(.75+q*.65)+z)%1:clamp((p-q*.11)/(.70+z*.28)),a=continuous?Math.sin(Math.PI*t)**.8:(1-t)*Math.min(1,t*8);
   if(a<=.015)continue;
   let xx,yy,angle;
   if(mode==='vortex'){angle=i*2.39996+f.age*(3.9+q);const radius=.98-.71*t;xx=x+Math.cos(angle)*rx*radius;yy=y+Math.sin(angle)*ry*radius-b*.16*Math.sin(t*Math.PI);angle+=Math.PI/2;}
   else if(mode==='burst'){angle=i*2.39996+q*.7;xx=x+Math.cos(angle)*rx*ease(t);yy=y+Math.sin(angle)*ry*ease(t)-b*.13;}
   else{angle=-dir*.17+(q-.5)*.17;xx=x-dir*rx*(t-.45);yy=y+(z-.5)*ry*1.9+Math.sin(i+f.age*8)*b*.042;}
   puff(c,xx,yy,b*(.36+.36*q),b*(.07+.13*z),i%3?teal:silver,a*.64,angle,'mist');
   line(c,xx-Math.cos(angle)*b*.13,yy-Math.sin(angle)*b*.13,xx,yy,b*.011,silver,a*.55);
  }
 }
 function frost(c,f,mode){
  const {x,y,b,p,k}=local(f),field=mode==='field',rx=field?f.rX:b*.73,ry=field?f.rY:b*.34;
  if(mode==='shatter'){burst(c,f,{cols:[ice,silver,blue],shard:true,sparks:true,smoke:true,spread:.92,count:32,height:.55});return;}
  for(let i=0;i<(f.low?9:26);i++){
   const q=r(k+i*37),z=r(k+i*43+6),t=field?(f.age*(.75+q*.35)+z)%1:clamp((p-z*.12)/(.68+q*.31)),a=Math.sin(Math.PI*t)**.85;
   const px=x+(q-.5)*rx*1.75+t*b*.18,py=y+(z-.5)*ry*1.6-b*(1-t)*(.24+q*.78);
   puff(c,px,py,b*.20,b*.065,ice,a*.71,.42,'grain');
   if(i%5===0)metal(c,px,py,b*(.025+q*.031),t+q,ice,a*.88);
  }
 }
 function flowers(c,f,mode){
  const {x,y,b,p,k}=local(f),sustained=mode==='vines'||mode==='thorn'||mode==='sleep',cols=mode==='sleep'?[violet,rose,white]:mode==='weak'?[rose,violet,moss]:[moss,emerald,lime];
  if(!sustained){burst(c,f,{cols,leaf:mode!=='weak',smoke:true,height:.39,spread:.67,count:21});return;}
  for(let i=0;i<(f.low?7:15);i++){
   const q=r(k+i*31),z=r(k+i*13+2),u=(f.age*(mode==='sleep'?.38:.86)+z)%1,angle=i*2.39996+u*2.25,px=x+Math.cos(angle)*b*(.27+q*.23),py=y-b*(mode==='sleep'?.38+u*.72:.09+u*.19)+Math.sin(angle)*b*.12;
   const a=Math.sin(Math.PI*u)*.68;
   if(mode==='sleep')puff(c,px,py,b*.13,b*.10,cols[i%3],a,0,'grain');
   else metal(c,px,py,b*(.038+.045*q),angle+u*4,cols[i%3],a,true);
  }
 }
 function ward(c,f,mode){
  const {x,y,b,p,k,dir}=local(f),cx=x+dir*b*.23,cy=y-b*.45;
  if(mode==='absorb'){
   const t=p,hot=1-clamp(t/.27);
   flash(c,cx,cy,b*.37,b*.30,steel,hot*.75);burst(c,f,{cols:[gold,silver,steel],shard:true,sparks:true,spread:.62,height:.22,count:19});return;
  }
  const active=mode==='hold',a=active?.45:Math.sin(Math.PI*p)*.80,cycle=active?(f.age*.7)%1:ease(p);
  // Specular streaks travel along shield face, not around a whole circular ring.
  for(let i=0;i<(f.low?3:6);i++){
   const z=(cycle+i*.19)%1,yy=cy+(z-.5)*b*.79,xx=cx+dir*b*(.16-Math.abs(z-.5)*.20),len=b*(.05+.17*r(k+i));puff(c,xx,yy,len,b*.092,i%2?gold:steel,a*.55,.38*dir,'grain');
  }
  if(!active)burst(c,f,{cols:[gold,steel,white],shard:true,sparks:true,spread:.48,height:.35,count:12,start:.1,flash:.25});
 }
 function holy(c,f,mode){
  const {x,y,b,p,k}=local(f),slow=mode==='slow';
  const phase=slow?(f.age*.4)%1:p;
  for(let i=0;i<(f.low?6:17);i++){
   const z=r(k+i*23),q=r(k+i*31+2),t=slow?(f.age*(.31+q*.28)+z)%1:clamp((phase-z*.17)/(.70+q*.30)),a=Math.sin(Math.PI*t)**.8,col=i%3?gold:lime,xx=x+(q-.5)*b*.72+Math.sin(t*5+i)*b*.08,yy=y-b*(.20+t*(mode==='verdict'?1.25:.86));
   if(mode==='verdict'){const py=y-b*1.05+b*.90*ease(t);line(c,xx,py-b*.23,xx,py,b*.016,silver,a*.8);puff(c,xx,py,b*.11,b*.15,gold,a*.65,0,'grain');}
   else {puff(c,xx,yy,b*.10,b*.14,col,a*.85,0,'grain');puff(c,xx,yy,b*.038,b*.047,white,a*.9,0,'grain');}
  }
  if(!slow&&mode==='quick')flash(c,x,y-b*.42,b*.42,b*.62,white,Math.sin(Math.PI*p)*.3);
 }
 function music(c,f,mode){
  const {x,y,b,p,k,dir}=local(f),hold=mode==='chord',cols=[gold,teal,rose];
  for(let i=0;i<(f.low?5:13);i++){
   const z=r(k+i*31),q=r(k+i*13),t=hold?(f.age*.66+z)%1:clamp((p-z*.15)/(.62+q*.33)),a=Math.sin(Math.PI*t),ang=i*2.39996+2*t,px=x+Math.cos(ang)*b*(.25+.24*t),py=y-b*(.28+.57*t)+Math.sin(ang)*b*.12;
   puff(c,px,py,b*.09,b*.09,cols[i%3],a*.78,0,'grain');line(c,px,py,px+b*.028*dir,py-b*.10,b*.009,cols[i%3],a*.78);
  }
 }
 function sea(c,f,mode){
  const {x,y,b,p,k,dir}=local(f),ship=mode==='ship';
  if(ship&&f.footprint?.length){
   // Stern wake follows the engine's projected hull instead of a separate aoe.
   const pts=f.footprint;
   for(let i=0;i<(f.low?8:20);i++){const q=r(k+i*39),z=r(k+i*29+2),t=(f.age*(.88+q*.62)+z)%1,base=pts[i%pts.length],px=base[0]+x-(f.from?.[0]??x)-dir*b*.38*t,py=base[1]+y-(f.from?.[1]??y)+(z-.5)*b*.20*t;
    puff(c,px,py,b*(.11+.16*q),b*.11,ice,Math.sin(Math.PI*t)*.54,0,'mist');}
  }else burst(c,f,{cols:mode==='rum'?[white,gold,ice]:[teal,ice,white],smoke:true,spread:mode==='rum'?.55:.87,ry:.35,height:mode==='rum'?.24:.42,count:mode==='rum'?16:25});
 }
 function machine(c,f,mode){const {x,y,b,p,k}=local(f);
  if(mode==='muzzle'){flash(c,x,y,b*.40,b*.24,amber,(1-p)**2*.95);burst(c,f,{cols:[white,copper,amber],sparks:true,smoke:true,height:.16,spread:.50,count:15,lift:0,flash:.1});}
  else burst(c,f,{cols:[steel,copper,amber,white],shard:true,sparks:true,smoke:true,spread:.85,area:mode==='blast',ground:mode==='blast'||mode==='deploy',height:.43,count:28});
 }
 function toxin(c,f,mode){
  const {x,y,b,p,k}=local(f);
  if(mode==='burst'){burst(c,f,{cols:[moss,emerald,lime,violet],smoke:true,height:.62,spread:.99,count:34,flash:.25});return;}
  for(let i=0;i<(f.low?6:14);i++){const q=r(k+i*29),z=r(k+i*17),t=(f.age*(.56+.20*q)+z)%1,xx=x+(q-.5)*b*.70,yy=y-b*(.14+t*.92),a=Math.sin(Math.PI*t)**.8;
   puff(c,xx,yy,b*(.15+.18*t),b*.15,i%3?emerald:lime,a*.67,q,'mist');}
 }
 const providers={
  'warden-execution':(c,f)=>cut(c,f,[violet,silver,deepViolet],false),
  'warden-execution-kill':(c,f)=>burst(c,f,{cols:[violet,rose,silver],shard:true,smoke:true,spread:.69,count:24}),
  'sword-counter-cut':(c,f)=>cut(c,f,[silver,steel],false),'sword-flurry-cut':(c,f)=>cut(c,f,[silver,steel],false),
  'sword-strike':(c,f)=>cut(c,f,[silver,steel],false),'sword-flash':(c,f)=>cut(c,f,[silver,steel],false),'sword-counter':(c,f)=>cut(c,f,[silver,gold],false),
  'axe-cleave':(c,f)=>cut(c,f,[gold,steel,amber],true),'axe-spin-tick':(c,f)=>burst(c,f,{cols:[steel,amber,gold],shard:true,sparks:true,smoke:true,area:true,ground:true,height:.27,count:24}),
  'axe-spin':(c,f)=>{const {x,y,b,k}=local(f);for(let i=0;i<(f.low?8:21);i++){const t=(f.age*(1.1+r(k+i)*.45)+r(k+i*7))%1,a=i*2.39996+f.age*8,rr=.47+.50*t,xx=x+Math.cos(a)*f.rX*rr,yy=y+Math.sin(a)*f.rY*rr-b*.15;puff(c,xx,yy,b*.22,b*.065,i%3?steel:gold,Math.sin(Math.PI*t)*.72,a+Math.PI/2,'grain');}},
  'hunter-pierce':(c,f)=>{const t=clamp(f.age/f.duration),dx=f.to[0]-f.from[0],dy=f.to[1]-f.from[1],D=Math.hypot(dx,dy)||1,side=f.laneSide||[-dy/D*f.body*.32,dx/D*f.body*.32],angle=Math.atan2(dy,dx),tail=Math.min(t*D,f.body*1.45);for(let i=0;i<(f.low?6:14);i++){const q=r(f.key+i*29),z=r(f.key+i*43),p=(t*3.2+q)%1,at=Math.max(0,t-tail*p/D),k=(z*2-1)*.88*Math.sin(Math.PI*p),x=f.from[0]+dx*at+side[0]*k,y=f.from[1]+dy*at+side[1]*k; puff(c,x,y,f.body*(.12+.18*q),f.body*(.035+.055*z),i%4?emerald:silver,Math.sin(Math.PI*p)*Math.sin(Math.PI*t)*.58,angle,'mist');}},'hunter-impact':(c,f)=>burst(c,f,{cols:[emerald,lime,steel],leaf:true,sparks:true,spread:.62,count:20}),
  'hunter-rain-land':(c,f)=>burst(c,f,{cols:[emerald,lime,steel],leaf:true,sparks:true,ground:true,height:.48,count:21}),
  'gunslinger-impact':(c,f)=>burst(c,f,{cols:[white,steel,copper,amber],smoke:true,sparks:true,shard:true,height:.31,spread:.67,count:25}),
  'ember-orb-hit':(c,f)=>burst(c,f,{cols:[white,amber,fire],smoke:true,sparks:true,height:.57,spread:.86,count:28}),
  'ice-shatter':(c,f)=>frost(c,f,'shatter'),'ice-field':(c,f)=>frost(c,f,'field'),'ice-cooling':(c,f)=>frost(c,f,'cool'),'ice-cooling-tick':(c,f)=>frost(c,f,'shatter'),'ice-field-tick':(c,f)=>frost(c,f,'shatter'),
  'wind-line':(c,f)=>breeze(c,f,'line'),'wind-vortex':(c,f)=>breeze(c,f,'vortex'),'wind-burst':(c,f)=>breeze(c,f,'burst'),
  'druid-thorn-aura':(c,f)=>flowers(c,f,'thorn'),'druid-vines':(c,f)=>flowers(c,f,'vines'),'druid-thorn-snap':(c,f)=>flowers(c,f,'snap'),
  'blossom-weak':(c,f)=>flowers(c,f,'weak'),'blossom-sleep-target':(c,f)=>flowers(c,f,'sleep'),'blossom-sleep-pollen':(c,f)=>flowers(c,f,'sleep'),
  'paladin-ward':(c,f)=>ward(c,f,'new'),'paladin-dome':(c,f)=>ward(c,f,'new'),'paladin-ward-keep':(c,f)=>ward(c,f,'hold'),'ward-absorb-v6':(c,f)=>ward(c,f,'absorb'),
  'nightwatch-challenge':(c,f)=>burst(c,f,{cols:[gold,amber,steel],smoke:true,sparks:true,spread:.64,count:19}),
  'nightwatch-quake':(c,f)=>burst(c,f,{cols:[gold,steel,amber],area:true,ground:true,smoke:true,shard:true,sparks:true,height:.46,count:36}),
  'nightwatch-quake-hit':(c,f)=>burst(c,f,{cols:[gold,white,steel],sparks:true,shard:true,spread:.55,count:19}),
  'cleric-verdict':(c,f)=>holy(c,f,'verdict'),'cleric-skill':(c,f)=>holy(c,f,'quick'),'cleric-regen':(c,f)=>holy(c,f,'slow'),
  'bard-march':(c,f)=>music(c,f,'march'),'bard-chord':(c,f)=>music(c,f,'chord'),'bard-chord-beat':(c,f)=>music(c,f,'beat'),
  'captain-ship':(c,f)=>sea(c,f,'ship'),'captain-ship-hit':(c,f)=>sea(c,f,'hit'),'captain-rum':(c,f)=>sea(c,f,'rum'),'captain-rum-burst':(c,f)=>sea(c,f,'rum'),'captain-ship-rum':(c,f)=>sea(c,f,'rum'),
  'mech-deploy':(c,f)=>machine(c,f,'deploy'),'mech-burst':(c,f)=>machine(c,f,'blast'),'mech-muzzle':(c,f)=>machine(c,f,'muzzle'),'mech-impact':(c,f)=>machine(c,f,'impact'),
  'witch-rejuvenation':(c,f)=>holy(c,f,'slow'),'witch-burst':(c,f)=>toxin(c,f,'burst'),'witch-poison':(c,f)=>toxin(c,f,'poison')
 };
 const excluded=["warden-","sword-","mech-","paladin-","nightwatch-","cleric-","bard-","ward-absorb-v6","ice-","hunter-"];function draw(c,f){if(f.cue!=='hunter-pierce'&&excluded.some(k=>f.cue.startsWith(k)))return false;const fn=providers[f.cue];if(!fn)return false;c.save();fn(c,f);c.restore();return true}
 function fireFront(c,x,y,b,t,dir,a,low){
  for(let i=0;i<(low?10:27);i++){const q=r(i*13),z=r(i*47+2),u=(t*(.8+q*.4)+z)%1,px=x-dir*b*(.11+u*.50),py=y+(q-.5)*b*.78-b*u*.18,fade=Math.sin(Math.PI*u)*a;
   puff(c,px,py,b*(.12+.22*u),b*(.16+.16*u),i%3?amber:fire,fade*.73,-dir*.37,'mist');line(c,px+dir*b*.045,py+b*.03,px,py-b*.08,b*.012,white,fade*.55);}
  return true;
 }
 root.PaperVfxV7=Object.freeze({draw,fireFront,cues:Object.freeze(Object.keys(providers)),covers:cue=>(cue==='hunter-pierce'||!excluded.some(k=>cue.startsWith(k)))&&Object.hasOwn(providers,cue)});
})(typeof window!=='undefined'?window:globalThis);