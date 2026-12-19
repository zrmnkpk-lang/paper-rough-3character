'use strict';
// Paint combat-space fire on the simulation clock. All distances passed in are
// already projected by the caller; this module has no gameplay state.
const PaperEmberWave=(()=>{
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
 const rnd=n=>{const x=Math.sin(n*127.1+19.17)*43758.5453;return x-Math.floor(x)};
 const tau=2*Math.PI;
 function glow(c,x,y,w,h,color,opacity=1){
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=opacity;
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'#0000');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 function curve(c,x,y,b,h,lean,bend){
  c.beginPath();c.moveTo(x-b*.32,y+1);
  c.bezierCurveTo(x-b*.78,y-h*.24,x+b*.42,y-h*.40,x+lean*.65,y-h*.65);
  c.bezierCurveTo(x+lean*.95,y-h*.85,x+lean*.84+bend,y-h*.91,x+lean+bend,y-h);
  c.bezierCurveTo(x+lean+bend*.76,y-h*.78,x+lean*.83+b*.74,y-h*.56,x+b*.36,y-h*.32);
  c.bezierCurveTo(x+b*.82,y-h*.17,x+b*.47,y+h*.055,x+b*.09,y+h*.025);c.quadraticCurveTo(x-b*.24,y-h*.014,x-b*.32,y+1);c.closePath();
 }
 function tongue(c,x,y,b,h,lean,bend,tone,opacity=1){
  if(h<2||b<1)return;
  c.save();c.globalAlpha*=opacity;
  let g=c.createLinearGradient(x,y-h,x,y);
  if(tone===0){g.addColorStop(0,'#ac291000');g.addColorStop(.21,'#a5260eab');g.addColorStop(.76,'#e54e1bea');g.addColorStop(1,'#7c1a12ae');}
  else{g.addColorStop(0,'#ec631e00');g.addColorStop(.21,'#f9762ce9');g.addColorStop(.49,'#ffb542');g.addColorStop(.8,'#ffe58f');g.addColorStop(1,'#d64d1590');}
  c.fillStyle=g;curve(c,x,y,b,h,lean,bend);c.fill();
  if(tone){
   g=c.createLinearGradient(x,y-h*.72,x,y);g.addColorStop(0,'#ffffcc00');g.addColorStop(.6,'#fff4c9e6');g.addColorStop(1,'#ffb65ba8');
   c.fillStyle=g;curve(c,x+b*.11,y+.7,b*.31,h*.78,lean*.82,bend*.8);c.fill();
   const v=c.createLinearGradient(x,y-h*.8,x,y);
   v.addColorStop(0,'#ffd47800');v.addColorStop(.42,'#ffdb7ac6');v.addColorStop(1,'#ff9f3c18');
   c.strokeStyle=v;c.lineWidth=Math.max(.65,b*.04);c.lineCap='round';
   for(let i=0;i<3;i++){
    const q=(i-1)*.17,top=.55+i*.11;
    c.beginPath();c.moveTo(x+b*q,y-h*.06);
    c.bezierCurveTo(x+b*(q-.26),y-h*.26,x+lean*(.47+q)+b*.42,y-h*.37,x+lean*(.66+q)+bend*.65,y-h*top);c.stroke();
   }
  }
  c.restore();
 }
 function sparks(c,x,y,dx,rise,time,scale,count,seed=0,alpha=1){
  c.save();c.lineCap='round';
  for(let i=0;i<count;i++){
   const a=rnd(seed+i*7), b=rnd(seed+i*19+2), f=(time*(.34+a*.35)+rnd(i+seed))%1;
   const px=x+dx*(.06+f)*(.4+b*.6)+(a-.5)*scale*.55,py=y-rise*f*(.23+a*.77)+(b-.5)*scale*.36+Math.sin(f*5+i)*scale*.07;
   const len=(2+a*6)*scale/80;
   c.strokeStyle=i%4===0?'#fff2b1':'#ff9a46';c.lineWidth=.6+a*1.3;
   c.globalAlpha=alpha*(1-f)*(.45+b*.5);c.beginPath();c.moveTo(px,py);
   c.lineTo(px-Math.sign(dx)*len,py+len*.55);c.stroke();
  }
  c.restore();
 }
 function stain(c,x0,x1,y,b,t,alpha,low){
  const x=(x0+x1)*.5,w=Math.abs(x1-x0)*.5;if(w<1||alpha<=0)return;
  glow(c,x,y,w+small(b*.1),b*.29,'#170a08ab',alpha);
 glow(c,x,y,w+small(b*.1),b*.23,'#8e241a3a',alpha);
  const total=low?30:72;
  c.save();for(let i=0;i<total;i++){
   const r=rnd(i*6+1),q=rnd(i*5+3),m=rnd(i*11+2),xx=mix(x0,x1,r), yy=y+(q-.5)*b*(.5+.5*r);
   const heat=clamp(1-Math.abs(x1-xx)/(b*1.2));c.globalAlpha=(.22+.63*m)*alpha*(.4+.6*r);
   c.strokeStyle=i%5===0?'#ed6b2e':i%4===0?'#8f3b21':'#301615';
   c.lineWidth=(.7+2.6*q)*(i%5===0?.68:1);
   c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+Math.sign(x1-x0)*(1+5*m)*(1+heat),yy+(m-.45)*b*.055);c.stroke();
   if(heat>.1&&i%8===0)glow(c,xx,yy,3+3*q,2+q,'#ff5d1fa0',alpha*heat*(.6+.4*Math.sin(t*9+i)));
  }
  c.restore();
 }
 const small=n=>Math.max(1,n);
 function render(c,kind,t,o){
  const {src,dst=src,span,seconds=1,low=false,still=false,anchor=null,dir:direction}=o;
  const [sx,sy]=src,[dx,dy]=dst,dir=direction||Math.sign(dx-sx)||1,b=span;
  if(!Number.isFinite(b)||b<3)return;
  const tick=still?Math.floor(t*7)/7:t;
  if(kind==='charge'){
   const p=clamp(t/seconds),a=Math.sin(p*Math.PI*.86)*.9;
   const [ax,ay]=anchor||[sx+dir*b*.24,sy-b*.52];
   glow(c,ax,ay,b*.23,b*.21,'#ff8d358f',a);glow(c,ax,ay,b*.068,b*.073,'#fff0ad',a);
   c.save();c.globalAlpha=a;c.strokeStyle='#ffae5c';c.lineWidth=Math.max(1,b*.014);
   c.beginPath();c.ellipse(sx+b*.18*dir,sy,b*.36,b*.13,0,dir>0?-1.15:1.98,dir>0?1.15:4.31);c.stroke();c.restore();
   sparks(c,ax,ay,-dir*b*.25,b*.36,tick,b,low?10:23,13,a);
   for(let i=0;i<10;i++){
    const z=(i/9-.5)*2, x=sx+dir*b*(.50-z*z*.22), yy=sy+z*b*.17;
    tongue(c,x,yy,b*.09,b*(.08+.075*rnd(i)),dir*b*.06,dir*b*.025,1,a);
   }
   sparks(c,sx+dir*b*.32,sy+b*.01,-dir*b*.2,b*.22,tick+.2,b,low?7:16,29,a);
   return;
  }
  if(kind==='impact'){
   const p=clamp(t/seconds),alpha=Math.pow(1-p,.92),h=b*(.73+.36*p);
   glow(c,sx,sy-b*.27,b*.5,b*.56,'#ff8a1b8d',alpha);
   for(let i=0;i<6;i++)tongue(c,sx+(i-2.5)*b*.115,sy-b*.06,b*.24,h*(.45+rnd(i+7)*.64),-dir*b*(.21+.13*rnd(i+4)),dir*b*.1,i%3?1:0,alpha);
   sparks(c,sx,sy-b*.3,-dir*b*.8,b*.92,tick+.3,b,low?8:18,49,alpha);
   return;
  }
  const p=clamp(t/seconds),fade=1-clamp((t-seconds)/.76),f=mix(sx,dx,p),y=mix(sy,dy,p),size=b*(.82+.18*clamp(p*5)),arrive=clamp(p*12+.32);
  stain(c,sx,f,y,b,tick,fade,low);
  const trail=Math.min(b*.66,Math.abs(f-sx));
  if(trail>4&&fade>.06){for(let i=0;i<(low?4:7);i++){
   const k=rnd(i+9),v=rnd(i+3),xx=f-dir*trail*(.42+.58*k), yy=y+(v-.5)*b*.76-b*.08;
   glow(c,xx,yy-b*.08,b*(.15+.12*k),b*(.16+.22*v),'#a892774a',fade*.52);
  }}
  if(t>seconds){sparks(c,f,y,-dir*b*.42,b*.48,tick,b,low?8:21,81,fade*.73);return;}
  glow(c,f-dir*size*.23,y,size*.41,size*.62,'#ff692b54',arrive);
  const n=low?13:22;
  // In world-space the leading contact stays within the existing linear sweep.
  // The arc sits *behind* that contact; tall flames project over the ground below it.
  for(let i=0;i<n;i++){
   const s=i/(n-1)*2-1,seed=i*17, jitter=Math.sin(tick*11+seed)*.13;
   const rootX=f-dir*size*(.04+.42*s*s), rootY=y+s*b*.50;
   const h=size*(.19+.23*rnd(seed+4)+jitter*.44)*(1-.53*Math.abs(s)**3), w=size*(.11+.12*rnd(seed+6)),lean=-dir*size*(.18+.15*rnd(seed+9)),bend=dir*size*(.08+Math.sin(tick*6+seed)*.1);
   tongue(c,rootX-dir*size*.12,rootY,w*1.4,h*1.37,lean*1.3,bend,0,arrive*.90);
   tongue(c,rootX,rootY,w,h,lean,bend,1,arrive);
   if(i%2===0)tongue(c,rootX-dir*size*.14,rootY+size*.016,w*.58,h*.55,lean*.68,bend,1,arrive*.73);
  }
  sparks(c,f-dir*b*.2,y,-dir*b*.67,b*.64,tick,b,low?13:39,29,arrive);
 }
 function fit(node,container,low){
  // One bounded render surface per active effect, never device-pixel-ratio sized.
  const w=container.clientWidth,h=container.clientHeight;
  const k=Math.min(low?.82:1.25,(low?660:1100)/Math.max(1,w),(low?500:830)/Math.max(1,h));
  const nx=Math.max(1,Math.round(w*k)),ny=Math.max(1,Math.round(h*k));
  if(node.width!==nx||node.height!==ny){node.width=nx;node.height=ny;}
  return [nx,ny];
 }
 function draw(node,container,kind,opts,t){
  const [w,h]=fit(node,container,opts.low);const ctx=node.getContext('2d');if(!ctx)return;
  if(opts.clear!==false)ctx.clearRect(0,0,w,h);
  const pt=p=>[p[0]*w/100,p[1]*h/100];
  render(ctx,kind,t,{...opts,src:pt(opts.src),dst:pt(opts.dst||opts.src),span:opts.width*h/100,anchor:opts.anchor?pt(opts.anchor):null});
 }
 function attach(board,kind,at,opts){
  const node=document.createElement('canvas');node.className='ember-combat-canvas ember-combat-'+kind;node.dataset.emberFx=kind;node.setAttribute('aria-hidden','true');board.append(node);
  const end=at+opts.seconds+(kind==='wave'?.76:0);
  let elapsed=0,drawn=-1;
  const a={set currentTime(ms){elapsed=Math.max(0,ms/1000);},cancel(){}};
  const follow=()=>{
   const frame=Math.round(elapsed*(opts.still?8:opts.low?30:60));
   if(frame===drawn)return;drawn=frame;
   draw(node,board,kind,opts,elapsed);
   node.dataset.emberFrame=String(frame);
   if(kind==='wave')node.dataset.front=String(mix(opts.src[0],opts.dst[0],clamp(elapsed/opts.seconds)));
  };
  follow();
  return {node,a,t:at,end,follow};
 }
 return Object.freeze({render,draw,attach});
})();
if(typeof module!=='undefined')module.exports=PaperEmberWave;
