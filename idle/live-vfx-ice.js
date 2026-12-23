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
// Hand-painted isolated layers. Programmatic streaks give their motion; the terrain,
// actors and status HUD are not baked into any of these transparent pieces.
const painted={};
const paintedSources={spear:'spear',wind:'wind-leading',ground:'ground-cracks',impact:'impact',draft:'wind-trailing',splinters:'splinters'};
function loadStormTextures(){
 for(const [key,file] of Object.entries(paintedSources)){
  if(painted[key])continue;
  const img=new Image();img.decoding='async';img.src='assets/ice-storm/'+file+'.webp?v=1';painted[key]=img;
 }
}
loadStormTextures();
function layer(c,name,x,y,w,h,angle,alpha,flip=false){
 const img=painted[name];
 if(!img?.complete||!img.naturalWidth||alpha<.006)return false;
 c.save();c.translate(x,y);c.rotate(angle||0);if(flip)c.scale(-1,1);
 c.globalAlpha=cl(alpha);c.drawImage(img,-w/2,-h/2,w,h);c.restore();return true;
}
function fallbackWind(c,x,y,w,h,a){
 c.save();c.translate(x,y);
 const g=c.createLinearGradient(-w*.5,0,w*.5,0);
 g.addColorStop(0,ink(slate,0));g.addColorStop(.29,ink(cyan,a*.23));
 g.addColorStop(.69,ink(white,a*.94));g.addColorStop(1,ink(white,0));
 c.fillStyle=g;
 for(let z=-1;z<=1;z++){
  const d=z*h*.18;c.beginPath();c.moveTo(-w*.51,d+h*.31);
  c.bezierCurveTo(-w*.2,d-h*.05,w*.28,d+h*.04,w*.48,d-h*.35);
  c.bezierCurveTo(w*.26,d+h*.15,-w*.13,d+h*.09,-w*.51,d+h*.31);c.fill();
 }
 c.restore();
}
function snowfield(c,f,x,y,p,k){
 loadStormTextures();
 const rx=f.rX,ry=f.rY,b=f.body,t=f.still?.78:f.age;
 const windage=cl(p*13+.04),expire=cl((1-p)*10+.01),a=windage*expire;
 if(!a)return;
 // Low stencil-like wet frost, anchored to the real projected field. Paint
 // the frozen contact patches separately from the snow above the figures.
 glow(c,x,y,rx*.97,ry*.76,slate,a*.29);
 glow(c,x-rx*.08,y-ry*.23,rx*.80,ry*.63,night,a*.26);
 for(let i=0;i<3;i++){
  const X=x+rx*(i-1)*.42,Y=y+ry*(i===1?.14:.32);
  layer(c,'ground',X,Y,rx*(.82+i*.06),ry*.42,-.045+i*.035,a*(.22+i*.05));
 }
 // Broad directional bands blow horizontally. Their gains stay separate from
 // the crystals, so the target silhouettes survive even at the peak.
 for(let i=0;i<(f.low?4:6);i++){
  const j=31*i+k,z=hash(j),v=(z+t*(.81+.42*hash(j+5)))%1;
  const e=Math.sin(Math.PI*v)**.72;
  const cy=y+ry*(-.71+(i+.5)*1.16/(f.low?4:6))-.12*b;
  const cx=x+(v-.5)*1.26*rx,ww=rx*(.79+.27*hash(j+19)),hh=Math.min(.55*b,ry*.30)*(1+z*.48);
  const alpha=a*e*(.63+.27*hash(j+42));
  if(!layer(c,i%2?'draft':'wind',cx,cy,ww,hh,-.13+i*.026,alpha))fallbackWind(c,cx,cy,ww,hh,alpha);
 }
 c.lineCap='round';
 for(let i=0;i<(f.low?55:98);i++){
  const j=k+i*37,rad=Math.sqrt(hash(j)),theta=TAU*hash(j+2),z=hash(j+8),v=hash(j+5);
  const travel=((hash(j+3)+t*(.9+.65*z))%1)-.5;
  const px=x+rx*(Math.cos(theta)*rad*.68+travel*.74);
  const py=y+ry*(Math.sin(theta)*rad*.78-.18-travel*.22)-z*b*.30;
  const opacity=a*(.23+.70*v)*Math.sin(Math.PI*(travel+.5))**.55;
  const d=Math.min(rx*.19,b*.26)*(.33+1.25*z);
  stroke(c,px-d,py+d*(.105+z*.13),px,py,.60+z*1.50,i%3?white:cyan,opacity);
  if(i%9===0)stroke(c,px-d*.15,py+d*.027,px,py,1.7+z*.6,white,opacity*.66);
 }
 // Deterministic fall schedules run solely from visual time. These are not
 // projectiles or new damage events: the existing engine still ticks once/sec.
 const strikes=f.low?3:4,stream=1.36;
 for(let i=0;i<strikes;i++){
  const time=t+stream*i/strikes;
  const cycle=Math.floor(time/stream),T=time%stream,j=k+i*541+cycle*73;
  const angle=TAU*hash(j),r=i===0?.23:.26+.40*Math.sqrt(hash(j+1));
  const px=x+rx*r*Math.cos(angle),py=y+ry*r*Math.sin(angle);
  const H=b*(i===0?1.45:1.12+.21*hash(j+2)),W=H*(.27+.032*hash(j+4));
  if(T<.58){
   // Linger at the crest, then plunge in 0.32 s. Keep the authored impact beat.
   const m=cl((T-.26)/.32),lead=cl(.09+T*5+m*2);
   // Crystal tip starts ABOVE the visible scene, including on mobile.
   // Keep the impact beat at .58; only visual travel height changes.
   const sky=f.sceneTop??(-f.h*.35),altitude=Math.max(b*(1.03+.4*hash(j+6)),py-sky+b*(.24+.18*hash(j+6)));
   const drop=(1-m*m)*altitude;
   const dx=-drop*(.17+.12*hash(j+8)),headX=px+dx,headY=py-drop;
   stroke(c,headX-.28*b,headY-H*1.13,headX-W*.09,headY-H*.41,1.3+3*m,white,a*lead*.43);
   stroke(c,headX-.22*b,headY-H*1.10,headX+W*.11,headY-H*.40,1.9,cyan,a*lead*.51);
   if(!layer(c,'spear',headX,headY-H*.50,W,H,-.26,a*lead*.98))
    crystal(c,headX,headY-H*.47,W*.62,H*.86,Math.PI-.25,a*lead);
  }else if(T<1.24){
   const m=(T-.58)/.66,burst=cl((1-m)*1.8),spread=.16+.84*(1-(1-m)**2);
   // Ambient ice is slightly softer; the brighter fracture is reserved
   // for the engine-confirmed once-a-second contacts below.
   glow(c,px,py,b*(.53+.46*m),b*(.13+.11*m),white,a*burst*(1-m)*.46);
   const H=b*(.53+.55*spread),W=H*(1.52+.2*hash(j+7));
   layer(c,'impact',px,py-H*.43,W,H,0,a*burst*(1-m*.65)*.81);
   const fan=f.low?14:24;
   for(let q=0;q<fan;q++){
    const l=j+29*q,z=hash(l+4),theta=TAU*hash(l);
    const xx=px+(Math.cos(theta)*(.29+.58*z)+m*.15)*b*spread;
    const yy=py+Math.sin(theta)*b*.38*spread-b*(.22+.34*z)*Math.sin(Math.PI*(.08+.92*m));
    if(q%3===0&&z>.15)crystal(c,xx,yy,b*(.035+.061*z)*(1-m*.36),b*(.124+.179*z)*(1-m*.39),theta+m*4,a*burst*(.46+.51*z));
    else stroke(c,xx,yy,xx-Math.cos(theta)*(.04+.047*z)*b,yy-Math.sin(theta)*.04*b,.9+1.4*z,white,a*burst*.75);
   }
   layer(c,'splinters',px+b*spread*.27,py-b*.28*spread,b*.74*spread,b*.39*spread,-.08,a*burst*.63);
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
// Fast cooling is skin-tight creeping hoarfrost on two skill recipients, not
// a miniature storm. End and refresh repeat only while its real status holds.
// Target-bound rime: three growing hand-faceted dendrites. This is a spell
// on two discrete bodies, not an area/freeze decal. Never hide the face.
function cooling(c,f,x,y,p,k){
 const b=f.body,t=f.still?.79:f.age,fade=cl(p*21+.09)*cl((1-p)*20+.02);
 const tau=t*.88, grow=cl(t*2+.1);
 glow(c,x,y-b*.29,b*.42,b*.48,slate,fade*.34);
 for(let v=0;v<3;v++){
  const side=v===1?1:-1,off=(v===2?.02:.21)*b*side;
  const nodes=[[x+off*.52,y-b*(v===2?.20:.035)]];
  for(let j=1;j<=6;j++){
   const z=hash(k+v*31+j*7),a=nodes[j-1],fr=cl(grow*7-j+.75);
   const xx=x+off*(.44+j*.19)+side*(z-.35)*b*.085,yy=y-b*((v===2?.2:.035)+j*(v===2?.083:.09));
   const e=[mix(a[0],xx,fr),mix(a[1],yy,fr)];nodes.push(e);
   if(fr<=0)continue;
   const pulse=(.5+.5*Math.cos(tau*4.3-j*.83-v*1.4))**3,op=fade*(.49+.48*pulse);
   stroke(c,...a,...e,b*(.026-j*.0022),night,op);stroke(c,...a,...e,b*.012,white,op);
   const arm=b*(.07+.08*z)*fr;
   for(let d=0;d<2;d++){
    const dir=d?1:-1,ex=e[0]+dir*arm,ey=e[1]-arm*(.39+.37*z);
    stroke(c,...e,ex,ey,b*.011,cyan,op*.9);
    if(!f.low)stroke(c,mix(e[0],ex,.65),mix(e[1],ey,.65),ex-dir*arm*.15,ey-arm*.32,b*.007,white,op);
   }
   if(j===5||j===3&&v!==2)crystal(c,e[0],e[1],b*(.044+.025*pulse),b*(.14+.07*z),side*(.28+.24*z),op);
  }
 }
 // Vapor drifts above the shoulder, rather than expanding the affected area.
 for(let i=0;i<(f.low?3:6);i++){const j=k+i*13,u=(hash(j)+t*.68)%1,side=i%2?1:-1;
  glow(c,x+side*b*(.13+u*.22),y-b*(.29+.43*u+.1*hash(j+2)),b*(.08+.08*u),b*(.035+.03*u),cyan,fade*Math.sin(Math.PI*u)*.18);}
}
function coolingTick(c,f,x,y,p,k){
 const b=f.body,open=1-(1-p)**3,a=cl(p*16)*cl((1-p)*2.5),Y=y-b*.40;
 glow(c,x,Y,b*.48,b*.46,white,a*(1-p)*.57);
 for(let i=0;i<(f.low?9:18);i++){
  const j=k+i*27,v=hash(j),ang=TAU*hash(j+2);
  const dx=Math.cos(ang)*b*(.21+.32*v),dy=Math.sin(ang)*b*(.14+.28*v);
  const xx=x+dx*open,yy=Y+dy*open+b*.17*p*p;
  crystal(c,xx,yy,b*(.027+.035*v)*(1-p*.51),b*(.08+.12*v)*(1-p*.47),ang+p*(v-.5)*5,a*(.55+.4*v));
  if(i%2===0)stroke(c,xx-dx*.17*(1-p),yy-dy*.17*(1-p),xx,yy,b*.012,white,a*.78);
 }
}
function fieldContact(c,f,x,y,p,k){
 const b=f.body,age=f.still?.27:p,fade=(1-p)**1.32,open=1-(1-age)**3;
 glow(c,x,y-b*.064,b*(.22+.45*open),b*.11,white,fade*.68);
 for(let i=0;i<(f.still?4:f.low?6:11);i++){
  const q=hash(k+i*23),v=hash(k+i*11+6),sx=i%2?1:-1;
  const spread=b*(.05+q*.57)*open,xx=x+sx*spread,yy=y-b*(.025+v*.43)*Math.sin(Math.PI*(age*.76+.12))+(q-.5)*b*.12;
  if(i%3===0){
   crystal(c,xx,yy,b*(.027+v*.034)*(1-age*.51),b*(.073+q*.13)*(1-age*.39),sx*(.59+age*.65),fade*(.57+q*.43));
  }else{
   stroke(c,xx-sx*b*.077*(1-age),yy+b*.032,xx,yy,1+v,white,fade*(.51+q*.38));
  }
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
 else if(f.cue==='ice-cooling-tick')coolingTick(c,f,x,y,p,k);
 else if(f.cue==='ice-field-tick')fieldContact(c,f,x,y,p,k);
 else impact(c,f,x,y,p,k);
 return true;
};
})(window);
