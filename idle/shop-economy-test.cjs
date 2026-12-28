'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const squad=()=>{const r=P.startSquad('ember',['ember','cleric','swordsman']);r.enemySeed=123;return r};
const snap=r=>JSON.parse(JSON.stringify(r));
const shop=(r=squad())=>{r.stage=14;r.wins=14;r.phase='event';P.ensureEvent(r);return r};
const won=r=>({result:'win',stage:r.stage,units:r.party.map(p=>({hp:p.hp,max:P.maxHP(r,p)}))});
{
 const r=shop(),a=r.activeEvent,items=a.shopItems;assert.equal(items.length,7);assert.equal(items.filter(i=>i.type==='relic').length,2);
 assert.deepEqual(items.filter(i=>i.type==='blessing').map(i=>i.rarity),['common','common','uncommon','uncommon','rare']);
 assert.deepEqual(items.map(i=>i.basePrice),[110,110,50,50,65,65,100]);
 const keys=items.filter(q=>q.offer).map(i=>i.offer.id+':'+i.offer.i);assert.equal(new Set(keys).size,keys.length);
 assert.deepEqual(snap(P.migrate(snap(r))),snap(r));assert(!P.buyShopItem(r,items[0].id));assert.equal(r.gold,0);
 r.gold=1000;const item=items.find(i=>i.offer?.id==='team')||items.find(i=>i.offer);
 const before=snap(r),price=P.shopPrice(r,item);assert(P.buyShopItem(r,item.id));assert.equal(r.gold,1000-price);
 assert.equal(r.goldStats.spent,price);assert(item.sold);assert(!P.buyShopItem(r,item.id));assert.equal(r.gold,1000-price);
 if(item.offer.id==='team')assert(P.boostValue(r,item.offer.i)>P.boostValue(before,item.offer.i));else assert.equal(r.party.find(p=>p.id===item.offer.id).skills[item.offer.i],item.offer.lv);
 assert.deepEqual(P.migrate(snap(r)),r);
 assert(P.leaveShop(r));assert.equal(r.stage,15);assert.equal(r.phase,'deploy');
}
{
 let r;for(let seed=0;seed<100;seed++){r=squad();r.enemySeed=seed;shop(r);if(r.activeEvent.shopItems.some(i=>i.relicId==='merchant_crest'))break;}
 const merchant=r.activeEvent.shopItems.find(i=>i.relicId==='merchant_crest');assert(merchant);r.gold=1000;
 assert(P.buyShopItem(r,merchant.id));assert.equal(r.gold,890);
 assert(r.relics.includes('merchant_crest'));
 for(const i of r.activeEvent.shopItems.filter(i=>!i.sold&&!i.empty))assert.equal(P.shopPrice(r,i),Math.round(i.basePrice*.85));
}
{
 const r=squad();r.relics=P.relicCatalog.list.map(x=>x.id);shop(r);r.gold=1000;const i=r.activeEvent.shopItems[0];
 assert(i.relicId.startsWith('placeholder_relic_'));assert.equal(i.basePrice,90);assert(P.buyShopItem(r,i.id));assert.equal(r.relics.length,11);assert.equal(P.relicValue(r,'attackMult'),.12);
}
for(let s=0;s<60;s++){
 if(P.stages[s].eventType!=='battle')continue;
 const r=squad();r.stage=s;r.wins=s;r.phase='deploy';const clone=snap(r);
 const withRelic=snap(r);withRelic.relics=['greedy_pouch'];
 assert(P.win(r,won(r)));assert(P.win(clone,won(clone)));assert.equal(clone.lastBattleLoot.gold,r.lastBattleLoot.gold);
 const mult=P.stages[s].boss?2:1,lo=Math.round(10*(1+.02*s)*mult),hi=Math.round(13*(1+.02*s)*mult);
 assert(r.lastBattleLoot.gold>=lo&&r.lastBattleLoot.gold<=hi,[s,r.lastBattleLoot.gold,lo,hi]);
 assert(P.win(withRelic,won(withRelic)));assert(withRelic.lastBattleLoot.gold>=Math.round(10*(1+.02*s)*mult*1.25));assert(withRelic.lastBattleLoot.gold<=Math.round(13*(1+.02*s)*mult*1.25));
 if(s===59){assert.equal(r.phase,'end');assert.equal(r.gold,0);assert.equal(r.goldStats.earned,r.lastBattleLoot.gold)}
 else{assert(r.gold>=r.lastBattleLoot.gold);if(P.stages[s].boss)assert(r.lastBattleLoot.relicId)}
 const after=snap(r);assert(!P.win(r,won(r)));assert.deepEqual(r,after);
}
{
 const r=squad();r.relicPity=9;assert(P.win(r,won(r)));assert(r.lastBattleLoot.relicId);assert.equal(r.relicPity,0);
 const exhausted=squad();exhausted.relics=P.relicCatalog.list.map(x=>x.id);exhausted.relicPity=9;assert(P.win(exhausted,won(exhausted)));assert.equal(exhausted.lastBattleLoot.compensation,60);assert.equal(exhausted.gold,exhausted.lastBattleLoot.gold+60);
}
console.log('4 shop pages, 7 unique locked offers, price and discounts, affordability, sold state/reload, all battle gold, finale statistic, pity and compensation passed.');
