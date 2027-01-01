'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const base=process.env.STATUS_ROOT||pathToFileURL(__dirname+'/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{for(const [lang,width,height] of [['zh',1440,900],['en',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+(lang==='en'?'en.html':'index.html')+'?balance=official');
  const data=await page.evaluate(async()=>{
   r=P.startSquad('bard',['bard','cleric','paladin']);field(true);cancelAnimationFrame(tick);
   const bard=b.units.find(q=>q.id==='bard'),friend=b.units.find(q=>q.id==='cleric'),el=document.querySelector('#u'+friend.key);
   for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,cd:200,skill:200,rage:0,power:20,reach:20,x:2,y:3,nextGuard:500});
   friend.power=210;bard.hits=2;bard.cd=0;
   function step(n){for(let i=0;i<n;i++)b.step()}
   step(1);bard.cd=200;
   bard.cd=0;bard.skill=0;step(1);bard.cd=200;step(12);
   bard.cd=0;bard.skill=200;bard.rage=100;step(1);bard.cd=200;step(42);
   function snapshot(unit,t=b.time){
    syncUnitStatuses(unit,el,t);
    return [...el.querySelector('.unit-statuses').children].map(x=>({id:x.dataset.skillIcon||null,k:x.dataset.status,title:x.getAttribute('aria-label'),v:x.querySelector('.status-value')?.textContent||null,t:x.querySelector('.status-time')?.textContent||null,n:x.querySelector('.status-stacks')?.textContent||null,src:x.querySelector('img').getAttribute('src')}));
   }
   const records=(friend.timed.bardAttack||[]).concat(friend.timed.haste||[]).filter(q=>q.until>b.time);
   // Chord prioritizes unserved recipients. Collect the real effects across all
   // allies rather than requiring a particular recipient after a note.
   const actual=b.units.filter(q=>q.ally).flatMap(q=>{const rows=snapshot(q);return (q.timed.bardAttack||[]).concat(q.timed.haste||[]).filter(z=>z.until>b.time).map(z=>({row:rows.find(v=>v.id==='bard:'+z.artSlot),v:Number((z.strength*100).toFixed(2))+'%',seconds:Math.ceil(z.until-b.time-1e-8)+'s',slot:z.artSlot}))});
   const f={...friend,bishopTainted:true,bishopCorrosionStacks:3,burn:0,rum:[],wards:[],timed:{marked:[{sourceId:'axeman',sourceKey:'axe:skill',artSlot:'skill',strength:.3,until:b.time+3.2},{sourceId:'blossom',sourceKey:'fey:passive',artSlot:'passive',strength:.25,until:b.time+1.2}]}};
   for(const [k] of liveStatusSpec)f[k]=0;
   const sample=snapshot(f);await Promise.all([...el.querySelectorAll('.unit-statuses img')].map(x=>x.decode()));
   const badge=el.querySelector('[data-status=bishopCorrosionStacks]'),mixed=el.querySelector('[data-status=marked]'),rect=n=>{const a=n.getBoundingClientRect();return [a.left,a.top,a.right,a.bottom]};
   const geom=[rect(badge),rect(badge.querySelector('.status-value')),rect(badge.querySelector('.status-stacks')),rect(mixed),rect(mixed.querySelector('.status-value')),rect(mixed.querySelector('.status-time'))];
   const later=snapshot(f,b.time+2.3);const burned={...f,bishopTainted:false,bishopCorrosionStacks:0,timed:{},witchPoisons:[{until:b.time+8,source:bard,artSlot:'passive',amount:3}],alchemyEffects:{toxin:{source:bard,artSlot:'skill',until:b.time+4,amount:5}}};const independent=snapshot(burned);
   // Opening event/relic shields have no skill origin: resolve the genuine generic shield art.
   r=P.startSquad('paladin',['paladin','cleric','ember']);r.relics=['ash_amulet'];field(true);cancelAnimationFrame(tick);b.step();visual=b.time;paint();sync();
   const shield=b.units.find(q=>q.ally),shieldBadge=document.querySelector('#u'+shield.key+' [data-status="shield"]');
   if(!shieldBadge)throw Error('missing opening shield status');
   const shieldPic=shieldBadge.querySelector('img');await shieldPic.decode();
   const fallback={src:shieldPic.getAttribute('src'),skill:shieldBadge.dataset.skillIcon||null,time:shieldBadge.querySelector('.status-time')?.textContent};
   return {actual,sample,later,geom,independent,fallback,rows:records.length};
  });
  assert.deepEqual([...new Set(data.actual.map(x=>x.slot))].sort(),['passive','skill','ult']);
  for(const {row,v,seconds} of data.actual){assert(row);assert.equal(row.v,v);assert.equal(row.t,seconds);assert.equal(row.n,null);}
  const taint=data.sample.find(x=>x.k==='bishopTainted'),rust=data.sample.find(x=>x.k==='bishopCorrosionStacks');
  assert.equal(taint.id,'boss:passive');assert.equal(taint.v,'35%');assert.equal(taint.t,null);assert.equal(taint.n,null);
  assert.equal(rust.id,'boss:skill');assert.equal(rust.v,'30%');assert.equal(rust.n,'3');assert.equal(rust.t,null);
  const marks=data.sample.filter(x=>x.k==='marked');assert.deepEqual(marks.map(x=>x.v),['30%','25%']);assert.deepEqual(marks.map(x=>x.t),['4s','2s']);assert.equal(data.later.filter(x=>x.k==='marked').length,1);assert.equal(data.later.find(x=>x.k==='marked').t,'1s');
  assert(data.independent.some(x=>x.k==='poison')&&data.independent.some(x=>x.k==='alchemy-toxin'));
  assert.match(data.fallback.src,/shield\.svg$/);assert.equal(data.fallback.skill,null);assert(data.fallback.time);
  const [a,v,n,b,w,s]=data.geom;assert(v[0]<n[0]&&v[1]>n[1]&&n[2]<=a[2]+1&&v[3]<=a[3]+1);assert(w[2]<=s[0]+.5&&s[2]<=b[2]+1,'bottom labels overlap');assert.deepEqual(errors,[]);
  console.log(lang,width+'px: real three Bard sources match live rates and expiries, stack/strength/time corners, two marks, simultaneous poison origins; images decoded');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
