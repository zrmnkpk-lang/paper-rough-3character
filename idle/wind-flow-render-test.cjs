'use strict';
// Real battle event → projected ray and real RGBA raster animation. Run with
// @napi-rs/canvas installed, including in CI without a browser binary.
const A=require('assert/strict'),fs=require('fs'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
const P=require('./engine.js'),Preview=require('./skill-live-preview.js');
// Canvas implementations require their native Image instance (not Proxy).
global.Image=function LocalImage(){const im=new Image();Object.defineProperty(im,'src',{set(v){Object.getOwnPropertyDescriptor(Image.prototype,'src').set.call(im,fs.readFileSync(path.join(__dirname,v.split('?')[0])))}});return im};
global.window=global;
require('./live-vfx-wind.js');const M=require('./live-vfx-material-v2.js');M.warmParty(['stormcaller']);
const r=Preview.create(P,'stormcaller','skill',0),b=P.battle(r),u=Preview.arrange(b,'stormcaller','skill');
u.skill=0;u.cd=0;
const events=[];
for(let j=0;j<90;j++){b.step(1/30);events.push(...b.events);if(j===2){u.skill=200;u.cd=200;}}
const e=events.find(e=>e.kind==='wind-line');A.ok(e&&e.length===3&&e.width===2);
const from=[200,250],to=[700,250],cv=createCanvas(800,500),c=cv.getContext('2d');
for(const still of [false,true]){
 const results=[];
 for(const t of [.20,.38,.56,.78]){
  const phase=t/e.travel;
  // Fixed center proves local texture changes, not just whole-sheet translation.
  const f={cue:'wind-line',id:'stormcaller',key:7,age:t,duration:e.travel,phase,p:[500,250],from,to,rX:160,rY:100,body:130,worldLength:e.length,worldWidth:e.width,dir:1,still,low:false,w:800,h:500};
  c.clearRect(0,0,800,500);c.save();global.PaperLiveInk.wind(c,f);c.restore();c.save();A.ok(M.draw(c,f));c.restore();
  const d=c.getImageData(0,0,800,500).data;let n=0,s=0,k=0;
  for(let i=3;i<d.length;i+=4){if(d[i]>15)n++;s+=d[i];k+=(i%997)*d[i];}
  results.push([n,s,k]);
 }
 A.ok(results.every(x=>x[0]>100));A.equal(new Set(results.map(x=>x.join(','))).size,4);
 console.log(still?'Reduced motion':'Normal motion',': real cast, four distinct local shape/opacity frames',results);
}
