'use strict';
const A=require('node:assert/strict'),P=require('./engine.js'),E=P.enemies;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ids=['paladin','ember','bard','druid','swordsman'];
let scenarios=0,minimum=Infinity,preferred=0,total=0;
const allyCells=P.cells.filter(c=>P.isAllyCell(c.id)).map(c=>c.id);
for(let stage=0;stage<P.stages.length;stage++){
 const st=P.stages[stage];if(st.eventType!=='battle')continue;
 for(const slot of E.bossPools[st.ch])for(let size=1;size<=5;size++)for(let seed=0;seed<4;seed++){
  const r=P.startSquad(ids[0],ids.slice(0,3));r.stage=stage;r.enemySeed=seed;r.bossChoices[st.ch]=slot.id;
  r.party=ids.slice(0,size).map((id,i)=>({...r.party[0],id,cell:allyCells[i],hp:i===size-1&&size>1?0:P.heroes[id].hp}));
  const formation=P.battle(r,{preview:true}),fight=P.battle(JSON.parse(JSON.stringify(r)));
  const enemies=formation.units.filter(q=>!q.ally),cards=enemies.map(q=>E.cards[q.id]);
  A.equal(enemies.length,size,'wounded/dead roster members still occupy encounter quota');
  A.equal(cards.filter(c=>c.tier==='boss').length,Number(st.boss));
  if(st.boss)A.equal(cards[0].id,slot.cardId);
  const far=cards.filter(c=>c.far).length,[lo,hi]=E.rangedBounds(size,st.boss?cards[0]:null);
  A.ok(far>=lo&&far<=hi);
  const keys=enemies.map(q=>q.cell);
  A.equal(new Set(keys).size,size);
  A.deepEqual(fight.units.filter(q=>!q.ally).map(q=>[q.id,q.x,q.y]),enemies.map(q=>[q.id,q.x,q.y]));
  A.deepEqual(formation.units.filter(q=>q.ally).map(q=>q.cell),r.party.map(q=>q.cell));
  for(let i=0;i<size;i++){
   const u=enemies[i],tile=P.cells.find(c=>c.id===u.cell);A.ok(tile&&!tile.ally&&!tile.neutral);
   A.ok(P.insideArena(u.x,u.y));for(let j=0;j<i;j++){
    const d=distance(u,enemies[j]);minimum=Math.min(minimum,d);A.ok(d>=1.22-1e-7);
   }
   preferred+=Number(tile.depth===(cards[i].far?0:1));total++;
  }
  // This is specifically a draw/layout preview, never an opening ambush.
  A.ok(!enemies.some(q=>q.ambushed));scenarios++;
 }
}
A.ok(preferred/total>.65);
console.log('Enemy formations:',scenarios,'all-chapter scenarios, equal total roster sizes, solo ranged boss, deterministic non-overlapping positions; minimum gap',minimum.toFixed(3),'preferred depth',Math.round(preferred/total*100)+'%.');
