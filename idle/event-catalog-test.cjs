const assert=require('node:assert/strict');
const E=require('./event-data.js'),R=require('./relic-data.js');
const rng=()=>0.34,visited=[];
for(let c=0;c<3;c++){
 assert.equal(Object.keys(E.eventPages[c]).length,5);
 for(const type of Object.values(E.eventPages[c]))if(type==='story'){
  const v=E.drawStory(c,visited,rng);
  assert(v);assert(!visited.includes(v.id));visited.push(v.id);
 }
}
assert.equal(visited.length,9);assert.equal(E.list.length,9);
assert.equal(E.drawStory(0,visited,rng),null);
assert.equal(E.eventPages.flatMap(Object.values).filter(x=>x==='shop').length,4);
assert.equal(E.eventPages.flatMap(Object.values).filter(x=>x==='recruit').length,2);
assert(E.shop.title.en.includes('Godore'));
assert.equal(R.list.length,10);
const ids=[];
for(let i=0;i<10;i++){
 const id=R.draw(ids,rng);assert(id&&!ids.includes(id));ids.push(id);
}
assert.equal(R.draw(ids,rng),null);
const pool=[];
for(let i=0;i<6;i++)for(const t of ['common','uncommon'])pool.push({id:'team',i,rarity:t});
for(let i=0;i<3;i++)pool.push({id:'hero',i,lv:1,rarity:['common','uncommon','rare'][i]});
const stock=E.shopItems(pool,rng,[],14);
assert.deepEqual(stock,E.shopItems(pool,rng,[],14));
assert.equal(stock.length,7);assert.equal(new Set(stock.map(i=>i.id)).size,7);
assert.equal(stock.filter(i=>i.type==='relic').length,2);
assert.equal(stock.filter(i=>i.type==='blessing').length,5);
assert.deepEqual(stock.filter(i=>i.type==='blessing').map(i=>i.rarity),['common','common','uncommon','uncommon','rare']);
assert.equal(new Set(stock.filter(i=>i.offer).map(i=>i.offer.id+':'+i.offer.i)).size,5);
const exhausted=E.shopItems([],rng,ids,39);
assert(exhausted.slice(0,2).every(i=>R.get(i.relicId).placeholder));
assert(exhausted.slice(2).every(i=>i.empty&&i.offer===null));
assert.equal(R.value(['iron_anvil','iron_anvil'],'attackMult'),.08);
assert.equal(R.price(110,['merchant_crest']),94);
assert.equal(R.price(65,['merchant_crest']),55);
assert.equal(R.price(50,['merchant_crest']),43);
for(const e of E.list){
 assert(e.title.zh&&e.title.en&&e.description.zh&&e.description.en);
 assert(e.options.length>=2&&e.options.length<=3);
 for(const o of e.options){
  assert(o.label.zh&&o.label.en&&o.resultText.zh&&o.resultText.en);
  if(o.condition){assert(!E.eligible(o,o.condition.minGold-1));assert(E.eligible(o,o.condition.minGold));}
 }
}
console.log('event catalog: 9 unique stories; 9 story/4 shop/2 recruit nodes; 10 unique relics; 7 deterministic offers, slot de-duplication, placeholder, price, eligibility, bilingual assertions passed');
