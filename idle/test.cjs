// node test.cjs: reproducible simulation, no DOM or dependencies.
const P=require('./engine.js'),assert=require('node:assert/strict');
assert.deepEqual(P.stages.map((s,i)=>s.boss?i+1:null).filter(Boolean),[13,26,39]);
assert.equal(P.cells.length,48);
assert.equal(P.cells.filter(c=>c.ally).length,24);
{
 const r=P.run('paladin');P.join(r,'paladin');P.join(r,r.offer[0]);P.join(r,r.offer[0]);
 const b=P.battle(r);
 assert.equal(P.attackIntervalScale,1.3);
 assert.equal(b.units[0].delay,P.heroes.paladin.delay*1.3);
 assert.equal(b.units.find(u=>!u.ally).delay,(b.units.find(u=>!u.ally).id==='hound'?.95:1.25)*1.3);
 assert.deepEqual(P.castTime,{basic:.8,skill:1.2,ult:1.8});
 const caster=b.units[0],target=b.units.find(u=>!u.ally);
 target.x=caster.x;target.y=caster.y-1;caster.rage=100;caster.cd=0;b.step();
 assert.equal(caster.cd,1.8);
}
{
 const r=P.run('cleric');P.join(r,'cleric');P.join(r,r.offer[0]);P.join(r,r.offer[0]);const b=P.battle(r);
 const u=b.units[0],q=b.units.find(q=>!q.ally);
 u.x=q.x;u.y=q.y+1;u.cd=0;u.rage=0;u.skill=9;u.hp=u.max-.45;q.shield=17;q.hp=10;
 b.units.forEach(v=>{if(v!==u)v.cd=9});b.step();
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
assert.equal(new Set(P.cells.map(c=>c.x+','+c.y)).size,48);
for(const c of P.cells){
 const depth=c.id<30?Math.floor(c.id/5):c.id<35?-1:c.id<40?6:c.id-41;
 assert.equal(c.depth,depth);assert.equal(c.row,c.id<40?c.id%5:5);
 assert.equal(c.ally,c.y>2.5);assert.equal(c.ally,depth>=3);
 assert.deepEqual(P.pos(c.id),{x:c.row*.87,y:depth+.25-(c.row&1)*.5});
 if(c.col>0&&c.col<7&&c.row>0&&c.row<5)
   assert.equal(P.cells.filter(q=>q!==c&&Math.hypot(q.x-c.x,q.y-c.y)<1.01).length,6);
}
{
 const r=P.run('warden');
 P.join(r,'warden',()=>0);P.join(r,r.offer[0],()=>0);P.join(r,r.offer[0],()=>0);
 assert.equal(P.place(r,'warden',40),false);
 assert.equal(P.place(r,'warden',47),true);
 const b=P.battle(r);
 assert.deepEqual({x:b.units[0].x,y:b.units[0].y},P.pos(47));
 b.step();
 assert.ok(b.units[0].y>4.35,'playable expanded area must not snap to the old board rails');
}

let seed=1,success=0,fights=0,casts=0;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let j=0;j<70;j++){
 const r=P.run(P.ids[j%P.ids.length]);assert(P.join(r,r.lead,rand));
 while(r.phase!=='end'){
  if(r.phase==='recruit'){
   assert.equal(new Set(r.offer).size,3);assert(r.offer.every(id=>!r.party.some(p=>p.id===id)));
   assert(P.join(r,r.offer[0],rand));
   const p=r.party.at(-1);assert.equal(p.hp,P.maxHP(r,p));
   assert.deepEqual(p.skills,Array(3).fill(r.wins===19?2:0));
  }else if(r.phase==='reward'){
   assert.equal(new Set(r.offer.map(x=>x.id+x.i)).size,3);
   assert(r.offer.every(x=>x.id==='team'?x.lv<=5:x.lv<=3&&r.party.some(p=>p.id===x.id)));
   assert(P.choose(r,0,rand));assert(!P.choose(r,0,rand));
  }else{
   assert.equal(r.party.length,r.stage<8?3:r.stage<19?4:5);
   const [p,q]=r.party,c=p.cell;
   assert(!P.place(r,p.id,14));assert(P.place(r,p.id,q.cell));assert.equal(q.cell,c);assert(P.place(r,p.id,c));
   const b=P.battle(r);assert.equal(new Set(b.units.map(u=>u.cell)).size,b.units.length);
   for(const u of b.units)assert.equal(u.ally,P.isAllyCell(u.cell));
   while(!b.result){b.step();casts+=b.events.filter(e=>e.kind==='ult').length}
   fights++;assert(b.time<90.1);
   if(!P.win(r,b,rand))break;
   assert(!P.win(r,b,rand));r.party.forEach((p,i)=>assert.equal(p.hp,Math.min(P.maxHP(r,p),Math.ceil(b.units[i].hp+.2*P.maxHP(r,p)))));
  }
 }
 if(r.phase==='end'){assert.equal(r.wins,39);assert.equal(r.stage,38);success++}
}
assert(success>0&&casts>0);
for(const id of P.ids){
 const r=P.run(id);P.join(r,id,rand);P.join(r,r.offer[0],rand);P.join(r,r.offer[0],rand);
 r.boost=[5,5,5];r.party[0].skills=[3,3,3];
 assert(!P.pool(r).some(x=>x.id==='team'||x.id===id));
 for(const kind of ['basic','skill','ult']){
  const b=P.battle(r),u=b.units[0],enemy=b.units.find(x=>!x.ally);
  u.x=enemy.x;u.y=enemy.y+.5;u.cd=0;u.skill=kind==='skill'?0:5;u.rage=kind==='ult'?100:0;
  b.step();assert(b.events.some(e=>e.kind===kind&&e.u===0),id+' '+kind);
  if(kind==='basic')assert.equal(b.events.filter(e=>e.kind==='hit'&&e.u===0).length,1);
 }
}
console.log({success,fights,casts});
for(const [old,stage,phase] of [[6,6,'recruit'],[10,12,'deploy'],[11,13,'deploy'],[16,18,'recruit'],[19,25,'reward'],[20,26,'deploy'],[28,38,'end']]){
 const save={stage:old,phase,party:Array(old===16?4:3).fill({}),offer:['bard']};
 assert.equal(P.migrate(save),save);
 assert.equal(P.migrate(save).stage,stage);assert.equal(save.wins,stage+Number(['reward','end'].includes(phase)));
 assert.equal(P.isLate(save),old===16);
}
for(const [id,kind,fx] of [['nightwatch','skill','taunt'],['nightwatch','ult','stun'],['captain','skill','stun'],['captain','ult','brace'],['bard','skill','anthem'],['bard','ult','heal']]){
 const r=P.run(id);P.join(r,id);P.join(r,r.offer[0]);P.join(r,r.offer[0]);r.party[0].skills=[3,3,3];
 const b=P.battle(r),u=b.units[0],q=b.units[3];u.hp/=2;
 u.x=q.x;u.y=q.y+.5;u.cd=0;u.skill=kind==='skill'?0:5;u.rage=kind==='ult'?100:0;
 b.step();assert(b.events.some(e=>e.u===0&&e.kind===fx));
 if(fx==='taunt'){
  assert.equal(q.forced,u.key);q.cd=0;b.step();assert(b.events.some(e=>e.u===q.key&&e.v===u.key&&e.kind==='hit'));
  u.hp=0;b.step();assert.equal(q.taunt,0);
 }
}
assert.equal(P.ids.length,18);
for(const [id,fx] of Object.entries({alchemist:'gift',blossom:'mark',witchdoctor:'heal',tinkerer:'shield',stormcaller:'hit'})){
 const r=P.run(id);P.join(r,id);P.join(r,r.offer[0]);P.join(r,r.offer[0]);r.party[0].skills=[3,3,3];
 const b=P.battle(r),u=b.units[0],q=b.units[3];u.hp/=2;u.x=q.x;u.y=q.y+.5;u.cd=0;u.rage=100;
 assert(u.reach>2);b.step();assert(b.events.some(e=>e.u===0&&e.kind===fx),id);
}
