'use strict';
const A=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const B=P.heroBudget,near=(a,b)=>A(Math.abs(a-b)<1e-7,a+' != '+b);
for(const [cx,cy,ux,uy] of [[2.61,4.25,0,-1],[2.61,4.25,-.6,-.8]]){
 const r=V.create(P,'hunter','skill',0),b=P.battle(r,{skipCaptainOpening:true}),u=V.arrange(b,'hunter','skill'),foes=b.units.filter(q=>!q.ally);
 Object.assign(u,{x:cx,y:cy,cd:0,skill:0,rage:0});
 [[.75,0],[1.25,.5],[1.75,.501]].forEach(([along,cross],j)=>Object.assign(foes[j],{x:cx+along*ux-cross*uy,y:cy+along*uy+cross*ux,stun:200,hp:100000,max:100000,shield:0,wards:[]}));
 const events=[];for(let n=0;n<60;n++){b.step(.05);events.push(...b.events);if(n===1){u.cd=200;u.skill=200;}}
 const shot=events.find(x=>x.kind==='pierce-arrow'),hits=events.filter(x=>x.u===u.key&&x.action==='skill'&&x.kind==='hit');A.equal(shot.width,1);A.deepEqual(hits.map(x=>x.v),foes.slice(0,2).map(q=>q.key));
}
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'live-vfx-ranged-roles.js'),'utf8'),ctx);
const L=ctx.window.PaperPierceLane,xy=o=>[50+(2.5-o.y)*11.4,87.8+(o.x/.87-3)*15.6];
for(const [from,to] of [[{x:2,y:4},{x:2,y:1}],[{x:3,y:4},{x:1,y:2}]]){
 const d=Math.hypot(to.x-from.x,to.y-from.y),side=L.project(from,to,1,xy),edge={x:from.x-(to.y-from.y)/d*.5,y:from.y+(to.x-from.x)/d*.5},p=xy(from),q=xy(edge);
 near(p[0]+side[0],q[0]);near(p[1]+side[1],q[1]);
}
const r=V.create(P,'blossom','skill',0),b=P.battle(r,{skipCaptainOpening:true}),u=V.arrange(b,'blossom','skill'),foes=b.units.filter(q=>!q.ally);
Object.assign(u,{cd:0,skill:0,rage:0});foes.forEach((q,j)=>{q.power=100+j*20;q.reach=20;});const q=foes[2];b.step(.05);
near(q.timed.weakness[0].strength,.4);near(q.weakness-b.time,7);near(u.skill,8);A.equal(b.events.filter(e=>e.kind==='weakness').length,1);
u.cd=200;u.skill=200;Object.assign(q,{x:u.x,y:u.y-.8,stun:0,cd:0,skill:200,rage:0,reach:1.2});
const hits=[];for(let j=0;j<30;j++){b.step(.05);hits.push(...b.events.filter(e=>e.u===q.key&&e.kind==='hit'&&e.action==='basic'));q.cd=200;}
A(hits.length);near(hits[0].amount,q.power*.6);
console.log('1-unit arrow corridor incl exact edge and diagonal projection; Blossom base 40% / 7s / 8s and actual reduced damage verified.');
