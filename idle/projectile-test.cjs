'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),P=require('./engine'),manifest=require('./projectile-manifest');
const {heroes,enemies,types}=manifest;
assert.deepEqual(Object.keys(heroes).sort(),Object.values(P.heroes).filter(q=>q.reach>=2).map(q=>q.id).sort());
assert.deepEqual(Object.keys(enemies).sort(),Object.values(P.enemies.cards).filter(q=>q.far).map(q=>q.id).sort());
for(const x of [...Object.values(heroes),...Object.values(enemies)]){
 assert.ok(x.x>0&&x.x<1&&x.y>0&&x.y<1);
 assert.equal(x.facing,1);
 assert.ok(types[x.weapon]);
}
// Validate transparency and cannon width/height without a native image dependency.
function dimensions(webp){
 assert.equal(webp.toString('ascii',0,4),'RIFF');
 assert.equal(webp.toString('ascii',8,12),'WEBP');
 for(let pos=12;pos+8<webp.length;){
  const name=webp.toString('ascii',pos,pos+4),size=webp.readUInt32LE(pos+4),p=pos+8;
  if(name==='VP8X')return [webp.readUIntLE(p+4,3)+1,webp.readUIntLE(p+7,3)+1,Boolean(webp[p]&16)];
  if(name==='VP8L'){
   assert.equal(webp[p],0x2f);
   const n=webp.readUInt32LE(p+1);
   return [(n&0x3fff)+1,((n>>>14)&0x3fff)+1,Boolean(n&0x10000000)];
  }
  pos=p+size+(size%2);
 }
 throw Error('Expected a WebP with alpha');
}
const widths={arrow:68,bolt:69,shot:28,vial:55,tool:56,thorn:66,fire:82,ice:78,light:77,note:69,spore:71,wind:78,void:80,petal:71,soulfire:81};
for(const [id,q] of Object.entries(types)){
 assert.equal(q.src,'assets/projectiles/'+id+'-storybook.webp');
 assert.equal(q.fallbackSrc,'assets/projectiles/'+id+'.svg');
 assert.equal(q.width,widths[id]);
 assert.deepEqual(dimensions(fs.readFileSync(__dirname+'/'+q.src)),[256,128,true],id);
 const s=fs.readFileSync(__dirname+'/'+q.fallbackSrc,'utf8');
 assert.match(s,/^<svg /);assert.match(s,/<path /);
 const oval=!['shot','arrow','bolt','thorn','vial','tool'].includes(id);
 assert.equal(q.shape,oval?'oval':'object');
 assert.equal(q.scale,id==='shot'?1:id==='tool'?1.96:oval?1.04:.98);
 assert.deepEqual(dimensions(fs.readFileSync(__dirname+'/'+q.previousSrc)),[256,128,true],id+' previous');
 for(const n of [q.anchorX,q.anchorY,q.fallbackAnchorX,q.fallbackAnchorY])assert.ok(n>0&&n<1,id+' pivot');
}
console.log('Per-strike launch anchors, transparent storybook WebPs and SVG fallbacks:',Object.keys(heroes).length,Object.keys(enemies).length,Object.keys(types).length);
