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
// Enemy archive includes genuine skills, aliases for its attack-triggered skills, and separate unshipped concepts.
const crypto=require('node:crypto'),seen=new Set(files),fingerprints=new Map();let live=files.size,concepts=0,aliases=0;
for(const id of Object.keys(P.enemies.cards)){
 const k='enemy:'+id,rows=Library.forCharacter(k),art=Library.assets(k);assert.equal(A.url(k,'leader'),null);
 for(const row of rows){
  const image=A.url(k,row.slot);
  if(row.status==='concept'){assert.equal(image,null,k+'/'+row.slot);concepts++;continue;}
  live++;assert.ok(image,k+'/'+row.slot);const requested=art.find(x=>x.id===row.iconId);assert.equal(requested.url,image);assert.equal(requested.path,image.split('?')[0]);
  const file=fs.readFileSync(path.join(__dirname,requested.path));assert.ok(file.length>1000,requested.path);assert.equal(file.toString('ascii',8,12),'WEBP');
  if(seen.has(image)){assert.equal(row.name,rows.find(q=>q.slot==='passive').name);assert.equal(A.url(id,'passive'),A.url(id,'skill'));aliases++;}
  seen.add(image);
 }
}
for(const url of seen){const file=fs.readFileSync(path.join(__dirname,url.split('?')[0]));const signature=crypto.createHash('sha256').update(file).digest('hex');assert.ok(!fingerprints.has(signature),'unexpected duplicated artwork '+url+' and '+fingerprints.get(signature));fingerprints.set(signature,url);}
assert.deepEqual([live,seen.size,aliases,concepts],[269,253,16,33]);
assert.equal(A.url('hero:regent','ult'),null);assert.equal(A.url('not-yet-designed','passive'),null);
console.log('All 71 characters: 269 live slots → 253 distinct WebPs; 16 passive-trigger aliases and 33 design-only slots verified.');
