'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview');
const keys={main:'basic',skill:'skill',ult:'ult',leader:'leader'};
let count=0;
for(const id of P.ids)for(const slot of Object.keys(keys)){
 if(!V.canPlay(id,slot))continue;
 for(const level of [1,5]){
  const b=P.battle(V.create(P,id,slot,level));
  const u=V.arrange(b,id,slot),start=b.time;
  let events=[],charged=false;
  while(!b.result&&b.time<start+4){
   if(slot==='ult'&&b.time-start>=.45&&!charged){charged=true;u.rage=100;}
   b.step();events.push(...b.events.filter(e=>e.u===u.key));
  }
  assert(events.some(e=>e.kind===keys[slot]||e.action===keys[slot]),id+'.'+slot+' Lv.'+level);
 }
 ++count;
}
assert.equal(count,60);
assert.equal(V.parse('?skillPreview=__proto__.ult'),null);
assert.equal(V.parse('?skillPreview=captain.ult.x'),null);
assert.equal(V.parse('?skillPreview=frostmage.passive'),null);
const L=require('./skill-library-data');
assert(L.assets('hero:frostmage').find(x=>x.id==='skill.ult.fx.release').relatedPaths.includes('assets/ice-storm/spear.webp'));
assert(L.assets('hero:captain').find(x=>x.id==='skill.ult.overview').relatedPaths.includes('live-vfx-captain.js'));
console.log(count+' battle previews, both test ranks, and stable asset paths verified');
