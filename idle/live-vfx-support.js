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
 function clericPulse(g,h,p,k,low){
  // A warm rise at each *actual* healing tick; the existing continuous aura remains unchanged.
  const f=Math.sin(PI*clamp(p))**.82,w=h*(.20+p*.20);
  halo(g,0,-h*.23,w*1.33,['#fff5b39e','#dca86542','#93653500'],f*.63);
  for(let i=0;i<(low?5:9);i++){
   const key=k+4.43*i,q=noise(key),dir=i%2?-1:1;
   shard(g,dir*w*(.2+q*.65)+h*.04*Math.sin(key+p*4),-h*(.15+p*(.42+.34*q)),
    -PI*.50+dir*(.13+.3*q),h*(.041+.074*q),h*.011,'#fff2bf','#ad8653',f*(.43+.39*q));
  }
 }
 layers.support=(g,fx)=>{
  const cue=fx.cue;if(cue!=='blossom-petal-mark'&&cue!=='cleric-regen-pulse')return false;
  const body=clamp(fx.body||90,32,168),p=clamp(fx.phase??0),seed=(Number(fx.key)||1)*.33;
  g.save();g.translate(fx.p[0],fx.p[1]);
  if(cue==='blossom-petal-mark')petalCrack(g,body,p,seed,fx.low);
  else clericPulse(g,body,p,seed,fx.low);
  g.restore();return true;
 };
})(window.PaperLiveInk=window.PaperLiveInk||{});
