'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),E=require('./enemy-data.js');
const url=f=>pathToFileURL(path.join(__dirname,f)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const width of [1440,800,600,390,320]){
   const p=await browser.newPage({viewport:{width,height:960}});
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))errors.push(r.url())});
   await p.goto(url('enemy-review.html'));
   await p.locator('.review-tabs a', {hasText:'与圣骑士对照'}).click();
   assert.match(p.url(),/enemy-scale-review\.html/);
   assert.equal(await p.locator('.scale-pair').count(),51);
   const measures=await p.evaluate(async()=>{
    const pics=[...document.querySelectorAll('.scale-fit img')];await Promise.all(pics.map(i=>{i.loading='eager';return i.decode()}));
    return [...document.querySelectorAll('.scale-pair')].map(card=>{
     const h=card.querySelector('.is-hero img'),m=card.querySelector('.is-enemy img');
     const s=card.querySelector('.scale-stage').getBoundingClientRect(),a=h.getBoundingClientRect(),b=m.getBoundingClientRect();
     return {id:card.dataset.id,kind:card.dataset.size,ratio:b.height/a.height,floor:b.bottom-a.bottom,
      gap:b.left-a.right,over:s.left-a.left>1||b.right-s.right>1,heroSrc:h.getAttribute('src'),paper:getComputedStyle(m).filter};
    });
   });
   for(const m of measures){
    const k=E.bodyClass(E.cards[m.id]);assert.equal(m.kind,k);
    assert.ok(Math.abs(m.ratio-E.bodyRatios(1,.8)[k])<.001,JSON.stringify(m));
    assert.ok(Math.abs(m.floor)<.1&&!m.over&&m.gap>=0,JSON.stringify({width,m}));
    assert.match(m.heroSrc,/paladin-idle\.webp/);assert.match(m.paper,/#enemy-paper-cut/);
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.locator('#scale-chapter').selectOption('2');assert.equal(await p.locator('.scale-pair').count(),17);
   await p.locator('#scale-tier').selectOption('weak');assert.equal(await p.locator('.scale-pair').count(),8);
   await p.locator('#scale-size').selectOption('human');
   assert.equal(await p.locator('.scale-pair[data-id="ashen-guard"]').count(),1);
   assert.equal(await p.locator('.scale-pair[data-id="tomb-spear"]').count(),1);
   assert.equal(await p.locator('.scale-pair[data-id="moth"]').count(),0);
   await p.locator('#scale-size').selectOption('boss');assert.equal(await p.locator('.empty-state').count(),1);
   await p.goto(url('enemy-scale-review.html')+'?chapter=2&size=human&tier=weak');
   assert.equal(await p.locator('#scale-chapter').inputValue(),'2');assert.equal(await p.locator('.scale-pair[data-id="tomb-spear"]').count(),1);
   if(process.env.COMPARE_SHOT&&width===1440){
    await p.evaluate(async()=>Promise.all([...document.querySelectorAll('.scale-fit img')].map(i=>{i.loading='eager';return i.decode()})));
    await p.screenshot({path:process.env.COMPARE_SHOT});
   }
   assert.deepEqual(errors,[]);
   console.log(width,'51 decoded pairs, same baseline and derived height ratios, no clipping; tab and filters passed');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
