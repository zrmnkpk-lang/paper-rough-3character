/* Witchdoctor: wet venom, amber leafwork, and dark toxic blooms on the battle clock. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const cues=new Set(['witch-poison','witch-retaliate','witch-rejuvenation','witch-heal-pulse','witch-burst']);
 const leaf='181,217,123',lime='186,218,98',venom='121,166,76',sap='68,129,84',dark='39,61,46',black='31,38,35',teal='104,172,135',amber='248,204,121',ivory='247,238,180',violet='110,73,116';
 const clip=x=>Math.max(0,Math.min(1,x));
 const rgba=(col,a)=>'rgba('+col+','+clip(a)+')';
 function rand(i){const d=Math.sin(i*90.71+30.6)*43758.5453;return d-Math.floor(d);}
 function haze(c,x,y,rx,ry,color,a){
  if(rx<.5||ry<.5||a<.009)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(color,a));g.addColorStop(.46,rgba(color,a*.60));g.addColorStop(1,rgba(color,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,xx,yy,color,w,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=w;c.lineCap='round';c.strokeStyle=rgba(color,a);c.stroke();
 }
 function bead(c,x,y,s,color,a,angle=0,elongate=1.25){
  if(s<.4||a<.01)return;
  c.beginPath();c.ellipse(x,y,s,s*elongate,angle,0,T);
  const g=c.createRadialGradient(x-s*.3,y-s*.4,0,x,y,s*elongate);
  g.addColorStop(0,rgba(ivory,a*.95));g.addColorStop(.34,rgba(color,a*.96));g.addColorStop(1,rgba(dark,a*.78));
  c.fillStyle=g;c.fill();
 }
 function blade(c,x,y,size,w,angle,a){
  if(size<.5||a<.01)return;
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-size*.12,-w*.74,size*.53,-w,size,-w*.17);
  c.bezierCurveTo(size*.64,w*.43,size*.21,w*.74,0,0);c.closePath();
  const g=c.createLinearGradient(0,w,size,-w);g.addColorStop(0,rgba(dark,a*.89));g.addColorStop(.37,rgba(sap,a));g.addColorStop(.72,rgba(leaf,a));g.addColorStop(1,rgba(amber,a*.98));c.fillStyle=g;c.fill();
  line(c,0,0,size*.85,-w*.15,amber,Math.max(.54,size*.034),a*.72);
  c.restore();
 }
 function poison(c,f,p){
  const [x,z]=f.p,b=f.body,y=z-b*.31,dissolve=(1-p)**1.42,grow=.23+.77*(1-(1-p)**3);
  const reactive=f.cue==='witch-retaliate';
  haze(c,x,y,b*(.25+.24*grow),b*(.23+.30*grow),reactive?violet:dark,dissolve*.63);
  haze(c,x,y-b*.09,b*.28*grow,b*.43*grow,venom,dissolve*.58);
  if(reactive){
   const vx=f.to[0]-f.from[0],vy=f.to[1]-f.from[1],reach=Math.hypot(vx,vy);
   if(reach>1&&p<.71){
    const move=clip(p*1.8);
    for(let j=0;j<7;j++){
     const d=clip(move-j*.085),xx=f.from[0]+vx*d,yy=f.from[1]+vy*d-b*(.31+Math.sin(d*Math.PI)*.24),w=b*(.058-j*.0055);
     bead(c,xx,yy,w,j%3?lime:violet,clip(1-j*.135)*clip(1-p*.9),Math.atan2(vy,vx)+Math.PI/2);
    }
   }
  }
  for(let i=0;i<(f.low?9:17);i++){
   const a=rand(f.key+i*13),z=rand(f.key+i*9+4),l=(a-.5)*(1.10+grow*.67),rise=(.13+z*.63)*p;
   const xx=x+l*b*.44+Math.sin(p*3.6+i)*b*.068,yy=y-b*rise+Math.cos(i)*b*(.07+z*.16);
   if(i%2===0)haze(c,xx,yy,b*(.058+a*.12),b*(.052+z*.15),i%3?venom:sap,dissolve*.47);
   else bead(c,xx,yy,b*(.012+z*.021),i%3===1?lime:teal,dissolve*.87,(a-.5)*2);
  }
 }
 function rejuvenate(c,f,p){
  const [x,y]=f.p,b=f.body,low=f.low,still=f.still,grow=clip(f.age*2.9+.14),tail=clip((f.duration-f.age)*2+.03),a=grow*tail;
  const drift=still?0:f.age,breath=.78+.22*Math.cos(drift*T*.58);
  haze(c,x,y-b*.12,b*.45,b*.26,sap,a*.35*breath);
  haze(c,x,y-b*.32,b*.35,b*.51,amber,a*.19*breath);
  // Stems circle up from the ground and stay on the actual protected ally.
  for(let j=0;j<3;j++){
   const side=j===1?1:-1,reach=b*(.24+.052*j),h=b*(.53+.11*j)*grow,offset=Math.sin(drift*1.37+j)*b*.048;
   const sx=x+side*b*(.14+j*.033),sy=y-b*.04;
   c.beginPath();c.moveTo(sx,sy);c.bezierCurveTo(sx+side*reach,sy-h*.22,sx+offset-side*reach*.14,sy-h*.66,sx+offset+side*reach*.44,sy-h);
   const g=c.createLinearGradient(sx,sy,sx,sy-h);g.addColorStop(0,rgba(dark,a*.70));g.addColorStop(.39,rgba(sap,a*.72));g.addColorStop(1,rgba(amber,a*.93));
   c.strokeStyle=g;c.lineWidth=Math.max(.75,b*.015);c.stroke();
   for(let i=0;i<(low?3:5);i++){
    const t=(i+.85)/5.8,xx=sx+Math.sin(t*3.2)*side*reach*.52+offset*t,yy=sy-h*t;
    blade(c,xx,yy,b*(.088+.057*(i%2))*grow,b*.046,side>0?-.70+(i%2)*1.54:Math.PI+.65-(i%2)*1.62,a*(.64+.13*(j%2))*breath);
   }
  }
  for(let i=0;i<(low?5:10);i++){
   const n=rand(f.key+i*19),a0=i*T/10+drift*.86,q=(n+drift*.45)%1,xx=x+Math.cos(a0)*b*(.27+q*.14),yy=y-b*(.21+q*.60);
   bead(c,xx,yy,b*(.009+n*.017),amber,a*(1-q)*.89,a0,1.05);
  }
 }
 function pulse(c,f,p){
  const [x,z]=f.p,b=f.body,y=z-b*.37,a=(1-p)**1.23;
  haze(c,x,y,b*(.23+.17*p),b*(.24+.28*p),amber,a*.59);
  for(let i=0;i<6;i++){
   const n=rand(f.key+i*8),theta=i*T/6+p*.77;
   const xx=x+Math.cos(theta)*b*(.10+.19*p),yy=y-b*(.15+p*(.12+n*.49));
   blade(c,xx,yy,b*.085,b*.033,theta,a*.92);
  }
 }
 function burst(c,f,p){
  const [x,z]=f.p,b=f.body,y=z-b*.09,fade=(1-p)**1.32,open=1-(1-p)**2.7;
  haze(c,x,y,b*(.32+open*.77),b*(.16+open*.22),black,fade*.75);
  haze(c,x,y-b*.29,b*(.28+open*.49),b*(.36+open*.60),teal,fade*.72);
  haze(c,x,y-b*.35,b*.24,b*.46,lime,fade**3*.93);
  const stored=Math.min(4,Number(f.bonus)||0),gather=clip((.24-p)*6),tail=(1-p)**1.25;
  if(stored){
   // Collapse only the poison the engine credited to this caster before
   // the existing wet bloom; this is not a new lingering status.
   for(let i=0;i<stored+2;i++){
    const v=rand(f.key+i*19),s=i%2?1:-1,dx=s*b*(.19+.31*v)*gather,dy=b*(.14+.43*v)*gather;
    const xx=x+dx,yy=y-b*.34-dy;
    if(!f.still&&gather>0){
     c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx-dx*.43,yy+b*.14,x,y-b*.25);
     c.lineCap='round';c.lineWidth=b*(.008+.013*v);c.strokeStyle=rgba(venom,tail*gather*.87);c.stroke();
    }
    bead(c,xx,yy,b*(.015+.022*v),stored>2?lime:teal,tail*(.54+v*.31),(i-2)*.39,1.34);
   }
  }
  const max=f.still?9:f.low?13:24;
  for(let i=0;i<max;i++){
   const k=rand(f.key+i*24),v=rand(f.key+i*37+4),dir=i*T/max+k*.39;
   const dx=Math.cos(dir)*b*(.24+k*.73)*open,dy=Math.sin(dir)*b*(.13+v*.26)*open,xx=x+dx,yy=y+dy-b*(.11+k*.76)*Math.sin(p*Math.PI*.88);
   if(i%2===0){
    haze(c,xx,yy,b*(.105+k*.17),b*(.084+v*.20),i%3?dark:violet,fade*(.38+k*.32));
    haze(c,xx,yy-b*.07,b*(.08+v*.13),b*(.12+k*.17),i%3?venom:teal,fade*.55);
   }else{
    c.beginPath();c.moveTo(x+dx*.61,y+dy*.43);c.quadraticCurveTo(x+dx*.95,yy-b*.10,xx,yy);
    c.strokeStyle=rgba(i%3?lime:teal,fade*.86);c.lineWidth=Math.max(.76,b*(.012+k*.012));c.stroke();
    bead(c,xx,yy,b*(.013+k*.033),i%3===1?lime:teal,fade*.87,dir+Math.PI/2);
   }
  }
  // Spatter stays at ground contact and narrows into damp torn paper flecks:
  // no generic ground circle.
  const N=f.still?4:f.low?7:13;
  for(let i=0;i<N;i++){
   const q=rand(f.key+i*17+41),v=rand(f.key+i*38+27),side=i%2?1:-1;
   const xx=x+side*b*(.20+.62*q)*open, yy=y+b*(v-.48)*.21*open;
   blade(c,xx,yy,b*(.014+.075*q)*tail,b*.024,side>0?.19:-3.04,fade*(.47+.37*v));
  }
 }
 layers.witchdoctor=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const p=clip(f.age/f.duration);
  if(f.cue==='witch-rejuvenation')rejuvenate(c,f,p);
  else if(f.cue==='witch-heal-pulse')pulse(c,f,p);
  else if(f.cue==='witch-burst')burst(c,f,p);
  else poison(c,f,p);
  return true;
 };
})(window);
