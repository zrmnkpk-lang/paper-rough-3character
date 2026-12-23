/* Clockwork standee effects, keyed to real summon and shot events. */
(function(scope){
 'use strict';
 const deck=scope.PaperLiveInk=scope.PaperLiveInk||{},TAU=Math.PI*2;
 const cues=new Set(['mech-deploy','mech-expire','mech-taunt','mech-muzzle','mech-shot','mech-impact','mech-burst']);
 const clamp=v=>Math.max(0,Math.min(1,v));
 const rand=i=>{const x=Math.sin(i*127.1+19.7)*43758.5453;return x-Math.floor(x)};
 const gold='236,170,95',white='255,237,193',bronze='168,94,54',gray='89,82,70',soot='47,38,38',teal='106,213,195';
 const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
 function cloud(c,x,y,rx,ry,rgb,a){
  if(rx<.3||ry<.3||a<.006)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,rgba(rgb,a));g.addColorStop(.37,rgba(rgb,a*.53));g.addColorStop(1,rgba(rgb,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,dx,dy,w,rgb,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.lineWidth=w;c.lineCap='round';c.strokeStyle=rgba(rgb,a);c.stroke();
 }
 function scrap(c,x,y,r,a,light,rot){
  c.save();c.translate(x,y);c.rotate(rot);
  c.beginPath();c.moveTo(-r,-r*.2);c.lineTo(-r*.36,-r*.63);c.lineTo(r*.67,-r*.4);c.lineTo(r,r*.13);c.lineTo(r*.45,r*.54);c.lineTo(-r*.55,r*.37);c.closePath();
  const g=c.createLinearGradient(-r,-r*.5,r,r*.54);
  g.addColorStop(0,rgba(white,a*light));g.addColorStop(.28,rgba(gold,a));g.addColorStop(.68,rgba(bronze,a));g.addColorStop(1,rgba(soot,a));
  c.fillStyle=g;c.fill();line(c,-r*.37,-r*.63,r*.9,r*.20,.75,white,a*.7);c.restore();
 }
 function dust(c,f,p,strength){
  const [x,y]=f.p,rx=f.rX,ry=f.rY,b=f.body,n=f.low?15:27;
  for(let i=0;i<n;i++){
   const z=rand(f.key+i*9),ang=(i+z*.6)/n*TAU,j=p*(.7+.29*z),xx=x+Math.cos(ang)*rx*j,yy=y+Math.sin(ang)*ry*j;
   cloud(c,xx,yy,rx*(.05+.075*z),ry*(.055+.12*z),i%3?bronze:gray,strength*(.21+.39*z));
   if(i%3===0)line(c,xx,yy,-Math.sin(ang)*b*.10,-Math.cos(ang)*b*.04,1.5,gold,strength*.69);
  }
 }
 deck.mech=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const [x,y]=f.p,b=f.body,p=f.still&&f.cue==='mech-shot'?clamp(f.age/f.duration):f.phase,k=f.key;
  const fade=Math.max(0,Math.sin(p*Math.PI))**.73;
  if(f.cue==='mech-deploy'||f.cue==='mech-expire'){
   const dir=f.cue==='mech-deploy'?1:-1;
   cloud(c,x,y,b*.78,b*.20,gray,fade*.62);cloud(c,x,y-b*.31,b*.55,b*.52,dir>0?gold:gray,fade*.4);
   for(let i=0;i<(f.low?9:17);i++){
    const z=rand(k+i*4),a=i*TAU/12+p*.55,d=b*(.18+.52*(dir>0?1-p:p));
    scrap(c,x+Math.cos(a)*d,y-b*(.17+z*.32)+Math.sin(a)*d*.22,b*(.021+z*.048),fade*.89,.8,a+p*4);
   }
  }else if(f.cue==='mech-taunt'){
   dust(c,f,.21+p*.79,fade*.67);cloud(c,x,y-b*.39,b*.44,b*.57,gold,fade*.33);
  }else if(f.cue==='mech-burst'){
   const blow=1-(1-p)**2;
   dust(c,f,blow,(1-p)*.86);cloud(c,x,y-b*.31,b*(.72+p*.65),b*(.6+p*.4),bronze,(1-p)*.67);
   cloud(c,x,y-b*.32,b*.48,b*.39,white,(1-p)**3*.91);
   for(let i=0;i<(f.low?12:26);i++){
    const z=rand(k+i*11),a=i*TAU/23,s=rand(k+i*13+47);
    scrap(c,x+Math.cos(a)*f.rX*p*(.27+z*.72),y+Math.sin(a)*f.rY*p*(.24+s*.6)-b*(.38+s*.83)*fade,
     b*(.016+.047*z),(1-p)**.88,.6+.3*z,a+p*5);
   }
  }else if(f.cue==='mech-impact'){
   cloud(c,x,y,b*(.09+p*.30),b*(.12+p*.32),teal,(1-p)**2*.74);
   for(let i=0;i<12;i++){
    const a=i*TAU/12,z=rand(k+i*19),d=b*p*(.17+z*.38);
    line(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.75,-Math.cos(a)*b*.06,-Math.sin(a)*b*.04,1+z,gold,(1-p)**1.4*.84);
   }
  }else{
   const a=Math.atan2(f.to[1]-f.from[1],f.to[0]-f.from[0]);
   c.save();c.translate(x,y);c.rotate(a);
   if(f.cue==='mech-shot'){
    const show=clamp(p*18)*(.96-p*.21);
    cloud(c,-b*.29,0,b*.53,b*.088,gold,show*.69);
    const g=c.createLinearGradient(-b*.86,0,b*.08,0);
    g.addColorStop(0,rgba(teal,0));g.addColorStop(.71,rgba(gold,show*.51));g.addColorStop(1,rgba(white,show));
    c.fillStyle=g;c.beginPath();c.moveTo(-b*.86,0);c.quadraticCurveTo(-b*.18,-b*.031,b*.04,-b*.036);c.lineTo(b*.04,b*.038);c.quadraticCurveTo(-b*.28,b*.028,-b*.86,0);c.fill();
    scrap(c,.02*b,0,b*.067,show,.97,0);
   }else{
    cloud(c,b*.13,0,b*(.16+.44*p),b*(.10+.13*p),gold,(1-p)**2*.92);
    cloud(c,b*.04,0,b*.23,b*.093,white,(1-p)**2);
    for(let i=0;i<7;i++){
     const z=rand(k+i*13),v=rand(k+i*13+2);
     line(c,b*p*(.23+z*.73),b*p*(v-.5)*.57,-b*.12,-b*(v-.5)*.059,1+z,gold,(1-p)**1.4);
    }
   }c.restore();
  }
  return true;
 };
})(window);
