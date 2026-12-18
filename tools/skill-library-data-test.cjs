'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const P=require('../idle/engine');
const A=require('../idle/character-art-catalog');
const L=require('../idle/skill-library-data');
const {openBridge}=require('./art-review-mcp.cjs');
const root=path.resolve(__dirname,'..');
const sets={roles:new Set(),visuals:new Set(),names:new Set()};
const phases=['prepare','release','resolve'];
const tags=['main','passive','skill','ult'];
let n=0;
assert.equal(L.characterIds.length,18+51);
assert.equal(new Set(L.characterIds).size,18+51);
for(const role of A.roster){
 const rows=L.forCharacter(role.id);
 assert.deepEqual(rows.map(r=>r.slot),role.kind==='hero'?['leader',...tags]:tags);
 assert.deepEqual(A.skills(role.id),rows);
 const assets=A.assets(role.id).filter(x=>x.group==='skill');
 assert.equal(assets.length,role.kind==='hero'?30:24);
 for(const r of rows){
  n++;
  assert.equal(typeof r.name,'string');
  assert.ok(r.name.length&&r.copy?.length&&r.mechanic?.length&&new Set(r.frames.map(f=>f.description)).size===3,role.id+'/'+r.slot);
  assert.equal(new Set(r.frames.map(f=>f.phase)).size,3);
  assert.ok(['live','concept'].includes(r.status));
  assert.deepEqual(r.frames.map(f=>f.phase),phases);
  assert.equal(r.frames.length,3);
  assert.equal(r.iconId,'skill.'+r.slot+'.icon');
  assert.equal(r.copyId,'skill.'+r.slot+'.copy');
  const overview=assets.find(a=>a.id===r.overviewId);
  assert.equal(overview.id,'skill.'+r.slot+'.overview');
  assert.equal(overview.kind,'skill-overview');assert.equal(overview.url,'');
  assert.deepEqual(overview.componentAssetIds,[r.iconId,r.copyId,...r.frames.map(f=>f.id)]);
  if(r.slot==='main')assert.equal(r.label,'普攻');
  const sigs=[];
  for(const k of [r.iconId,...r.frames.map(f=>f.id)]){
   const svg=L.paint(role.id,k);
   assert.match(svg,/<svg\b/);
   assert.match(svg,k.endsWith('.icon')?/viewBox=["']0 0 192 192/ : /viewBox=["']0 0 960 540/);
   assert.ok(/<(path|polygon|circle|ellipse|rect)\b/.test(svg));assert.ok(!/<(script|foreignObject)\b/i.test(svg));
   const sig=crypto.createHash('sha256').update(svg).digest('hex');
   sigs.push(sig);sets.visuals.add(sig);
  }
  assert.equal(new Set(sigs).size,4,'same stills '+role.id+'/'+r.slot);
  sets.names.add(r.name);
  const stale=/等效|预算/;
  if(role.kind==='enemy'){
   const q=P.enemies.cards[role.slug];
   if(r.slot==='skill'||r.slot==='ult')assert.ok(r.mechanic.includes(q[r.slot].detail)||r.copy.includes(q[r.slot].detail),role.id+'/'+r.slot+' toolkit value lost');
   assert.deepEqual(r.levels,[]);
   if(r.status==='live')assert.doesNotMatch(r.mechanic,stale,role.id+'/'+r.slot);
  }else if(r.slot==='leader'){
   const [name,effect]=P.heroes[role.slug].leader.split('｜');
   assert.equal(r.name,name);assert.equal(r.mechanic,effect+'。');
   assert.match(r.copy,/仅选为队长时生效/);assert.deepEqual(r.levels,[]);
   assert.equal(overview.path,'engine.js');
  }else if(r.slot!=='main'){
   assert.deepEqual(r.levels.map(v=>v.level),[0,1,2,3,4,5]);
   assert.equal(r.mechanic,r.levels[0].mechanic);
   for(const v of r.levels){
    assert.equal(v.mechanic,P.heroBudget.describe(role.slug,r.slot,v.level).mechanic);
    assert.match(v.mechanic,/\d/,role.id+'/'+r.slot);
    assert.doesNotMatch(v.mechanic,stale,role.id+'/'+r.slot);
   }
  }
 }
 for(const a of assets){
  assert.ok(a.sourceKey===role.id+'/'+a.id,a.id);
  for(const f of [a.path,...(a.relatedPaths||[])])assert.ok(fs.existsSync(path.join(root,'idle',f)),f);
 }
 sets.roles.add(role.id);
}
assert.equal(sets.roles.size,69);assert.equal(n,294);assert.equal(sets.visuals.size,n*4,'identical images reused');
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'paper-skill-review-'));
try{
 const at='2026-12-16T08:00:00.000Z',file=path.join(scratch,'skill-review.json');
 fs.writeFileSync(file,JSON.stringify({schemaVersion:1,descriptions:[],feedback:[
  {id:'bow-release',characterId:'hero:hunter',assetId:'skill.ult.fx.release',text:'试验：收窄释放画面',status:'open',createdAt:at,updatedAt:at},
  {id:'hunter-leader',characterId:'hero:hunter',assetId:'skill.leader.overview',text:'试验：队长能力独立于普攻',status:'open',createdAt:at,updatedAt:at},
  {id:'hunter-ultimate',characterId:'hero:hunter',assetId:'skill.ult.overview',text:'试验：改为两阶段大招',status:'open',createdAt:at,updatedAt:at},
  {id:'paladin-copy',characterId:'hero:paladin',assetId:'skill.passive.copy',text:'试验：强调主将条件',status:'open',createdAt:at,updatedAt:at}
 ]}));
 const b=openBridge({repo:root,ledger:file});
 const a=b.context({feedbackId:'bow-release'}).index.assets[0];
 assert.equal(a.sourceKey,'hero:hunter/skill.ult.fx.release');
 assert.equal(a.path,'idle/skill-visual-overrides.js');
 assert.match(a.view,/asset=skill\.ult\.fx\.release/);
 assert.ok(a.relatedPaths.some(x=>x.path==='idle/skill-hero-data.js'));
 const copy=b.context({feedbackId:'paladin-copy'}).index.assets[0];
 assert.equal(copy.path,'idle/skill-hero-data.js');
 assert.equal(copy.sourceKey,'hero:paladin/skill.passive.copy');
 const leader=b.context({feedbackId:'hunter-leader'}).index.assets[0];
 assert.equal(leader.skillSlot,'leader');assert.equal(leader.path,'idle/engine.js');
 assert.match(leader.view,/asset=skill\.leader\.overview/);
 const overview=b.context({feedbackId:'hunter-ultimate'}).index.assets[0];
 assert.equal(overview.sourceKey,'hero:hunter/skill.ult.overview');
 assert.equal(overview.skillSlot,'ult');assert.equal(overview.componentAssetIds.length,5);
 assert.ok(overview.relatedPaths.some(x=>x.path==='idle/hero-combat-budget.js'&&x.exists));
 assert.match(overview.view,/asset=skill\.ult\.overview/);
 const completed=b.complete({feedbackId:'hunter-ultimate',expectedUpdatedAt:at,changeRef:'qa-fixture',summary:'整招和单帧独立记录',assetIds:['skill.ult.overview','skill.ult.copy']});
 assert.deepEqual(completed.completion.assetIds,['skill.ult.overview','skill.ult.copy']);
 const done=b.complete({feedbackId:'bow-release',expectedUpdatedAt:at,changeRef:'qa-fixture',summary:'已测试单帧回写',assetIds:['skill.ult.fx.release']});
 assert.deepEqual(done.completion.assetIds,['skill.ult.fx.release']);assert.equal(b.pending().total,2);
}finally{fs.rmSync(scratch,{recursive:true,force:true})}
console.log(sets.roles.size,n,sets.visuals.size,'(characters, indexed skills, unique SVG icon/phase files); exact enemy mechanics and skill-specific MCP writeback pass.');
