'use strict';
const assert=require('node:assert/strict');
async function verifyMarks(page,language){
 const q=await page.evaluate(async()=>{
  skillPreview={id:'axeman',slot:'skill',manual:true};r=PaperSkillPreview.create(P,'axeman','skill',0);field(true);cancelAnimationFrame(tick);
  const hero=PaperSkillPreview.arrange(b,'axeman','skill'),foe=b.units.find(k=>!k.ally),el=document.querySelector('#u'+foe.key);
  const u={...foe,heat:37,stun:0,marked:14,timed:{marked:[{source:hero.key,sourceKey:hero.key+':cleave',action:'cleave',strength:.25,until:12},{source:hero.key,sourceKey:hero.key+':ult',action:'ult',strength:.30,until:14}]}};
  const row=el.querySelector('.unit-statuses'),snap=()=>[...row.children].map(e=>({key:e.dataset.status,source:e.dataset.sourceKey,count:e.querySelector('b')?.textContent,aria:e.getAttribute('aria-label')||e.title}));
  syncUnitStatuses(u,el,10);const first=snap(),body=row.querySelector('[data-source-key] img');await body.decode();const loaded=body.naturalWidth>0;
  const noDup=row.children.length;syncUnitStatuses(u,el,10);const stable=row.children.length===noDup;
  syncUnitStatuses(u,el,12);const expired=snap();
  u.timed.marked=[{sourceKey:'changed:skill',strength:.30,until:15}];syncUnitStatuses(u,el,12.1);const changed=snap();
  u.timed.marked=[];syncUnitStatuses(u,el,12.2);const empty=snap();
  delete u.timed.marked;syncUnitStatuses(u,el,12.2);const legacy=snap();
  u.timed.marked=Array.from({length:12},(_,i)=>({sourceKey:'pair'+i,strength:.20+i/100,until:15}));syncUnitStatuses(u,el,12.3);const limited=snap(),positions=[...row.children].map(e=>e.getBoundingClientRect()),oneRow=positions.every(a=>Math.abs(a.y-positions[0].y)<1);
  return {first,expired,changed,empty,legacy,limited,oneRow,stable,loaded,overflow:+row.dataset.hiddenStatuses,img:body.getAttribute('src')};
 });
 assert(q.loaded&&q.stable);assert.equal(q.img,'assets/combat-status/polished/icons/vulnerable.webp');
 assert.equal(q.first[0].key,'heat');assert.deepEqual(q.first.filter(x=>x.key==='marked').map(x=>x.count),['25%','30%']);
 assert(q.first.filter(x=>x.key==='marked').every(x=>x.aria.includes(language==='en'?'Vulnerable':'易伤')));assert.equal(new Set(q.first.filter(x=>x.key==='marked').map(x=>x.source)).size,2);
 assert.equal(q.expired.filter(x=>x.key==='marked').length,1);assert.equal(q.expired.find(x=>x.key==='marked').count,'30%');
 assert(q.changed.some(x=>x.source==='changed:skill'));assert(!q.empty.some(x=>x.key==='marked'));assert(q.legacy.some(x=>x.key==='marked'&&!x.source));
 assert(q.oneRow&&q.limited.length===8&&q.overflow>=5);return {language,icons:q.first.filter(x=>x.key==='marked'),after:q.expired.filter(x=>x.key==='marked'),overflow:q.overflow};
}
module.exports=verifyMarks;
