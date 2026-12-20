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
 function vessel(c,x,y,b,angle,colors,large,p){
  const [bright,dark,light]=colors,w=b*(large?.138:.063),h=b*(large?.19:.108);
  c.save();c.translate(x,y);c.rotate(angle);
  const path=()=>{
   c.beginPath();c.moveTo(-w*.31,-h);c.lineTo(w*.31,-h);c.lineTo(w*.31,-h*.51);
   if(large){c.bezierCurveTo(w*.93,-h*.21,w*1.16,h*.16,w*.90,h*.64);c.bezierCurveTo(w*.68,h*1.05,-w*.67,h*1.05,-w*.90,h*.64);c.bezierCurveTo(-w*1.16,h*.16,-w*.93,-h*.21,-w*.31,-h*.51);}
   else{c.quadraticCurveTo(w*.52,-h*.45,w*.56,-h*.3);c.lineTo(w*.62,h*.64);c.quadraticCurveTo(w*.57,h,-w*.03,h);c.quadraticCurveTo(-w*.63,h,-w*.62,h*.66);c.lineTo(-w*.56,-h*.29);c.quadraticCurveTo(-w*.52,-h*.44,-w*.31,-h*.51);}
   c.closePath();
  };
  path();c.save();c.clip();
  const glass=c.createLinearGradient(-w,0,w,0);
  glass.addColorStop(0,rgba(light,.58));glass.addColorStop(.26,rgba(dark,.83));glass.addColorStop(.64,rgba(bright,.48));glass.addColorStop(1,rgba(light,.77));c.fillStyle=glass;c.fillRect(-w*1.2,-h,w*2.4,h*2.1);
  c.save();c.rotate(Math.sin(p*T)*.32);
  const liquid=c.createLinearGradient(0,-h*.09,0,h);
  liquid.addColorStop(0,rgba(light,.98));liquid.addColorStop(.23,rgba(bright,.96));liquid.addColorStop(1,rgba(dark,1));
  c.beginPath();c.moveTo(-w*1.3,-h*.10);c.quadraticCurveTo(-w*.28,-h*.24,w*1.3,-h*.07);c.lineTo(w*1.3,h*1.8);c.lineTo(-w*1.3,h*1.8);c.closePath();c.fillStyle=liquid;c.fill();c.restore();
  for(let i=0;i<(large?6:3);i++){
   const z=rand(i*21+6),yy=h*(.2+(.56+p*(.7+z)+rand(i+91))%.63);
   ellipse(c,(rand(i*2)-.52)*w,yy,w*(.072+z*.1),w*(.079+z*.09),light,.68);
  }
  c.restore();path();c.lineWidth=Math.max(.8,b*.013);c.strokeStyle=rgba(light,.91);c.stroke();
  stroke(c,-w*.29,-h*.27,-w*.38,h*.47,light,Math.max(.76,b*.016),.72);
  c.fillStyle='#624633';c.fillRect(-w*.40,-h*1.19,w*.8,h*.28);stroke(c,-w*.35,-h*1.16,w*.35,-h*1.16,'223,180,128',Math.max(.73,b*.009),.92);
  if(large){
   ellipse(c,0,h*.38,w*.45,h*.22,'48,39,47',.82);
   stroke(c,-w*.19,h*.40,w*.15,h*.40,white,Math.max(1,b*.014),.82);
   stroke(c,-w*.02,h*.29,-w*.02,h*.52,white,Math.max(1,b*.014),.82);
  }
  c.restore();
 }
 function where(f,p,bomb){
  if(!f.still)return [L(f.from[0],f.to[0],p),L(f.from[1],f.to[1],p)-Math.sin(p*Math.PI)*f.body*(bomb?1.04:.62)];
  return [L(f.from[0],f.to[0],p),L(f.from[1],f.to[1],p)];
 }
 function airborne(c,f,p,bomb){
  const color=bomb?['242,179,106','81,48,67',white]:pigment[f.potion]||pigment.corrosive;
  const b=f.body,[x,y]=where(f,p,bomb),[prevX,prevY]=where(f,Math.max(0,p-.07),bomb),dir=Math.sign(f.to[0]-f.from[0])||1;
  if(!f.still){
   for(let i=f.low?3:6;i>=1;i--){
    const q=Math.max(0,p-i*.021),[u,v]=where(f,q,bomb),fade=clamp(p*8)*(1-i*.12);
    glow(c,u,v,b*(bomb?.18:.09)*(1+i*.19),b*(bomb?.12:.045)*(1+i*.24),i%2?color[0]:color[1],fade*.29);
    if(bomb||i%2)ellipse(c,u,v,b*(bomb?.019:.012),b*.013,color[2],fade*.67);
   }
  }
  const a=f.still?.19*dir:(Math.atan2(y-prevY,x-prevX)||0)+dir*(p*(bomb?3.7:8)-1.3);
  vessel(c,x,y,b,a,color,bomb,p);
 }
 function application(c,f,p){
  const [bright,dark,light]=pigment[f.potion]||pigment.corrosive;
  const [x,z]=f.p,b=f.body,y=z-b*.31,fade=Math.max(0,1-p),exp=.12+.88*(1-(1-p)**3);
  glow(c,x,y,b*.54*exp,b*.47*exp,dark,fade*.62);
  glow(c,x,y,b*.27*exp,b*.19*exp,bright,fade*.72);
  for(let i=0;i<(f.low?9:18);i++){
   const k=rand(f.key+i*14),theta=i*T/17+k*.65,dx=Math.cos(theta)*b*exp*(.23+k*.41),dy=Math.sin(theta)*b*exp*(.15+k*.30);
   let xx=x+dx,yy=y+dy+b*(p*k*.23-.09);
   if(f.potion==='toxin'){yy-=b*p*(.21+k*.68);glow(c,xx,yy,b*(.062+k*.13),b*(.09+k*.08),bright,fade*.47);}
   else if(f.potion==='adhesive'){
    c.beginPath();c.moveTo(x+dx*.35,y+dy*.30);c.quadraticCurveTo(xx+b*.14,yy+b*.06,xx,yy+b*.18);
    c.lineWidth=Math.max(.8,b*.016*(1+k));c.strokeStyle=rgba(bright,fade*.73);c.stroke();
   }else if(f.potion==='coolant'){
    yy-=b*p*.2;stroke(c,xx,yy,xx+b*.028,yy-b*.052,light,1+k,fade*.71);
   }else if(f.potion==='frailty'){
    stroke(c,xx,yy,xx-Math.cos(theta)*b*.14,yy-Math.sin(theta)*b*.08,bright,1+k,fade*.68);
   }else{
    yy+=b*p*.21;stroke(c,xx,yy,xx+b*.057,yy-b*.04,light,1+k,fade*.77);
   }
   if(i%3===0)ellipse(c,xx,yy,b*(.010+k*.015),b*(.016+k*.013),light,fade*.85);
  }
 }
 function explosion(c,f,p){
  const [x,y]=f.p,b=f.body,fade=1-p,reach=1-(1-p)**3;
  const rx=f.rX,ry=f.rY;
  glow(c,x,y,rx*reach,ry*reach,'109,61,48',fade*.43);
  glow(c,x,y-b*.24,b*(.46+reach*.74),b*(.43+reach*.61),'228,119,71',fade**2*.93);
  glow(c,x,y-b*.36,b*(.35+reach*.58),b*(.29+reach*.34),white,fade**4*.98);
  const n=f.low?22:38;
  for(let i=0;i<n;i++){
   const k=rand(f.key+i*17),v=rand(f.key+i*23+8),a=i*T/n+.5*k,colors=pigment[keys[i%keys.length]],t=reach*(.44+k*.55);
   const dx=Math.cos(a)*rx*t,dy=Math.sin(a)*ry*t,xx=x+dx,yy=y+dy;
   if(i%2)glow(c,xx,yy,rx*(.08+k*.09),ry*(.07+k*.11),colors[i%3?0:1],fade*(.23+v*.31));
   const launch=b*(.28+v*.77)*Math.sin(T*.5*p),qx=xx+dx*.08,qy=yy-launch;
   if(i%3)stroke(c,qx,qy,qx-dx*.09,qy-dy*.08+b*.07,colors[2],1+k*1.1,fade**1.2*.87);
   else {
    const s=b*(.019+k*.023);
    c.save();c.translate(qx,qy);c.rotate(a+p*T);c.beginPath();c.moveTo(-s,-s*.46);c.lineTo(s,-s*.15);c.lineTo(.32*s,s);c.closePath();c.fillStyle=rgba(colors[0],fade*.95);c.fill();
    stroke(c,-s,-s*.46,s,-s*.15,white,.72,fade*.92);c.restore();
   }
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
  if(!['alchemy-bottle','alchemy-apply','alchemy-bomb','alchemy-blast','alchemy-refund'].includes(f.cue))return false;
  const p=f.still?clamp(f.age/f.duration):f.phase;
  if(f.cue==='alchemy-bottle'||f.cue==='alchemy-bomb')airborne(c,f,p,f.cue==='alchemy-bomb');
  else if(f.cue==='alchemy-apply')application(c,f,p);
  else if(f.cue==='alchemy-blast')explosion(c,f,p);
  else refund(c,f,p);
  return true;
 };
})(window);
