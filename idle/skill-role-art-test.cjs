'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),P=require('./engine.js'),A=require('./skill-role-art.js'),Library=require('./skill-library-data.js');
const files=new Set();
for(const id of P.ids){
 const k='hero:'+id,skill=Library.forCharacter(k);
 assert.deepEqual(skill.map(x=>x.slot),A.slots);
 const h=P.heroes[id];assert.deepEqual(skill.map(x=>x.name),[h.leader.split('｜')[0],h.basic,...h.moves.map(x=>x[0])]);
 for(const shape of skill){
  const url=A.url(k,shape.slot);
  assert.ok(url&&fs.statSync(path.join(__dirname,url)).size>500,url);
  assert.ok(!files.has(url),url+' reused');
  files.add(url);
  const asset=Library.assets(k).find(a=>a.id===shape.iconId);
  assert.equal(asset.url,url);assert.equal(asset.path,url);
 }
}
assert.equal(files.size,90);assert.equal(A.url('enemy:hunter','ult'),null);
console.log('All 90 hero/skill pairs have indexed art files; annotations reference the real assets.');
