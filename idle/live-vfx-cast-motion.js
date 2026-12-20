/* Paper ink, not a frame-overlay: every shape is redrawn from the battle clock. */
(function(g){
 'use strict';
 const layers=g.PaperLiveInk=g.PaperLiveInk||{},TAU=Math.PI*2;
 const slots=['leader','passive','skill','ult'];
 const types=Object.freeze(['blade','arrow','fire','shield','shot','frost','holy','quake','vine','music','lantern','wave','potion','wing','venom','gear','wind','shadow']);
 function profile(id,slot){
  const p=g.PaperCastProfiles?.[id]?.[slots.indexOf(slot)];
  return p?{...p,slot}:null;
 }
 const clamp=v=>Math.max(0,Math.min(1,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const random=i=>{const a=Math.sin(i*78.233+.627)*43758.5453;return a-Math.floor(a);};
 const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
 function stroke(c,t,w){c.strokeStyle=t;c.lineWidth=w;c.stroke();}
 function diamond(c,x,y,r,angle,ink,trim){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,-r);c.lineTo(r*.52,0);c.lineTo(0,r);c.lineTo(-r*.52,.1*r);c.closePath();
  c.fillStyle=ink;c.fill();stroke(c,trim,.72);c.restore();
 }
 function poly(c,n,r,angle){
  c.beginPath();for(let i=0;i<n;i++){const a=angle+TAU*i/n;c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}c.closePath();
 }
 function glyph(c,m,r,a,t,seed,color,accent,dark){
  const ink=rgba(color,a),edge=rgba(accent,a*.90),w=Math.max(.8,r*.10);
  c.lineCap='round';c.lineJoin='round';
  if(m==='blade'||m==='arrow'||m==='shot'){
   c.beginPath();
   if(m==='blade'){
    c.moveTo(-r*1.26,r*.78);c.quadraticCurveTo(-r*.33,-r*.84,r*1.25,-r*.67);c.quadraticCurveTo(.16*r,-r*.48,-r*1.05,r*.90);c.closePath();
   }else{
    c.moveTo(r*1.4,0);c.lineTo(r*.23,-r*.51);c.lineTo(-r*1.3,-r*.20);c.lineTo(-r*.61,0);c.lineTo(-r*1.3,r*.20);c.lineTo(r*.23,r*.51);c.closePath();
   }
   c.fillStyle=ink;c.fill();stroke(c,edge,w);return;
  }
  if(m==='shield'||m==='gear'){
   c.beginPath();
   if(m==='shield'){c.moveTo(-r*.8,-r*.65);c.quadraticCurveTo(0,-r*1.16,r*.8,-r*.65);c.quadraticCurveTo(r*.66,r*.6,0,r);c.quadraticCurveTo(-r*.66,r*.6,-r*.8,-r*.65);}
   else for(let i=0;i<24;i++){const q=i*TAU/24,d=r*(i%3===0?.75:1);c[i?'lineTo':'moveTo'](Math.cos(q)*d,Math.sin(q)*d);}
   c.closePath();c.fillStyle=rgba(dark,a*.68);c.fill();stroke(c,edge,w);
   c.beginPath();c.ellipse(0,0,r*.36,r*.44,0,0,TAU);stroke(c,ink,w);return;
  }
  if(m==='frost'||m==='holy'||m==='quake'){
   const n=m==='frost'?6:m==='holy'?4:5;
   c.beginPath();for(let i=0;i<n;i++){
    const q=i*TAU/n,x=Math.cos(q),y=Math.sin(q);c.moveTo(0,0);c.lineTo(x*r,y*r);
    c.moveTo(x*r*.65-y*r*.22,y*r*.65+x*r*.22);c.lineTo(x*r,y*r);c.lineTo(x*r*.65+y*r*.22,y*r*.65-x*r*.22);
   }stroke(c,edge,w);if(m==='quake'){poly(c,n,r*.50,-.5);stroke(c,ink,w);}return;
  }
  if(m==='fire'||m==='potion'||m==='venom'||m==='lantern'){
   c.beginPath();
   c.moveTo(0,-r);c.bezierCurveTo(r*.47,-r*.30,r*.72,r*.34,r*.34,r*.73);
   c.bezierCurveTo(-r*.09,r*1.18,-r*.76,r*.46,-r*.54,r*.02);
   c.quadraticCurveTo(-r*.28,-r*.25,0,-r);c.closePath();c.fillStyle=ink;c.fill();stroke(c,edge,w);
   if(m==='potion'||m==='lantern'){c.beginPath();c.arc(0,r*.30,r*.16,0,TAU);c.fillStyle=edge;c.fill();}
   return;
  }
  if(m==='music'){
   c.beginPath();c.moveTo(-r*.2,r*.45);c.lineTo(-r*.2,-r*.8);c.quadraticCurveTo(r*.2,-r*.36,r*.62,-r*.45);stroke(c,edge,w);
   c.beginPath();c.ellipse(-r*.46,r*.51,r*.31,r*.19,-.44,0,TAU);c.fillStyle=ink;c.fill();return;
  }
  if(m==='vine'||m==='wing'){
   c.beginPath();c.moveTo(-r*.85,r*.67);c.quadraticCurveTo(-r*.60,-r*.8,r*.89,-r*.47);c.quadraticCurveTo(r*.61,r*.62,-r*.85,r*.67);c.closePath();c.fillStyle=ink;c.fill();stroke(c,edge,w);
   c.beginPath();c.moveTo(-r*.7,r*.57);c.quadraticCurveTo(-r*.15,.04*r,r*.69,-r*.34);stroke(c,rgba(dark,a*.75),w*.72);return;
  }
  // Wind, wake and shadow use different open arcs rather than a shared flash.
  const d=m==='shadow'?-1:m==='wave'?1.2:.72;
  for(let i=0;i<3;i++){
   const y=(i-1)*r*.32,swirl=Math.sin(t*4+seed+i)*r*.15;
   c.beginPath();c.moveTo(-r,y+r*.31);c.bezierCurveTo(-r*.16,y-d*r*.55,r*.5,y-d*r*.7,r,y+swirl);
   stroke(c,i===1?edge:ink,w);
  }
 }
 function paint(c,skin,f){
  if(!skin||!types.includes(skin.type)||!(f.duration>0))return false;
  const t=clamp(f.age/f.duration),b=f.body||64,key=f.key||0;
  const phase=f.phaseName||'impact',isCast=phase==='windup'||phase==='cast',isRelease=phase==='release';
  const s=Math.max(12,b*(skin.slot==='ult'?.61:.46)),fg=skin.color??'213,171,97',acc=skin.accent??'255,231,182',dk=skin.dark??'75,42,36';
  const [px,py]=f.p,[fx,fy]=f.from||f.p,[tx,ty]=f.to||f.p,theta=Math.atan2(ty-fy,tx-fx);
  const opacity=(f.still?.53:.84)*Math.sin(Math.PI*Math.pow(t,.66))*(skin.slot==='passive'?.82:1);
  const radius=isCast?s*mix(1.18,.34,t):isRelease?s*mix(.34,1.31,t):s*mix(.22,1.43,Math.sqrt(t));
  const center=isRelease&&f.move?[mix(fx,tx,t),mix(fy,ty,t)]:[px,py-s*(isCast?.22:.07)];
  c.save();c.translate(...center);
  const div=f.still?1:(f.low?2:3);
  for(let j=0;j<div;j++){
   const rr=radius*(1+j*.18),turn=(key%17)*.23+(f.still?0:t*1.75)*(j%2?1:-1);
   c.beginPath();c.ellipse(0,0,rr,rr*(isCast?.43:.35),0,turn,turn+Math.PI*(.52+.32*j));
   stroke(c,rgba(j%2?acc:fg,opacity*(.52-.10*j)),j===0?1.4:.9);
  }
  const count=f.still?3:f.low?6:11;
  for(let i=0;i<count;i++){
   const r=random(key*31+i+49),turn=i*TAU/count+random(key+i*11)*.45+(f.still?0:t*(isCast?-1.6:.82));
   const length=radius*(.47+r*.56),x=Math.cos(turn)*length,y=Math.sin(turn)*length*.48-s*(isCast?.16:Math.sin(t*2.6)*.38)*r;
   if(!f.still&&i%2){c.beginPath();c.moveTo(x*.73,y*.70);c.quadraticCurveTo(x*.91,y*.71,x,y);stroke(c,rgba(fg,opacity*.35),1);}
   diamond(c,x,y,(2+s*.08*r)*(isCast?1:.45+(1-t)*.64),turn,rgba(dk,opacity*.55),rgba(acc,opacity*.86));
  }
  c.save();c.translate(0,-s*(isCast?.12:Math.sin(t*2.4)*.21));
  c.rotate(isRelease||['blade','arrow','shot'].includes(skin.type)?theta*.55:(f.still?0:Math.sin(t*4)*.20));
  glyph(c,skin.type,s*(isCast?mix(.43,.86,t):mix(.66,.40,t)),opacity,t,key,fg,acc,dk);
  c.restore();c.restore();return true;
 }
 function cue(slot,phase){return 'cast-motion-'+slot+'-'+phase;}
 layers.castMotion=(c,f)=>{
  const m=/^cast-motion-(leader|passive|skill|ult)-(windup|release|impact)$/.exec(f.cue);
  return !!m&&paint(c,profile(f.id,m[1]),{...f,phaseName:m[2]});
 };
 g.PaperCastMotion=Object.freeze({types,profile,paint,cue});
})(typeof window==='undefined'?globalThis:window);
