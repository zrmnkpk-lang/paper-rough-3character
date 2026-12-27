'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./hero-motion-registration-data.js');
const D=globalThis.PaperMotionRegistrationData,R=require('./hero-motion-registration.js'),base=__dirname;
assert(Object.keys(D).length===18,'all heroes must have body calibration');
let checked=0;
for(const [id,m] of Object.entries(D))for(const [kind,count,file] of [['basic',require('./duo-motion.js').legacyFrame(id,'basic',0).cols,'duo-basic'],['skill',7,'skill7'],['ult',8,'ult8']]){
 assert.equal(m[kind].length,count,id+'.'+kind);
 for(const [i,t] of m[kind].entries()){
  assert(t.length===3&&t.every(Number.isFinite)&&t[0]>0,id+' '+kind+' '+i);
  assert.deepEqual(R.registration('assets/heroes/'+id+'-'+file+'.webp?v=cache',i),t);
  assert.deepEqual(R.point([256,300],t),[256+t[1],300+t[2]]);
  const probe=[117,83],p=R.point(probe,t),back=[256+(p[0]-256-t[1])/t[0],300+(p[1]-300-t[2])/t[0]];for(let j=0;j<2;j++)assert(Math.abs(back[j]-probe[j])<1e-9);
  checked++;
 }
}
const duo=require('./duo-motion.js');assert.equal(checked,360+duo.ids.filter(id=>duo.isNatural(id,'basic')).length);
assert.deepEqual(R.registration('assets/heroes/paladin-motion.webp?e1',2),[1,0,0]);
assert.deepEqual(R.registration('assets/heroes/captain-rum-throw.webp',0),D.captain.skill[4]);
assert.deepEqual(R.registration('assets/heroes/hunter-rain-release.webp',0),D.hunter.ult[4]);
assert.deepEqual(R.registration('assets/heroes/frostmage-ult-channel.webp',0),[1,30,0]);
assert.deepEqual(R.swordFlash.map(v=>[v.scale,v.pelvisX,v.footY]),[[.65,283,448],[.67,315,448]]);
for(const p of ['index.html','en.html']){
 const h=fs.readFileSync(path.join(base,p),'utf8');assert(h.indexOf('hero-motion-registration-data.js')>=0);assert(h.indexOf('hero-motion-registration.js')>h.indexOf('hero-motion-registration-data.js'));assert(h.indexOf('hero-motion-registration.js')<h.indexOf('duo-motion.js'));
}
{
 const wb=fs.readFileSync(path.join(base,'workbench.html'),'utf8');
 const m=wb.match(/<script type="application\/json" id="panel-sources">(.*?)<\/script>/s);assert(m,'workbench panel-sources missing');
 const panels=JSON.parse(m[1]);
 for(const k of ['art','motion-hero']){const h=panels[k];assert(h.indexOf('hero-motion-registration-data.js')>=0);assert(h.indexOf('hero-motion-registration.js')>h.indexOf('hero-motion-registration-data.js'));assert(h.indexOf('hero-motion-registration.js')<h.indexOf('duo-motion.js'));}
}
console.log(checked+' primary registrations, specialist art, fixed foot algebra, workbench and game entry points passed.');
