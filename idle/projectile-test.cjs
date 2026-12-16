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
for(const [id,q] of Object.entries(types)){
 const s=fs.readFileSync(__dirname+'/'+q.src,'utf8');
 assert.match(s,/^<svg /);assert.match(s,/<path /);
 assert.equal(q.src,'assets/projectiles/'+id+'.svg');
 assert.ok(q.anchorX>0&&q.anchorX<1&&q.anchorY>0&&q.anchorY<1);
}
console.log('Per-strike projectile anchors and authored SVGs:',Object.keys(heroes).length,Object.keys(enemies).length,Object.keys(types).length);
