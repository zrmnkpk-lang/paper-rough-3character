'use strict';
const P=require('./engine'),E=P.enemies,assert=require('node:assert/strict');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.00015,actual+' ≠ '+expected);
const mean=(pool,key)=>pool.reduce((sum,x)=>sum+x[key],0)/pool.length;
assert.equal(Object.keys(E.cards).length,53);
assert.equal(new Set(Object.values(E.cards).map(c=>E.sprite(c))).size,53);
assert.equal(P.stages.length,60);
assert.deepEqual(E.bosses,['bastion','boss','regent']);
assert.deepEqual(E.bosses.map(id=>[E.cards[id].ch,E.cards[id].far,E.cards[id].hp,E.cards[id].power]),[[0,false,2100,70],[1,true,2625,87.5],[2,true,1776,54]]);
assert.equal(E.cards.knight.ch,1);assert.equal(E.cards.knight.tier,'weak');
assert.deepEqual(E.pools[0].weak[0].map(q=>q.id),['lantern-guard','hound','briarling','rootstalker']);
assert.equal(E.pools[1].weak[0][0].id,'knight');

for(let ch=0;ch<3;ch++){
 for(let role=0;role<=1;role++){
  for(const tier of ['weak','strong'])assert.equal(E.pools[ch][tier][role].length,4);
  for(const key of ['hp','power']){
   const base=mean(E.pools[ch].weak[role],key);
   near(mean(E.pools[ch].strong[role],key),base*1.1);
   if(ch)near(base,mean(E.pools[ch-1].weak[role],key)*1.20);
  }
 }
}
for(let i=0;i<P.stages.length;i++){
 const st=P.stages[i];
 assert.equal(st.n,i%E.chapterSize+1);assert.equal(st.boss,st.n===E.chapterSize);
 near(E.multiplier(st.n),1+(Math.min(st.n,E.chapterSize-1)-1)*.013);
 const p=st.n<=5?0:st.n>=19?1:.5+(st.n-6)/26;
 near(E.probability(st.n),p);
 if(st.eventType!=='battle')continue;
 let strong=0,total=0,seen=new Set(),hasDuplicate=false;
 for(let seed=0;seed<700;seed++)for(let size=1;size<=5;size++){
  const picks=E.draw(st,size,E.seeded(seed,i));
  assert.equal(picks.length,size);
  assert.equal(picks.filter(x=>x.tier==='boss').length,+st.boss);
  assert.ok(picks.every(x=>x.ch===st.ch));
  const r=picks.filter(x=>x.far).length;
  const [lo,hi]=E.rangedBounds(picks.length,picks.find(q=>q.tier==='boss'));assert.ok(r>=lo&&r<=hi);
  for(const x of picks.filter(x=>x.tier!=='boss')){
   const pool=E.pools[st.ch][x.tier][+x.far];
   assert.ok(pool.includes(x));seen.add(x.id);total++;strong+=Number(x.tier==='strong');
   if(!p)assert.equal(x.tier,'weak');if(p===1)assert.equal(x.tier,'strong');
  }
  hasDuplicate ||= new Set(picks.map(x=>x.id)).size!==picks.length;
 }
 assert.ok(Math.abs(strong/total-p)<.024,st.n+' sampled strong rate');
 assert.ok(hasDuplicate,'draw with replacement');
 assert.equal(seen.size,(p===0||p===1)?8:16);
}
function run(){const r=P.run('paladin');r.enemySeed=1330;for(let i=0;i<3;i++)assert(P.join(r,i?r.offer[0]:r.lead,()=>0));return r}
for(let stage=0;stage<P.stages.length;stage++){
 if(P.stages[stage].eventType!=='battle')continue;
 const r=run();r.stage=stage;
 const before=P.battle(r,{preview:true}).units.filter(q=>!q.ally);
 const after=P.battle(JSON.parse(JSON.stringify(r))).units.filter(q=>!q.ally);
 assert.deepEqual(before.map(q=>[q.id,q.cell]),after.map(q=>[q.id,q.cell]));
 for(const u of after){const q=E.cards[u.id],factor=q.fixedChapterStats?1:E.multiplier(P.stages[stage].n);near(u.max,q.hp*factor);near(u.power,q.power*factor);assert.equal(u.rage,0)}
}
for(const [id,q] of Object.entries(E.cards)){
 const r=run();
 if(q.tier==='boss')r.bossChoices[q.ch]=E.bossPools[q.ch].find(slot=>slot.cardId===id).id;
 // Find a real stage/seed where the exact card appears, then drive each ability through step().
 outer:for(let i=E.chapterSize*q.ch;i<E.chapterSize*(q.ch+1);i++){
  if(P.stages[i].eventType!=='battle')continue;
  r.stage=i;
  for(let seed=1;seed<=200;seed++){r.enemySeed=seed;if(E.draw(P.stages[i],3,E.seeded(seed,i),r.bossChoices[q.ch]).some(x=>x.id===id))break outer}
 }
 let basicDamage=0;
 for(const kind of ['basic','skill','ult']){
  const b=P.battle(r),caster=b.units.find(x=>!x.ally&&x.id===id);assert.ok(caster,id);
  if(id==='demon-assassin'){
   b.units.forEach(u=>{u.cd=100;u.skill=100;u.hp=u.max;});
   for(let i=0;i<7;i++)b.step();caster.demonStacks=0; // opening ambush belongs to its own regression, not the forced cast below
  }
  const victim=b.units[0];
  b.units.forEach((x,i)=>{x.cd=10;x.skill=10;x.rage=0;x.hp=x.max*.6;x.x=1.74+i*.42;x.y=x.ally?4.2:1.8});
  caster.x=victim.x;caster.y=victim.y-.8;caster.cd=0;
  if(kind==='ult')caster.rage=100;
  if(kind==='skill'){caster.skill=0;caster.hits=q.skill.every-1}
  const hpBefore=caster.hp,shieldBefore=caster.shield;
  b.step();
  const event=kind==='skill'&&q.skill.every?'basic':kind;
  assert.ok(b.events.some(e=>e.u===caster.key&&e.kind===event),id+' '+event);
  if(kind==='ult')assert.equal(caster.rage,0);
  if(event==='basic')assert.ok(Math.abs(caster.rage-((id==='demon-assassin'?0:3)+4.5*.05))<1e-8);
  if(kind==='basic'){if(id==='demon-assassin'){for(let i=0;i<6;i++)b.step();assert.equal(caster.demonStacks,1)}if(id==='swamp-witch'){for(let i=0;i<15;i++)b.step();assert.ok(caster.stats.damage>0&&caster.stats.damage<=caster.power)}basicDamage=caster.stats.damage;}
  if(kind==='skill'&&q.skill.every){
   if(q.skill.kind==='hit')near(caster.stats.damage,basicDamage*(1+q.skill.every));
   if(q.skill.kind==='shield')near(caster.shield-shieldBefore,caster.power*q.skill.every*1.5);
   if(q.skill.kind==='selfheal')near(caster.hp-hpBefore,caster.power*q.skill.every*.9);
   if(q.skill.kind==='mark'){
    assert.equal(victim.timed.marked.length,1);
    near(victim.timed.marked[0].strength,2/3);
    near(victim.timed.marked[0].until-b.time,3);
    near(caster.stats.damage,basicDamage);
   }
  }
  if(kind==='skill'||kind==='ult'){
   const move=q[kind];
   if(move.kind==='mark'&&!move.every){
    const tagged=b.events.find(e=>e.u===caster.key&&e.kind==='mark');assert(tagged);
    const q=b.units[tagged.v];near(q.timed.marked[0].strength,move.amount);
    near(q.timed.marked[0].until-b.time,move.seconds);
   }
   if(move.kind==='anthem'){
    const buffs=b.events.filter(e=>e.u===caster.key&&e.kind==='anthem');
    assert.equal(buffs.length,b.units.filter(e=>e.hp&&!e.ally&&!e.summon).length);
    for(const event of buffs){near(event.strength,16/15);near(event.until-b.time,10);}
   }
   // The captain is an authored encounter: the shield slam and first charge
   // begin on the animation release frame, not at the generic enemy cast.
   if(id==='bastion'||id==='swamp-witch'||id==='demon-assassin'||id==='boss'){
    const log=[];for(let i=0;i<15;i++){b.step();log.push(...b.events)}
    assert.ok(log.some(e=>e.u===caster.key&&e.kind===(id==='bastion'?(kind==='skill'?'bastionSlam':'bastionChargeStart'):id==='swamp-witch'?(kind==='skill'?'witchSnake':'witchPotion'):id==='demon-assassin'?(kind==='skill'?'demonSilence':'demonDart'):(kind==='skill'?'bishopCorrosion':'bishopMoonStart'))));
    continue;
   }
   const fx=({hit:'hit',weak:'hit',mark:'mark',stun:'stun',area:'hit',heal:'heal',selfheal:'heal',shield:'shield',anthem:'anthem',all:'hit',allstun:'stun'})[move.kind];
   assert.ok(b.events.some(e=>e.u===caster.key&&e.kind===fx),id+' '+kind+' '+fx);
  }
 }
}
for(const end of [19,39,59]){
 const r=run();r.stage=end;r.wins=end;
 const b=P.battle(r);b.units.filter(q=>!q.ally).forEach(q=>q.hp=0);b.step();
 assert(P.win(r,b,()=>0));assert.equal(r.wins,end+1);
 if(end===59){assert.equal(r.phase,'end');assert.deepEqual(r.offer,[]);assert(!P.choose(r,0))}
 else{assert.equal(r.phase,'reward');assert.ok(P.choose(r,0,()=>0));assert.equal(r.stage,end+1)}
}
for(const [oldStage,oldPhase,stage,phase] of [[0,'deploy',0,'deploy'],[12,'reward',19,'reward'],[13,'deploy',20,'deploy'],[18,'reward',27,'reward'],[25,'reward',39,'reward'],[26,'deploy',40,'deploy'],[38,'reward',59,'end'],[38,'end',59,'end']]){
 const r={...run(),campaign:2,stage:oldStage,phase:oldPhase,reports:[{stage:oldStage}]};P.migrate(r);
 assert.equal(r.campaign,4);assert.equal(r.stage,stage);assert.equal(r.phase,phase);assert.equal(r.reports[0].stage,stage);assert.equal(P.migrate(r).stage,stage);
}
console.log('53 enemies and abilities; 60 pages; exact within-category means, quota, probability, reset, stable preview and finale verified');
