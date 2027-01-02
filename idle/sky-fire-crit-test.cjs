'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview'),fs=require('node:fs'),vm=require('node:vm');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
const context={window:{}};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'live-vfx-duo.js'),'utf8'),context);
const path=context.window.PaperRainPath;
for(const scene of [{top:0,height:800},{top:100,height:450}])for(let i=0;i<8;i++){
 const board={top:scene.top+scene.height*.32,height:scene.height*.64},src=[30,35],dst=[70,50],peak=path.worldPeak(board,scene,src,dst,i);
 const summit=path.point(src,dst,peak,1/3),y=board.top+board.height*summit[1]/100;
 assert(y<=scene.top+scene.height*.08&&y>=scene.top);
 near(path.point(src,dst,peak,0)[1],src[1]);near(path.point(src,dst,peak,1)[1],dst[1]);near(path.tangent(src,dst,peak,1/3)[1],0);
}
for(const [id,rank,expected] of [['hunter',5,true],['nightwatch',0,false]]){
 const b=P.battle(V.create(P,id,'main',rank),{skipCaptainOpening:true}),u=V.arrange(b,id,'main');u.cd=0;
 let found;for(let i=0;i<100;i++){b.step();const e=b.events.filter(e=>e.u===u.key);found=e.find(e=>e.kind==='hit');if(found){assert.equal(found.critical,expected);if(expected)assert(e.some(x=>x.kind==='crit'));break;}}
 assert(found);
}
function run(dt,coords,caster={x:2.61,y:5}){
 const b=P.battle(V.create(P,'ember','ult',1),{skipCaptainOpening:true}),u=V.arrange(b,'ember','ult'),foes=b.units.filter(q=>!q.ally);
 Object.assign(u,{...caster,rage:100,cd:0});coords.forEach(([x,y],i)=>Object.assign(foes[i],{x,y,hp:10000,max:10000,stun:200}));
 const events=[];for(let i=0;i<Math.ceil(3/dt);i++){b.step(dt);events.push(...b.events);if(i===1){u.cd=200;u.skill=200;}}
 const wave=events.find(e=>e.kind==='firewave');assert(wave);near((wave.src.y-wave.dst.y)/wave.travel,7.5);assert(wave.dst.y<-1.25);
 return {wave,targets:foes.map((q,i)=>({point:coords[i],hits:events.filter(e=>e.kind==='hit'&&e.action==='ult'&&!e.dot&&e.v===q.key)}))};
}
for(const dt of [.05,.10,.017]){
 const r=run(dt,[[1.74,-1.25],[3.48,-1.24],[2.61,1.25]]);
 for(const z of r.targets){assert.equal(z.hits.length,1);near(z.hits[0].visualAt,r.wave.at+Math.max(0,r.wave.src.y-z.point[1]-Math.sqrt(Math.max(0,2.5**2-(z.point[0]-r.wave.src.x)**2)))/7.5);}
 const r2=run(dt,[[3.37,1.25],[3.371,1.25],[.87,5.5]],{x:.87,y:5});
 assert.deepEqual(r2.targets.map(z=>z.hits.length),[1,0,1]);
}
console.log('Sky arrow geometry, per-hit critical flag, Ember speed and exact swept arena-edge timing verified');
