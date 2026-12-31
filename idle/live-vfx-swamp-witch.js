/* The Swamp Witch. Visual clock follows combat events and feet; never deploys entities or changes targeting. */
(function(g){
 'use strict';
 const layers=g.PaperLiveInk=g.PaperLiveInk||{},T=Math.PI*2;
 const snake=new Image(),vial=new Image(),soulfire=new Image();snake.decoding=vial.decoding=soulfire.decoding='async';
 snake.src='assets/combat-vfx/witch-snake.webp?v=witch1';vial.src='assets/projectiles/vial-storybook.webp?v=storybook2';soulfire.src='assets/projectiles/soulfire-storybook.webp?v=storybook2';
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const r=i=>{const x=Math.sin(i*73.4+1.33)*31337.321;return x-Math.floor(x)};
 const rgba=(tone,a)=>'rgba('+tone+','+clamp(a)+')';
 const emerald='103,193,104',gold='243,222,151',plum='157,107,171',violet='92,61,120',mist='148,180,117',deep='36,51,38',white='238,248,196',yellow='192,206,93';
 function glow(c,x,y,rx,ry,tone,strength){
  if(rx<.1||ry<.1||strength<.006)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const gr=c.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,rgba(tone,strength));gr.addColorStop(.48,rgba(tone,strength*.60));gr.addColorStop(1,rgba(tone,0));
  c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
 }
 function star(c,x,y,s,color,alpha=1,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=rgba(color,alpha);c.beginPath();
  c.moveTo(-s,0);c.lineTo(-s*.2,-s*.20);c.lineTo(0,-s);c.lineTo(s*.20,-s*.20);c.lineTo(s,0);c.lineTo(s*.20,s*.20);c.lineTo(0,s);c.lineTo(-s*.20,s*.20);c.closePath();c.fill();c.restore();
 }
 function trail(c,points,tone,alpha,w){
  c.strokeStyle=rgba(tone,alpha);c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 }
 function sprite(c,im,x,y,w,h,dir=1,alpha=1,rot=0){
  if(!im.complete||!im.naturalWidth)return false;
  c.save();c.translate(x,y);c.rotate(rot);c.scale(dir,1);c.globalAlpha*=alpha;
  c.drawImage(im,-w*.5,-h,w,h);c.restore();return true;
 }
 function swirl(c,f,cx,cy,b,t,color,count=25,spread=.62){
  // Volume uses multiple drifting colored lobes with a softer dim back body,
  // narrow curling wisps and a scattering of liquid pinprick highlights.
  const fade=Math.sin(Math.PI*clamp(t))**.68,n=f.low?Math.ceil(count*.62):count;
  for(let i=0;i<n;i++){
   const z=r(f.key+i*7),a=2.399*i+t*(.75+z),p=t*(.5+.65*z);
   const x=cx+Math.cos(a)*b*spread*p, y=cy+Math.sin(a)*b*.31*p-b*t*.22;
   const size=b*(.075+.095*z)*(1+.8*t);
   glow(c,x,y,size,size*.72,i%4===0?deep:color,fade*(i%4===0?.37:.34)*(1-.28*z));
   if(i%3===0){const rise=b*(.11+.11*z),trailPts=[];
    for(let k=0;k<7;k++){let w=k/6;trailPts.push([x-Math.sin(a+w*1.6)*rise*w,y+rise*w]);}
    trail(c,trailPts,i%2?plum:mist,fade*.44,Math.max(.55,b*.012*(1-z*.5)));
    if(i%6===0)star(c,x,y,b*(.012+.013*z),gold,fade*(1-z),a);}
  }
 }
 function bolt(c,f,t){
  const [ax,ay]=f.from,[bx,by]=f.to,b=f.body,dir=f.dir,x=mix(ax,bx,t),y=mix(ay,by,t);
  const radius=b*.075,dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
  c.save();c.translate(x,y);
  // Poison glass core, lit green against plum vapors. The silhouette is a solid, moving orb.
  glow(c,0,0,radius*2.8,radius*2.1,emerald,.47);
  c.rotate(Math.atan2(dy,dx));
  for(let i=1;i<10;i++){const q=i/9,p=(t*14+i*.68);
   glow(c,-Math.min(len*t,b*.74)*q,Math.sin(p)*radius*(.4+q),radius*(.8+q),radius*(.55+.3*q),i%3===0?plum:emerald,.31*(1-q));}
  if(soulfire.complete&&soulfire.naturalWidth){
   const width=b*.54,height=width/2;c.drawImage(soulfire,-width*220/256,-height*65/128,width,height);
  }else{
  const gr=c.createRadialGradient(radius*.28,-radius*.23,0,0,0,radius*1.4);
  gr.addColorStop(0,'#f7ffe0');gr.addColorStop(.22,'#d0f6a3');gr.addColorStop(.48,'#67ba4d');gr.addColorStop(.77,'#375d38');gr.addColorStop(1,'#29342f');
  c.fillStyle=gr;c.beginPath();c.ellipse(0,0,radius*1.3,radius*.95,0,0,T);c.fill();
  c.strokeStyle=rgba(white,.82);c.lineWidth=.9;c.beginPath();c.ellipse(radius*.12,-radius*.14,radius*.86,radius*.65,0,-1.2,.6);c.stroke();
  }
  for(let i=0;i<5;i++)star(c,-radius*1.8*i,Math.sin(t*7+i)*radius*.88,.8+i*.13,emerald,(1-i/5)*.65);
  c.restore();
 }
 function potion(c,f,t){
  const [ax,ay]=f.from,[bx,by]=f.to,b=f.body,color=f.potion==='rage'?gold:f.potion==='attack'?'200,146,159':plum;
  const travel=.48;
  if(t<travel){
   const p=t/travel,x=mix(ax,bx,p),y=mix(ay,by-b*.25,p)-Math.sin(p*Math.PI)*Math.min(b*.7,Math.hypot(bx-ax,by-ay)*.35);
   c.save();c.translate(x,y);glow(c,0,0,b*.16,b*.18,color,.36);
   for(let j=1;j<=5;j++){const q=Math.max(0,p-j*.08),tx=mix(ax,bx,q)-x,ty=mix(ay,by-b*.25,q)-Math.sin(q*Math.PI)*b*.45-y;glow(c,tx,ty,b*.034,b*.04,color,.35*(1-j/6))}
   if(!sprite(c,vial,0,b*.12,b*.48,b*.24,1,1,(p-.5)*Math.PI)){
    // During the loading frame a short glint, never a substitute creature texture.
    star(c,0,0,b*.075,white,.9);}
   c.restore();
  }else{
   const p=(t-travel)/(1-travel),fade=(1-p)**.8,cy=by-b*.37;
   glow(c,bx,cy,b*.3,b*.35,color,fade*.24);
   for(let i=0;i<(f.low?10:19);i++){
    const a=i*2.4,rn=r(f.key+i),x=bx+Math.cos(a)*b*p*(.18+.24*rn),y=cy+Math.sin(a)*b*p*.26-b*p*(.1+.15*rn)-Math.sin(p*Math.PI)*b*.15;
    const len=b*(.024+.036*rn);trail(c,[[x-Math.cos(a)*len,y+len*.72],[x,y]],i%3?color:white,fade*.84,Math.max(1,len*.25));
    if(i%4===0)star(c,x,y,len,white,fade*.85,a);
   }
  }
 }
 function draw(c,f){
  if(!f.cue.startsWith('swamp-'))return false;
  const b=f.body,t=f.still?Math.max(.15,Math.min(.86,f.age/f.duration)):f.phase,[x,y]=f.p;
  c.save();
  if(f.cue==='swamp-shot'){bolt(c,f,clamp(f.age/f.duration));c.restore();return true;}
  if(f.cue==='swamp-potion-serve'){potion(c,f,t);c.restore();return true;}
  c.translate(x,y);
  if(f.cue==='swamp-transmute'||f.cue==='swamp-revert'){
   const reverse=f.cue==='swamp-revert',fade=Math.sin(t*Math.PI)**.5;
   swirl(c,f,0,-b*(reverse?.18:.30),b,t,plum,34,.64);
   glow(c,0,-b*.25,b*.24,b*.46,white,fade*.3);
   for(let i=0;i<(f.low?5:11);i++){
    const z=r(i+f.key),a=i*2.4+t*(reverse?-2:2),d=b*(.06+z*.39)*(reverse?1-t:t),yy=-b*.3+Math.sin(a)*d*.48-t*b*.13;
    star(c,Math.cos(a)*d,yy,b*(.015+.018*z),i%2?gold:white,fade*.84,a);
   }
  }else if(f.cue==='swamp-snake'){
   // The serpent emerges just behind the recipient, then lunges from that spot.
   // Its body moves with a real sprite and casts a soft ground shadow; each stage
   // uses independent smoke, saliva and scattering droplets, not an icon warp.
   const dir=f.dir===-1?-1:1,phase=t,back=dir*b*.54;
   const strike=clamp((phase-.27)/.27),retreat=clamp((phase-.60)/.38);
   const slide=1-(1-strike)**3,px=back*(1-.55*slide)+back*.13*retreat;
   const fade=Math.min(1,phase/.20)*(1-retreat),sy=-b*.025-b*.19*Math.sin(Math.PI*strike),hh=b*.47;
   glow(c,back,0,b*.28,b*.11,deep,.43*Math.max(fade,1-phase));
   swirl(c,f,back,-b*.11,b,Math.max(.02,phase),mist,13,.37);
   const aspect=snake.naturalWidth&&snake.naturalHeight?snake.naturalWidth/snake.naturalHeight:1;
   sprite(c,snake,px,sy,hh*aspect,hh,-dir,fade,dir*(.17*Math.sin(Math.PI*strike)));
   if(phase>.38&&phase<.85){const p=(phase-.38)/.47;glow(c,0,-b*.21,b*.21,b*.29,yellow,(1-p)*.5);
    for(let i=0;i<(f.low?6:12);i++){const a=i*2.4+r(f.key+i),h=r(i*3+6),xx=Math.cos(a)*b*p*(.15+.28*h),yy=-b*.22+Math.sin(a)*b*p*.18;
     trail(c,[[xx,yy],[xx+.024*b*Math.cos(a),yy-.04*b*(1-p)]],i%3?emerald:yellow,(1-p)*.78,b*.013);if(i%3===0)star(c,xx,yy,b*.017,white,(1-p)*.8,a);}
   }
  }else if(f.cue==='swamp-venom-tick'||f.cue==='swamp-contact'){
   const fade=1-t;
   swirl(c,f,0,-b*.35,b,t,emerald,f.cue==='swamp-contact'?15:12,.35);
   for(let i=0;i<(f.low?4:8);i++){const a=i*2.399+.6,rr=b*(.10+.12*r(f.key+i)),xx=Math.cos(a)*rr,yy=-b*.34+Math.sin(a)*rr*.35-b*t*.19;
    glow(c,xx,yy,b*.025,b*.032,yellow,fade*.68);star(c,xx,yy,b*.014,white,fade*.58,a);}
  }else if(f.cue==='swamp-potion-mend'){
   const fade=Math.sin(t*Math.PI);
   for(let i=0;i<(f.low?4:8);i++){
    const a=(i*2.399)+t*2.1,xx=Math.cos(a)*b*.18,yy=-b*(.09+t*.55+r(f.key+i)*.12);
    glow(c,xx,yy,b*.045,b*.075,emerald,fade*.56);star(c,xx,yy,b*.02,gold,fade*.79,a);}
  }else if(f.cue==='swamp-cauldron'){
   const fade=Math.sin(t*Math.PI),col=f.potion==='venom'?emerald:plum;
   swirl(c,f,f.dir*b*.22,-b*.35,b,t,col,22,.45);
   for(let j=0;j<8;j++){const a=T*j/8+t*1.85;star(c,Math.cos(a)*b*.26,-b*.62+Math.sin(a)*b*.09,b*.018,gold,fade*.53,a);}
  }
  c.restore();return true;
 }
 layers.swampWitch=draw;
})(window);
