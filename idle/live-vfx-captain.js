/* Nautical ink: a single hull on the simulation ray, warm rum cues separate. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const teal='108,222,204',blue='56,123,149',foam='196,248,232',deep='24,59,78',amber='239,174,77',gold='255,230,165',mint='162,244,177';
 const cues=new Set(['captain-ship','captain-ship-hit','captain-rum','captain-toast','captain-rum-burst','captain-rum-miss']);
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
 function random(i){const x=Math.sin(i*74.91+.44)*67913.271;return x-Math.floor(x);}
 function haze(c,x,y,rx,ry,col,strength){
  if(rx<.5||ry<.5||strength<.007)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(col,strength));g.addColorStop(.4,rgba(col,strength*.48));g.addColorStop(1,rgba(col,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function line(c,x,y,xx,yy,col,w,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=rgba(col,a);c.lineWidth=w;c.lineCap='round';c.stroke();
 }
 function fleck(c,x,y,s,rgb,a){
  if(s<.3||a<.009)return;
  c.fillStyle=rgba(rgb,a);c.beginPath();c.ellipse(x,y,s,s*.71,0,0,T);c.fill();
 }
 function wake(c,f,p,fade){
  const [x,y]=f.p,[fx,fy]=f.from,[tx,ty]=f.to;
  const dx=tx-fx,dy=ty-fy,d=Math.hypot(dx,dy)||1;
  const [wx,wy]=f.edge?[f.edge[0]-fx,f.edge[1]-fy]:[-dy/d*f.body*.7,dx/d*f.body*.45];
  // The underwater wake is a paint layer restricted to the game-space lane.
  c.save();c.beginPath();c.moveTo(fx+wx,fy+wy);c.lineTo(tx+wx,ty+wy);c.lineTo(tx-wx,ty-wy);c.lineTo(fx-wx,fy-wy);c.closePath();c.clip();
  const cover=Math.hypot(wx,wy),w=Math.min(cover,f.body*.88)+2;
  const n=f.low?15:29,t=p*(f.still?.48:1),span=Math.min(p,Math.max(.18,260/d));
  for(let i=0;i<n;i++){
   const a=random(f.key+i*11),b=random(f.key+i*31+7),z=i/n,flow=(z*.54+.78*t+b*.22)%1;
   const q=Math.max(0,p-flow*span),side=(a-.5)*2*(.42+flow*.54);
   const xx=mix(fx,tx,q)+wx*side,yy=mix(fy,ty,q)+wy*side;
   const strength=fade*(1-flow)*(.10+b*.26);
   haze(c,xx,yy,w*(.15+.20*b),w*(.15+.13*a),i%3?blue:teal,strength);
   if(i%2===0)line(c,xx,yy,xx-dx/d*(4+b*w*.24),yy-dy/d*(4+b*w*.24),foam,.75+b*.9,strength*.8);
  }
  haze(c,x,y,f.body*.77,f.body*.26,teal,fade*.26);
  if(!f.still)for(let i=0;i<(f.low?7:14);i++){
   const a=random(f.key+i*7),b=random(f.key+i*15+77),q=(t*(.39+a*.09)+b)%1;
   const xx=x-dx/d*(.14+a*.65)*f.body*q+(a-.5)*f.body*.32;
   const yy=y-dy/d*(.12+a*.35)*f.body*q-f.body*(.04+a*.31)*q;
   fleck(c,xx,yy,1.25+a*1.25,foam,fade*(1-q)*.65);
  }
  c.restore();
 }
 function cloth(c,x,top,width,height,fold,flutter,fat=1){
  c.save();c.translate(x,top);
  const g=c.createLinearGradient(-width*.56,0,width*.64,height);
  g.addColorStop(0,rgba(foam,.96));g.addColorStop(.27,rgba(teal,.76));g.addColorStop(.52,rgba(blue,.59));g.addColorStop(.78,rgba(teal,.89));g.addColorStop(1,rgba(foam,.45));
  c.beginPath();c.moveTo(-width*.46,0);c.quadraticCurveTo(-width*.04,-2,width*.48,1);
  c.bezierCurveTo(width*(.33+fold),height*.31,width*(.67+fold),height*.63,width*(.65+fold),height*.94);
  c.lineTo(width*.54,height*.84);c.lineTo(width*.42,height);
  c.lineTo(width*.26,height*.89);c.lineTo(width*.05,height*.97);c.lineTo(-width*.13,height*.79);c.lineTo(-width*.23,height*.98);
  c.quadraticCurveTo(-width*.38,height*.88,-width*.57,height*.93);c.quadraticCurveTo(-width*.41,height*.46,-width*.46,0);c.closePath();
  c.save();c.clip();c.fillStyle=g;c.fillRect(-width,0,width*2,height*1.1);
  // Wet fibers pool beside folds, with cuts and pinholes in the faded cloth.
  for(let j=0;j<6;j++){
   const px=(j/5-.5)*width*.89,py=height*(.14+(j%3)*.22);
   c.beginPath();c.moveTo(px,2);
   c.bezierCurveTo(px+width*(.08+fold*.3),height*.34,px-width*.04,height*.58,px+width*(j%2?.11:-.05),height*(.77+flutter*.055));
   c.lineWidth=(j===2?1.8:1.05)*fat;c.strokeStyle=rgba(j%2?deep:foam,j%2?.47:.42);c.stroke();
   if(j%2===0){
    c.beginPath();c.moveTo(px+3,py);c.lineTo(px+7,py-5*fat);c.lineTo(px+9,py-1);c.lineTo(px+7,py+5*fat);c.closePath();c.fillStyle=rgba(deep,.57);c.fill();
   }
  }c.restore();c.strokeStyle=rgba(foam,.79);c.lineWidth=1.10*fat;c.stroke();
  line(c,-width*.55,.08*fat,width*.57,.95*fat,foam,1.65*fat,.89);
  c.restore();
 }
 function hull(c,f,p,fade){
  const [x,y]=f.p,[fx,fy]=f.from,[tx,ty]=f.to;
  const dir=Math.sign(tx-fx)||f.dir,b=f.body,dim=Math.min(180,Math.max(99,b*1.49)),k=dim/178;
  const bob=f.still?0:Math.sin(T*p*1.6)*2.6,flutter=f.still?0:Math.sin(T*p*3.2),pitch=f.still?0:Math.sin(T*p*1.6)*.018;
  const angle=clamp(Math.abs(ty-fy)/Math.max(1,Math.abs(tx-fx)))*Math.sign((ty-fy)*dir)*.16;
  c.save();c.translate(x,y+bob);c.scale(dir*k,k);
  // Bow is at the hit front; the visible hull and wake are behind it.
  c.rotate(angle+pitch);c.translate(-79,-1);c.globalAlpha=fade*.91;
  haze(c,-12,-35,111,76,teal,.29);haze(c,-31,-9,127,30,blue,.61);
  c.lineJoin='round';
  for(const [ma,h,ex] of [[-55,69,-73],[-9,103,27],[35,78,65]]){
   line(c,ma,0,ma-2,-h,deep,3.6,.96);line(c,ma-1,-4,ma-3,-h,foam,1.4,.94);
   line(c,ma-2,-h*.83,ex,-9,foam,.88,.49);line(c,ma-2,-h*.89,ma+27,-8,foam,.82,.31);
   fleck(c,ma-2,-h,2.2,foam,.86);
  }
  cloth(c,-55,-59,28,38,flutter*.035,flutter,.82);
  cloth(c,-10,-91,48,40,flutter*.046,flutter,1);
  cloth(c,-4,-48,56,37,flutter*.066,flutter,1);
  cloth(c,36,-67,34,33,flutter*.066,flutter,.85);
  c.beginPath();c.moveTo(-10,-101);c.bezierCurveTo(-26,-106,-28,-94-flutter*5,-49,-101-flutter*4);c.lineTo(-40,-94);c.lineTo(-50,-89-flutter*4);c.quadraticCurveTo(-29,-92,-10,-96);c.fillStyle=rgba(teal,.91);c.fill();c.strokeStyle=rgba(foam,.66);c.lineWidth=.86;c.stroke();
  c.beginPath();c.moveTo(40,-49);c.quadraticCurveTo(63,-33,72,-17);c.lineTo(50,-22);c.lineTo(53,-29);c.lineTo(40,-26);c.closePath();c.fillStyle=rgba(foam,.72);c.fill();
  line(c,38,-72,75,-17,foam,.89,.65);
  // Carved sheer, stepped stern, prow and keel define the broadside.
  c.beginPath();c.moveTo(-80,-20);c.lineTo(-65,-20);c.lineTo(-64,-11);
  c.quadraticCurveTo(16,-6,58,-13);c.quadraticCurveTo(71,-16,83,-23);
  c.quadraticCurveTo(72,-7,65,3);c.quadraticCurveTo(53,12,45,14);
  c.quadraticCurveTo(-4,19,-59,12);c.quadraticCurveTo(-76,4,-80,-20);c.closePath();
  const g=c.createLinearGradient(0,-22,0,20);g.addColorStop(0,rgba(teal,.73));g.addColorStop(.28,rgba(deep,.98));g.addColorStop(.62,rgba(blue,.95));g.addColorStop(1,rgba(teal,.47));
  c.fillStyle=g;c.fill();c.strokeStyle=rgba(foam,.88);c.lineWidth=1.31;c.stroke();
  c.beginPath();c.moveTo(-76,-10);c.quadraticCurveTo(2,3,73,-12);c.strokeStyle=rgba(foam,.93);c.lineWidth=1.5;c.stroke();
  for(let i=0;i<5;i++){
   c.beginPath();const yy=i*2.8-.7;c.moveTo(-66+i*2,yy);c.quadraticCurveTo(-15,yy+9,57-i*1.34,yy-4);c.strokeStyle=rgba(i%2?deep:foam,i%2?.54:.43);c.lineWidth=.85;c.stroke();
  }
  for(let i=0;i<7;i++){
   const xx=-56+i*15,yy=-3+(3-Math.abs(3-i))*.58;
   c.fillStyle=rgba(deep,.89);c.fillRect(xx-3,yy-1,6,5);
   haze(c,xx,yy+2,6.5,4.8,teal,.61);
   c.fillStyle=rgba(foam,.88);c.fillRect(xx-1.5,yy,.95+random(f.key+i)*1.7,2.4);
  }
  line(c,61,-10,89,-28,foam,1.4,.82);line(c,-78,-17,-83,-24,foam,1.45,.89);
  c.beginPath();c.moveTo(-72,-30);c.lineTo(-69,-28);c.lineTo(-69,-22);c.lineTo(-75,-22);c.lineTo(-75,-28);c.closePath();c.fillStyle=rgba(foam,.86);c.fill();
  haze(c,-72,-27,12,14,teal,.78);
  c.restore();
 }
 function tankard(c,x,y,r,a,alpha){
  c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();c.ellipse(r*.61,-r*.05,r*.44,r*.46,0,0,T);c.lineWidth=Math.max(1.1,r*.20);c.strokeStyle=rgba(gold,alpha*.76);c.stroke();
  const g=c.createLinearGradient(-r,0,r,0);g.addColorStop(0,rgba(amber,alpha*.92));g.addColorStop(.38,rgba('142,78,42',alpha));g.addColorStop(.70,rgba(gold,alpha*.89));g.addColorStop(1,rgba(amber,alpha));
  c.beginPath();c.moveTo(-r*.71,-r*.60);c.lineTo(r*.65,-r*.60);c.lineTo(r*.57,r*.61);c.quadraticCurveTo(0,r*.79,-r*.62,r*.61);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle=rgba(gold,alpha*.73);c.lineWidth=Math.max(.85,r*.11);c.stroke();
  line(c,-r*.59,r*.35,r*.55,r*.35,gold,r*.15,alpha*.86);
  for(let i=0;i<4;i++)fleck(c,(i-1.5)*r*.31,-r*(.60+(i%2)*.11),r*.24,gold,alpha*.97);
  c.restore();
 }
 function rum(c,f,p,mode){
  const [x,z]=f.p,b=f.body,y=z-b*.48,fade=(1-p)**1.26,up=Math.sin(Math.PI*p);
  const n=f.low?10:17;
  if(mode==='captain-rum-miss'){
   haze(c,x,y,b*.51,b*.32,'133,95,62',fade*.43);
   for(let i=0;i<5;i++)line(c,x-b*(.22+p*.15)+i*b*.11,y+b*(i%2?.045:-.07),x-b*.16+i*b*.11,y-b*.13,gold,1.2,fade*.76);
   return;
  }
  if(mode==='captain-toast'){
   haze(c,x,y-b*.15,b*.58,b*.47,amber,up*.48);
   tankard(c,x-b*.17*(1-p),y-b*(.16+.2*p),b*.14,.53-p*.7,Math.min(1,fade*1.56));
   tankard(c,x+b*.20*(1-p),y-b*(.16+.22*p),b*.13,-.53+p*.7,Math.min(1,fade*1.56));
  }else if(mode==='captain-rum'){
   haze(c,x,y,b*.44,b*.48,amber,fade*.54);
   tankard(c,x,y-b*p*.31,b*.115,-.15+.45*p,Math.min(1,fade*1.42));
  }else{
   haze(c,x,y,b*(.44+p*.31),b*(.60+p*.15),mint,fade*.71);
   haze(c,x,y-b*.07,b*.31,b*.32,gold,fade**3*.67);
   for(let i=0;i<3;i++){
    const k=b*(.10+p*.25),xx=x+(i-1)*b*.25,yy=y-b*(.12+p*.66+(i%2)*.3);
    line(c,xx-k*.18,yy,xx+k*.18,yy,gold,2,fade*.87);line(c,xx,yy-k*.17,xx,yy+k*.18,mint,2,fade*.92);
   }
  }
  for(let i=0;i<n;i++){
   const a=random(f.key+i*9),q=random(f.key+i*17),vx=(a-.5)*(mode==='captain-rum'?.72:1.44),vy=.22+q*.83;
   const xx=x+vx*b*(.26+p),yy=y-b*(p*vy+.10)+Math.sin(i)*b*.11;
   fleck(c,xx,yy,b*(.008+q*.017),i%4?gold:amber,fade*.9);
  }
 }
 function hit(c,f,p){
  const [x,z]=f.p,b=f.body,y=z-b*.29,fade=(1-p)**1.5;
  haze(c,x,y,b*(.32+p*.38),b*(.26+p*.32),teal,fade*.48);
  for(let i=0;i<(f.low?11:20);i++){
   const a=random(f.key+i*3),q=random(f.key+i*11),dir=f.dir;
   const xx=x+dir*b*p*(.13+a*.81)+(q-.5)*b*.15,yy=y+b*(q-.6)*(p*.88+.24);
   line(c,xx-dir*b*.13,yy+b*.065,xx,yy,foam,1+q*.8,fade*.86);
  }
 }
 layers.captain=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const p=clamp(f.age/f.duration);
  if(f.cue==='captain-ship'){
   const fade=clamp(Math.min(p*11+.05,(1-p)*10+.02));
   wake(c,f,p,fade);hull(c,f,p,fade);
  }else if(f.cue==='captain-ship-hit')hit(c,f,p);
  else rum(c,f,p,f.cue);
  return true;
 };
})(window);
