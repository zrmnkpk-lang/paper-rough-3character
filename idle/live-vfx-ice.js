// Weather-driven battlefield ice cues, keyed to engine time; no game state.
(function(global){
'use strict';
const cues=global.PaperLiveInk=global.PaperLiveInk||{};
const TAU=2*Math.PI,cl=x=>Math.max(0,Math.min(1,x)),mix=(a,b,f)=>a+(b-a)*f;
const hash=i=>{const a=Math.sin(i*127.1+19.131)*43758.5453;return a-Math.floor(a)};
const ink=(rgb,a)=>'rgba('+rgb+','+cl(a)+')';
const white='232,252,255',slate='73,119,165',cyan='114,206,232',night='29,55,93';
function glow(c,x,y,rx,ry,rgb,a){
 if(rx<.1||ry<.1||a<.005)return;
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,ink(rgb,a));g.addColorStop(.48,ink(rgb,a*.48));g.addColorStop(1,ink(rgb,0));
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function stroke(c,x,y,x2,y2,w,rgb,a){
 if(a<.005||w<.05)return;
 c.strokeStyle=ink(rgb,a);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
}
function crystal(c,x,y,w,h,angle,a){
 c.save();c.translate(x,y);c.rotate(angle);
 const g=c.createLinearGradient(-w*.5,0,w*.5,-h*.15);
 g.addColorStop(0,ink(night,a*.65));g.addColorStop(.52,ink(cyan,a*.77));g.addColorStop(1,ink(white,a*.83));
 c.fillStyle=g;c.beginPath();c.moveTo(-w*.53,h*.25);c.lineTo(-w*.38,-h*.23);
 c.lineTo(w*.19,-h*.66);c.lineTo(w*.52,-h*.29);c.lineTo(w*.45,h*.25);c.lineTo(-w*.18,h*.46);c.closePath();c.fill();
 c.strokeStyle=ink(white,a*.7);c.lineWidth=Math.max(.45,Math.min(1.25,w*.075));c.stroke();
 stroke(c,-w*.16,h*.34,w*.19,-h*.66,Math.max(.4,w*.075),white,a*.59);
 stroke(c,-w*.38,-h*.23,w*.41,-h*.18,Math.max(.4,w*.055),white,a*.42);
 c.restore();
}
function snowfield(c,f,x,y,p,k){
 const rx=f.rX,ry=f.rY;
 const t=f.still?.83:f.age,rise=cl(p*12),end=cl((1-p)*11),a=.84*rise*end;
 glow(c,x,y,rx,ry,slate,a*.39);
 glow(c,x+rx*.08,y-ry*.16,rx*.85,ry*.90,cyan,a*.18);
 const N=f.low?52:101;
 // Changing wind advances vertically through a volume, not along a surface ring.
 for(let i=0;i<N;i++){
  const j=k+i*37,q=hash(j),z=hash(j+2),u=hash(j+3),v=hash(j+4),b=hash(j+6);
  const angle=TAU*z,rad=Math.sqrt(q),cx=x+Math.cos(angle)*rx*rad,cy=y+Math.sin(angle)*ry*rad;
  const h=ry*(.44+.49*hash(j+7)),fall=(u+t*(.58+.67*b))%1;
  const d=h*(fall-1),xx=cx+d*(.47+.34*z)+Math.sin(t*2.2+i)*h*.053,yy=cy+d;
  const opacity=a*(.35+v*.58)*Math.sin(Math.PI*fall)**.48,trail=.018*h+.06*h*b;
  c.lineCap='round';
  if(i%5===0){
   crystal(c,xx,yy,1.8+v*2.5,3+v*5.4,.38+t*(z-.5)*3,opacity);
  }else{
   stroke(c,xx,yy,xx-trail*.53,yy-trail,.66+b*1.48,i%3===0?cyan:white,opacity);
   if(i%7===0)glow(c,xx,yy,2+5*b,2+5*b,white,opacity*.53);
  }
 }
 for(let i=0;i<(f.low?9:15);i++){
  const j=k+33*i,a0=TAU*hash(j),u=Math.sqrt(hash(j+4)),v=hash(j+8);
  const xx=x+rx*u*Math.cos(a0),yy=y+ry*u*Math.sin(a0);
  glow(c,xx,yy,rx*(.1+.11*v),ry*(.04+.09*v),white,a*(.07+.10*v));
  const flick=(t*.83+v)%1;
  if(flick<.40){
   crystal(c,xx,yy-(1-flick)*ry*.04,1.8+v*4.0,2.6+v*9.0,-.25+.6*v,a*(1-flick/.4)*.55);
  }
 }
}
function encase(c,f,x,y,p,k){
 const b=f.body,grow=cl(p*10+.04),fade=cl((1-p)*12),op=grow*fade;
 glow(c,x,y,b*.72,b*.15,cyan,op*.54);
 glow(c,x,y-b*.34,b*.66,b*.56,night,op*.28);
 // Tall, overlapping facets hold still and then dissolve; units remain readable.
 for(let i=0;i<5;i++){
  const v=hash(k+i*21),dx=(i-2)*b*.155;
  const height=b*(.37+v*.36)*(i===2?1.23:1);
  crystal(c,x+dx,y-height*.32*grow,b*(.22+v*.07),height*grow,(i-2)*.12,op*(.58+.27*v));
 }
 c.save();c.translate(x,y);
 const hot=.7+Math.sin((f.still?.6:f.age)*5)*.23;
 stroke(c,-b*.22,-b*.25*grow,b*.08,-b*.57*grow,1.5,white,op*hot);
 stroke(c,-b*.12,-b*.34*grow,b*.02,-b*.33*grow,.8,white,op*.62);
 c.restore();
}
function cooling(c,f,x,y,p,k){
 const b=f.body,t=f.still?.71:f.age,e=cl(p*10)*cl((1-p)*10);
 glow(c,x,y-b*.31,b*.50,b*.54,slate,e*.20);
 for(let j=0;j<(f.low?12:20);j++){
  const z=hash(k+13*j),v=(hash(k+13*j+4)+t*(.55+.25*z))%1;
  const theta=j*.7+t*3.9,rx=b*(.22+.21*v);
  const X=x+Math.cos(theta)*rx,Y=y-b*(.16+.7*(1-v))+Math.sin(theta)*b*.095;
  const a=e*(.28+.47*z)*Math.sin(v*Math.PI)**.5;
  stroke(c,X,Y,X-Math.sin(theta)*b*.13,Y-b*.105,Math.max(.6,z*2),cyan,a);
  if(j%3===0)crystal(c,X,Y,b*(.02+z*.03),b*(.06+z*.08),theta,a);
 }
}
function impact(c,f,x,y,p,k){
 const b=f.body,mode=f.cue,sh=mode==='ice-shatter',ch=mode==='ice-chill';
 const a=Math.sin(Math.PI*p)**.6,r=cl(p*2),Y=y-b*(ch?.44:.18);
 glow(c,x,Y,b*(sh?.80:.45),b*(sh?.56:.27),ch?cyan:white,a*(sh?.52:.24));
 for(let i=0;i<(sh?(f.low?13:23):ch?10:7);i++){
  const j=k+29*i,z=hash(j),v=hash(j+1),w=hash(j+3),theta=TAU*z,spread=b*(.12+v*.65)*r;
  const xx=x+Math.cos(theta)*spread*(sh?1.13:.67);
  const yy=Y+Math.sin(theta)*spread*.65-b*(sh?.45:.18)*Math.sin(Math.PI*p);
  const o=a*(.52+w*.42);
  if(sh||i%3===0)crystal(c,xx,yy,b*(sh?.068:.027)*(1+w*.65),b*(sh?.19:.085)*(1+w*.65),theta+p*3.5,o);
  else stroke(c,xx,yy,xx+Math.cos(theta)*b*.11,yy+Math.sin(theta)*b*.07,1.15,white,o);
 }
 if(sh&&p<.6){
  const s=a*(1-p),d=b*.68*r;
  stroke(c,x-d,Y-b*.16,x+d,Y+b*.14,1.8,white,s);
  stroke(c,x-b*.10,Y+d*.62,x+b*.09,Y-d*.65,1.6,white,s);
 }
}
// The grounded caster gets its own low, cool condensation helix. This is
// independent of the locked battlefield center; neither layer grants new hits.
function channelBody(c,f,x,y,p,k){
 const b=f.body,t=f.still?.75:f.age,fade=cl(p*14+.06)*cl((1-p)*16+.03);
 const N=f.low?8:13;
 glow(c,x,y-b*.08,b*.37,b*.16,cyan,fade*.25);
 for(let i=0;i<N;i++){
  const j=k+19*i,seed=hash(j),theta=TAU*(i/N+t*.31),rise=(seed+t*.74)%1;
  const a=fade*(.24+.60*hash(j+4))*Math.sin(rise*Math.PI)**.7;
  const xx=x+Math.cos(theta)*b*(.20+rise*.19),yy=y-b*(.05+rise*.67)+Math.sin(theta)*b*.075;
  if(i%3===0)crystal(c,xx,yy,b*(.018+seed*.023),b*(.045+seed*.043),theta*.38,a);
  else stroke(c,xx,yy,xx-Math.sin(theta)*b*.085,yy+b*.053,Math.max(.65,b*.011),i%2?cyan:white,a);
 }
}
const family=new Set(['ice-channel-body','ice-field','ice-field-tick','ice-chill','ice-freeze','ice-shatter','ice-cooling','ice-cooling-tick']);
cues.ice=(c,f)=>{
 if(!family.has(f.cue))return false;
 const [x,y]=f.p,p=cl(f.phase),k=f.key||1;
 if(f.cue==='ice-channel-body')channelBody(c,f,x,y,p,k);
 else if(f.cue==='ice-field')snowfield(c,f,x,y,p,k);
 else if(f.cue==='ice-freeze')encase(c,f,x,y,p,k);
 else if(f.cue==='ice-cooling')cooling(c,f,x,y,p,k);
 else impact(c,f,x,y,p,k);
 return true;
};
})(window);
