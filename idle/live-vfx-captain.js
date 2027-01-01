/* Nautical ink: a single hull on the simulation ray, warm rum cues separate. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=Math.PI*2;
 const teal='108,222,204',blue='56,123,149',foam='196,248,232',deep='24,59,78',amber='239,174,77',gold='255,230,165',mint='162,244,177';
 const shipArt=new Image();
 shipArt.decoding='async';
 shipArt.src='assets/combat-vfx/captain-fleet-hull.webp?v=1';
 const rumArt=Object.fromEntries(['tankard','splash','bubbles'].map(k=>{const img=new Image();img.decoding='async';img.src='assets/vfx/captain-rum/'+k+'.webp?v=foam1';return [k,img]}));
 const cues=new Set(['captain-rum-cup','captain-ship-rum','captain-ship','captain-ship-hit','captain-ship-warning','captain-ship-sink','captain-rum','captain-rum-burst','captain-rum-miss']);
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
  // Wet pigment wakes stay on the hit lane. Taper the filled surface away
  // from the travelling prow, and rake the torn foam back along the keel.
  const along=Math.min(span,f.body*1.62/d);
  const tail=Math.max(0,p-along),shore=c.createLinearGradient(mix(fx,tx,tail),mix(fy,ty,tail),x+.1,y+.1);
  shore.addColorStop(0,rgba(deep,0));shore.addColorStop(.55,rgba(blue,fade*.17));shore.addColorStop(1,rgba(teal,fade*.22));
  c.beginPath();c.moveTo(mix(fx,tx,tail),mix(fy,ty,tail));
  c.bezierCurveTo(x-dx/d*f.body*.57+wx*.8,y-dy/d*f.body*.57+wy*.8,x-dx/d*f.body*.24+wx*.83,y-dy/d*f.body*.24+wy*.83,x,y);
  c.bezierCurveTo(x-dx/d*f.body*.29-wx*.72,y-dy/d*f.body*.29-wy*.72,x-dx/d*f.body*.84-wx*.73,y-dy/d*f.body*.84-wy*.73,mix(fx,tx,tail),mix(fy,ty,tail));
  c.fillStyle=shore;c.fill();
  for(let i=0;i<(f.low?8:16);i++){
   const a=random(f.key+i*19),b=random(f.key+i*33+4),j=(i/(f.low?8:16)+p*.82)%1;
   const q=Math.max(0,p-along*j),sx=mix(fx,tx,q)+(i%2?1:-1)*wx*(.18+a*.73),sy=mix(fy,ty,q)+(i%2?1:-1)*wy*(.18+a*.73);
   const length=f.body*(.04+.14*b)*(1-j*.6),alpha=fade*(1-j)*(.25+a*.57);
   c.strokeStyle=rgba(i%3?foam:teal,alpha);c.lineWidth=(.82+a*1.85)*(f.low?.8:1);
   c.beginPath();c.moveTo(sx-dx/d*length,sy-dy/d*length);c.quadraticCurveTo(sx-dx/d*length*.15,sy-dy/d*length*.15-length*.27,sx,sy);c.stroke();
  }
  // Several sharp painted crests show the moving front without making a
  // full-width opaque wall. Endpoints live inside the same lane clip.
  const right=dx/d,down=dy/d,scale=f.body;
  for(let i=0;i<(f.low?4:7);i++){
   const rnd=random(f.key+i*83),j=i/(f.low?3:6),offset=(2*j-1)*.90;
   const front=Math.min(p,scale*(.018+rnd*.11)/d),qx=x-front*dx+wx*offset,qy=y-front*dy+wy*offset;
   const length=scale*(.14+.21*rnd),height=scale*(.10+.095*rnd)*(1-.41*Math.abs(offset));
   const active=fade*(.55+.43*rnd);
   c.beginPath();c.moveTo(qx-right*length,qy-down*length+height*.15);
   c.bezierCurveTo(qx-right*length*.62,qy-down*length*.62+height*.22,qx-right*length*.34,qy-height*.58,qx,qy-height*.75);
   c.bezierCurveTo(qx-right*length*.1,qy-height*.40,qx-right*length*.22,qy-height*.34,qx-right*length*.06,qy);
   c.bezierCurveTo(qx-right*length*.29,qy-down*length*.29+height*.22,qx-right*length*.65,qy-down*length*.65+height*.19,qx-right*length,qy-down*length+height*.15);
   c.fillStyle=rgba(i%2?blue:teal,active*.32);c.fill();
   c.beginPath();c.moveTo(qx-right*length*.58,qy-down*length*.58+height*.11);
   c.quadraticCurveTo(qx-right*length*.25,qy-height*.67,qx,qy-height*.75);
   c.quadraticCurveTo(qx-right*length*.07,qy-height*.55,qx-right*length*.19,qy-height*.51);
   c.strokeStyle=rgba(foam,active*.84);c.lineWidth=.8+2.4*rnd;c.stroke();
  }
  haze(c,x,y,f.body*.77,f.body*.26,teal,fade*.17);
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
  const dir=Math.sign(tx-fx)||f.dir,b=f.body;
  const length=f.stern?Math.hypot(f.stern[0]-fx,f.stern[1]-fy):384*3*Math.min(180,Math.max(99,b*1.49))/178*.7;
  const k=length/384,flutter=f.still?0:Math.sin(T*p*3.2);
  // Draw the painted hull waterline inside the larger circular contact area, translated
  // with the simulation bow. Sails and trailing foam remain decorative.
  if(f.footprint){
   c.save();c.beginPath();f.footprint.forEach((q,i)=>c[i?'lineTo':'moveTo'](x+q[0]-fx,y+q[1]-fy));c.closePath();
   const g=c.createLinearGradient(x,y,x+(f.stern[0]-fx),y+(f.stern[1]-fy));
   g.addColorStop(0,rgba(foam,fade*.23));g.addColorStop(.43,rgba(teal,fade*.18));g.addColorStop(1,rgba(blue,fade*.06));
   c.fillStyle=g;c.fill();c.clip();
   // Soft translucent water and irregular foam slivers, not a flat GUI polygon.
   const tide=f.still?0:p*2.2,pts=f.footprint.map(q=>[x+q[0]-fx,y+q[1]-fy]);
   for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],n=f.low?4:8;
    for(let j=0;j<n;j++){
     const r=random(f.key+i*31+j*11),v=(j/n+tide*.12+r*.11)%1,xx=mix(a[0],b[0],v),yy=mix(a[1],b[1],v);
     const step=Math.min(.16,.04+r*.09),ex=mix(a[0],b[0],Math.min(1,v+step)),ey=mix(a[1],b[1],Math.min(1,v+step));
     c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo((xx+ex)/2,(yy+ey)/2-2-r*4,ex,ey);
     c.strokeStyle=rgba(foam,fade*(.25+r*.44));c.lineWidth=.8+r*2;c.stroke();
     haze(c,xx,yy,6+r*13,2+r*5,teal,fade*.18);
    }
   }
   c.restore();
  }
  // Artwork is world-sized, pointed along the projected path; its waterline
  // and bow are anchored (no visual bob or independent size multiplier).
  const angle=Math.atan2((ty-fy)*dir,Math.abs(tx-fx));
  c.save();c.translate(x,y);c.rotate(angle);c.scale(dir*k,k);
  if(shipArt.complete&&shipArt.naturalWidth){
   const width=384,height=width*shipArt.naturalHeight/shipArt.naturalWidth;
   // Sprite tip is at .985 of width and foam waterline at .93 of height.
   // Keep the hull behind the exact simulated front even when the ship faces left.
   c.globalAlpha=fade*.89;
   c.drawImage(shipArt,-width*.985,-height*.93,width,height);
   c.restore();return;
  }
  // Immediate fallback until the sprite decodes or if artwork is unavailable.
  c.scale(384/178,384/178);c.translate(-79,-1);c.globalAlpha=fade*.91;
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
 function rumTexture(c,k,x,y,w,h,a,rot=0,dir=1){
  const img=rumArt[k];if(!img?.complete||!img.naturalWidth||a<.006)return false;
  c.save();c.translate(x,y);c.rotate(rot);c.scale(dir,1);c.globalAlpha=clamp(a);
  c.drawImage(img,-w/2,-h/2,w,h);c.restore();return true;
 }
 function flyingCup(c,f,p){
  const [sx,sy]=f.from,[tx,ty]=f.to,b=f.body,dist=Math.hypot(tx-sx,ty-sy),
   lift=Math.min(b*.95,Math.max(b*.48,dist*.20)),arc=q=>[mix(sx,tx,q),mix(sy,ty,q)-4*lift*q*(1-q)];
  const [x,y]=arc(p),rot=f.dir*(-.32+p*2.04),w=b*.29;
  if(!rumTexture(c,'tankard',x,y,w,w*1.06,clamp(Math.min(p*18+.55,(1-p)*8+.1)),rot,f.dir))
   tankard(c,x,y,w*.48,rot,clamp((1-p)*5+.2));
  // Small loose pale beer droplets trail behind, not a luminous path or ring.
  for(let i=1;i<6;i++){
   const q=Math.max(0,p-i*.038),pt=arc(q),a=clamp((p-i*.025)*8)*(1-p)*(.92-i*.09),d=b*(.012+.006*(i%3));
   if(!f.still)rumTexture(c,'bubbles',pt[0]-f.dir*b*.025*i,pt[1]-b*.025*i,d*3,d*2,a,.19*i);
  }
 }
 function rum(c,f,p,mode){
  const [x,y]=f.p,b=f.body,fade=(1-p)**1.25,up=Math.sin(Math.PI*p),burst=mode==='captain-rum-burst',s=burst?1.24:1;
  if(mode==='captain-rum-miss'){
   rumTexture(c,'bubbles',x,y-b*.42,b*.48,b*.29,fade*.68,.1*f.dir);
   for(let i=0;i<4;i++)fleck(c,x+(i-1.5)*b*.08,y-b*(.1+p*.26),b*.013,foam,fade*.76);
   return;
  }
  // Blue liquid and pale beer foam erupt at the actual recipient, then break
  // into tiny wet bubbles. No gilded magic aura or persistent glowing ring.
  if(!rumTexture(c,'splash',x,y-b*.04,b*(.45+.58*p)*s,b*(.35+.49*p)*s,Math.min(1,fade*1.7)*clamp(p*8+.18),f.dir*.12,f.dir)){
   for(let i=0;i<12;i++){const k=random(f.key+i*11),a=i*T/12;fleck(c,x+Math.cos(a)*b*up*k,y+Math.sin(a)*b*up*k,b*(.015+k*.02),i%3?foam:'240,225,173',fade);}
  }
  for(let i=0;i<(f.low?5:12);i++){
   const k=random(f.key+i*11),d=random(f.key+i*17+8),xx=x+(k-.5)*b*p*(1.12+s*.35),yy=y-b*(.11+p*(.18+d*.60)) + b*.24*p*p,sz=b*(.028+k*.055)*(1-.34*p);
   rumTexture(c,'bubbles',xx,yy,sz*2.6,sz*1.8,fade*(.45+k*.44),i*.4);
  }
 }
 function hit(c,f,p){
  const [x,z]=f.p,b=f.body,y=z-b*.08,fade=(1-p)**1.5,dir=f.dir;
  // At a real hull contact a sheet of water rolls up, crests, and then
  // breaks into falling foam. It does not extend the hull's collision lane.
  if(!f.still){
   const lift=Math.sin(Math.PI*p)**.78,fall=p*p;
   for(let i=0;i<(f.low?2:3);i++){
    const u=i/3,xx=x+dir*b*(.05+u*.11+p*.25),yy=y+b*(u*.11+fall*.10),
     ht=b*(.42+u*.23)*lift,w=b*(.16+.12*u);
    c.save();c.translate(xx,yy);c.scale(dir,1);
    c.beginPath();c.moveTo(-w*.9,0);c.bezierCurveTo(-w*.3,-ht*.12,w*.54,-ht*1.14,w*.97,-ht);
    c.quadraticCurveTo(w*1.23,-ht*.97,w*1.15,-ht*.72);
    c.quadraticCurveTo(w*.77,-ht*.97,w*.64,-ht*.62);
    c.quadraticCurveTo(w*.35,-ht*.21,w*.08,0);c.closePath();
    c.fillStyle=rgba(i%2?teal:blue,fade*.70*lift);c.fill();
    c.beginPath();c.moveTo(w*.29,-ht*.61);c.quadraticCurveTo(w*.85,-ht*1.31,w*1.12,-ht*.85);
    c.lineWidth=Math.max(.8,b*.014);c.strokeStyle=rgba(foam,lift*fade*.94);c.stroke();c.restore();
   }
  }
  for(let i=0;i<4;i++){
   const k=i*.19,u=Math.min(1,p*1.7+k*.16),sx=x-dir*b*(.10+k*.4),sy=y+k*b*.25;
   c.beginPath();c.moveTo(sx-dir*b*.43,sy+b*.03);
   c.quadraticCurveTo(sx+b*.22*dir,sy-b*.14,sx+dir*b*(.19+u*.46),sy-b*u*(.48-k*.26));
   c.strokeStyle=rgba(i%2?teal:foam,fade*(.77-i*.15));c.lineWidth=Math.max(1,b*(.026-i*.003));c.stroke();
  }
  haze(c,x,y,b*(.32+p*.38),b*(.26+p*.32),teal,fade*.48);
  for(let i=0;i<(f.low?11:20);i++){
   const a=random(f.key+i*3),q=random(f.key+i*11),dir=f.dir;
   const xx=x+dir*b*p*(.13+a*.81)+(q-.5)*b*.15,yy=y+b*(q-.6)*(p*.88+.24);
   line(c,xx-dir*b*.13,yy+b*.065,xx,yy,foam,1+q*.8,fade*.86);
  }
 }
 // A narrow irregular crest and its darker reflection stay projected onto the
 // ground plane. Leave the middle transparent so the landing tile reads.
 function waveRing(c,x,y,rx,ry,r,t,alpha,col,weight,lo=0,hi=T){
  if(r<=0||alpha<=0)return;
  c.beginPath();const steps=44;
  for(let i=0;i<=steps;i++){
   const z=lo+(hi-lo)*i/steps,rr=r*(.975+.016*Math.sin(5*z+t)+.009*Math.sin(9*z-t*1.7));
   c[i?'lineTo':'moveTo'](x+Math.cos(z)*rx*rr,y+Math.sin(z)*ry*rr);
  }c.lineWidth=weight;c.strokeStyle=rgba(col,alpha);c.stroke();
 }
 function warning(c,f,p){
  const [x,y]=f.p,rx=f.rX,ry=f.rY,t=f.age,opacity=clamp(t*8+.35);
  haze(c,x,y,rx,ry,deep,opacity*.25);
  for(let i=0;i<3;i++){
   const q=(t*(f.still?.37:.68)+i/3)%1,rr=.15+.85*q;
   waveRing(c,x,y,rx,ry,rr,t*2,opacity*(1-q)*(.42+.15*p),teal,1.2+rx*.005);
  }
  // Broken pearl highlights on the exact two-unit boundary, not a UI reticle.
  for(let i=0;i<6;i++){
   const a=i*T/6+t*.21;waveRing(c,x,y,rx,ry,1,t,opacity*(.34+.23*p),foam,.8+rx*.004,a,a+.47+random(i)*.19);
  }
 }
 function buoyantHull(c,f,p,fade){
  // Simulation contact point is amidships, not the tip of the painted bow.
  const half=Math.abs(f.stern[0]-f.from[0])*.47*(f.dir||1);
  c.save();c.translate(half,0);hull(c,f,p,fade);c.restore();
 }
 function shipwreck(c,f,p){
  const [x,y]=f.p,rx=f.rX,ry=f.rY,L=Math.abs(f.stern[0]-f.from[0]),t=f.age,k=f.key;
  const drive=Math.min(1,p*2.8),crest=Math.sin(Math.PI*drive),sink=clamp((p-.08)/.88);
  haze(c,x,y,rx*(.28+.68*p),ry*(.24+.65*p),blue,(1-p)*.41);
  waveRing(c,x,y,rx,ry,.16+.82*(1-(1-p)**2),t*.7,1-p,foam,1.1+rx*.009);
  // Clip the illustration at the waterline as it descends; keep the sails
  // level throughout rather than shrinking the entire art into a point.
  c.save();c.beginPath();c.rect(x-L*1.15,y-L*2.4,L*2.3,L*2.4+ry*.04);c.clip();
  c.translate(0,L*.92*sink**1.45);buoyantHull(c,f,1,1-sink*.65);c.restore();
  const N=f.low?14:26;
  for(let i=0;i<N;i++){
   const a=random(k+41*i)*T,seed=random(i*23+k+11),delay=seed*.14,z=clamp((p-delay)/(.73+seed*.11));if(z<=0||z>=1)continue;
   const extent=.52+.42*seed,rad=(.1+.90*z)*extent,h=4*z*(1-z)*(.4+seed*.55)*ry;
   const px=x+Math.cos(a)*rx*rad,py=y+Math.sin(a)*ry*rad-h;
   const bx=x+Math.cos(a)*rx*(rad-.09),by=y+Math.sin(a)*ry*(rad-.09);
   const apex=Math.max(1,rx*.02)*(1-z);
   if(z<.65){
    c.beginPath();c.moveTo(bx-apex,by);c.quadraticCurveTo((px+bx)/2,py+ry*.16,px,py);c.quadraticCurveTo((px+bx)/2+apex,py+ry*.12,bx+apex*1.55,by);c.closePath();
    c.fillStyle=rgba(i%2?teal:blue,(1-z)*.83);c.fill();
   }
   fleck(c,px,py,Math.max(1.15,rx*(.009+seed*.008))*(1-.52*z),foam,(1-z)*.92);
  }
  haze(c,x,y-ry*.09,rx*.48,ry*(.12+crest*.26),foam,crest*.24);
 }
 layers.captain=(c,f)=>{
  if(!cues.has(f.cue))return false;
  const p=clamp(f.age/f.duration);
  if(f.cue==='captain-ship'){
   const fade=clamp(p*11+.05);
   wake(c,f,p,fade);buoyantHull(c,f,p,fade);
  }else if(f.cue==='captain-ship-warning')warning(c,f,p);
  else if(f.cue==='captain-ship-sink')shipwreck(c,f,p);
  else if(f.cue==='captain-ship-hit')hit(c,f,p);
  else if(f.cue==='captain-rum-cup')flyingCup(c,f,p);
  else rum(c,f,p,f.cue);
  return true;
 };
})(window);
