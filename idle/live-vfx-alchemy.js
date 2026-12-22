/* Glass, wet pigment and transient reaction smoke on the shared battle clock. */
(function(scope){
 'use strict';
 const layers=scope.PaperLiveInk=scope.PaperLiveInk||{},T=2*Math.PI,white='255,244,204';
 const pigment={
  corrosive:['244,186,76','119,64,35','255,236,167'],
  toxin:['139,216,99','36,69,48','221,253,155'],
  adhesive:['117,196,211','34,64,99','204,248,249'],
  frailty:['224,121,137','91,45,66','255,203,203'],
  coolant:['176,143,234','62,45,103','234,214,255']
 };
 // Coordinates are normalized per vessel. The five contour families stay distinct at mobile sizes.
 const shape={
  corrosive:[.91,1.04,[-.27,-1,.27,-1,.27,-.56,.76,-.15,.82,.95,-.82,.95,-.76,-.15,-.27,-.56]],
  toxin:[.88,1,[-.30,-1,.30,-1,.30,-.47,.74,-.29,.99,.07,.87,.65,.50,1,-.50,1,-.87,.65,-.99,.07,-.74,-.29,-.30,-.47]],
  adhesive:[1.02,.88,[-.22,-1,.22,-1,.22,-.49,.87,.16,1,.75,.85,.97,-.85,.97,-1,.75,-.87,.16,-.22,-.49]],
  frailty:[.81,1.04,[-.32,-1,.32,-1,.25,-.51,.77,-.37,.80,.93,-.80,.93,-.77,-.37,-.25,-.51]],
  coolant:[.67,1.14,[-.38,-1,.38,-1,.34,-.54,.68,-.26,.40,.07,.67,.54,.36,1,-.36,1,-.67,.54,-.40,.07,-.68,-.26,-.34,-.54]]
 };
 const keys=Object.keys(pigment),L=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
 const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
 function rand(n){const s=Math.sin(n*127.1+12.3)*43758.5453;return s-Math.floor(s);}
 function glow(c,x,y,rx,ry,rgb,alpha){
  if(alpha<.015||rx<.5||ry<.5)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,rgba(rgb,alpha));g.addColorStop(.36,rgba(rgb,alpha*.58));g.addColorStop(1,rgba(rgb,0));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function ellipse(c,x,y,rx,ry,col,alpha){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,T);c.fillStyle=rgba(col,alpha);c.fill();
 }
 function stroke(c,x,y,xx,yy,rgb,w,a){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=rgba(rgb,a);c.lineCap='round';c.lineWidth=w;c.stroke();
 }
 function vessel(c,x,y,b,angle,colors,large,p,type){
  const [mx,my,outline]=shape[type]||shape.corrosive;
  const [bright,dark,light]=colors,w=b*(large?.205:.148*mx),h=b*(large?.265:.167*my);
  c.save();c.translate(x,y);c.rotate(angle);
  const path=()=>{
   c.beginPath();c.moveTo(-w*.31,-h);c.lineTo(w*.31,-h);c.lineTo(w*.31,-h*.51);
   if(large){c.bezierCurveTo(w*.93,-h*.21,w*1.16,h*.16,w*.90,h*.64);c.bezierCurveTo(w*.68,h*1.05,-w*.67,h*1.05,-w*.90,h*.64);c.bezierCurveTo(-w*1.16,h*.16,-w*.93,-h*.21,-w*.31,-h*.51);}
   else{c.beginPath();c.moveTo(w*outline[0],h*outline[1]);for(let i=2;i<outline.length;i+=2)c.lineTo(w*outline[i],h*outline[i+1]);}
   c.closePath();
  };
  path();c.save();c.clip();
  const glass=c.createLinearGradient(-w,0,w,0);
  glass.addColorStop(0,rgba(light,.58));glass.addColorStop(.26,rgba(dark,.83));glass.addColorStop(.64,rgba(bright,.48));glass.addColorStop(1,rgba(light,.77));c.fillStyle=glass;c.fillRect(-w*1.2,-h,w*2.4,h*2.1);
  // The meniscus lags behind the spinning glass instead of being painted on it.
  c.save();c.rotate(-angle*.78+Math.sin(p*T)*.31);
  const liquid=c.createLinearGradient(0,-h*.09,0,h);
  liquid.addColorStop(0,rgba(light,.98));liquid.addColorStop(.23,rgba(bright,.96));liquid.addColorStop(1,rgba(dark,1));
  c.beginPath();c.moveTo(-w*1.3,-h*.10);c.quadraticCurveTo(-w*.28,-h*.24,w*1.3,-h*.07);c.lineTo(w*2.0,h*2.2);c.lineTo(-w*2.0,h*2.2);c.closePath();c.fillStyle=liquid;c.fill();c.restore();
  for(let i=0;i<(large?6:3);i++){
   const z=rand(i*21+6),yy=h*(.2+(.56+p*(.7+z)+rand(i+91))%.63);
   ellipse(c,(rand(i*2)-.52)*w,yy,w*(.072+z*.1),w*(.079+z*.09),light,.68);
  }
  c.restore();path();c.lineWidth=Math.max(.8,b*.013);c.strokeStyle=rgba(light,.91);c.stroke();
  stroke(c,-w*.29,-h*.27,-w*.38,h*.47,light,Math.max(.76,b*.016),.72);
  c.fillStyle='#624633';c.fillRect(-w*.40,-h*1.19,w*.8,h*.28);stroke(c,-w*.35,-h*1.16,w*.35,-h*1.16,'223,180,128',Math.max(.73,b*.009),.92);
  if(!large){
   c.lineJoin='round';c.fillStyle=rgba(dark,.78);
   const z=type==='toxin'?h*.32:h*.48;
   if(type==='toxin')ellipse(c,0,z,w*.34,h*.20,'22,45,40',.88);
   else if(type==='adhesive')stroke(c,-w*.47,z,w*.46,z,light,Math.max(.9,b*.013),.73);
   else if(type==='frailty'){stroke(c,-w*.30,z-h*.13,w*.26,z+h*.14,light,Math.max(.9,b*.012),.86);stroke(c,-w*.26,z+h*.13,w*.30,z-h*.14,light,Math.max(.9,b*.012),.79);}
   else if(type==='coolant'){stroke(c,0,-h*.46,0,h*.69,light,Math.max(.85,b*.011),.76);stroke(c,-w*.28,z,w*.28,z,light,Math.max(.85,b*.011),.8);}
   else stroke(c,0,z-h*.19,0,z+h*.16,light,Math.max(.95,b*.014),.82);
  }
  if(large){
   // Copper binding and a mirrored glass shoulder help the heavy bomb read at speed.
   c.beginPath();c.ellipse(0,h*.18,w*.96,h*.20,0,.08,Math.PI-.07);c.strokeStyle='#74472e';c.lineWidth=Math.max(1,b*.038);c.stroke();c.strokeStyle='#ecbd83';c.lineWidth=Math.max(.65,b*.014);c.stroke();
   c.beginPath();c.arc(0,h*.15,w*.74,3.55,4.28);c.strokeStyle=rgba(light,.91);c.lineWidth=Math.max(.8,b*.021);c.stroke();
   ellipse(c,0,h*.38,w*.45,h*.22,'48,39,47',.82);
   stroke(c,-w*.19,h*.40,w*.15,h*.40,white,Math.max(1,b*.014),.82);
   stroke(c,-w*.02,h*.29,-w*.02,h*.52,white,Math.max(1,b*.014),.82);
  }
  c.restore();
 }
 function where(f,p,bomb){
  const spread=bomb?0:(f.index??0)-((f.batchSize??1)-1)*.5;
  const fan=f.body*Math.sin(p*Math.PI);
  if(!bomb&&(f.batchSize||1)>1){
   const peak=f.body*(f.still?.26:1.05+spread*.34),dash=4*p*(1-p);
   return [L(f.from[0],f.to[0],p)+fan*spread*(f.still?.13:.34),L(f.from[1],f.to[1],p)-dash*peak];
  }
  const lift=bomb?1.04:.62+spread*.32;
  return [L(f.from[0],f.to[0],p)+fan*spread*.24,L(f.from[1],f.to[1],p)-fan*(f.still?spread*.18:lift)];
 }
 function mixBottles(c,f,p){
  const [x,y]=f.p,b=f.body,slots=f.potions||[],n=slots.length,dir=f.dir;
  if(!n)return;
  const enter=Math.min(1,.24+p*5.6),gesture=f.still?0:Math.sin(p*T*2.25);
  c.save();c.globalAlpha=enter;
  for(let i=0;i<n;i++){
   const col=pigment[slots[i]]||pigment.corrosive,offset=i-(n-1)/2,scale=n>1?.88:1.10;
   const ox=x+dir*b*(.14+offset*.28+gesture*.050),oy=y-b*(.20+Math.abs(offset)*.10+.16*Math.sin(p*Math.PI))+(i%2?.045*b:0);
   glow(c,ox,oy,b*.27,b*.26,col[0],.33);
   vessel(c,ox,oy,b*scale,dir*(-.28+gesture*.41-offset*.18),col,false,p,slots[i]);
   if(!f.still)for(let j=0;j<3;j++){
    const q=(p*(1+j*.24)+j*.26)%1;
    ellipse(c,ox+b*(j-1)*.065+gesture*b*.018,oy-b*(.15+q*.26),b*(.014-q*.006),b*(.013-q*.006),col[2],.86*(1-q));
   }
  }
  c.restore();
 }
 // A common visual clock but different emission times, gravity, geometry and lifetimes.
 const age=(p,start,end)=>clamp((p-start)/(end-start)),ease=u=>1-(1-u)**3;
 const bell=p=>Math.sin(clamp(p)*Math.PI),dry=u=>1-u*u*(3-2*u);
 const bombPig=['100,221,203','26,67,79','231,255,222'], emberPig=['255,158,65','112,42,51','255,242,164'];
 const plate=new Image();plate.src='assets/vfx/alchemy-fluid-v5.webp';
 const rowOf=col=>col===bombPig?5:col===emberPig?6:Math.max(0,keys.findIndex(k=>pigment[k]===col));
 function paint(c,i,row,x,y,w,h,a,alpha,flip=false){
  if(w<.45||h<.45||alpha<.012||!plate.naturalWidth)return;
  c.save();c.translate(x,y);c.rotate(a);if(flip)c.scale(-1,1);c.globalAlpha*=clamp(alpha);
  c.drawImage(plate,i*144,row*144,144,144,-w/2,-h/2,w,h);c.restore();
 }
 function wetSheet(c,x,y,b,rx,ry,p,seed,col,n){
  if(p<=0||p>=1)return;const v=ease(p),lift=bell(p)**.68;
  for(let i=0;i<n;i++){
   const r=rand(seed+i*37),q=rand(seed+i*17+33),a=rand(seed+i*83+12)*T,t=age(p,.02+.16*q,.62+.37*r);if(t<=0||t>=1)continue;
   const dir=Math.cos(a),dx=dir*rx*(.08+.57*r)*v,dy=Math.sin(a)*ry*(.1+.62*q)*v,h=b*(.28+.81*r)*lift*(1-t*.23),w=b*(.23+.40*q)*v,angle=dir*(.17+.67*q)*ease(t);
   paint(c,i%2,rowOf(col),x+dx+Math.sin(angle)*h*.36,y+dy-h*.39,w,h,angle,dry(p)*(.81+.15*q),r>.5);
  }
 }
 function wetGround(c,x,y,rx,ry,p,seed,col,n){
  if(p<=0||p>=1)return;const v=ease(age(p,0,.64)),fade=dry(age(p,.60,1));
  for(let i=0;i<n;i++){
   const r=rand(seed+33*i),a=rand(seed+i*75+18)*T,d=i?(.13+.73*r)*v:0;
   const dx=Math.cos(a)*rx*d,dy=Math.sin(a)*ry*d,w=rx*(i?.09+.18*r:.75)*v,h=ry*(i?.12+.23*r:.85)*v;
   paint(c,i%2?4:6,rowOf(col),x+dx,y+dy,w,h,Math.sin(a)*.18,fade*(i?.77:.86),r>.5);
  }
 }
 function vapor(c,x,y,b,rx,ry,p,seed,col,n){
  if(p<=0||p>=1)return;
  for(let i=0;i<n;i++){
   const r=rand(seed+i*11),q=rand(seed+i*21+77),a=i*2.39996+q,u=age(p,.08+r*.17,.61+q*.37);if(u<=0||u>=1)continue;
   const dx=Math.cos(a)*rx*(.10+.44*q)*ease(u)+b*u*u*.19,dy=Math.sin(a)*ry*.24-b*u*(.28+.85*r),size=b*(.18+u*.73)*(.82+.47*q);
   paint(c,2+i%2,rowOf(col),x+dx,y+dy,size*1.23,size*(1.02+.41*u),r*1.6+u*(q-.5),bell(u)**.69*.76,!!(i%2));
  }
 }
 function spray(c,x,y,b,rx,ry,p,seed,col,n){
  for(let i=0;i<n;i++){
   const q=rand(seed+i*41),r=rand(seed+i*67+30),a=rand(seed+91*i+4)*T,u=age(p,.03+.15*q,.59+.39*r);if(u<=0||u>=1)continue;
   const v=(.22+.77*r)*ease(u),z=b*(.21+.94*q)*4*u*(1-u),s=b*(.022+.049*r)*(1-u*.20),angle=Math.atan2(Math.cos(a)*(.10+(1-u)*.89),1.6*u-.75);
   paint(c,5,rowOf(col),x+Math.cos(a)*rx*v,y+Math.sin(a)*ry*v-z,s,s*(1.13+1.18*Math.abs(.5-u)),angle,dry(u)*.97);
  }
 }
 function polygon(c,pts,col,alpha,rim,w){
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();
  c.fillStyle=rgba(col,alpha);c.fill();if(rim&&w){c.strokeStyle=rgba(rim,alpha*.78);c.lineWidth=w;c.stroke()}
 }
 function gleam(c,x,y,r,col,a){
  if(r<.3||a<=0)return;
  c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x-r*.13,y-r*.1,x,y-r*.73);
  c.quadraticCurveTo(x+r*.10,y-r*.10,x+r,y);c.quadraticCurveTo(x+r*.10,y+r*.12,x,y+r*.73);
  c.quadraticCurveTo(x-r*.13,y+r*.12,x-r,y);c.fillStyle=rgba(col,a);c.fill();
 }
 function airborne(c,f,p,bomb){
  const col=bomb?bombPig:pigment[f.potion]||pigment.corrosive,b=f.body,dir=Math.sign(f.to[0]-f.from[0])||1,
   [x,y]=where(f,p,bomb),prev=where(f,Math.max(0,p-.022),bomb);
  // A widening wet ribbon and separated beads, not motion-blurred copies of the bottle.
  if(!f.still&&p>.035){
   const n=f.low?6:10,upper=[],lower=[],life=Math.min(.32,p);
   for(let i=0;i<=n;i++){
    const t=i/n,q=p-life*(1-t),[xx,yy]=where(f,q,bomb),[dx,dy]=where(f,Math.max(0,q-.012),bomb),
     m=Math.hypot(xx-dx,yy-dy)||1,s=b*(bomb?.10:.05)*t*(.4+.6*Math.sin(t*3.5+.5)**2),
     nx=-(yy-dy)/m,ny=(xx-dx)/m;
    upper.push([xx+nx*s,yy+ny*s]);lower.push([xx-nx*s*.5,yy-ny*s*.5]);
    if(i%3===1){
     const d=1-t,sag=b*d*d*.20;
     ellipse(c,xx-nx*s*2,yy-ny*s*2+sag,b*.024*(.3+t),b*.021*(.3+t),col[2],.36+t*.40);
    }
   }
   polygon(c,[...upper,...lower.reverse()],col[0],.59);
   c.beginPath();upper.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));
   c.lineWidth=Math.max(.6,b*(bomb?.017:.009));c.strokeStyle=rgba(col[2],.73);c.stroke();
  }
  const a=f.still?dir*.2:dir*(-.92+p*(bomb?4.7:8.45));
  if(bomb){glow(c,x,y,b*.45,b*.39,col[0],.37);glow(c,x,y,b*.27,b*.21,emberPig[0],.55)}
  const batch=!bomb&&(f.batchSize||1)>1;
  if(batch){glow(c,x,y,b*.21,b*.19,col[0],.32);}
  vessel(c,x,y,b*(bomb?1.08:batch?1.40:1),batch&&!f.still?a+dir*((f.index||0)-1)*(.24+p*.67):a,col,bomb,p,f.potion);
  const tick=bell((p-.56)/.27);if(tick)gleam(c,x-b*.065,y-b*.09,tick*b*(bomb?.22:.12),col[2],tick*.92);
 }
 // Thin-walled liquid crown. Silhouette opens, tears into tongues, then drops
 // back into the paper. Back and front half are drawn separately in depth order.
 function crown(c,x,y,rx,ry,h,p,seed,col,n){
  if(p<=0||p>=1)return;
  const reach=ease(p),lift=bell(p)**.72*(1-p*.45),fade=dry(p)*.92;
  for(const side of [1,0]){
   for(let j=0;j<n;j++){
    const slot=side*n+j,grain=rand(seed+slot*39+23),k=rand(seed+slot*17+45);
    if((slot+Math.floor(seed))%5===1||p>.50+k*.38)continue;
    const theta=q=>Math.PI*(side+(q+(q>0&&q<n?(rand(seed+side*67+q*31)-.5)*.74:0))/n);
    const a=theta(j),end=theta(j+1),b=a+(end-a)*(.59+grain*.34),m=a+(b-a)*(.19+.63*k);
    const ax=x+Math.cos(a)*rx*reach,ay=y+Math.sin(a)*ry*reach,bx=x+Math.cos(b)*rx*reach,by=y+Math.sin(b)*ry*reach;
    const tx=x+Math.cos(m)*rx*(reach+lift*(.15+.36*grain)),ty=y+Math.sin(m)*ry*reach-h*(.23+1.12*k*k)*lift;
    const curl=rx*(.026+.065*grain)*lift*(Math.cos(m)>=0?1:-1),tip=Math.max(.4,h*.035*lift);
    const grad=c.createLinearGradient(ax,ay,tx+1,ty-1);
    grad.addColorStop(0,rgba(col[1],.64*fade));grad.addColorStop(.43,rgba(col[0],.68*fade));grad.addColorStop(1,rgba(col[2],.84*fade));
    c.beginPath();c.moveTo(ax,ay);
    c.bezierCurveTo(ax+curl,ay-h*.05*lift,tx-curl,ty+h*.36*lift,tx-tip,ty+tip*.46);
    c.quadraticCurveTo(tx+curl*.72,ty-tip*.6,tx+curl*.68,ty+tip);
    c.bezierCurveTo(tx+curl*.21,ty+tip*.3,tx+curl*.60,by+h*.06*lift,bx,by);
    c.quadraticCurveTo((ax+bx)*.5,(ay+by)*.5+tip,ax,ay);c.fillStyle=grad;c.fill();
    // The glint runs inside only one flank and detaches into beads; no closed bright outline.
    c.beginPath();c.moveTo(tx+curl*.49,ty+tip*.53);c.quadraticCurveTo(tx-curl*.3,ty+tip*.5,tx-curl*.21,ty+h*.22*lift);
    c.strokeStyle=rgba(col[2],.68*fade);c.lineWidth=Math.max(.56,h*.020);c.stroke();
    if(k>.47)ellipse(c,tx+curl*.68,ty-h*.055*lift,tip*.69,tip*.86,col[2],.76*fade);
   }
  }
 }
 function shards(c,x,y,b,rx,ry,p,seed,col,n){
  for(let i=0;i<n;i++){
   const k=rand(seed+i*29),t=age(p,.05+k*.13,.62+k*.32);if(t<=0||t>=1)continue;
   const angle=i*T/n+rand(seed+97+i)*.73,s=b*(.028+k*.054)*(1-t*.45),r=(.42+.65*k)*(1-(1-t)**1.6),
    xx=x+Math.cos(angle)*rx*r,yy=y+Math.sin(angle)*ry*r-b*(.42+.68*k)*4*t*(1-t);
   const alpha=dry(t)*.93;
   c.save();c.translate(xx,yy);const rotation=angle+t*(k-.4)*9;c.rotate(rotation);
   if(plate.naturalWidth){
    const facet=Math.cos(rotation*2.2),face=Math.abs(facet),w=s*(.10+.29*face);
    c.beginPath();c.moveTo(-s*.91,0);c.quadraticCurveTo(-s*.20,-w*.62,s*.67,-w*.88);
    c.lineTo(s*.36,w);c.lineTo(-s*.70,w*.65);c.closePath();
    const film=c.createLinearGradient(-s,-w,s,w);film.addColorStop(0,rgba('84,111,106',alpha*.49));film.addColorStop(.47,rgba('208,224,217',alpha*(.26+.59*face)));film.addColorStop(1,rgba('111,132,125',alpha*.38));
    c.fillStyle=film;c.fill();stroke(c,-s*.68,0,s*.49,-w*.75,'244,244,223',Math.max(.52,b*.010),alpha*(.17+.80*Math.max(0,facet)**8));c.restore();continue;
   }
   polygon(c,[[-s*1.4,-s*.15],[s*.43,-s*.48],[s*.72,s*.64]],col[1],alpha,col[2],Math.max(.55,b*.009));
   stroke(c,-s*1.3,-s*.14,s*.35,-s*.42,col[2],Math.max(.6,s*.23),alpha);c.restore();
  }
 }
 function drops(c,x,y,b,rx,ry,p,seed,col,n){
  for(let i=0;i<n;i++){
   const k=rand(seed+i*67),a=i*2.39996+k*.8,t=age(p,k*.16,.56+k*.39);if(t<=0||t>=1)continue;
   const r=(.29+.7*k)*ease(t),z=b*(.2+.84*rand(seed+i*19+4))*4*t*(1-t);
   const xx=x+Math.cos(a)*rx*r,yy=y+Math.sin(a)*ry*r-z,s=b*(.013+.027*k)*(1-t*.39);
   const alpha=.94*dry(t);
   c.save();c.translate(xx,yy);c.rotate(Math.cos(a)*(.45-t));ellipse(c,0,0,s*.76,s*(1.1+Math.abs(t-.5)),col[0],alpha);
   ellipse(c,-s*.24,-s*.48,s*.32,s*.27,col[2],alpha);c.restore();
  }
 }
 // Flat, irregular menisci and capillary islands. No gameplay damage after impact.
 function stains(c,x,y,rx,ry,p,seed,col,n){
  if(p<=0||p>=1)return;const fade=dry(age(p,.54,1)),spread=ease(age(p,0,.60));
  for(let i=0;i<n;i++){
   const k=rand(seed+i*19),a=i*2.39996,v=i===0?0:.24+k*.62;
   const xx=x+Math.cos(a)*rx*v*spread,yy=y+Math.sin(a)*ry*v*spread;
   const w=rx*(i===0?.41:.065+.09*k)*spread,h=ry*(i===0?.32:.045+k*.09)*spread;
   if(w<.1||h<.1)continue;
   const edge=[];for(let j=0;j<12;j++){const q=T*j/12,z=.73+rand(seed+11*i+j)*.45;edge.push([xx+Math.cos(q)*w*z,yy+Math.sin(q)*h*z])}
   polygon(c,edge,col[1],fade*.58);c.beginPath();c.moveTo(xx-w*.65,yy-h*.38);c.quadraticCurveTo(xx-w*.08,yy-h*.9,xx+w*.51,yy-h*.40);
   c.strokeStyle=rgba(col[0],fade*.9);c.lineWidth=Math.max(.7,h*.22);c.stroke();
  }
 }
 function reaction(c,f,x,y,p,col,type){
  const b=f.body,n=f.low?4:7,alpha=bell(p)**.68,spread=ease(p),seed=f.key||0;
  if(p<=0||p>=1)return;
  for(let i=0;i<n;i++){
   const k=rand(i*17+seed),dir=i%2?1:-1,a=i*T/n+.4*k,r=(.18+k*.47)*spread,
    xx=x+Math.cos(a)*r*b,yy=y+Math.sin(a)*b*.19*spread;
   if(type==='toxin'){ // slow buoyant translucent bubbles, hoop specular, mobile keeps 4.
    const life=age(p,k*.19,.78+.21*k);if(life>=1||!life)continue;
    const cy=yy-b*(.04+life*(.44+.55*k)),s=b*(.055+.09*k)*bell(life)**.55;
    if(plate.naturalWidth){
     paint(c,5,rowOf(col),xx,cy,s*1.75,s*(1.76+.12*Math.sin(p*8+i)),dir*.19,alpha*.94);
     if(i%2===0)paint(c,3,rowOf(col),xx+s,cy-s*.72,s*4.4,s*3.3,i*.8+p*.24,alpha*.54);
     continue;
    }
    glow(c,xx,cy,s*1.7,s*1.35,col[0],alpha*.41);ellipse(c,xx,cy,s,s,col[1],alpha*.64);
    c.beginPath();c.arc(xx,cy,s,-2.85,-.53);c.strokeStyle=rgba(col[2],alpha*.90);c.lineWidth=Math.max(.7,s*.16);c.stroke();
   }else if(type==='adhesive'){ // two points move apart, pulling a thinning gum filament.
    const tip=yy-b*(.15+k*.29)*bell(p),tail=x+(xx-x)*.25;
    c.beginPath();c.moveTo(tail,y);c.quadraticCurveTo((tail+xx)/2,tip+b*(.08+.38*p),xx,tip);
    c.lineWidth=Math.max(.7,b*(.048+.022*k)*(1-p));c.strokeStyle=rgba(col[0],alpha*.85);c.stroke();ellipse(c,xx,tip,b*.026,b*.031,col[2],alpha*.88);
   }else if(type==='coolant'){ // branching needles grow, frost tips shear and fall.
    const len=b*(.19+.30*k)*Math.min(1,p*4),dx=Math.cos(a)*len,dy=-Math.abs(Math.sin(a))*.55*len,cy=yy+b*age(p,.55,1)**2*.38;
    stroke(c,xx,cy,xx+dx,cy+dy,col[2],Math.max(1,b*.018),alpha);
    for(const k2 of [.43,.72])stroke(c,xx+dx*k2,cy+dy*k2,xx+dx*k2+dx*.07+dir*b*.07,cy+dy*k2-b*.07,col[0],Math.max(.7,b*.012),alpha);
   }else if(type==='frailty'){ // garnet flakes peel off and fold back inward.
    const cx=xx+dir*b*.12*bell(p),cy=yy-b*(.12+p*(.29+k*.40)),s=b*(.06+k*.058);
    c.save();c.translate(cx,cy);c.rotate(dir*(a+p*2.5));polygon(c,[[-s,-s*.3],[0,-s*.66],[s,s*.28],[-s*.32,s*.42]],col[0],alpha*.82,col[2],.8);c.restore();
   }else{ // sizzling amber etchant: a crooked runnel drips down from the hit.
    const fall=b*(.18+.42*k)*spread,endY=yy+fall,bend=dir*b*.048;
    c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+bend,yy+fall*.27,xx-bend,endY-fall*.21,xx+bend*.34,endY);
    c.lineWidth=Math.max(.7,b*.027*(1-p*.65));c.strokeStyle=rgba(col[0],alpha*.83);c.stroke();
    ellipse(c,xx+bend*.34,endY,b*.023,b*.033,col[2],alpha*.8);
   }
  }
 }
 function application(c,f,p){
  const col=pigment[f.potion]||pigment.corrosive,b=f.body,[x,floor]=f.p,y=Number.isFinite(f.to?.[1])?f.to[1]:floor-b*.43;
  // At the actual struck body first; the low residue stays at the sampled foot position.
  const k=f.key||0,rx=b*.65,ry=b*.25;
  if(plate.naturalWidth){
   wetGround(c,x,floor,rx,ry,age(p,.25,1),k,col,f.low?4:8);
   wetSheet(c,x,y,b*.72,rx*.94,ry*.75,age(p,0,.47),k,col,f.low?4:7);
   shards(c,x,y,b*.76,rx,ry,p,k+14,col,f.low?3:6);
   spray(c,x,y,b*.81,rx,ry,p,k+61,col,f.low?7:15);
   if(!f.still)vapor(c,x,y,b*.65,rx,ry,age(p,.06,.95),k,col,f.low?2:4);
   reaction(c,f,x,y,age(p,.12,.96),col,f.potion);return;
  }
  stains(c,x,floor,rx,ry,age(p,.30,1),k,col,f.low?3:5);
  const flash=1-age(p,0,.15);
  if(flash>0){glow(c,x,y,b*.42,b*.30,col[0],flash*.73);gleam(c,x,y,b*.24*flash,col[2],flash*.93)}
  crown(c,x,y,rx*.77,ry*.8,b*.36,age(p,.015,.49),k,col,f.low?3:4);
  shards(c,x,y,b*.76,rx,ry,p,k+14,col,f.low?3:6);
  drops(c,x,y,b*.76,rx,ry,p,k+61,col,f.low?4:9);
  reaction(c,f,x,y,age(p,.12,.96),col,f.potion);
 }
 // The accelerating fluid front maps to the same 2-unit projected ellipse as damage.
 // Independent, tinted splashes, not a drawn circular radius indicator.
 // Textured gas lobes overlap at different projected radii. Rapid pressure expansion,
 // chromatic scattering, then dissipation; no thin perimeter outline.
 function blastCloud(c,x,y,b,rx,ry,sec,seed,low){
  const n=low?10:21;
  for(let i=0;i<n;i++){
   const q=rand(seed+39*i+13),r=rand(seed+59*i+87),co=pigment[keys[i%keys.length]],
    t=age(sec,.015+q*.05,.70+r*.40);if(t<=0||t>=1)continue;
   const a=i*2.39996+q*.37,reach=(.27+r*.56)*ease(Math.min(1,t*2.5)),
    dx=Math.cos(a)*rx*reach,dy=Math.sin(a)*ry*reach,
    h=b*(.42+.45*r)*Math.min(1,t*6)*(1+t*.23),w=h*(1.07+.53*q),
    fade=Math.min(1,t*7)*dry(age(t,.38,1));
   paint(c,2+i%2,rowOf(co),x+dx,y+dy-b*(.10+t*.39)*(1-reach*.45),w,h,r*2.4,fade*.93,i%2===1);
   if(i%3===0&&sec<.36)glow(c,x+dx,y+dy-b*.13,w*.47,h*.32,co[0],fade*.44*(1-sec/.36));
  }
 }
 function blastFront(c,x,y,b,rx,ry,sec,seed,low){
  const n=low?12:25;
  for(let i=0;i<n;i++){
   const q=rand(seed+i*31+9),r=rand(seed+i*47+23),delay=.015+q*.055,
    t=age(sec,delay,.40+r*.13);if(t<=0||t>=1)continue;
   const a=i*2.39996+q*.55,co=pigment[keys[i%keys.length]],reach=.08+Math.min(1,t*2.25)*(.47+r*.43),
    dx=Math.cos(a)*rx*reach,dy=Math.sin(a)*ry*reach,
    up=b*(.10+.24*q)*Math.sin(t*Math.PI),dir=Math.atan2(-Math.cos(a)*rx,Math.sin(a)*ry),
    width=b*(.27+.25*r),height=b*(.44+.29*q),fade=Math.min(1,t*7)*dry(age(t,.53,1));
   paint(c,i%2,rowOf(co),x+dx,y+dy-up,width,height,dir,fade*.96,i%2===0);
   const sx=b*(.055+.025*q);
   paint(c,5,rowOf(co),x+dx,y+dy-up*.65,sx,sx*1.35,dir,fade);
   const a2=a+(r-.5)*.13,reach2=Math.min(.98,reach+.07);
   paint(c,5,rowOf(co),x+Math.cos(a2)*rx*reach2,y+Math.sin(a2)*ry*reach2-up*.35,sx*.65,sx,dir,fade*.92);
  }
 }
 function explosion(c,f,p){
  const [x,y]=f.p,b=f.body,rx=f.rX,ry=f.rY,k=f.key||0,low=f.low,still=f.still;
  if(plate.naturalWidth){
   // Blast expands quickly; the remaining duration is colored vapor, falling droplets and wet residue.
   const sec=p*f.duration,impact=age(sec,0,.70),drift=age(sec,.17,f.duration);
   wetGround(c,x,y,rx,ry,age(p,.06,1),k,bombPig,low?8:16);
   for(let i=0;i<keys.length;i++){
    const a=i*2.39996+k*.07+1.33,co=pigment[keys[i]],xx=x+Math.cos(a)*rx*.45,yy=y+Math.sin(a)*ry*.45,seed=k+i*113;
    wetGround(c,xx,yy,rx*.40,ry*.40,age(sec,.24+i*.015,f.duration),seed,co,low?2:4);
    if(!still)vapor(c,xx,yy,b*.78,rx*.42,ry*.42,age(sec,.12+i*.027,f.duration),seed,co,low?2:5);
    wetSheet(c,x,y,b*(still?.90:1.50),rx,ry,age(sec,.012+i*.016,.52+i*.025),seed,co,low?3:5);
    spray(c,x,y,b*1.12,rx,ry,age(sec,.03+i*.018,Math.min(f.duration,1.25+i*.08)),seed,co,low?5:10);
   }
   if(!still)vapor(c,x,y,b,rx,ry,drift,k,bombPig,low?4:11);
   blastCloud(c,x,y,b,rx,ry,sec,k+270,low);
   const flash=1-age(sec,.035,.34);
   if(flash>0){
    glow(c,x,y-b*.10,b*.83,b*.51,emberPig[0],flash*.78);
    glow(c,x,y-b*.15,b*.45,b*.27,white,flash*.95);
    for(let i=0;i<5;i++){const a=i*T/5,co=pigment[keys[i]];glow(c,x+Math.cos(a)*rx*.12,y+Math.sin(a)*ry*.12-b*.12,b*.35,b*.26,co[0],flash*.60)}
   }
   blastFront(c,x,y,b,rx,ry,sec,k,low);
   shards(c,x,y-b*.04,b,rx,ry,impact,k+38,bombPig,low?8:16);
   return;
  }
  stains(c,x,y,rx,ry,age(p,.10,1),k,bombPig,low?5:10);
  // Dark volume before the luminous ejection gives the blast a readable edge on pale paper.
  const core=bell(age(p,0,.20));if(core>0){glow(c,x,y-b*.14,b*.96,b*.68,emberPig[1],core*.85);glow(c,x,y-b*.17,b*.68,b*.47,emberPig[0],core);gleam(c,x,y-b*.19,b*.48*core,emberPig[2],core)}
  const t=age(p,.08,.70),fade=bell(t);
  if(fade>0){
   // Finite outward pressure wave, broken into foam segments rather than a permanent range ring.
   for(let i=0;i<(low?4:9);i++){
    const n=low?4:9,angle=T*i/n+.06,extent=.55+.38*rand(k+i);
    c.beginPath();c.ellipse(x,y,Math.max(.5,rx*ease(t)),Math.max(.5,ry*ease(t)),0,angle,angle+T/n*extent);
    c.strokeStyle=rgba(i%3?bombPig[0]:emberPig[2],fade*(.57+.24*rand(k+i*9)));c.lineWidth=Math.max(.9,b*.049*(1-t));c.stroke();
   }
  }
  // Billowing chemical vapor shears sideways behind the transparent liquid crown.
  if(!still){for(let i=0;i<(low?3:7);i++){
   const q=rand(k+19*i),u=age(p,.15+q*.12,.66+q*.28);if(u<=0||u>=1)continue;
   const a=i*2.4,xx=x+Math.cos(a)*rx*(.12+q*.45)*ease(u),yy=y+Math.sin(a)*ry*.26-b*u*(.40+q*.66);
   glow(c,xx,yy,b*(.15+.26*u),b*(.17+.34*u),i%3?bombPig[1]:emberPig[1],bell(u)*.56);
   glow(c,xx-b*.04,yy-b*.05,b*(.10+.23*u),b*(.11+.26*u),i%3?bombPig[0]:emberPig[0],bell(u)*.42);
  }}
  crown(c,x,y,rx*.69,ry*.60,b*(still?.65:1.19),age(p,.025,.56),k,bombPig,low?4:6);
  crown(c,x+b*.026,y+b*.018,rx*.38,ry*.40,b*.70,age(p,.07,.44),k+7,emberPig,low?2:4);
  shards(c,x,y-b*.05,b,rx,ry,p,k+38,bombPig,low?8:16);
  drops(c,x,y,b,rx,ry,p,k+74,bombPig,low?10:22);
  drops(c,x,y,b*.72,rx*.74,ry*.75,p,k+5,emberPig,low?4:9);
 }


 // Contact-local burst: the simultaneous flasks do not deal area damage.
 // Stretched liquid ligaments follow distinct ballistic paths; glass only flashes
 // once per turn. The collapsed liquid leaves a low, wet footprint below the hit.
 function salvoHit(c,f,p){
  const type=f.potion,col=pigment[type]||pigment.corrosive,iType=rowOf(col),b=f.body,
   [fx,fy]=f.p,tx=f.to?.[0]??fx,ty=f.to?.[1]??fy-b*.43,k=(f.key||0)+iType*97+51,
   sec=p*f.duration,rx=b*.71,ry=b*.21,n=f.still?3:f.low?5:9,
   end=dry(age(p,.64,1)),floorP=age(p,.16,1);
  if(!end)return;
  if(plate.naturalWidth){
   wetGround(c,fx,fy,rx,ry,floorP,k,col,f.low?4:8);
   if(!f.still)vapor(c,tx,ty,b*(type==='toxin'?.93:.76),rx,ry,age(p,.055,.97),k+11,col,f.low?2:5);
  }else stains(c,fx,fy,rx,ry,floorP,k,col,f.low?4:7);
  const flash=1-age(sec,.025,.185);
  if(flash>0){glow(c,tx,ty,b*.39,b*.32,col[0],flash*.89);gleam(c,tx,ty,b*.16*flash,col[2],flash*.91);}
  // Front/back ribs share a coherent curved impact shell; these are fluid
  // silhouettes, not a billboard quad. The rim sheds a droplet as it tears.
  crown(c,tx,ty,rx*.71,ry*.76,b*(f.still?.33:.59),age(sec,.012,.48),k,col,f.low?3:5);
  if(plate.naturalWidth)wetSheet(c,tx,ty,b*1.02,rx,ry,age(sec,0,.61),k,col,f.low?3:5);
  shards(c,tx,ty,b*.99,rx,ry,age(sec,0,.74),k+29,col,f.low?5:9);
  for(let i=0;i<n;i++){
   const q=rand(k+31*i),r=rand(k+53*i+7),a=i*2.39996+k*.12,
    start=.017+q*.09,fall=(f.still?.35:.47)+r*.24,tt=(sec-start)/fall;
   if(tt<=0)continue;
   const t=clamp(tt),dx=Math.cos(a)*rx*(.35+.62*r),dy=Math.sin(a)*ry*(.31+.63*q),
    lift=b*(f.still?.12:(.34+.39*q))*(type==='adhesive'?.72:1), lx=fx+dx,ly=fy+dy,
    point=u=>[L(tx,lx,u),L(ty,ly,u)-4*lift*u*(1-u)];
   if(tt<1){
    const [xx,yy]=point(t),[px,py]=point(Math.max(0,t-(type==='adhesive'?.25:.083))),
     radius=b*(.022+.019*q)*(1-t*.29),rot=Math.atan2(yy-py,xx-px);
    stroke(c,px,py,xx,yy,col[1],Math.max(.75,radius*1.57),.70);
    stroke(c,px,py,xx,yy,col[0],Math.max(.60,radius),.94);
    c.save();c.translate(xx,yy);c.rotate(rot);
    ellipse(c,0,0,radius*1.47,radius,col[1],.96);
    ellipse(c,-radius*.08,-radius*.1,radius*1.20,radius*.76,col[0],.97);
    ellipse(c,-radius*.27,-radius*.28,radius*.53,radius*.23,col[2],.96);c.restore();
   }else{
    const land=sec-(start+fall),t2=age(land,0,.26+q*.07);
    if(t2>0&&t2<1){
     const rr=b*(.035+.07*q)*ease(t2);c.beginPath();
     c.ellipse(lx,ly,Math.max(.12,rr),Math.max(.12,rr*.34),0,.12,4.92);c.lineWidth=Math.max(.55,b*.013*(1-t2));
     c.strokeStyle=rgba(col[2],(1-t2)*.87);c.stroke();
    }
   }
  }
  if(plate.naturalWidth)spray(c,tx,ty,b*.79,rx*.81,ry,age(sec,0,1.04),k+67,col,f.low?4:8);
  reaction(c,f,tx,ty,age(p,.15,.94),col,type);
  // Last glancing highlights sit on liquid, never on the sprite/UI.
  if(p>.42&&p<.98){
   for(let i=0;i<(f.low?2:4);i++){
    const q=rand(k+33*i),a=rand(k+i*75+18)*T,d=i?(.13+.73*q):0,
     xx=fx+Math.cos(a)*rx*d,yy=fy+Math.sin(a)*ry*d,shine=bell(age(p,.43+i*.055,.69+i*.085));
    stroke(c,xx-b*.033,yy,xx+b*.032,yy-b*.007,col[2],Math.max(.60,b*.009),shine*.66);
   }
  }
 }
 function contact(c,f,p){
  const [x,y]=f.p,b=f.body,amp=Math.sin(Math.PI*p)**.72,m=f.bonus?2:0;
  for(let i=0;i<(f.low?4:7);i++){
   const r=rand(f.key+7*i),q=rand(f.key+13*i),d=i%2?-1:1;
   const xx=x+d*b*(.14+p*(.16+q*.31)),yy=y-b*(Math.sin(p*Math.PI)*(.12+r*.52)+.13);
   const [tone,,rim]=pigment[keys[(i+m)%keys.length]];
   ellipse(c,xx,yy,b*(.014+.024*r),b*(.019+.016*q),tone,amp*.94);
   stroke(c,xx-d*b*.06,yy+b*.11,xx,yy,rim,Math.max(.68,b*.012),amp*.66);
  }
 }
 function refund(c,f,p){
  const b=f.body,[x,y]=f.p,bright='231,182,103',alpha=(1-p)**1.3;
  glow(c,x,y-b*.33,b*.29,b*.40,bright,.31*alpha);
  for(let i=0;i<8;i++){
   const a=i*T/8,s=rand(f.key+i*20),xx=x+Math.cos(a)*b*(.21+(1-p)*.1),yy=y-b*(.2+p*.60+s*.23);
   stroke(c,xx,yy,xx+b*.034,yy+b*.083,white,1.15,alpha*(.55+s*.33));
  }
 }
 layers.alchemy=(c,f)=>{
  if(!['alchemy-mix','alchemy-bottle','alchemy-apply','alchemy-salvo-hit','alchemy-bomb','alchemy-blast','alchemy-blast-contact','alchemy-refund'].includes(f.cue))return false;
  const p=f.still?clamp(f.age/f.duration):f.phase;
  if(f.cue==='alchemy-mix')mixBottles(c,f,p);
  else if(f.cue==='alchemy-bottle'||f.cue==='alchemy-bomb')airborne(c,f,p,f.cue==='alchemy-bomb');
  else if(f.cue==='alchemy-apply')application(c,f,p);
  else if(f.cue==='alchemy-salvo-hit')salvoHit(c,f,p);
  else if(f.cue==='alchemy-blast')explosion(c,f,p);
  else if(f.cue==='alchemy-blast-contact')contact(c,f,p);
  else refund(c,f,p);
  return true;
 };
})(window);
