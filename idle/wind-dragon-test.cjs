'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'live-vfx-wind.js'),'utf8'),ctx);
const M=ctx.window.PaperWindKnockMotion,near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
let u={x:2.61,y:.5};assert(M.enqueue(u,{src:{x:2.61,y:2.5},dst:{x:2.61,y:.5},at:1}));
const pts=Array.from({length:25},(_,i)=>M.sample(u,1+i/60).y);
near(pts[0],2.5);near(pts.at(-1),.5);
assert(pts.slice(1).every((v,i)=>v<=pts[i]+1e-7&&pts[i]-v<.20));
M.clear();u={x:2,y:0};M.enqueue(u,{src:{x:2,y:2},dst:{x:2,y:0},at:1});const before=M.sample(u,1.12);
u.y=-1;M.enqueue(u,{src:{x:2,y:0},dst:{x:2,y:-1},at:1.12});near(M.sample(u,1.12).y,before.y);near(M.sample(u,1.60).y,-1);
assert(!M.enqueue(u,{src:u,dst:u,at:2}));
assert.equal(M.sample(u,1.20,true).y,u.y,'reduced motion stays instant');
const W=require('./ember-wave');
for(const [w,h,direction] of [[1280,800,1],[390,650,-1]]){
 const src=direction===1?[23,56]:[77,56],dst=direction===1?[88,56]:[12,56],width=44,seconds=.92,
  wave=W.outsideWave({src,dst,width,seconds},w,h);
 near(Math.abs(dst[0]-src[0])/seconds,Math.abs(wave.dst[0]-src[0])/wave.seconds);
 assert(direction===1?wave.dst[0]>100:wave.dst[0]<0);
 assert(Math.abs(wave.dst[0]-(direction===1?100:0))>=width*h/w*2.2-1e-7);
}
console.log('Wind displacement continuity / wall / overlapping hits / reduced motion and dragon exit at unchanged front speed verified');
