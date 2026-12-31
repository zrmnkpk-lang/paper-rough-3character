/* Enemy ultimates. Ink is local to the caster or a confirmed recipient, never an aim reticle.
   Ch. I: sap / moss / bronze; Ch. II: iron / copper / soot; Ch. III: ash / violet / old gold. */
(function(g){
 'use strict';
 const ink=g.PaperLiveInk=g.PaperLiveInk||{},T=2*Math.PI,limit=v=>Math.max(0,Math.min(1,v));
 const chapter=[
  ['#34372b','#585b3a','#a8a96d','#e8d09c'],['#30313b','#785044','#bc856b','#f3cf9b'],['#332d41','#705365','#b08eae','#eee1bf']];
 const special={
  bastion:['#28352f','#455b4c','#a18e64','#ead3a0'],
  boss:['#292844','#514d77','#a5a4cd','#f6efd9'],
  regent:['#453044','#8f483b','#dc9657','#fff1b5']
 };
 // Distinguish the weapon/material actually described by the enemy card within one mechanics family.
 function family(card){
  if(!card?.ult)return null;
  if(card.ult.kind==='bishopMoon')return null;
  if(card.tier==='boss')return ({bastion:'gatefall',boss:'moonfall',regent:'cinders'})[card.id];
  switch(card.ult.kind){
   case 'shield':return 'plates';
   case 'weak':return card.art==='hound'?'fang':'quill';
   case 'mark':return card.art==='archer'?'quill':'lance';
   case 'stun':return card.id==='rootstalker'?'roots':card.id==='bell-minder'?'bell':/scribe|^seer$/.test(card.id)?'parchment':'shroud';
   case 'area':return card.art==='moth'?'pollen':card.id==='marsh-caller'?'mire':'sweep';
   case 'heal':return 'elixir';
   case 'anthem':return 'chorus';
   default:return null;
  }
 }
 const card=id=>g.PaperEnemyUltimateInk.catalog()?.[id];
 const selector=(spec,type)=>{const k=family(spec);return k?'foe-ult-'+k+'-'+type:null};
 function contact(spec,e){
  if(!spec||e.action!=='ult'||e.dot||e.reflect)return null;
  if(e.kind==='hit'&&(e.delta<0||e.shieldDelta<0))return selector(spec,'strike');
  if(e.kind==='shield'&&e.shieldDelta>0&&spec.ult.kind==='shield'||
    ['heal','vitals'].includes(e.kind)&&e.delta>0&&spec.ult.kind==='heal'||
    e.kind==='anthem'&&spec.ult.kind==='anthem')return selector(spec,'gain');
  return null;
 }
 const r=i=>{const n=Math.sin(i*41.313+2.1)*8321.37;return n-Math.floor(n)};
 function grad(c,x1,y1,x2,y2,p){
  const v=c.createLinearGradient(x1,y1,x2,y2);p.forEach((s,i)=>v.addColorStop(i/(p.length-1),s));return v
 }
 // A tapered gouache stroke with a dry edge. Work is in body heights; no full-screen flash.
 function swash(c,p,pts,w){
  const [x,y,cx,cy,ex,ey]=pts,dx=ex-x,dy=ey-y,l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx+nx,cy+ny,ex,ey);c.quadraticCurveTo(cx-nx*.45,cy-ny*.45,x,y);
  c.fillStyle=grad(c,cx-nx,cy-ny,cx+nx,cy+ny,[p[0],p[1],p[2],p[3]]);c.fill();
  c.beginPath();c.moveTo(x+.02*dx,y+.02*dy);c.quadraticCurveTo(cx+nx*.75,cy+ny*.75,ex,ey);
  c.strokeStyle=p[3];c.lineWidth=.008;c.stroke();
 }
 function line(c,ps,color,w){
  c.beginPath();c.moveTo(ps[0],ps[1]);for(let i=2;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);
  c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke()
 }
 function shard(c,p,x,y,s,a){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-s,-s*.29);c.lineTo(s*.75,-s*.13);c.lineTo(s*.3,s*.56);c.lineTo(-s*.5,s*.47);c.closePath();
  c.fillStyle=grad(c,-s,-s*.4,s*.2,s*.5,[p[3],p[2],p[1],p[0]]);c.fill();c.restore()
 }
 function soot(c,p,x,y,rx,ry,a){
  if(a<.01||rx<.001||ry<.001)return;
  c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=a;const h=c.createRadialGradient(0,0,0,0,0,1);h.addColorStop(0,p[1]);h.addColorStop(.46,p[2]+'9b');h.addColorStop(1,p[2]+'00');c.fillStyle=h;c.fillRect(-1,-1,2,2);c.restore()
 }
 function debris(c,f,p,t,n,x,y,wide,height){
  const count=f.low?Math.ceil(n*.55):n;for(let i=0;i<count;i++){
   const h=r(f.key+i*11),d=(r(f.key+i*7+12)-.5)*2;
   shard(c,p,x+d*wide*t,y-t*(1.2-t)*height*(.3+h)+t*t*.17,(.013+.022*h)*(1-t*.68),d*4*t)
  }
 }

 // Exact shield silhouette and hammered copper texture cropped from the approved Gate Captain portrait.
 // The fallback retains its notched battlement and gate sigil even before the texture decodes.
 let shieldArt;
 function shield(c,b,k,shade){
  if(!shieldArt&&typeof Image!=='undefined'){shieldArt=new Image();shieldArt.decoding='async';shieldArt.src='assets/combat-vfx/gatekeeper-tower-shield.webp?v=gate1'}
  c.save();c.scale(b*k,b*k);c.rotate(-.075);
  const w=.47,h=1.22;
  if(shieldArt?.complete&&shieldArt.naturalWidth)c.drawImage(shieldArt,-w/2,-h,w,h);
  else{
   const pts=[[-.21,-h],[-.13,-h],[-.13,-1.13],[-.05,-1.13],[-.05,-h],[.07,-h],[.07,-1.13],[.15,-1.13],[.15,-h],[.23,-1.20],[.22,-.18],[.075,0],[-.22,-.21]];
   c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
   c.fillStyle=grad(c,-.22,-.74,.24,-.66,['#59402d','#a18555','#304a43','#66563a']);c.fill();c.strokeStyle='#e0bd85';c.lineWidth=.016;c.stroke();
   line(c,[-.08,-.81,-.08,-.62,.07,-.64,.07,-.8], '#c5a26b',.028);
  }
  // A sliding glint catches the facing edge; leave the green copper visible, not an opaque aura.
  c.globalAlpha*=shade;line(c,[-.202,-1.03,-.192,-.24,.071,-.022],'#ffe5ae',.015);
  line(c,[-.177,-.68,-.176,-.29,-.083,-.22],'#fff2c5',.007);
  c.restore();
 }
 const metal=['#293a35','#526851','#c39655','#ffdf9b'];
 function chargeWind(c,f){
  const t=f.still?.68:f.phase,we=Math.sin(Math.PI*t);
  const b=f.body; c.save();c.translate(f.p[0]+f.dir*b*(.16+.11*t),f.p[1]);c.scale(f.dir,1);
  // The raised, widening shield replaces the old gate-slam windup.
  shield(c,b,.65+.39*(1-(1-t)**2),.45+.5*we);
  if(!f.still){
   for(let j=0;j<(f.low?3:6);j++){const a=(t+r(f.key+j))%1;
    line(c,[-b*(.49+.15*a),-b*(.18+.12*j),-b*(.21+.09*a),-b*(.17+.12*j)],'#b2c59d',b*.009*(1-a));}
  }
  c.restore();
 }
 function gateContact(c,f){
  const t=f.still?.37:f.phase,b=f.body; c.save();c.translate(f.p[0],f.p[1]-b*.42);c.scale(f.dir*b,b);
  c.globalAlpha=Math.max(0,1-t);
  for(let j=0;j<(f.low?6:13);j++){const a=r(f.key+j)*T,d=.15+t*(.34+.43*r(f.key+97+j));
   swash(c,metal,[Math.cos(a)*d*.51,Math.sin(a)*d*.45,Math.cos(a)*d*.82,Math.sin(a)*d*.69,Math.cos(a)*d,Math.sin(a)*d*.83],.010+.012*(1-t));}
  soot(c,metal,0,0,.28*(1-t)+.02,.21,.58*(1-t));c.restore();
 }
 function gateSpecial(c,f){
  if(!['gate-guard-link','gate-shield-slam','gate-charge','gate-charge-pause','gate-brake'].includes(f.cue))return false;
  const b=f.body,t=f.still?.4:f.phase,[x,y]=f.p;c.save();
  if(f.cue==='gate-guard-link'){
   const [ax,ay]=f.from,[bx,by]=f.to,dy=b*.32,fade=(1-t)**.65;
   const lift=Math.min(b*.28,Math.hypot(bx-ax,by-ay)*.15);
   const point=q=>[ax+(bx-ax)*q,ay+(by-ay)*q-dy-Math.sin(Math.PI*q)*lift];
   const p0=point(0),p1=point(1),end=point(t);
   c.globalAlpha=fade*.42;c.beginPath();c.moveTo(...p0);c.quadraticCurveTo((ax+bx)*.5,(ay+by)*.5-dy-lift*1.65,...p1);c.strokeStyle='#e1c093';c.lineWidth=Math.max(1,b*.012);c.stroke();
   c.globalAlpha=fade;const prev=point(Math.max(0,t-.20));line(c,[...prev,...end],'#fff0c2',b*.031);
   for(let j=0;j<3;j++){const p=point(Math.max(0,t-j*.075));shard(c,metal,p[0],p[1],b*(.045-j*.009),-.7+t*.7);}
  }else if(f.cue==='gate-shield-slam'){
   const q=1-(1-t)**2.3;
   c.translate(x,y);
   // Distances use the same x/y world-to-board scales as the combat radius, not sprite width.
   for(let j=0;j<(f.low?8:15);j++){const a=(j+r(f.key+j)*.35)*T/(f.low?8:15),z=Math.max(0,(q-.10)*1.04),side=r(f.key+j*3)-.5;
    c.globalAlpha=(1-t)**.8*.91;const px=h=>Math.cos(a+side*h*.19)*f.rX*h,py=h=>Math.sin(a+side*h*.19)*f.rY*h;
    line(c,[px(.06),py(.06),px(z*.42),py(z*.42),px(z*.59)+side*b*.095,py(z*.59),px(z*.91),py(z*.91)],'#6b533f',Math.max(1,b*.022*(1-t)));
    if(j%2===0&&z>.28)line(c,[px(z*.59),py(z*.59),px(z*.73)-side*b*.16,py(z*.73)+b*.029],metal[3],b*.009);
   }
   for(let i=0;i<(f.low?13:26);i++){const a=T*i/(f.low?13:26)+r(f.key+i)*.12,h=r(f.key+i*3+2);
    const xx=Math.cos(a)*f.rX*q*(.77+.18*h),yy=Math.sin(a)*f.rY*q*(.77+.18*h);
    c.globalAlpha=.75*(1-t);soot(c,metal,xx,yy-b*.053,b*(.09+.11*h)*(.50+t),b*(.063+.04*h),.66);
    const fall=b*Math.sin(Math.PI*t)*(.08+.30*h);
    shard(c,metal,xx,yy-fall,b*(.015+h*.020)*(1-t*.53),a+t*(1+h)*2.3);}
   c.globalAlpha=.72*(1-t);
   for(let j=0;j<4;j++){c.beginPath();c.ellipse(0,0,Math.max(.1,f.rX*q),Math.max(.1,f.rY*q),0,j*T/4+.11,j*T/4+1.17);
    c.strokeStyle=j%2?'#d1b486':'#d6c9a9';c.lineWidth=b*.014*(1-t)+.5;c.stroke();}
   // The compact initial plunge reads independently of the wider impact.
   if(t<.41){c.save();c.scale(f.dir,1);c.translate(b*.20,-b*.05*(1-t/.41));c.globalAlpha=1-t/.41;shield(c,b,.68,.8);c.restore();}
  }else if(f.cue==='gate-charge'||f.cue==='gate-charge-pause'){
   const dx=f.to[0]-f.from[0],dy=f.to[1]-f.from[1],dist=Math.hypot(dx,dy)||1,ux=dx/dist,uy=dy/dist;
   const paused=f.cue==='gate-charge-pause',bump=f.still||paused?0:Math.sin(f.age*27)*b*.013,travel=Math.min(Math.hypot(x-f.from[0],y-f.from[1]),b*1.05);
   // A pressure front is the leading arc of the *projected world circle*. Never paint an entire lane ahead of the boss.
   const a=Math.atan2(dy/f.rY,dx/f.rX);c.translate(x,y);
   if(!paused){
   for(let j=0;j<(f.low?5:9);j++){const cycle=f.still?.5:(f.age*2.2+r(j+f.key))%1,theta=a-.94+j*1.88/(f.low?4:8);
    const xx=Math.cos(theta)*f.rX*(.77+.22*cycle),yy=Math.sin(theta)*f.rY*(.77+.22*cycle);
    c.globalAlpha=(1-cycle)*.58;soot(c,metal,xx,yy,b*(.10+.15*cycle),b*(.06+.08*cycle),.58);
   }
   for(let i=0;i<(f.low?6:13);i++){const z=(r(i+f.key)+(f.still?0:f.age*2))%1;
    const side=(r(i*17+95)-.5)*b*.51,xx=-ux*travel*z-uy*side,yy=-uy*travel*z+ux*side*.37;
    c.globalAlpha=(1-z)*.68;soot(c,metal,xx,yy,b*(.07+.13*z),b*.072,.68);
    if(i%3===0)shard(c,metal,xx,yy-b*.10*Math.sin(z*Math.PI),b*.025,z*3+i);}
   }
   c.globalAlpha=1;c.translate(ux*b*.29,uy*b*.18+bump);c.scale(f.dir,1);shield(c,b,1.03,.68+.20*Math.cos(f.age*14));
  }else{
   c.translate(x,y);c.globalAlpha=1-t;for(let j=0;j<(f.low?6:13);j++){const a=r(f.key+j)*T,h=r(f.key+89+j);
    const x1=Math.cos(a)*b*t*(.26+.25*h),y1=Math.sin(a)*b*t*.21;soot(c,metal,x1,y1,b*.14,b*.07,.64);
    shard(c,metal,x1,y1-b*Math.sin(t*Math.PI)*.19,b*.025*(1-t*.62),a+t*2);}
  }
  c.restore();return true;
 }

 function draw(c,f){
  if(ink.bishop?.(c,f)||ink.demonAssassin?.(c,f)||ink.swampWitch?.(c,f))return true;
  if(gateSpecial(c,f))return true;
  if(!f.cue.startsWith('foe-ult-'))return false;
  const spec=card(f.id),k=family(spec);if(!k)return false;
  const wind=f.cue.endsWith('-wind'),p=special[f.id]||chapter[spec.ch],u=f.still?(wind?.68:.36):f.phase;
  const ext=wind?u:1-(1-u)**2.5,exit=wind?1-u**6:(1-u**1.65);
  if(k==='gatefall'){if(wind)chargeWind(c,f);else gateContact(c,f);return true;}
  c.save();c.globalAlpha=limit(exit*(wind?Math.min(1,u*8+.18):1));
  const b=f.body*(wind&&spec.tier==='boss'?1.22:1);
  c.translate(f.p[0],f.p[1]);c.scale(b*f.dir,b);
  switch(k){
   case 'moonfall':{
    // Broken moon pulls slivers up the bishop's staff; on real hits a sickle of moonlight falls and splits.
    if(wind){
     const sx=.56,sy=-.83,sweep=.13*(1-u);
     soot(c,p,sx-.025,sy,.29,.37,.38);
     swash(c,p,[sx+.12+sweep,sy-.31,sx-.46,sy-.11,sx-.07-sweep,sy+.29],.143);
     swash(c,p,[sx-.045,sy+.32,sx+.13,sy+.24,sx+.22,sy+.11],.064);
     for(let j=0;j<4;j++)shard(c,p,sx+.17+u*.04,sy+.10-j*.072,.022+j*.004,-1.5+u);
    }else{
     const y=-.96+ext*.68;
     soot(c,p,-.08,y,.34,.35,.43);
     swash(c,p,[.39,y-.27,-.43,y-.16,-.20,y+.28],.18*(1-u*.5));
     swash(c,p,[-.17,y+.28,.01,y+.32,.11,y+.23],.042);
     for(let j=0;j<3;j++)swash(c,p,[.27+j*.044,y-.43-j*.05,.03+j*.035,y-.23,-.11+j*.055,y+.036],.014);
     debris(c,f,p,ext,8,-.08,-.27,.35,.37);
    }break
   }
   case 'cinders':{
    // Charred coronation silk and molten gilt unfold downwards in three unequal folds.
    for(let j=-1;j<=1;j++){
     const x=j*.16,span=wind?.43:.55;
     const y=wind?-.83-u*.18:-.96+ext*.36;
     const sx=wind?.41:0;
     soot(c,p,sx+x*1.5,y+span*.54,.115,.26,.40);
     swash(c,p,[sx+x*.3,y+.05,sx+x*1.85+Math.sin(u*3+j)*.065,y+span*.45,sx+x*2.05,y+span*(.89+.10*Math.cos(j*3))],.064+j*.009);
     if(!wind)swash(c,p,[x*2.0,y+.33,x*2.15+.06,y+.22,x*2.0+.10,y+.15],.024);
    }
    debris(c,f,p,wind?u:ext,wind?9:16,wind?.42:0,wind?-.80:-.30,.49,.68);break
   }
   case 'fang':{
    const x=wind?.30:0,y=wind?-.31:-.44,rel=wind?1-u:1-ext;
    for(const d of [-1,1])for(let j=0;j<3;j++){
     const z=x-.13+j*.11,a=y+d*(.065+rel*.16);
     swash(c,p,[z-.10,a+d*.10,z+.025,a+d*.09,z+.060,a-d*.027],.036);
    }break
   }
   case 'quill':case 'lance':{
    // At the wrist, tension compresses into a shaft. The existing true projectile remains the only projectile.
    const x=wind?.24:0,y=wind?-.52:-.40,d=wind?-.16*u:.37*ext;
    for(let j=0;j<(k==='lance'?3:4);j++){
     const s=j*.035;
     swash(c,p,[x-.30+d-s,y+s*.75,x-.06+d,y+s*.2,x+.21+d-s,y-.085+s*.38],j===0?.03:.012);
    }
    if(!wind)debris(c,f,p,ext,6,0,y,.23,.31);break
   }
   case 'sweep':{
    const x=wind?.18:0,y=wind?-.48:-.32,len=wind?.33:.59;
    for(let j=0;j<3;j++){const d=j*.055;
     swash(c,p,[x-len*.65,y-.21+d,x+len*(.08+ext*.9),y+.19+d,x+len*(.38+ext*.6),y-.10-ext*.17+d],.046-j*.010);
    }if(!wind)debris(c,f,p,ext,5,x,y+.13,.35,.25);break
   }
   case 'pollen':case 'mire':{
    const x=wind?.06:0,y=wind?-.45:-.26,n=f.low?5:10,reach=(wind?.13:.18)+(wind?.17:.34)*ext;
    for(let i=0;i<n;i++){
     const a=(i*.618+r(f.key)*.32)*T,h=r(i+f.key);const dx=Math.cos(a)*reach,dy=Math.sin(a)*reach*.39;
     soot(c,p,x+dx,y+dy-.12*ext,h*.10+.095,h*.10+.055,.32);
     if(k==='pollen')shard(c,p,x+dx*1.12,y+dy-ext*.2,.012+h*.021,a-u*2);
     else swash(c,p,[x+dx*.3,y+.12,x+dx*1.09,y-.04-h*.10,x+dx,y-.08-ext*.11],.022);
    }break
   }
   case 'roots':case 'shroud':case 'bell':case 'parchment':{
    const y=wind?-.44:-.20,x=wind?.15:0,spread=(wind?.23:.40)*(1-(wind?u:ext)*.46);
    for(let j=0;j<(k==='bell'?3:4);j++){
     const a=(j%2?1:-1),h=(wind?.24:.44)*(1-.09*j);
     if(k==='bell')swash(c,p,[x-spread,y-.04*j,x-.07,y-.25-ext*.14-j*.04,x+spread*1.2,y-.04*j],.018);
     else{
      swash(c,p,[x+a*spread,y+.08,x+a*spread*(1.75-ext),y-h*.43,x+a*.035*j,y-h],k==='parchment'?.064:k==='roots'?.033:.052);
      if(k==='roots')swash(c,p,[x+a*spread*.91,y-h*.36,x+a*spread*1.42,y-h*.47,x+a*spread*1.68,y-h*.44],.018);
     }
    }break
   }
   case 'plates':{
    const side=wind?.35:.39;for(let j=0;j<4;j++){
     const ang=-.94+j*.46,extent=wind?.62:.98,ax=side*Math.cos(ang),ay=-.41+side*Math.sin(ang),q=wind?u:ext;
     c.save();c.translate(ax+(1-q)*.18,ay);c.rotate(ang);
     swash(c,p,[0,-.15*extent,-.08*extent,.014,.016,.13*extent],.049);c.restore()
    }break
   }
   case 'elixir':{
    const x=wind?.24:0,y=wind?-.50:-.27,rad=.16+.12*ext;
    for(let j=0;j<(f.low?3:6);j++){
     const z=j*.17+.15,a=j*2.4+ext*1.5,dx=Math.cos(a)*rad,dy=wind?.10*z:-.36*ext*z;
     swash(c,p,[x+dx,y+dy+.06,x+dx+.013,y+dy,x+dx+.035,y+dy-.06-z*.035],.026*(1.1-z*.4));
    }break
   }
   case 'chorus':{
    const x=wind?.17:0,y=wind?-.57:-.38;
    for(let j=0;j<3;j++){
     const h=j*.067,s=.22+.29*ext;
     swash(c,p,[x-s,y+h+.1,x+Math.sin(u*4+j)*s*.38,y+h-.33,x+s,y+h-.12],.028-j*.004);
    }break
   }
  }
  c.restore();return true;
 }
 g.PaperEnemyUltimateInk={catalog:()=>typeof PaperEnemies!=='undefined'?PaperEnemies.cards:null,family,selector,contact};
 ink.enemyUlt=draw;
})(window);
