// Small, skill-specific confirmations drawn at the gameplay target; unrelated to HUD icons.
(function (layers) {
 'use strict';
 const PI=Math.PI, noise=n=>{const q=Math.sin(n*41.319+12.78)*18276.727;return q-Math.floor(q);};
 const clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n));
 function halo(g,x,y,r,colors,alpha){
  if(alpha<=0)return;
  const dye=g.createRadialGradient(x,y,0,x,y,r);
  dye.addColorStop(0,colors[0]);dye.addColorStop(.38,colors[1]);dye.addColorStop(1,colors[2]);
  g.save();g.globalAlpha*=alpha;g.fillStyle=dye;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
 }
 function shard(g,x,y,theta,len,wide,luminous,edge,alpha){
  g.save();g.translate(x,y);g.rotate(theta);g.globalAlpha*=alpha;
  const pigment=g.createLinearGradient(-len*.5,-wide,len*.5,wide);
  pigment.addColorStop(0,edge);pigment.addColorStop(.50,luminous);pigment.addColorStop(1,edge);
  g.fillStyle=pigment;g.beginPath();g.moveTo(-len*.52,0);
  g.quadraticCurveTo(-len*.20,-wide,len*.47,-wide*.08);
  g.lineTo(len*.34,wide*.42);g.quadraticCurveTo(-len*.04,wide*.65,-len*.52,0);g.fill();
  g.strokeStyle=luminous;g.lineWidth=.68;g.beginPath();
  g.moveTo(-len*.35,0);g.quadraticCurveTo(-len*.04,-wide*.27,len*.33,-wide*.03);g.stroke();
  g.restore();
 }
 function petalCrack(g,h,p,k,low){
  // A narrow split in a rose petal, not the status HUD's broken-heart pictogram.
  const f=Math.sin(PI*clamp((p+.022)/1.025))**.76,rise=p**.6,
    width=h*(.22+p*.17),center=-h*(.52+p*.08);
  halo(g,0,center,width*1.45,['#ffd7c5c9','#bd4b663f','#7c273d00'],f*.68);
  g.save();g.translate(0,center);
  for(const side of [-1,1]){
   g.save();g.translate(side*h*(.032+rise*.082),-rise*h*.035);
   g.rotate(side*(.11+rise*.25));
   const tint=g.createLinearGradient(0,-h*.23,side*width,h*.11);
   tint.addColorStop(0,'#ffe8ac');tint.addColorStop(.34,'#e59395');tint.addColorStop(.84,'#943958');tint.addColorStop(1,'#441b38');
   g.globalAlpha*=f*.87;g.fillStyle=tint;
   g.beginPath();g.moveTo(0,-h*.22);g.bezierCurveTo(side*width*.45,-h*.26,side*width*1.19,-h*.06,side*width*.56,h*.12);
   g.quadraticCurveTo(side*width*.26,h*.17,0,h*.12);g.lineTo(side*h*.045,h*.025);
   g.lineTo(side*h*.005,-h*.017);g.lineTo(side*h*.04,-h*.10);g.closePath();g.fill();
   g.strokeStyle='#ffd4a1';g.lineWidth=.81;g.beginPath();g.moveTo(side*h*.045,h*.105);
   g.quadraticCurveTo(side*width*.19,-h*.018,side*width*.45,-h*.12);g.stroke();
   g.restore();
  }
  for(let i=0;i<(low?7:14);i++){
   const key=k+i*2.61,q=noise(key),side=i%2===0?-1:1;
   shard(g,side*h*(.17+q*.47)*rise,(noise(key+7)-.52)*h*rise,
    q*5+side*p*2,h*(.035+.078*q),h*(.014+.012*q),i%3===0?'#fff2bd':'#f7b4b6','#7f2e56',f*(.35+q*.38));
  }
  g.restore();
 }
 // The transparent paintings are split from one art pass; their world anchors and particles
 // use battle time, so neither pause nor reduced-motion decouples them from actual events.
 const paintings={};
 for(const key of ['bronze-ward','white-facet','judgment-blade','healing-silk']){
  const img=new Image();img.decoding='async';img.src='assets/support-vfx/'+key+'.webp?v=painted1';paintings[key]=img;
 }
 function brush(g,key,x,y,h,angle=0,opacity=1,dir=1,width){
  const im=paintings[key];if(!im?.complete||!im.naturalWidth||opacity<=0)return false;
  const w=width||h*im.naturalWidth/im.naturalHeight;
  g.save();g.translate(x,y);g.rotate(angle);g.scale(dir,1);g.globalAlpha*=clamp(opacity);
  g.drawImage(im,-w/2,-h/2,w,h);g.restore();return true;
 }
 function sheen(g,x,y,r,opacity,white=false){
  if(opacity<=0)return;
  halo(g,x,y,r,white?['#fffdeab2','#f3e5bf51','#a7854600']:['#fff2aeac','#eea74952','#80431a00'],opacity);
 }
 function fan(g,h,p,k,n,width,height,alpha,white=false){
  const pull=1-(1-p)**2.1;
  for(let i=0;i<n;i++){
   const q=noise(k+i*5.13),v=noise(k+i*12.26+3),s=i%2?-1:1;
   const xx=s*h*width*(.15+q*.85)*pull,yy=h*(.12-v*.24)*pull-h*height*(.23+q*.77)*Math.sin(PI*p)**.92;
   shard(g,xx,yy,s*(.12+q*.67+p*3.8),h*(.035+.096*v),h*(.009+q*.015),
     white||i%4===0?'#fff9de':'#ffd995',white?'#9bafc4':'#aa6729',(alpha||0)*(.32+.68*q));
  }
 }
 function dust(g,x,y,h,f){
  g.save();g.translate(x,y);g.scale(1,.30);
  sheen(g,0,0,h,f);g.restore();
 }
 // V6: five separately hinged metal lames assemble a single shield face.
 function lamina(g,x,y,w,h,tilt,a,white,gloss){
  g.save();g.translate(x,y);g.rotate(tilt);g.globalAlpha*=clamp(a);
  const metal=g.createLinearGradient(-w,-h*.12,w,h*.24);
  const stops=white?['#6d899e','#d2e9ec','#fffce4','#88c2d5','#4f6680']:['#594332','#b89556','#fff3b6','#aa7843','#68463e'];
  [0,.26,.43,.59,1].forEach((v,i)=>metal.addColorStop(v,stops[i]));
  g.beginPath();g.moveTo(-w,-h*.28);g.quadraticCurveTo(-w*.40,-h*.35,0,-h*.52);
  g.quadraticCurveTo(w*.47,-h*.32,w,-h*.30);g.lineTo(w*.92,h*.15);
  g.quadraticCurveTo(w*.42,h*.29,0,h*.62);g.quadraticCurveTo(-w*.52,h*.27,-w*.94,h*.14);g.closePath();
  g.fillStyle=metal;g.fill();g.strokeStyle=white?'#effafa':'#ffe3a5';g.lineWidth=Math.max(.65,h*.034);g.stroke();
  g.save();g.clip();
  const bx=w*(-1.6+3.2*gloss),gl=g.createLinearGradient(bx-w*.4,0,bx+w*.4,0);
  gl.addColorStop(0,'#fff9d700');gl.addColorStop(.53,'#ffffde99');gl.addColorStop(1,'#fff9d700');
  g.fillStyle=gl;g.fillRect(-w,-h,w*2,h*2);
  g.beginPath();g.moveTo(0,-h*.48);g.quadraticCurveTo(w*.13,-h*.09,0,h*.55);
  g.strokeStyle='#fcf2bfaf';g.lineWidth=Math.max(.6,w*.032);g.stroke();
  for(const d of [-1,1]){
   g.beginPath();g.arc(d*w*.79,-h*.13,Math.max(.65,h*.062),0,PI*2);g.fillStyle='#4a4b4d';g.fill();
   g.beginPath();g.arc(d*w*.79-.4,-h*.13-.6,Math.max(.4,h*.032),0,PI*2);g.fillStyle='#fff9d8';g.fill();
  }g.restore();g.restore();
 }
 function platedGuard(g,h,p,k,fx){
  const group=fx.cue==='paladin-dome',white=fx.cue==='paladin-invulnerable',d=fx.dir||1;
  const x=d*h*(group?.34:.38),rear=group||white,bloom=clamp(p*6),fade=clamp((1-p)*3.8);
  dust(g,x,0,h*(group?.65:.46),.35*bloom*fade);
  function face(cx,sc,depth){
   for(let i=4;i>=0;i--){
    const build=clamp((p-i*.031)/.24),release=clamp((p-.66-i*.025)/.24);
    if(!build||release>=1)continue;
    const q=1-(1-build)**3,sep=(1-q)*.32+release**2*.14,side=i%2?1:-1;
    const xx=cx+sc*h*(side*sep+d*.022*Math.sin(build*PI*1.7)*(1-build)),
     yy=h*(-.79+i*.119)*sc+h*(.025+(1-q)*.11-release*.12),w=h*[.234,.277,.251,.207,.126][i]*sc;
    lamina(g,xx,yy,w,h*.21*sc,side*((1-q)*.76+release*.39),q*(1-release)*depth,white,clamp((p-.06-i*.025)*2.6));
   }
  }
  if(rear)face(x-d*h*.26,.83,.48);face(x,white?1.07:1,1);
  if(p>.17&&p<.66){const v=(p-.17)/.49;g.save();g.translate(x,-h*.45);
   fan(g,h,v,k,fx.low?4:10,.34,.34,Math.sin(PI*v)**.9*.65,white);g.restore();}
 }
 // Volumetric silk is a ribbon mesh: each turn has a dark back, illuminated selvedge and tapered ends.
 function silk(g,h,turn,height,width,fade,hue,low){
  const count=low?15:27,at=(v)=>{const a=turn+v*PI*2.12;
   return [Math.cos(a)*h*width*(.74+.26*Math.sin(v*PI)), -h*(.08+height*v)+Math.sin(a)*h*.074,Math.sin(a)];};
  let prev=at(0);
  for(let j=1;j<=count;j++){
   const v=j/count,now=at(v),mid=(j-.5)/count,w=h*(.013+.025*(1+now[2]))*Math.sin(mid*PI);
   g.save();g.globalAlpha*=fade*(.41+.52*(now[2]*.5+.5))*Math.sin(mid*PI)**.54;
   g.beginPath();g.moveTo(prev[0],prev[1]-w);g.lineTo(now[0],now[1]-w);g.lineTo(now[0],now[1]+w);g.lineTo(prev[0],prev[1]+w);g.closePath();g.fillStyle=now[2]<0?'#9a8d67':hue;g.fill();
   g.beginPath();g.moveTo(prev[0],prev[1]-w);g.lineTo(now[0],now[1]-w);g.strokeStyle='#fff4d2';g.lineWidth=Math.max(.65,h*.009);g.stroke();g.restore();prev=now;
  }
 }
 function wardHit(g,h,p,k,d){
  const a=(1-p)**1.35,jerk=Math.sin(p*PI*2)*Math.exp(-p*5);g.save();g.translate(d*h*(.32-.08*jerk),-h*.48);
  for(let i=0;i<3;i++){
   const t=clamp((p-.09*i)/(.82-i*.08)); if(t<=0||t>=1)continue;
   const R=h*(.024+t*.28);g.beginPath();g.ellipse(0,0,R*.46,R,(-d*.27),PI*1.07,PI*2.70);
   g.strokeStyle='rgba(255,228,161,'+(1-t)*a+')';g.lineWidth=Math.max(.7,h*.026*(1-t));g.stroke();
  }
  fan(g,h,p,k,8,.38,.37,a);g.restore();
 }
 function healing(g,h,p,k,fx){
  const basic=fx.cue==='cleric-passive',slow=fx.cue==='cleric-regen',tick=fx.cue==='cleric-regen-pulse'||fx.cue==='paladin-mend';
  const teamWard=fx.cue==='paladin-mend',f=Math.sin(PI*clamp(p))**.75;
  if(basic){
   const y=-h*(.43+p*.21);
   sheen(g,h*.06,y,h*.13,.44*f);
   for(let i=0;i<(fx.low?3:5);i++){
    const q=noise(k+i*7.12);
    shard(g,(q-.5)*h*(.16+.33*p),y-h*p*q*.18,q*3,h*(.037+q*.022),h*.008,'#fff0bd','#c7984f',f*.73);
   }
   return;
  }
  if(slow){
   const sustain=clamp(fx.age*5+.15)*clamp((fx.duration-fx.age)*6);
   dust(g,0,h*.018,h*.46,.22*sustain);
   const phase=fx.still?.62:fx.age*.64;
   const pulse=.46+.54*Math.sin(phase*PI)**2,d=noise(k)>.5?1:-1;
   silk(g,h,phase*2.0,.70,.29,sustain*(.53+.18*pulse),'#e5c786',fx.low);
   // Low painted filaments make the sustained effect readable between true HP ticks.
   brush(g,'healing-silk',d*h*.05,-h*.13,h*.23,d*.10,sustain*pulse*.59,d,h*.83);
   for(let i=0;i<(fx.low?4:8);i++){
    const q=noise(k+i*2.11),z=(phase+q)%1;
    const xx=(noise(k+i*2.11+10)-.5)*h*(.70+.12*z),yy=-h*(.08+.57*z);
    shard(g,xx,yy,-PI*.44+q*.65,h*(.041+q*.039),h*.009,'#fff0b9','#bb8b4d',.53*sustain*Math.sin(PI*z));
   }
   return;
  }
  if(tick){
   // A small curved silk echo appears only on HP-bearing ticks, not every visual aura phase.
   const d=noise(k)>.5?1:-1,cy=-h*(.21+p*.42);
   brush(g,'healing-silk',d*h*.04,cy,h*(teamWard?.27:.41),d*(-.28-p*.27),f*(teamWard?.62:.87),d,h*(teamWard?.52:.70));
   sheen(g,d*h*.12,cy,h*.19,.45*f);
   g.save();g.translate(0,-h*.2);
   fan(g,h,p,k,fx.low?5:9,.37,.47,f*.78);
   g.restore();
   return;
  }
  const dx=fx.to[0]-fx.from[0],dy=fx.to[1]-fx.from[1],d=fx.dir,self=Math.hypot(dx,dy)<h*.28;
  const travel=1-(1-clamp(p/.57))**2.4,ribbonX=self?d*h*(.29*Math.sin(p*PI)):dx*(travel-1),
   ribbonY=self?-h*(.23+p*.4):dy*(travel-1)-h*.44-Math.sin(travel*PI)*h*.32;
  const a=self?-.52*d:Math.atan2(dy,Math.max(h*.18,Math.abs(dx)))*d;
  brush(g,'healing-silk',ribbonX,ribbonY,h*(.25+.13*travel),a,f*.93,d,h*(self?.76:1.12));
  if(p>.40){
   const arrive=clamp((p-.40)/.60),wave=Math.sin(PI*arrive)**.81,cy=-h*(.31+arrive*.29);
   silk(g,h,-2.5+arrive*4,.35+.59*arrive,.39-.18*arrive,wave,'#f1ba71',fx.low);
   brush(g,'healing-silk',0,cy,h*.55,-d*.63,wave*.92,d,h*.75);
   sheen(g,0,cy,h*.39,wave*.68);
   g.save();g.translate(0,cy+h*.21);
   fan(g,h,arrive,k,fx.low?9:17,.73,.57,wave);
   g.restore();
  }
 }
 function judgment(g,h,p,k,fx){
  const land=.58,fall=(clamp((p-.23)/(land-.23)))**2.4,after=clamp((p-land)/(1-land)),
   gather=clamp(p*7),fade=1-after**.73;
  // Keep the materialising sword below the stage header at the high edge of the board.
  const startDrop=Math.min(h*1.44,Math.max(h*.56,fx.p[1]+h*.23));
  const tip=-h*.055-startDrop*(1-fall),length=h*1.10,cy=tip-length*.50;
  if(p<land+.10){
   const a=gather*(1-clamp(after*4));
   sheen(g,0,cy,length*.43,a*.49,true);
   const tail=h*(.08+.48*fall);
   if(fall>.1){
    const glow=g.createLinearGradient(0,cy-h*.25-tail,0,tip);
    glow.addColorStop(0,'#f8bc5100');glow.addColorStop(.65,'#f2c66f7f');glow.addColorStop(1,'#fff8e8f6');
    g.save();g.globalAlpha*=a;g.fillStyle=glow;g.beginPath();g.moveTo(0,cy-h*.25-tail);
    g.lineTo(h*.15,tip-h*.13);g.lineTo(0,tip+h*.10);g.lineTo(-h*.15,tip-h*.15);g.fill();g.restore();
   }
   const did=brush(g,'judgment-blade',0,cy,length,.02*(1-fall),a);
   if(!did){
    g.save();g.globalAlpha*=a;g.fillStyle='#ffe4a5';g.beginPath();g.moveTo(0,tip);g.lineTo(-h*.073,tip-h*.16);g.lineTo(-h*.048,tip-h*.84);g.lineTo(h*.048,tip-h*.84);g.lineTo(h*.073,tip-h*.16);g.fill();g.fillRect(-h*.13,tip-h*.84,h*.26,h*.039);g.restore();
   }
   for(let i=0;i<6;i++){
    const q=noise(k+i*9),angle=(q-.5)*1.13,y=tip-length*(.2+q*.78)-h*.14;
    shard(g,(noise(k+i*7+2)-.5)*h*.69,y,PI/2+angle,h*(.044+q*.082),h*.01,'#fff7dc','#a7723a',a*(.25+q*.5));
   }
  }
  if(p>=land){
   // Stone dust rises along two receding fracture fans, with a short hot core and a longer solid tail.
   for(let i=0;i<(fx.low?6:12);i++){
    const theta=2*PI*(i+noise(k+13*i)*.6)/12,v=noise(k+i*7+3),q=clamp(after*(1.4+.32*v)-v*.12);
    const rr=h*(.23+.69*v)*(1-(1-q)**2),dx=Math.cos(theta)*rr,dy=Math.sin(theta)*rr*.29;
    const glow=fade*(1-q)*.88;if(glow>.01){
     g.save();g.globalAlpha*=glow;g.beginPath();g.moveTo(0,0);g.lineTo(dx*.47+h*.015,dy*.38);g.lineTo(dx*.60-h*.015,dy*.63);g.lineTo(dx,dy);
     g.strokeStyle=i%2?'#ffdf94':'#fff9dd';g.lineWidth=Math.max(.8,h*(.019-.011*q));g.stroke();g.restore();
    }
    shard(g,dx,dy-h*Math.sin(PI*q)*(.12+v*.33),theta+q*3,h*(.067+v*.045),h*.027,'#ffe8aa','#795a42',glow);
   }
   dust(g,0,0,h*(.56+.41*after),fade*.76);
   sheen(g,0,-h*.11,h*.40,fade*.63,true);
   fan(g,h,after,k,fx.low?13:23,1.15,.55,fade);
  }
 }
 function prayer(g,h,p,fx){
  const dx=fx.to[0]-fx.from[0],dy=fx.to[1]-fx.from[1],d=fx.dir;
  const fade=Math.sin(PI*p)**.88,self=Math.hypot(dx,dy)<h*.25;
  for(let i=0;i<3;i++){
   const head=clamp(p*1.6-i*.12),tail=Math.max(0,head-.35);
   const point=t=>[self?d*h*.24*Math.sin(t*PI):(t-1)*dx,
    (self?0:(t-1)*dy)-h*(.28+.29*t+.19*Math.sin(t*PI))];
   const [a,b]=point(tail),[x,y]=point(head);
   const grad=g.createLinearGradient(a,b,x+.01,y-.01);
   grad.addColorStop(0,'#e4b96b00');grad.addColorStop(.58,'#dfb874');grad.addColorStop(1,'#fff0c7');
   g.save();g.globalAlpha*=fade*(.73-.12*i);
   g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+x)/2,(b+y)/2-h*.06,x,y);
   g.strokeStyle=grad;g.lineWidth=Math.max(.7,h*(.025-.004*i));g.lineCap='round';g.stroke();
   shard(g,x,y,d*(.6-i*.19),h*.078,h*.029,'#fff3c8','#a47e46',.9);g.restore();
  }
 }
 function wardKeep(g,h,p,k,fx){
  const d=fx.dir,x=d*h*.33,age=fx.still?.6:fx.age;
  const life=clamp(fx.age*5)*clamp((fx.duration-fx.age)*7),glint=.43+.57*Math.sin(age*PI*1.15)**2;
  // The faint ribs are separate from the launch art, bound to this exact surviving ward.
  const grad=g.createLinearGradient(x,-h*.78,x+d*h*.11,-h*.15);
  grad.addColorStop(0,'#fff3c3');grad.addColorStop(.54,'#c98948');grad.addColorStop(1,'#7a453a12');
  g.save();g.globalAlpha*=life*glint*.62;
  // Hold a readable small brass silhouette while the true shield still exists.
  for(let i=2;i>=0;i--)lamina(g,x,-h*(.64-i*.115),h*(.17-i*.025),h*.18,0,.40,false,(age*.39+i*.16)%1);
  for(let i=0;i<2;i++){
   const v=i*h*.075;
   g.beginPath();g.moveTo(x-d*h*.17,-h*.78+v);g.quadraticCurveTo(x+d*h*.40,-h*.66+v,x+d*h*.23,-h*.33+v);g.quadraticCurveTo(x+d*h*.12,-h*.16+v,x-d*h*.05,-h*.11+v);
   g.strokeStyle=grad;g.lineWidth=Math.max(.8,h*(i?.009:.016));g.stroke();
  }
  g.restore();
 }
 function release(g,h,p,k,fx){
  const book=fx.cue.startsWith('cleric'),group=fx.cue.endsWith('group'),f=Math.sin(PI*clamp(p))**.74;
  const d=fx.dir,x=d*h*(book?.29:.37),y=-h*(book?.59:.63);
  if(group){
   // Cleric pages lift from a book spine; Paladin's shield panes rise like brass engravings.
   const ease=1-(1-p)**2;
   for(let i=0;i<3;i++){
    const q=clamp(ease-i*.14),side=i%2?d:-d;
    const xx=x+side*h*q*(.095+i*.08),yy=y-h*q*(.17+i*.04);
    if(book)shard(g,xx,yy,side*(.28+.65*q),h*(.109+.04*q),h*.039,'#fff5d4','#ac7e49',f*(.87-.17*i));
    else brush(g,'bronze-ward',xx,yy+h*.19,h*(.32+.12*q),side*(.16-.10*q),f*(.44-.08*i),d);
   }
  }
  sheen(g,x,y,h*(group?.31:.22),f*(group?.73:.43),true);
  brush(g,'healing-silk',x,y+h*p*.12,h*(group?.30:.18),-d*.23,f*(group?.80:.54),d,h*(group?.59:.36));
  g.save();g.translate(x,y);
  fan(g,h,p,k,fx.low?5:8,group?.58:.31,.27,f);
  g.restore();
 }
 const plated=new Set(['paladin-ward','paladin-dome','paladin-invulnerable']);
 const heals=new Set(['cleric-passive','cleric-skill','cleric-regen','cleric-regen-pulse','paladin-mend']);
 const releases=new Set(['cleric-release-single','cleric-release-group','paladin-release-single','paladin-release-group']);
 layers.support=(g,fx)=>{
  const cue=fx.cue,petal=cue==='blossom-petal-mark',guard=plated.has(cue),heal=heals.has(cue),
   judge=cue==='cleric-verdict',cast=releases.has(cue),thread=cue==='cleric-prayer-thread',keep=cue==='paladin-ward-keep';
  if(!petal&&!guard&&!heal&&!judge&&!cast&&!thread&&!keep&&cue!=='ward-absorb-v6')return false;
  const body=clamp(fx.body||90,32,168),p=clamp(fx.phase??0),seed=(Number(fx.key)||1)*.33;
  g.save();g.translate(fx.p[0],fx.p[1]);
  if(cue==='ward-absorb-v6')wardHit(g,body,p,seed,fx.dir||1);
  else if(petal)petalCrack(g,body,p,seed,fx.low);
  else if(guard)platedGuard(g,body,p,seed,fx);
  else if(heal)healing(g,body,p,seed,fx);
  else if(judge)judgment(g,body,p,seed,fx);
  else if(thread)prayer(g,body,p,fx);
  else if(keep)wardKeep(g,body,p,seed,fx);
  else release(g,body,p,seed,fx);
  g.restore();return true;
 };
})(window.PaperLiveInk=window.PaperLiveInk||{});
