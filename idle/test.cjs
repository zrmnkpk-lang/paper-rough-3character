// node test.cjs: reproducible simulation, no DOM or dependencies.
const P=require('./engine.js'),assert=require('node:assert/strict');
assert.deepEqual(P.stages.map((s,i)=>s.boss?i+1:null).filter(Boolean),[20,40,60]);
for(const ch of [0,1,2]){
 const chapter=P.stages.filter(s=>s.ch===ch);
 assert.equal(chapter.length,20);
 assert.deepEqual(chapter.map(s=>s.n),Array.from({length:20},(_,i)=>i+1));
 assert.ok(chapter.slice(0,19).every(s=>!s.boss)&&chapter[19].boss);
}
assert.equal(P.cells.length,32);
assert.equal(P.cells.filter(c=>c.ally).length,15);
// Default range classes, plus actual long-distance turns in the combat loop.
const heroRange={druid:2.2,alchemist:2.2,tinkerer:2.2,hunter:4,gunslinger:P.fullBoardReach,
 ember:3.5,frostmage:3.5,cleric:3.5,bard:3.5,blossom:3.5,witchdoctor:3.5,stormcaller:3.5};
for(const [id,range] of Object.entries(heroRange))assert.equal(P.heroes[id].reach,range,id);
const foes=Object.values(P.enemies.cards);
assert.equal(foes.filter(q=>q.semi).length,6);
for(const q of foes)if(q.far)assert.equal(q.reach,q.semi?2.2:3.5,q.id);
const arenaDiagonal=Math.hypot(P.arena.x1-P.arena.x0,P.arena.y1-P.arena.y0);
assert.ok(P.fullBoardReach>=arenaDiagonal);
function rangeTurn(id,distance,override){
 const r=P.run('paladin');
 r.party=['paladin',id].map((id,i)=>({id,skills:[0,0,0],cell:P.cells.filter(c=>c.ally)[i+5].id,hp:P.heroes[id].hp}));
 const prior=P.heroes[id].reach; if(override!==undefined)P.heroes[id].reach=override;
 let b;try{b=P.battle(r)}finally{P.heroes[id].reach=prior}
 const u=b.units.find(u=>u.id===id), q=b.units.find(u=>!u.ally);
 for(const actor of b.units){actor.cd=100;actor.stun=100;if(actor!==q&&!actor.ally)actor.hp=0;}
 Object.assign(u,{x:1.74,y:6,cd:0,skill:99,stun:0});
 Object.assign(q,{x:1.74,y:6-distance});
 b.step();
 return [b.events.some(e=>e.kind==='basic'&&e.u===u.key),u.walk];
}
assert.deepEqual(rangeTurn('gunslinger',6.5),[true,false]);
assert.deepEqual(rangeTurn('gunslinger',6.5,3.5),[false,true]);
assert.deepEqual(rangeTurn('hunter',3.9),[true,false]);
assert.deepEqual(rangeTurn('hunter',4.1),[false,true]);
assert.deepEqual(rangeTurn('druid',2.15),[true,false]);
assert.deepEqual(rangeTurn('druid',2.25),[false,true]);
assert.deepEqual(rangeTurn('ember',3.55),[false,true]);
{
 const r=P.run('paladin');P.join(r,'paladin');P.join(r,r.offer[0]);P.join(r,r.offer[0]);
 const b=P.battle(r);
 assert.equal(P.attackIntervalScale,1.3);
 assert.equal(b.units[0].delay,P.heroes.paladin.delay*1.3);
 const first=b.units.find(u=>!u.ally);assert.equal(first.delay,P.enemies.cards[first.id].delay*1.3);
 assert.deepEqual(P.castTime,{basic:.8,skill:1.2,ult:1.5});
 const caster=b.units[0],target=b.units.find(u=>!u.ally);
 target.x=caster.x;target.y=caster.y-1;caster.rage=100;caster.cd=0;b.step();
 assert.equal(caster.cd,1.5);
}
{
 const r=P.run('cleric');P.join(r,'cleric');P.join(r,r.offer[0]);P.join(r,r.offer[0]);const b=P.battle(r);
 const u=b.units[0],q=b.units.find(q=>!q.ally);
 u.x=q.x;u.y=q.y+1;u.cd=0;u.rage=0;u.skill=9;u.hp=u.max-.45;q.shield=17;q.hp=10;
 b.units.forEach(v=>{if(v!==u)v.cd=9;if(!v.ally&&v!==q){v.x=u.x;v.y=u.y-5}});b.step();
 assert.equal(u.stats.damage,27,'actual dealt includes shield but excludes overkill');
 assert.equal(q.stats.shieldLost,17);assert.equal(q.stats.hpLost,10);
 assert.ok(Math.abs(u.stats.healing-.45)<1e-7,'only actual restored health');
 assert.equal(P.summarizeFight(b),null,'ongoing battle is not recorded');
 b.units.filter(z=>!z.ally).forEach(z=>z.hp=0);b.step();
 const report=P.summarizeFight(b);
 assert.equal(report.result,'win');assert.equal(report.rows[0].damage,27);assert.equal(report.rows.find(z=>!z.ally).shieldLost,17);
 assert.equal(JSON.parse(JSON.stringify(report)).rows.length,b.units.length);
 const defeat=P.battle(r);defeat.units.filter(z=>z.ally).forEach(z=>z.hp=0);defeat.step();
 assert.equal(P.summarizeFight(defeat).result,'loss');
}
assert.equal(new Set(P.cells.map(c=>c.x+','+c.y)).size,32);
for(const c of P.cells){
 const depth=c.id<30?Math.floor(c.id/5):c.id<35?-1:c.id<40?6:c.id-41;
 assert.equal(c.depth,depth);assert.equal(c.row,c.id<40?c.id%5:5);
 assert.equal(c.ally,c.y>2.5);assert.equal(c.ally,depth>=3);
 assert.deepEqual(P.pos(c.id),{x:c.row*.87,y:depth+.25-(c.row&1)*.5});
 assert.ok(c.row>0&&(!(c.row&1)||(c.col>0&&c.col<7)));
 assert.ok(P.insideArena(c.x,c.y));
}
{
 const r=P.run('warden');
 P.join(r,'warden',()=>0);P.join(r,r.offer[0],()=>0);P.join(r,r.offer[0],()=>0);
 assert.equal(P.place(r,'warden',40),false);
 assert.equal(P.place(r,'warden',47),false);
 assert.equal(P.place(r,'warden',39),false);
 for(const c of P.cells.filter(c=>c.neutral))assert.equal(P.place(r,'warden',c.id),false);
 assert.equal(P.place(r,'warden',29),true);
 const b=P.battle(r);
 assert.deepEqual({x:b.units[0].x,y:b.units[0].y},P.pos(29));
 b.step();
 assert.ok(b.units[0].y>4.35,'playable expanded area must not snap to the old board rails');
}

assert.deepEqual([1,2,3,4,5].map(row=>P.cells.filter(c=>c.row===row).length),[6,7,6,7,6]);
assert.deepEqual(P.cells.filter(c=>c.neutral).map(c=>c.id),[12,14]);
const removed=[0,5,10,15,20,25,30,35,31,33,40,36,37,38,39,47];
for(const id of removed){const {x,y}=P.pos(id);assert.equal(P.insideArena(x,y),false);}
{
 const r=P.run('hunter');for(const id of ['hunter','warden','ember','druid','frostmage']){r.phase='recruit';r.offer=[id];P.join(r,id,()=>0)}
 r.party.forEach((p,j)=>p.cell=[47,25,38,39,29][j]);r.stage=22;r.wins=22;
 P.migrate(r);
 assert.equal(new Set(r.party.map(p=>p.cell)).size,5);
 assert.ok(r.party.every(p=>P.isAllyCell(p.cell)));
 assert.equal(r.party[4].cell,29);
 assert.deepEqual(r.party[4].skills,[1,1,1]);
}
// Exercise the actual event interactions; favor a non-random, non-debuff route for combat regression.
function resolveSafeEvent(r,rng){
 const ev=P.ensureEvent(r);
 if(ev.type==='shop')return P.leaveShop(r,rng);
 const opts=P.eventCatalog.events[ev.id].options;
 const safe=opts.find(o=>o.effects.every(e=>e.type==='noop'))||opts.find(o=>o.effects.every(e=>e.type==='partyHpPercent'&&e.percent>0))||opts.find(o=>o.effects.every(e=>e.type==='deltaGold'&&e.amount>0));
 assert(safe,ev.id);assert(P.chooseEventOption(r,safe.id));return P.completeEvent(r,rng);
}
let seed=1,success=0,fights=0,casts=0;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let j=0;j<70;j++){
 const r=P.run(P.ids[j%P.ids.length]);r.enemySeed=j;r.bossChoices=[P.enemies.chooseBoss(0,j).id,null,null];assert(P.join(r,r.lead,rand));
 while(r.phase!=='end'){
  if(r.phase==='recruit'){
   assert.equal(new Set(r.offer).size,3);assert(r.offer.every(id=>!r.party.some(p=>p.id===id)));
   assert(P.join(r,r.offer[0],rand));
   const p=r.party.at(-1);assert.equal(p.hp,P.maxHP(r,p));
   assert.deepEqual(p.skills,Array(3).fill(r.party.length===5?1:0));
  }else if(r.phase==='event'){assert(resolveSafeEvent(r,rand));
  }else if(r.phase==='reward'){
   assert.equal(new Set(r.offer.map(x=>x.id+x.i)).size,r.offer.length);
   assert(r.offer.length>=1&&r.offer.length<=3);
   if(P.stages[r.stage].boss)assert(r.offer.every(x=>x.rarity==='rare'));
   else assert.equal(r.offer.length,3);
   assert(r.offer.every(x=>x.id==='team'?P.blessingDelta(x.i,x.rarity)>0:x.lv<=P.skillCap&&r.party.some(p=>p.id===x.id)));
   assert(P.choose(r,0,rand));assert(!P.choose(r,0,rand));
  }else{
   assert.equal(r.party.length,r.stage<10?3:r.stage<28?4:5);
   const [p,q]=r.party,c=p.cell;
   assert(!P.place(r,p.id,14));assert(P.place(r,p.id,q.cell));assert.equal(q.cell,c);assert(P.place(r,p.id,c));
   const b=P.battle(r);assert.equal(new Set(b.units.map(u=>u.cell)).size,b.units.length);
   for(const u of b.units){assert.equal(u.ally,P.isAllyCell(u.cell));assert.ok(!P.cells.find(c=>c.id===u.cell).neutral);}
   while(!b.result){b.step();assert(b.units.every(u=>P.insideArena(u.x,u.y)));casts+=b.events.filter(e=>e.kind==='ult').length}
   fights++;assert(b.time<90.1);
   if(!P.win(r,b,rand))break;
   assert(!P.win(r,b,rand));r.party.forEach((p,i)=>assert.equal(p.hp,Math.min(P.maxHP(r,p),Math.ceil(r.phase==='end'?b.units[i].hp:b.units[i].hp*P.maxHP(r,p)/b.units[i].max+(.2+P.relicValue(r,'winHealPct'))*P.maxHP(r,p)))));
  }
 }
 if(r.phase==='end'){assert.equal(r.wins,60);assert.equal(r.stage,59);success++}
}
// Random first-choice runs cover offer and battle invariants, not a strategy.
assert(fights>=70&&casts>0);
// A reproducible composed team must still clear the full route. The harder
// Gatekeeper is an intentional balance change: use actual shop purchases and
// legal deployment retries instead of the old no-shop, fixed-formation route.
for(const firstBoss of ['ch1-boss-1','ch1-boss-2','ch1-boss-3']){
 let guidedSeed=242;
 const rng=()=>{guidedSeed=guidedSeed*16807%2147483647;return guidedSeed/2147483647;};
 const r=P.startSquad('paladin',['paladin','ember','cleric']);r.enemySeed=0;r.bossChoices=[firstBoss,null,null];
 const order=['cleric','paladin','frostmage','ember','captain','witchdoctor','swordsman','tinkerer','axeman','druid','bard','hunter','gunslinger','stormcaller','blossom'];
 const priority=id=>order.includes(id)?order.indexOf(id):99;
 const score=q=>q.id==='team'?(q.i===1?50:q.i===0?43:[3,4].includes(q.i)?30:15):
  (q.i===2?80:q.i===1?50:30)+(['ember','frostmage','cleric','witchdoctor','swordsman','axeman'].includes(q.id)?13:0)+(q.lv===5?30:0);
 const relicPriority={brass_pocketwatch:130,iron_anvil:120,cracked_chalice:115,old_wick:100,hearth_key:90,ash_amulet:85,paper_swallow:70,glimmer_hourglass:65};
 const cells=P.cells.filter(c=>c.ally&&!c.neutral).map(c=>c.id);
 const bossResults=[];
 while(r.phase!=='end'){
  if(r.phase==='recruit')assert(P.join(r,[...r.offer].sort((a,b)=>priority(a)-priority(b))[0],rng));
  else if(r.phase==='event'){
   const ev=P.ensureEvent(r);
   if(ev.type==='shop'){
    const offers=ev.shopItems.filter(x=>!x.empty).map(item=>[item,item.type==='relic'?(relicPriority[item.relicId]||10):score(item.offer)]).sort((a,b)=>b[1]-a[1]);
    for(const [item] of offers)if(P.shopPrice(r,item)<=r.gold)assert(P.buyShopItem(r,item.id));
    assert(P.leaveShop(r,rng));
   }else assert(resolveSafeEvent(r,rng));
  }else if(r.phase==='reward')assert(P.choose(r,r.offer.map((q,i)=>[score(q),i]).sort((a,b)=>b[0]-a[0])[0][1],rng));
  else{
   let b,attempts=0,formation;
   const boss=P.stages[r.stage].boss,maxAttempts=boss?3:1,selected=r.bossChoices[P.stages[r.stage].ch];
   // The assassin attacks the ally with the lowest absolute current HP.
   // Deploy that bait centrally and surround its expected rear landing with
   // the tank and supports, so the whole party can focus the ambusher.
   if(boss&&selected==='ch1-boss-3'){
    const legal=P.cells.filter(c=>P.isAllyCell(c.id)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const target=r.party.filter(p=>p.hp>0).slice().sort((a,b)=>a.hp-b.hp)[0];
    const bait=legal.slice().sort((a,b)=>dist(a,{x:2.61,y:3.75})-dist(b,{x:2.61,y:3.75}))[0];
    const assassin=P.battle(r,{preview:true}).units.find(u=>u.id==='demon-assassin');
    const d=dist(assassin,bait),landing={x:bait.x+.8*(bait.x-assassin.x)/(d||1),y:bait.y+.8*(bait.y-assassin.y)/(d||1)};
    const others=r.party.filter(p=>p!==target).sort((a,b)=>Number(b.id==='paladin')-Number(a.id==='paladin'));
    const surround=legal.filter(c=>c.id!==bait.id).sort((a,b)=>dist(a,landing)-dist(b,landing)||a.id-b.id);
    assert(P.place(r,target.id,bait.id));others.forEach((q,i)=>assert(P.place(r,q.id,surround[i].id)));
   }
   for(let attempt=0;attempt<maxAttempts;attempt++){
    if(attempt){
     const shuffled=cells.slice();for(let n=shuffled.length-1;n>0;n--){const j=Math.floor(rng()*(n+1));[shuffled[n],shuffled[j]]=[shuffled[j],shuffled[n]];}
     for(let i=0;i<r.party.length;i++)assert(P.place(r,r.party[i].id,shuffled[i]));
    }
    b=P.battle(r);attempts++;
    const enemies=b.units.filter(u=>!u.ally).map(u=>u.id);if(!formation)formation=enemies;else assert.deepEqual(enemies,formation);
    if(boss)assert.equal(b.bossSlotId,selected);
    while(!b.result)b.step();
    if(b.result==='win')break;
    const still=JSON.stringify(r);assert(!P.win(r,b,rng));assert.equal(JSON.stringify(r),still);
   }
   assert(P.win(r,b,rng),'composed campaign should win after stage '+r.wins);
   if(boss)bossResults.push({stage:b.stage+1,attempts,time:+b.time.toFixed(2)});
  }
 }
 assert.equal(r.wins,60);console.log('Guided campaign clears all three bosses using ordinary shops and legal formations',firstBoss,bossResults);
}

for(const id of P.ids){
 const r=P.run(id);P.join(r,id,rand);P.join(r,r.offer[0],rand);P.join(r,r.offer[0],rand);
 r.party[0].skills=[P.skillCap,P.skillCap,P.skillCap];
 assert(!P.pool(r).some(x=>x.id===id));
 for(const kind of ['basic','skill','ult']){
  const b=P.battle(r,{skipCaptainOpening:true}),u=b.units[0],enemy=b.units.find(x=>!x.ally);
  // Lv.5 Shadowstep and Rapid Cooling consume their opening casts before ordinary action checks.
  if(id==='warden'||id==='frostmage')for(let j=0;j<24;j++)b.step();
  u.hp*=.5;u.x=enemy.x;u.y=enemy.y+.5;u.cd=0;u.skill=kind==='skill'?0:5;u.rage=kind==='ult'?100:0;
  b.step();assert(b.events.some(e=>e.kind===kind&&e.u===0),id+' '+kind);
  if(kind==='basic'){const count=b.events.filter(e=>e.kind==='hit'&&e.u===0).length;assert(id==='alchemist'?count===0&&b.events.some(e=>e.kind==='alchemyMix'&&e.u===0):id==='blossom'?count>=1&&count<=3:count===1,id+' basic hit count');}
 }
}
console.log({success,fights,casts});
for(const [old,stage,phase] of [[6,10,'recruit'],[10,19,'deploy'],[11,20,'deploy'],[16,28,'recruit'],[19,39,'reward'],[20,40,'deploy'],[28,59,'end']]){
 const save={stage:old,phase,party:Array(old===16?4:3).fill({}),offer:['bard']};
 assert.equal(P.migrate(save),save);
 assert.equal(P.migrate(save).stage,stage);assert.equal(save.wins,stage+Number(['reward','end'].includes(phase)));
 assert.equal(P.isLate(save),old===16);
}
for(const [id,kind,fx] of [['nightwatch','skill','taunt'],['nightwatch','ult','stun'],['bard','skill','bardMarch'],['bard','ult','bardChord']]){
 const r=P.run(id);P.join(r,id);P.join(r,r.offer[0]);P.join(r,r.offer[0]);r.party[0].skills=[3,3,3];
 const b=P.battle(r),u=b.units[0],q=b.units[3];u.hp/=2;
 u.x=q.x;u.y=q.y+.5;u.cd=0;u.skill=kind==='skill'?0:5;u.rage=kind==='ult'?100:0;
 const seen=[];for(let i=0;i<(fx==='bardMarch'?12:1);i++){b.step();seen.push(...b.events);}
 assert(seen.some(e=>e.u===0&&e.kind===fx),id+' '+fx);
 if(fx==='taunt'){
  assert.equal(q.forced,u.key);q.cd=0;b.step();assert(b.events.some(e=>e.u===q.key&&e.v===u.key&&e.kind==='hit'));
  u.hp=0;b.step();assert.equal(q.taunt,0);
 }
}
assert.equal(P.ids.length,18);
{
 const offer=P.drawLeads(rand);
 assert.equal(offer.length,6);assert.equal(new Set(offer).size,6);
 const squad=offer.slice(0,3),rejected=offer.slice(3);
 const r=P.startSquad(squad[1],squad,offer);
 assert.equal(r.phase,'deploy');assert.equal(r.lead,squad[1]);
 assert.deepEqual(r.party.map(p=>p.id),[squad[1],squad[0],squad[2]]);
 assert.deepEqual(r.excluded,rejected);
 assert.equal(P.recruitPool(r).length,12);
 assert.ok(rejected.every(id=>!P.recruitPool(r).includes(id)));
 for(const milestone of [10,P.chapterSize+8]){
  r.wins=milestone;r.stage=milestone-1;r.phase='reward';r.offer=[{id:'team',i:0,lv:1}];
  assert(P.choose(r,0,rand));assert.equal(r.phase,'recruit');assert.equal(r.offer.length,3);
  assert.ok(r.offer.every(id=>!rejected.includes(id)),'rejected tavern heroes must never return in recruit offers');
  assert(P.join(r,r.offer[0],rand));
 }
}
for(const [id,fx] of Object.entries({alchemist:'alchemyBomb',blossom:'sleep',witchdoctor:'witchBurst',tinkerer:'mech-spawn',stormcaller:'wind-vortex'})){
 const r=P.run(id);P.join(r,id);P.join(r,r.offer[0]);P.join(r,r.offer[0]);r.party[0].skills=[3,3,3];
 const b=P.battle(r),u=b.units[0],q=b.units[3];u.hp/=2;u.x=q.x;u.y=q.y+.5;u.cd=0;u.rage=100;
 assert(u.reach>2);
 const seen=[];for(let t=0;t<15;t++){b.step();seen.push(...b.events);}
 assert(seen.some(e=>e.u===0&&e.kind===fx),id);
}
// Units have no body collision, never push other units, and are never stuck behind same-row teammates.
{
 const r=P.startSquad('paladin',['paladin','swordsman','ember']);
 const b=P.battle(r);
 const [front,back,ranged]=b.units.filter(u=>u.ally);
 const foes=b.units.filter(u=>!u.ally);
 const foe=foes[0];
 for(const extra of foes.slice(1))extra.hp=0;
 const laneX=2.61;
 Object.assign(foe,{x:laneX,y:1.0,hp:1e5,max:1e5,cd:99,skill:99,rage:0});
 Object.assign(front,{x:laneX,y:2.0,hp:1e5,max:1e5,cd:99,skill:99,rage:0});
 Object.assign(back,{x:laneX,y:4.25,hp:1e5,max:1e5,cd:0,skill:99,rage:0});
 Object.assign(ranged,{x:laneX,y:3.0,hp:1e5,max:1e5,cd:99,skill:99,rage:0});
 const frontStart=[front.x,front.y],rangedStart=[ranged.x,ranged.y],foeStart=[foe.x,foe.y];
 let backHit=false;
 for(let i=0;i<80;i++){
  b.step();
  if(b.events.some(e=>e.u===back.key&&e.v===foe.key&&e.kind==='hit'))backHit=true;
  assert.deepEqual([front.x,front.y],frontStart,'front ally must never be pushed by passing teammate');
  assert.deepEqual([ranged.x,ranged.y],rangedStart,'ranged ally must never be pushed by passing teammate');
  assert.deepEqual([foe.x,foe.y],foeStart,'enemy must never be pushed by unit proximity');
 }
 assert.ok(backHit,'same-row melee ally behind another ally must walk through and reach target');
 assert.ok(Math.hypot(back.x-foe.x,back.y-foe.y)<=back.reach+1e-6);
 // Overlapping at exact same coordinates must not shove either unit or produce NaN.
 Object.assign(back,{x:front.x,y:front.y,cd:99});
 b.step();
 assert.deepEqual([front.x,front.y],frontStart);
 assert.deepEqual([back.x,back.y],frontStart);
}
// Every playable cell pair reaches melee attack range cleanly without getting trapped on arena edges.
{
 const r=P.startSquad('swordsman',['swordsman','ember','hunter']);
 for(const a of P.cells)for(const z of P.cells){
  const b=P.battle(r),u=b.units[0],foes=b.units.filter(q=>!q.ally),v=foes[0];
  for(const q of b.units)if(q!==u&&q!==v)q.hp=0;
  Object.assign(u,{x:a.x,y:a.y,cd:99,skill:99,rage:0,hp:1e5,max:1e5});
  Object.assign(v,{x:z.x,y:z.y,cd:99,skill:99,rage:0,hp:1e5,max:1e5});
  for(let i=0;i<160&&Math.hypot(u.x-v.x,u.y-v.y)>u.reach;i++)b.step();
  assert.ok(Math.hypot(u.x-v.x,u.y-v.y)<=u.reach+1e-6,`stuck from cell ${a.id} to ${z.id}`);
  assert.ok(P.insideArena(u.x,u.y));
 }
}

{
 const fresh=P.startSquad('paladin',['paladin','ember','frostmage']);
 const paladin=fresh.party[0];
 const upgrade=(to)=>{
  fresh.phase='reward';fresh.offer=P.pool(fresh);
  const i=fresh.offer.findIndex(q=>q.id==='paladin'&&q.i===1&&q.lv===to);
  assert.ok(i>=0,'upgrade Lv.'+to+' missing');
  assert.equal(P.choose(fresh,i),true);
  assert.equal(paladin.skills[1],to);
 };
 for(let to=1;to<=5;to++)upgrade(to);
 assert.equal(P.pool(fresh).some(q=>q.id==='paladin'&&q.i===1),false);
 fresh.phase='reward';fresh.offer=[{id:'paladin',i:1,lv:6}];
 assert.equal(P.choose(fresh,0),false);
 assert.equal(paladin.skills[1],5);
 assert(P.pool(fresh).some(q=>q.id==='team'));
 const old=JSON.parse(JSON.stringify(fresh));
 delete old.skillProgressionVersion;
 old.party[0].skills=[1,4,3];
 old.offer=[{id:'paladin',i:2,lv:4}];
 const before=[old.stage,old.party[0].hp,old.party[0].cell];
 P.migrate(old);P.migrate(old);
 assert.deepEqual(old.party[0].skills,[1,5,3]);
 assert.deepEqual([old.stage,old.party[0].hp,old.party[0].cell],before);
 assert.equal(old.offer[0].lv,4);
 assert.equal(P.choose(old,0),true);
 P.migrate(old);
 assert.deepEqual(old.party[0].skills,[1,5,4]);
 const frost=fresh.party.find(p=>p.id==='frostmage');
 for(const level of [4,5]){
  frost.skills[1]=level;
  const fight=P.battle(fresh),unit=fight.units.find(u=>u.id==='frostmage');
  assert.equal(unit.skill,3.5,'formations preserve the base pre-combat timer');
  fight.step();assert.equal(fight.events.some(e=>e.kind==='ice-cooling'&&e.u===unit.key),level===5,'only Lv.5 Rapid Cooling opens with an actual cast');
 }
 console.log('Hero upgrades 1→5, old capstone migration, pending reward, and Lv.5 opening proc verified.');
}
