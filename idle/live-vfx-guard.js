/* Physical ward, lantern, and oath effects. All lengths use rendered body height or projected world radius. */
(() => {
'use strict';
const PI=Math.PI, TAU=2*PI;
const clamp=(t)=>Math.min(1,Math.max(0,t));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=(t)=>1-Math.pow(1-clamp(t),3);
const rgb=(c,a)=>'rgba('+c+','+clamp(a)+')';
const gold='245,173,77', hot='255,222,143', ivory='255,249,207';
const violet='164,102,239', blue='205,160,255', coal='71,40,58', dust='131,74,79';
const noise=(i,k)=>{const r=Math.sin(i*118.69+k*17.61)*43758.5453;return r-Math.floor(r);};
const seedOf=(key)=>String(key??'').split('').reduce((n,c)=>(n*31+c.charCodeAt(0))|0,17);
function cloud(c,x,y,rx,ry,hue,a){
 if(!(rx>0&&ry>0&&a>.005))return;
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,rgb(hue,a));g.addColorStop(.38,rgb(hue,a*.52));g.addColorStop(1,rgb(hue,0));
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function line(c,pts,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();
 c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.stroke();
}
function shape(c,pts,fill){
 c.fillStyle=fill;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fill();
}
function arc(c,x,y,rx,ry,s,e,color,w,rot=0){
 if(rx<.1||ry<.1)return;
 c.beginPath();c.ellipse(x,y,rx,ry,rot,s,e);c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();
}
function mote(c,x,y,size,hue,a,angle){
 if(a<=.01)return;
 c.save();c.translate(x,y);c.rotate(angle);
 shape(c,[[-size*2,0],[-size*.25,-size*.42],[size*1.65,0],[-size*.12,size*.42]],rgb(hue,a));
 c.restore();
}
function ray(c,x,y,dx,dy,w,hue,a){
 if(a<=.01)return;
 const l=Math.hypot(dx,dy)||1,nx=dy/l*w,ny=-dx/l*w;
 const g=c.createLinearGradient(x,y,x+dx,y+dy);
 g.addColorStop(0,rgb(hue,a));g.addColorStop(.28,rgb(hue,a*.62));g.addColorStop(1,rgb(hue,0));
 shape(c,[[x-nx,y-ny],[x+nx,y+ny],[x+dx+nx*.2,y+dy+ny*.2],[x+dx-nx*.2,y+dy-ny*.2]],g);
}
function ward(c,x,y,h,t,k,dome){
 const r=h*(dome?.73:.52), b=h*(dome?1.14:.83), speed=ease(t*5.1),fade=1-ease((t-.49)/.51),alpha=(.4+.6*speed)*fade;
 const foot=y-h*.025,top=foot-b*speed,base=foot-h*.16;
 cloud(c,x,foot,r*1.18,r*.36,gold,.30*alpha);
 const paint=c.createLinearGradient(x-r,top,x+r,foot);
 paint.addColorStop(0,rgb(hot,.10*alpha));paint.addColorStop(.32,rgb(gold,.25*alpha));paint.addColorStop(.59,rgb(gold,.055*alpha));paint.addColorStop(.89,rgb(ivory,.17*alpha));paint.addColorStop(1,rgb(gold,.07*alpha));
 c.beginPath();c.moveTo(x-r,base);c.bezierCurveTo(x-r*.96,top-b*.09,x+r*.96,top-b*.09,x+r,base);
 c.bezierCurveTo(x+r*.71,foot+r*.24,x-r*.71,foot+r*.24,x-r,base);c.fillStyle=paint;c.fill();
 // Refraction facets catching the strongest edge of the moving shell.
 for(let i=0;i<12;i++){
  const f=noise(i+7,k),z=noise(i+16,k),side=i%2===0?1:-1;
  const fx=x+side*r*(.27+f*.60),fy=lerp(top+b*.22,base,z),l=r*(.03+f*.12),v=h*(.08+z*.14);
  const facet=c.createLinearGradient(fx-l,fy+v,fx+l,fy-v);
  facet.addColorStop(0,rgb(gold,0));facet.addColorStop(.63,rgb(hot,alpha*(f*.34+.09)));facet.addColorStop(1,rgb(ivory,alpha*(.18+z*.55)));
  shape(c,[[fx,fy-v],[fx+side*l,fy-v*.1],[fx,fy+v],[fx-side*l*.32,fy+v*.45]],facet);
 }
 for(let i=-2;i<=2;i++){
  const j=i/2,px=x+r*j*.94,bow=x+r*j*.49,shimmer=.25+.75*Math.sin((i*.13+t*.48+.22)*PI)**2;
  c.beginPath();c.moveTo(px,lerp(foot,base,Math.abs(j)));c.quadraticCurveTo(bow+r*j*.23,lerp(top,base,.25),bow,top+b*.13*Math.abs(j));
  c.strokeStyle=rgb(hot,alpha*(i===0?.25:.69)*shimmer);c.lineWidth=Math.max(.75,h*.012);c.stroke();
 }
 for(let i=0;i<3;i++){
  const row=lerp(top,foot,(i+1)/3.4),rx=r*(.45+i*.24)*speed,ry=h*(.056+i*.012);
  arc(c,x,row,rx,ry,PI*.05,PI*.94,rgb(ivory,alpha*(i===2?.65:.27)),Math.max(1,h*.013));
  arc(c,x,row,rx,ry,PI*.98,PI*1.88,rgb(gold,alpha*.3),Math.max(.7,h*.008));
 }
 for(let i=0;i<(dome?23:14);i++){
  const a=noise(i+13,k)*TAU,f=noise(i+25,k);
  const mx=x+Math.cos(a)*r*(.65+f*.52)*speed;
  const my=foot+Math.sin(a)*r*.29-b*clamp(t*1.45+f*.43);
  mote(c,mx,my,h*(.009+f*.015),i%4===0?ivory:gold,alpha*(.4+.6*f),a-t*2);
 }
}
function lantern(c,x,y,h,t,k,cue){
 const opening=cue==='nightwatch-opening', challenge=cue==='nightwatch-challenge', mark=cue==='nightwatch-mark';
 const f=ease(t),fade=1-clamp((t-.44)/.56),scale=opening?1.5:challenge?1.1:.75;
 const mid=mark?y-h*.58:y-h*.44,s=h*scale;
 cloud(c,x,mid,s*.65,s*.55,coal,.56*fade);
 cloud(c,x,mid,s*.43,s*.32,violet,.25*fade);
 if(opening||challenge){
  // The beacon's metal cage opens around a moving flame. Front and back bars
  // are painted with separate values; the light is never a circular badge.
  const launch=ease(t*3.6),glint=clamp((1-t)*2.9)*launch,side=opening?-1:1,
   cx=x+side*h*(.18+.17*launch),cy=y-h*(.42+.32*launch),size=h*(opening?.26:.22);
  c.save();c.translate(cx,cy);c.rotate(side*Math.sin(t*PI*1.48)*.23);
  cloud(c,0,0,size*1.5,size*1.8,violet,.55*glint);
  const amber=c.createLinearGradient(0,-size,0,size);amber.addColorStop(0,rgb('93,49,144',glint*.32));amber.addColorStop(.59,rgb('238,156,108',glint*.90));amber.addColorStop(1,rgb('251,199,117',glint*.57));
  shape(c,[[-size*.52,-size*.6],[size*.52,-size*.6],[size*.36,size*.62],[-size*.36,size*.62]],amber);
  for(let n=0;n<3;n++){
   const g=n/2,dx=size*(g-.5)*.43,w=size*(.20-g*.048),top=-size*(.48+.13*Math.sin(t*24+n*2));
   c.beginPath();c.moveTo(dx,size*.45);c.bezierCurveTo(dx-w,size*.25,dx-w*.9,0,dx+Math.sin(t*19+n)*w*.59,top);
   c.bezierCurveTo(dx+w*.15,-size*.12,dx+w*1.23,size*.17,dx,size*.45);c.fillStyle=rgb(n?'255,228,143':'255,166,99',glint*.83);c.fill();
  }
  for(let i=0;i<4;i++){const xx=(i/3-.5)*size,sh=xx*.36;
   line(c,[[xx,-size*.61],[xx*.72,size*.63]],rgb(i===1?'118,85,88':'59,39,60',glint*.92),Math.max(.65,size*.1));
   line(c,[[xx+size*.023,-size*.61],[xx*.72+size*.022,size*.59]],rgb(i%2?'237,178,143':blue,glint*.64),Math.max(.5,size*.033));}
  shape(c,[[-size*.68,-size*.6],[0,-size*.95],[size*.68,-size*.6],[size*.49,-size*.48],[-size*.48,-size*.48]],rgb('73,47,68',glint));
  line(c,[[-size*.66,-size*.59],[0,-size*.91],[size*.66,-size*.59]],rgb('251,196,154',glint*.86),Math.max(.7,size*.059));
  line(c,[[-size*.39,size*.62],[0,size*.77],[size*.39,size*.62]],rgb(blue,glint),Math.max(.7,size*.091));c.restore();
 }
 if(opening){
  // Unfurl broad lantern smoke, like torn strips twisting outward from the actor.
  for(let j=0;j<6;j++){
   const angle=noise(j+123,k)*TAU,t0=ease(clamp(t*1.55-j*.07)),radius=s*(.3+.85*t0),px=x+Math.cos(angle)*radius,py=mid+Math.sin(angle)*radius*.68;
   c.save();c.translate(px,py);c.rotate(angle+PI*.35+t*.9);
   cloud(c,0,0,s*(.26+.32*t0),s*.10,j%3===0?blue:violet,fade*(.50-.14*t0));c.restore();
  }
 }else if(challenge){
  // Short forceful pair of crossing slash-shaped lantern flares.
  for(const side of [-1,1]){
   const a=fade*Math.sin(clamp(t*1.56)*PI*.91),dx=s*(.40+.08*f);
   ray(c,x-side*dx*.48,mid+s*.22,side*dx,-s*.62,s*.045,blue,a*.90);
   ray(c,x-side*dx*.50,mid+s*.24,side*dx,-s*.58,s*.016,ivory,a*.52);
  }
 }else{
  // On target: the ghost haze collapses inwards rather than ringing the actor.
  for(let j=0;j<4;j++){
   const a=j*TAU/4-t*.35,rad=s*(1-.61*f);
   ray(c,x+Math.cos(a)*rad*.47,mid+Math.sin(a)*rad*.36,-Math.cos(a)*rad*.39,-Math.sin(a)*rad*.33,s*.025,violet,fade*.68);
  }
 }
 for(let i=0;i<(opening?22:13);i++){
  const a=noise(i+29,k)*TAU, v=noise(i+57,k),rad=s*(.19+(opening?1.16:.72)*f)*(.45+v*.65);
  const px=x+Math.cos(a)*rad, py=mid+Math.sin(a)*rad*.48+s*t*(.26-v*.58);
  cloud(c,px,py,s*.13,s*.1,i%3===0?violet:coal,fade*(.15+v*.21));
  mote(c,px,py,s*(.009+v*.02),i%3===0?blue:violet,fade*(.52+.42*v),a);
 }
 if(opening||challenge){
  const pulse=fade*Math.sin(clamp(t*2.25)*PI*.97);
  cloud(c,x,mid,s*.24,s*.46,blue,.36*pulse);
  const length=s*(opening?.9:.44),dx=s*.23;
  ray(c,x,mid,dx,-length,s*.027,blue,pulse);
  ray(c,x,mid,-dx,-length,s*.027,blue,pulse);
 }
}
function buckler(c,x,y,h,t,k,dir){
 const p=ease(t*4),f=(1-clamp((t-.31)/.69))*p;
 const cx=x+(Math.sign(dir)||1)*h*.29,cy=y-h*.38,r=h*.33;
 cloud(c,cx,cy,r*1.04,r*1.17,violet,.32*f);
 for(let i=0;i<4;i++){
  const s=-PI*.62+i*.10;
  arc(c,cx-r*.25,cy,r*(.89+i*.045)*p,r*(1.3+i*.08)*p,s,s+PI*1.08,rgb(i%2?blue:violet,f*(.4-i*.07)),Math.max(.8,h*.015));
 }
 for(let i=0;i<13;i++){
  const a=noise(i+17,k)*TAU,s=r*(.55+t*(.45+noise(i+29,k))),x=cx+Math.cos(a)*s;
  mote(c,x,cy+Math.sin(a)*s*1.2,h*.018,i%3?blue:ivory,f,a);
 }
}
function quake(c,x,y,h,t,k,rx,ry,impact){
 const f=ease(t*1.45),a=1-clamp((t-.48)/.52);
 rx=impact?h*.6:(rx>0?rx:h*1.05);
 ry=impact?h*.22:(ry>0?ry:h*.47);
 cloud(c,x,y,rx*f,ry*f,coal,.74*a);
 cloud(c,x,y,rx*f*.84,ry*f*.60,dust,.44*a);
 for(let j=0;j<(impact?8:17);j++){
  const ang=(j+noise(j+17,k)*.85)*TAU/(impact?8:17),l=noise(j+23,k);
  const dx=Math.cos(ang)*rx*(.65+l*.33),dy=Math.sin(ang)*ry*(.70+l*.28),pts=[[x,y]];
  for(let n=1;n<=5;n++){
   const z=n/5*f,offset=(noise(j*9+n,k)-.5)*ry*.29*f;
   pts.push([x+dx*z+offset,y+dy*z-offset*.44]);
  }
  line(c,pts,rgb('22,12,27',a*.9),h*(.025+l*.025));
  if(j%3!==0)line(c,pts,rgb(j%3===1?'218,103,124':blue,a*(.44+l*.32)),Math.max(1,h*(.006+l*.011)));
 }
 // The leading compression breaks in segments. Each filament is grown along a
 // fault before its hot core goes dark; gravel has its own lift and gravity.
 const legs=impact?5:10;
 for(let i=0;i<legs;i++){
  const start=noise(i+83,k)*.18,tt=clamp((t-start)/(impact?.58:.68));
  if(tt<=0||tt>=1)continue;
  const n=6,dir=(i+noise(i+141,k)*.58)*TAU/legs,front=ease(tt*1.4),bright=clamp(tt*12)*(1-tt)**.8,pts=[];
  for(let j=0;j<=n;j++){
   const along=(j/n)*front,sway=(noise(19*i+j+18,k)-.5)*.16,angle=dir+sway;
   pts.push([x+Math.cos(angle)*rx*along*.97,y+Math.sin(angle)*ry*along*.97]);
  }
  line(c,pts,rgb('42,29,56',bright),h*.057);
  line(c,pts,rgb('203,128,221',bright*.93),Math.max(.8,h*.024));
  line(c,pts.slice(3),rgb('255,220,187',bright),Math.max(.62,h*.010));
  const [cx,cy]=pts[n],theta=dir+PI*.43,dist=(1-front)*.21;
  line(c,[pts[n-2],[cx+Math.cos(theta)*rx*dist,cy+Math.sin(theta)*ry*dist]],rgb(blue,bright*.69),Math.max(.6,h*.012));
  if(!impact){
   const v=noise(i+179,k),lift=h*(.10+.18*v)*Math.sin(tt*PI);
   cloud(c,cx,cy-lift*.4,h*(.10+.20*tt),h*(.07+.13*tt),dust,bright*.48);
   const size=h*(.044+.033*v);
   c.save();c.translate(cx,cy-lift);c.rotate((v-.42)*tt*5);
   shape(c,[[-size,size*.10],[-size*.4,-size*.49],[size*.65,-size*.39],[size*.9,size*.22],[0,size*.60]],rgb('75,52,66',bright));
   shape(c,[[-size*.4,-size*.49],[size*.65,-size*.39],[size*.9,size*.22]],rgb('218,170,168',bright));c.restore();
  }
 }
 // The shock front is mineral dust lit from below, not a perfect UI ring.
 for(let j=0;j<(impact?10:23);j++){
  const n=impact?10:23,ang=(j+noise(j+51,k)*.9)*TAU/n,v=noise(j+58,k),r=f*(.66+v*.34);
  const rxp=x+Math.cos(ang)*rx*r,ryp=y+Math.sin(ang)*ry*r;
  c.save();c.translate(rxp,ryp);c.rotate(Math.atan2(Math.cos(ang)*ry,-Math.sin(ang)*rx));
  cloud(c,0,0,h*(.11+v*.28),h*(.055+v*.075),j%3===0?blue:dust,a*(.38+v*.25));
  if(j%4===0)mote(c,0,-h*.012,h*(.035+v*.04),blue,a*(.42+v*.34),0);
  c.restore();
 }
 for(let i=0;i<(impact?9:26);i++){
  const angle=noise(i+14,k)*TAU,v=noise(i+71,k),p=noise(i+39,k),r=Math.max(0,t-v*.17);
  const mx=x+Math.cos(angle)*rx*(.24+p*.76)*f,my=y+Math.sin(angle)*ry*(.25+p*.75)*f-Math.sin(clamp(r*1.38)*PI)*h*(.15+.51*v);
  if(i%3===0)cloud(c,mx,my,h*(.14+v*.20),h*(.11+v*.17),i%2?dust:coal,a*.46);
  const s=h*(.018+v*.067),ang=angle+t*(p-.5)*6,dx=Math.cos(ang)*s,dy=Math.sin(ang)*s;
  shape(c,[[mx+dx,my+dy],[mx-dy*.69,my+dx*.69],[mx-dx*.7,my-dy*.7],[mx+dy*.62,my-dx*.62]],rgb(i%2?'68,43,53':'102,58,59',a));
  line(c,[[mx+dy*.62,my-dx*.62],[mx+dx,my+dy],[mx-dy*.69,my+dx*.69]],rgb(i%4?'217,144,144':blue,a*.76),Math.max(.75,s*.19));
 }
}
// A caught chain recoils inward at the boots. Real stun event only; the HUD
// still owns duration and immunity and the existing stone front owns radius.
function stunLatch(c,x,y,h,t,k){
 const a=Math.pow(Math.sin(PI*t),.68),tight=ease(t*2.3);
 for(const d of [-1,1]){
  for(let j=0;j<5;j++){
   const z=j/4,xx=x+d*h*(.09+(1-tight*.73)*(.10+z*.40)),
    yy=y-h*(.07+.29*(1-z))-.038*h*Math.sin(t*PI+z*3);
   c.save();c.translate(xx,yy);c.rotate(d*(.36+z*.38));c.beginPath();
   c.ellipse(0,0,h*.041,h*(j%2?.012:.023),0,0,TAU);
   c.lineWidth=Math.max(.85,h*.017);c.strokeStyle=rgb(coal,a*.9);c.stroke();
   c.beginPath();c.ellipse(0,0,h*.041,h*(j%2?.012:.023),0,PI,TAU);
   c.lineWidth=Math.max(.72,h*.009);c.strokeStyle=rgb(j%2?'255,206,146':blue,a*.95);c.stroke();c.restore();
  }
 }
}
function mend(c,x,y,h,t,k,style){
 const tiny=style==='cleric-passive', slow=style==='cleric-regen', holy=style==='cleric-skill';
 const hue=tiny?'204,240,164':slow?'220,241,161':holy?'255,232,151':'255,208,123';
 const fade=slow?Math.min(1,t*14+.13,(1-t)*17+.08):1-clamp((t-.58)/.42);
 const ph=slow?(t*4)%1:ease(t*1.4),r=h*(tiny?.22:holy?.58:slow?.45:.56);
 cloud(c,x,y-h*(tiny?.37:.22),r*1.35,h*(tiny?.25:.6),hue,fade*(tiny?.18:.27));
 if(!tiny)cloud(c,x,y,r*1.37,r*.55,gold,.23*fade);
 if(slow){
  for(let i=0;i<6;i++){
   const z=noise(i+9,k),j=i%3;
   ray(c,x+(z-.5)*r*1.45,y-h*.06,(z-.5)*h*.16,-h*(.42+z*.52),h*(.018+z*.025),j===1?ivory:hue,fade*(.25+Math.sin((ph+z)*PI)**2*.26));
  }
 }
 if(holy){
  cloud(c,x,y-h*.42,h*.49,h*.59,ivory,fade*(1-ease(t*.88))*.54);
  for(let j=0;j<9;j++){
   const a=noise(j+9,k)*TAU,v=noise(j+100,k),ramp=1-ease(t);
   ray(c,x+Math.cos(a)*r*.26,y-h*.48+Math.sin(a)*r*.24,Math.cos(a)*r*(.7+v*.54)*ease(t*3),Math.sin(a)*h*(.4+v*.56)*ease(t*3),h*(.028+v*.009),ivory,fade*ramp*.62);
  }
 }
 for(let i=0;i<(tiny?7:slow?17:24);i++){
  const a=noise(i+20,k)*TAU,v=noise(i+60,k),z=noise(i+26,k);
  const f=slow?(ph+z)%1:clamp(ph*.88+z*.36),a2=a+f*(slow?2.18:1.25);
  const sx=x+Math.cos(a2)*r*(.36+v*.64)*(holy?.7+.46*ease(t*2):.94);
  const sy=y-h*(tiny?.36+.36*f:.14+f*(.69+.42*v))+Math.sin(a2)*r*.25;
  const opa=fade*(slow?Math.sin(f*PI):Math.sin(clamp(f)*PI*.94));
  mote(c,sx,sy,h*(tiny?.008+v*.008:.011+v*.023),i%4?hue:ivory,opa,a2);
  if(!tiny&&i%5===0)cloud(c,sx,sy,h*.11,h*.15,hue,opa*.20);
 }
 if(holy||(!tiny&&!slow)){
  arc(c,x,y-h*.02,r*(.35+.75*ph),r*(.15+.24*ph),-.25,PI*.83,rgb(ivory,fade*(1-ph)*.7),Math.max(1,h*.014));
 }
}
function verdict(c,x,y,h,t,k){
 const land=.58,l=clamp(t/land),fall=l*l*l,after=clamp((t-land)/(1-land)),fade=1-ease(after);
 const tip=y-h*2.06*(1-fall)-h*.10;
 const length=h*1.38, shoulder=tip-length*.76, w=h*.105, center=x+Math.sin(l*2.8)*(1-fall)*h*.075;
 cloud(c,x,y,h*(.25+after*.94),h*(.097+after*.26),gold,(l*.32+.48*fade)*(t<land?.61:1));
 if(t<land+.115){
  const a=t<land?ease(t/.14):1-after*.97;
  cloud(c,center,tip-length*.56,h*.34,length*.86,hot,a*.28);
  ray(c,center,tip-h*.39,0,-h*(.65+fall*1.55),w*.76,gold,a*.55);
  const metal=c.createLinearGradient(center-w,0,center+w,0);
  metal.addColorStop(0,rgb(gold,a*.72));metal.addColorStop(.34,rgb(ivory,a));metal.addColorStop(.56,rgb('255,255,239',a));metal.addColorStop(1,rgb('191,101,39',a*.94));
  shape(c,[[center,tip],[center-w,tip-h*.28],[center-w*.73,shoulder],[center,shoulder-h*.09],[center+w*.73,shoulder],[center+w,tip-h*.28]],metal);
  shape(c,[[center-w*2,shoulder-h*.035],[center,shoulder-h*.11],[center+w*2,shoulder-h*.035],[center+w*1.75,shoulder+h*.04],[center,shoulder+h*.009],[center-w*1.75,shoulder+h*.04]],rgb(ivory,a*.92));
  line(c,[[center,shoulder-h*.06],[center,tip-length]],rgb(hot,a),Math.max(2,w*.48));
  for(let i=0;i<12;i++){
   const v=noise(i+17,k),dx=(noise(i+31,k)-.5)*h*.76,py=tip-length*(.15+v*1.64);
   const m=h*(.013+.02*v);mote(c,center+dx,py,m,ivory,a*v,PI/2.2);
  }
 }
 if(t>=land){
  cloud(c,x,y-h*.22,h*.67,h*.82,ivory,fade*.53);
  arc(c,x,y,h*(.22+after*.9),h*(.1+after*.31),.04,TAU-.04,rgb(hot,fade*.83),h*.021);
  for(let i=0;i<28;i++){
   const a=noise(i+53,k)*TAU,v=noise(i+83,k),z=ease(after);
   const dx=Math.cos(a)*h*(.26+v*1.07),dy=Math.sin(a)*h*(.06+v*.24);
   const px=x+dx*z,py=y+dy*z-Math.sin(after*PI)*h*(.14+v*.56);
   mote(c,px,py,h*(.018+v*.038),i%3?gold:ivory,fade*(.53+v*.43),a);
  }
 }
}
// The immune flash is a thin standing pale pane, not a second shield dome.
function invulnerable(c,x,y,h,t,k){
 const appear=Math.min(1,t*9),out=1-Math.pow(t,5),a=appear*out;
 const center=y-h*.49,rw=h*.38,rh=h*.46,w=h*.016;
 for(let side of [-1,1]){
  const dx=side*rw,z=side*h*.052;
  c.save();c.translate(x+dx,center);
  const fill=c.createLinearGradient(-h*.12,0,h*.12,0);
  fill.addColorStop(0,rgb('186,214,235',0));fill.addColorStop(.49,rgb('211,227,246',a*.42));fill.addColorStop(1,rgb('255,238,189',0));
  c.fillStyle=fill;c.beginPath();c.moveTo(z,-rh);c.lineTo(-z,rh);c.lineTo(-z+side*h*.13,rh*.7);c.lineTo(z+side*h*.12,-rh*.72);c.closePath();c.fill();
  line(c,[[z,-rh],[-z,rh]],rgb('239,249,255',a*.86),w);
  c.restore();
 }
 for(let i=0;i<8;i++){
  const e=noise(i,k),f=noise(i+41,k),m=(t*(.29+e*.6)+f)%1;
  const dx=(i%2?1:-1)*h*(.09+.40*e),py=y-h*(.13+.85*m);
  mote(c,x+dx,py,h*(.021+e*.016),i%3?'221,237,255':ivory,a*Math.sin(Math.PI*m),PI/4);
 }
}
const handlers={
 'paladin-invulnerable':invulnerable,
 'paladin-ward':(c,x,y,h,t,k)=>ward(c,x,y,h,t,k,false),
 'paladin-dome':(c,x,y,h,t,k)=>ward(c,x,y,h,t,k,true),
 'paladin-mend':(c,x,y,h,t,k)=>mend(c,x,y,h,t,k,'paladin-mend'),
 'nightwatch-opening':(c,x,y,h,t,k)=>lantern(c,x,y,h,t,k,'nightwatch-opening'),
 'nightwatch-challenge':(c,x,y,h,t,k)=>lantern(c,x,y,h,t,k,'nightwatch-challenge'),
 'nightwatch-mark':(c,x,y,h,t,k)=>lantern(c,x,y,h,t,k,'nightwatch-mark'),
 'nightwatch-shield':(c,x,y,h,t,k,f)=>buckler(c,x,y,h,t,k,f.dir),
 'nightwatch-quake':(c,x,y,h,t,k,f)=>quake(c,x,y,h,t,k,f.rX,f.rY,false),
 'nightwatch-stun-latch':stunLatch,
 'nightwatch-quake-hit':(c,x,y,h,t,k)=>quake(c,x,y,h,t,k,0,0,true),
 'cleric-verdict':(c,x,y,h,t,k)=>verdict(c,x,y,h,t,k),
 'cleric-passive':(c,x,y,h,t,k)=>mend(c,x,y,h,t,k,'cleric-passive'),
 'cleric-skill':(c,x,y,h,t,k)=>mend(c,x,y,h,t,k,'cleric-skill'),
 'cleric-regen':(c,x,y,h,t,k)=>mend(c,x,y,h,t,k,'cleric-regen')
};
(window.PaperLiveInk=window.PaperLiveInk||{}).guard=(ctx,fx)=>{
 const draw=handlers[fx.cue];
 if(!draw)return false;
 if(!fx.p||!fx.p.every(Number.isFinite))return true;
 const [x,y]=fx.p,h=Math.max(26,fx.body||58),t=clamp(fx.phase||0),k=seedOf(fx.key);
 ctx.save();
 draw(ctx,x,y,h,t,k,fx);
 ctx.restore();
 return true;
};
})();
