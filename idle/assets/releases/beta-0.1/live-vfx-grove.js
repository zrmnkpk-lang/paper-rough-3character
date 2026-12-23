/* Battlefield material passes: woodland spellwork and fairy mists.
   All geometry is evaluated from the simulation clock; no timers or allocations of DOM nodes. */
(() => {
 'use strict';
 const api=window.PaperLiveInk=window.PaperLiveInk||{};
 const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const noise=i=>{const x=Math.sin(i*91.734+2.17)*43758.5453;return x-Math.floor(x)};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const sine=x=>Math.sin(x*Math.PI);
 function oval(g,x,y,rx,ry,tone,a=1) {
  if(rx<.05||ry<.05||a<.001)return;
  g.save();g.translate(x,y);g.scale(rx,ry);g.globalAlpha*=a;
  const paint=g.createRadialGradient(0,0,0,0,0,1);
  for(const stop of tone)paint.addColorStop(stop[0],stop[1]);
  g.fillStyle=paint;g.fillRect(-1,-1,2,2);g.restore();
 }
 const mulch=[[0,'#1a291eb0'],[.6,'#15241a60'],[1,'#111a1800']];
 const lime=[[0,'#ccff9d91'],[.32,'#91d76869'],[.7,'#4a754d39'],[1,'#24372800']];
 const amber=[[0,'#ffda7eab'],[.37,'#db985c73'],[.7,'#82573536'],[1,'#44272000']];
 const lilac=[[0,'#c5b6ff9e'],[.27,'#9580eb64'],[.6,'#62558c4a'],[1,'#352c5b00']];
 const graphite=[[0,'#504071a6'],[.31,'#5046687a'],[.63,'#342c4b58'],[1,'#261f4000']];
 const emberLeaf=[[0,'#f3a669bb'],[.52,'#ab654757'],[1,'#9e573800']];
 const jade={base:'#212b1a',moss:'#526345',seam:'#acbf77',thorn:'#d7ce9a',dark:'#263826'};
 const rust={base:'#301b1e',moss:'#674038',seam:'#bb7659',thorn:'#edb08b',dark:'#432828'};
 const shade={base:'#211e2d',moss:'#423854',seam:'#876d9e',thorn:'#a98ab5',dark:'#282436'};
 function leaf(g,x,y,ang,w,len,base,tip,a=1) {
  if(a<=0||w<=0||len<=0)return;
  g.save();g.translate(x,y);g.rotate(ang);g.globalAlpha*=a;
  const grad=g.createLinearGradient(0,0,len,0);grad.addColorStop(0,base);grad.addColorStop(1,tip);
  g.fillStyle=grad;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.43,-w,len,0);
  g.quadraticCurveTo(len*.51,w*.66,0,0);g.fill();
  g.strokeStyle=tip;g.lineWidth=Math.max(.3,w*.15);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.46,-w*.11,len*.86,-w*.025);g.stroke();
  g.restore();
 }
 function line(g,points,width,fill){
  g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  g.strokeStyle=fill;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();
 }
 // Uneven tapered woody strands, inset grain, and exposed thorn cross sections.
 function vine(g,path,w,s,skin,alpha=1) {
  if(path.length<2||alpha<.01)return;
  g.save();g.globalAlpha*=alpha;
  const last=path.length-1, left=[],right=[];
  function width(t){return Math.max(.33,w*(.22+.78*(1-t)**.8)*(.93+.12*Math.sin(t*19+s)));}
  for(let i=0;i<=last;i++){
   const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(last,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,k=width(i/last);
   left.push([p[0]-dy/d*k,p[1]+dx/d*k]);right.push([p[0]+dy/d*k,p[1]-dx/d*k]);
  }
  g.beginPath();g.moveTo(...left[0]);for(let i=1;i<=last;i++)g.lineTo(...left[i]);
  for(let i=last;i>=0;i--)g.lineTo(...right[i]);
  g.closePath();g.fillStyle=skin.base;g.fill();
  line(g,path,Math.max(.8,w*.78),skin.moss);
  line(g,left.map((p,i)=>[lerp(p[0],path[i][0],.32),lerp(p[1],path[i][1],.32)]),Math.max(.5,w*.21),skin.seam);
  for(let i=2;i<last;i+=3){
   const a=path[i-1],p=path[i],b=path[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
   const dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d,z=noise(i+s*12),side=z>.38?1:-1;
   const k=width(i/last),nx=-dy*side,ny=dx*side;
   g.beginPath();g.moveTo(p[0]-dx*k,p[1]-dy*k);
   g.quadraticCurveTo(p[0]+nx*k*1.65,p[1]+ny*k*1.65,p[0]+nx*k*(2.55+z*1.3)+dx*k,p[1]+ny*k*(2.55+z*1.3)+dy*k);
   g.quadraticCurveTo(p[0]+nx*k*1.15+dx*k*.6,p[1]+ny*k*1.15+dy*k*.6,p[0]+dx*k*1.04,p[1]+dy*k*1.04);
   g.fillStyle=skin.thorn;g.fill();g.strokeStyle=skin.dark;g.lineWidth=Math.max(.35,w*.16);g.stroke();
   if(z>.56)leaf(g,p[0],p[1],Math.atan2(dy,dx)+side*1.0,k*1.08,k*4.2,skin.dark,skin.seam,.83);
   line(g,[[p[0]-dy*k*.4,p[1]+dx*k*.4],[p[0]+dx*k*.52+dy*k*.15,p[1]+dy*k*.52-dx*k*.15]],.62,skin.base);
  }
  g.restore();
 }
 function helix(h,turn,s,t,a=0,extent=1){
  const out=[],n=Math.max(4,Math.ceil(extent*24));
  for(let i=0;i<=n;i++){
   const z=i/n*extent, angle=(s+z*turn)*TAU;
   const radius=h*(.41-z*.12);
   const x=Math.cos(angle)*radius+Math.sin(z*6+s)*h*.045;
   const y=-h*(.10+z*.82)+Math.sin(angle)*h*(.085-z*.040)+Math.sin(t*2.4+z*5+a)*h*.021;
   out.push([x,y]);
  }
  return out;
 }
 function motes(g,n,h,t,s,color,spread=.5,life=1){
  g.save();g.globalAlpha*=life;
  for(let i=0;i<n;i++){
   const k=s+i*13.5,z=noise(k),u=(noise(k+7)+t*(.22+z*.24))%1;
   const x=(noise(k+3)-.5)*h*spread*2+sine(u)*Math.sin(k+t*1.7)*h*.15;
   const y=-h*(u*.95+.12),r=h*(.005+z*.012);
   g.globalAlpha=life*(.15+.8*sine(u));g.fillStyle=color;
   g.beginPath();g.ellipse(x,y,r*(1+z),r,Math.sin(k),0,TAU);g.fill();
  }
  g.restore();
 }
 function thorns(g,h,a,t,s,snap=false) {
  const growth=snap?1:smooth(a*5+.06), op=snap?sine(clamp(a)):.83+.13*Math.sin(t*3);
  oval(g,0,0,h*.56,h*.19,mulch,op);
  oval(g,0,-h*.45,h*.46,h*.54,lime,(snap?.58:.36)*op);
  for(let i=0;i<3;i++){
   const f=helix(h*(snap?1+a*.31:1),1.04+i*.07,i*.332-.12,t,s,growth);
   const width=h*(.029+i*.006);
   vine(g,f,width,s+i,jade,(i===1?.66:1)*op);
  }
  // Two separate tendrils read against the shoulders, not just the pedestal.
  for(const side of [-1,1]){
   const root=Array.from({length:13},(_,j)=>{
    const z=j/12*growth;
    return [side*h*(.20+.39*sine(z*.78))+h*.06*Math.sin(z*5+t*1.8),-h*(.12+z*.67)+h*.06*Math.sin(z*6)];
   });
   vine(g,root,h*.024,s+side+6,jade,.93*op);
  }
  if(snap)for(let i=0;i<14;i++){
   const r=noise(s+i),d=i%2===0?-1:1;
   const x=d*h*(.21+a*(.3+r*.52)),y=-h*(.24+r*.6)+a*h*.18*(r-.6);
   leaf(g,x,y,-d*(.4+r),h*.025,h*.13,jade.dark,jade.thorn,op);
  }
  motes(g,snap?16:12,h,t,s,'#bdea86',.52,op);
 }
 function root(g,h,a,t,s) {
  const progress=smooth(a*4+.07),op=Math.max(0,Math.min(1,a*11,(1-a)*6));
  oval(g,0,0,h*.80,h*.27,mulch,op);oval(g,0,-h*.22,h*.57,h*.30,amber,.42*op);
  for(let i=0;i<7;i++){
   const side=(i%2)*2-1,k=s+i*2.8,r=noise(k),height=.65+r*.37,length=h*(.64+r*.14);
   const points=Array.from({length:18},(_,j)=>{
    const z=j/17*progress;
    const x=side*length*(1-z*1.25)+Math.sin(z*(7+r*2)+i)*h*(.06+z*.03);
    return [x,-h*z**1.34*height+.04*h*Math.cos(z*7+i)];
   });
   vine(g,points,h*(.024+r*.018),k,rust,op*(i<4?1:.8));
  }
  for(let i=0;i<15;i++){
   const k=s+i*4.4,r=noise(k),phi=noise(k+4)*TAU;
   const x=Math.cos(phi)*h*(.2+r*.59)*progress;
   const y=Math.sin(phi)*h*.18*progress-h*.13*sine(a);
   leaf(g,x,y,phi,h*.017,h*(.05+r*.07),rust.dark,rust.thorn,op*(1-progress*.24));
  }
  motes(g,10,h*.75,t,s,'#e09b6a',.86,op*.72);
 }
 function ward(g,h,a,t,s,heal) {
  const q=smooth(a*3.4),f=clamp(Math.min(a*10,(1-a)*3.8));
  oval(g,0,-h*(heal?.42:.39),h*(.40+.13*q),h*.53,lime,f*(heal?.83:.62));
  oval(g,0,0,h*.54,h*.14,heal?amber:lime,f*.62);
  for(let i=0;i<(heal?12:9);i++){
   const k=s+i*3.84,r=noise(k),z=(a*(.65+r*.4)+r*.5)%1;
   const ph=r*TAU+t*(heal?1.7:.95);
   const x=Math.cos(ph)*h*(.23+.15*(1-z)),y=-h*(.1+.86*z)+Math.sin(ph)*h*.115;
   leaf(g,x,y,ph-1.25,h*(.019+r*.022),h*(.09+r*.14),heal?'#68824f':'#456444',heal?'#f6e195':'#defd9f',f*(.3+.7*sine(z)));
  }
  if(!heal)for(let i=0;i<3;i++){
   const rows=helix(h,.48,i*.333+.03,t,s,q);
   vine(g,rows,h*.013,s+i,jade,f*.74);
  }
  motes(g,12,h,t,s,heal?'#f5edab':'#c4ff9d',.45,f);
 }
 function weak(g,h,a,t,s) {
  const f=Math.max(0,Math.min(1,a*8,(1-a)*3.1));
  oval(g,0,-h*(.72-.48*a),h*.53,h*.58,graphite,f);
  oval(g,0,-h*.21,h*.38,h*.34,emberLeaf,f*.36);
  for(let i=0;i<11;i++){
   const k=s+i*3.23,z=noise(k),u=(z*.56+a*.68)%1,x=(noise(k+.6)-.5)*h*.92;
   const y=-h*(1.16-u)+Math.sin(t*2+i)*h*.04;
   const L=h*(.11+.14*z);
   g.beginPath();g.moveTo(x-L*.16,y-L);g.bezierCurveTo(x-L*.36,y-L*.35,x+L*.34,y-L*.16,x+L*.06,y+L*.37);
   g.bezierCurveTo(x+L*.31,y-L*.04,x+L*.20,y-L*.57,x-L*.16,y-L);g.closePath();
   const ink=g.createLinearGradient(x,y-L,x,y+L*.37);
   ink.addColorStop(0,'#69608400');ink.addColorStop(.44,'#7e7296');ink.addColorStop(1,'#26233800');
   g.fillStyle=ink;g.save();g.globalAlpha*=sine(u)*f*.81;g.fill();g.restore();
  }
  for(let i=0;i<8;i++){
   const z=noise(s+i*6.8),k=noise(s+i+3),x=h*(z-.5)*(.45+a),y=-h*(.97-.82*a)+k*h*.11;
   leaf(g,x,y,1.2+z*1.8,h*.015,h*(.05+z*.11),shade.dark,'#cfacd9',f*.69);
  }
 }
 function sleep(g,h,rx,ry,a,t,s,field) {
  const f=clamp(Math.min(a*9,(1-a)*2.6));if(f<.003)return;
  const xMax=field?Math.max(h*.55,rx):h*.57, yMax=field?Math.max(h*.14,ry):h*.16;
  // Puffs are depth-sorted implicitly from rear to front; the low pass leaves the cast name and health bars untouched.
  oval(g,0,0,xMax*1.10,yMax*1.32,lilac,f*.79);
  for(let i=0;i<(field?21:8);i++){
   const k=s+i*7.43,z=noise(k),k2=noise(k+2),slide=Math.sin(k+t*.63);
   const x=(z-.5)*xMax*1.88+slide*xMax*.11,y=(k2-.5)*yMax*1.53-yMax*.16;
   const lane=(.8+.2*Math.sin(k+t));
   oval(g,x,y,xMax*(field?.22:.46)*lane,yMax*(.32+k2*.29),i%4===0?graphite:lilac,f*(field?.64:.82)*lane);
  }
  for(let i=0;i<(field?25:10);i++){
   const k=s+i*3.49,z=noise(k),u=(noise(k+9)+t*.22)%1;
   const x=(z-.5)*xMax*1.88+Math.sin(k+t)*xMax*.12;
   const y=-yMax*.36-h*(field?.26:.34)*u+Math.sin(k)*yMax*.4;
   const r=Math.max(.75,h*.010+z*h*.012);
   leaf(g,x,y,Math.sin(k+t)*1.2,r,r*3.5,'#7f6da5','#e8d9ff',sine(u)*f*.9);
  }
  if(!field){
   // Hush the target in two low strands of falling paper petals without drowning the portrait.
   for(let i=0;i<4;i++){
    const q=(t*.53+i*.25)%1,side=i%2?-1:1;
    leaf(g,side*h*(.22+q*.13),-h*(.62-.54*q),side*(.46+q),h*.013,h*.047,'#754f80','#e2c7e5',f*sine(q)*.52);
   }
   oval(g,0,-h*.62,h*.36,h*.39,lilac,f*.25);
  }
 }
 function staffBreak(g,h,a,s,dir){
  const phase=smooth(a*1.5),f=sine(a)**.77;
  const staffX=dir*h*.28,staffY=-h*.69;
  // White-hot sap runs upward on the staff, then a tap splits the soil sideways.
  const sap=g.createLinearGradient(0,-h*.86,0,0);
  sap.addColorStop(0,'#faf1cabf');sap.addColorStop(.53,'#d89b63');sap.addColorStop(1,'#8b392a15');
  g.save();g.globalAlpha*=f;
  line(g,[[staffX,staffY-h*.08*(1-phase)],[staffX-dir*h*.06,-h*.27],[staffX-dir*h*.12,0]],h*.016,sap);g.restore();
  for(let i=0;i<6;i++){
   const n=noise(s+i*4),side=i%2?-1:1,spread=phase*h*(.18+n*.68);
   const points=[[staffX-dir*h*.12,0],[staffX+side*spread*.53,-h*.036],[staffX+side*spread,.04*h*n]];
   vine(g,points,h*.015,s+i,rust,f*.86);
   leaf(g,staffX+side*spread, -h*(.07+n*.25)*sine(a),side*(.6+a),h*.014,h*.061,rust.dark,rust.thorn,f*.92);
  }
 }
 function squeezeRoot(g,h,a,s){
  const pull=sine(a)**1.6,op=sine(a)**.83;
  for(const d of [-1,1]){
   const points=Array.from({length:14},(_,j)=>{
    const q=j/13;
    return [d*h*((.48-.33*q)*(1-.54*pull)+.041*Math.sin(q*11)), -h*(.12+.57*q+.08*pull*sine(q))];
   });
   vine(g,points,h*.027,s+d,rust,op*.92);
  }
 }
 function pollen(g,h,a,fx,shoot){
  const f=sine(a)**.87,seed=fx.key||1;
  if(shoot){
   const dx=fx.to[0]-fx.from[0],dy=fx.to[1]-fx.from[1],swing=smooth(a*1.17),sign=dx<0?-1:1;
   for(let i=0;i<(fx.low?8:16);i++){
    const v=noise(seed+i*9),p=clamp(swing-v*.38),bend=sine(p);
    const x=(p-1)*dx+sign*bend*(v-.5)*h*.48,y=(p-1)*dy-h*(.12+bend*(.22+v*.63));
    leaf(g,x,y,(v-.5)*2+a*3,h*(.009+v*.022),h*(.033+v*.056),'#936887','#fff0cd',f*.88*(1-v*.48));
   }
   return;
  }
  // Petal-like butterfly wings peel off the caster, rather than a false ground radius.
  for(let i=0;i<6;i++){
   const side=i%2?-1:1,n=Math.floor(i/2),x=side*h*(.14+n*.11+a*(.15+n*.09)),y=-h*(.57+n*.13+.18*a);
   const len=h*(.18+n*.035)*(1-.21*a),wid=h*(.061+n*.014),rot=side*(-.26-n*.38+a*.48);
   leaf(g,x,y,rot,wid,len,'#483354','#f0bdcd',f*.87);
   leaf(g,x-side*.028*h,y+.022*h,rot+.23*side,wid*.34,len*.71,'#8b587e','#fff0d3',f*.70);
  }
  motes(g,fx.low?6:12,h*.52,fx.still?.48:fx.age,seed,'#ebc7dc',.42,f*.75);
 }
 const cues=new Set(['druid-vines-release','druid-vines-strain','blossom-sleep-pollen','druid-shield','druid-thorn-aura','druid-thorn-snap','druid-vines','druid-heal','blossom-weak','blossom-sleep','blossom-sleep-target']);
 api.grove=(g,fx)=>{
  if(!cues.has(fx.cue))return false;
  const h=clamp(fx.body||90,30,186),a=clamp(fx.phase??0),t=fx.age??a,s=(Number(fx.key)||1)*.73;
  g.save();g.translate(fx.p[0],fx.p[1]);
  switch(fx.cue){
   case 'druid-shield':ward(g,h,a,t,s,false);break;
   case 'druid-heal':ward(g,h,a,t,s,true);break;
   case 'druid-thorn-aura':thorns(g,h,a,t,s);break;
   case 'druid-thorn-snap':thorns(g,h,a,t,s,true);break;
   case 'druid-vines-release':staffBreak(g,h,a,s,fx.dir);break;
   case 'druid-vines-strain':squeezeRoot(g,h,a,s);break;
   case 'druid-vines':root(g,h,a,fx.still?.5:t,s);break;
   case 'blossom-weak':weak(g,h,a,t,s);break;
   case 'blossom-sleep':pollen(g,h,a,fx,false);break;
   case 'blossom-sleep-pollen':pollen(g,h,a,fx,true);break;
   case 'blossom-sleep-target':sleep(g,h,0,0,a,fx.still?.48:t,s,false);break;
  }
  g.restore();
  return true;
 };
})();
