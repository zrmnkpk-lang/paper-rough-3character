'use strict';
const assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME||undefined,args:pack?pack.args:['--no-sandbox']});
 try{
  for(const [entry,width,height] of [['index.html',1440,900],['en.html',390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:width===390?'reduce':'no-preference'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const base=process.env.GAME_URL||'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
   if(process.env.STAGED_LAB_TEST)await page.route(base+'**',async route=>{
    const rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
   });
   await page.addInitScript(()=>localStorage.setItem('lab-save-sentinel','safe'));
   await page.goto(base+entry+'?balance=official&skillLab=1',{waitUntil:'domcontentloaded'});
   await page.locator('#live-preview-hero').waitFor();
   assert.equal(await page.locator('#live-preview-hero option').count(),18);
   assert.equal(await page.locator('#live-preview-slot option').count(),5);
   assert.equal(await page.locator('#live-preview-hero').inputValue(),'stormcaller');
   assert.equal(await page.locator('#live-preview-slot').inputValue(),'skill');
   assert.equal(await page.locator('#live-preview-rank').inputValue(),'0');
   await page.waitForTimeout(250);
   assert.equal(await page.evaluate(()=>b.time),0,'manual test lab waits for cast');
   const check=async(id,slot,rank)=>{
    await page.locator('#live-preview-hero').selectOption(id);
    await page.locator('#live-preview-slot').selectOption(slot);
    await page.locator('#live-preview-rank').selectOption(String(rank));
    assert.equal(await page.evaluate(()=>paused),true);
    const selection=await page.evaluate(()=>({id:previewHero.id,skills:previewHero.skills.slice(),time:b.time,slot:skillPreview.slot}));
    assert.equal(selection.id,id);assert.equal(selection.slot,slot);assert.equal(selection.skills[0],rank);assert.equal(selection.time,0);
    await page.locator('#live-preview-play').click();
    const outcome=await page.evaluate(()=>{
     cancelAnimationFrame(tick);const events=[];
     for(let i=0;i<150;i++){
      if(!previewArmed&&b.time-previewStart>=.45){previewArmed=true;if(skillPreview.slot==='ult')previewHero.rage=100;}
      b.step();b.events.forEach(e=>{events.push(e);feedback(e);previewCapture(e)});
      visual=b.time;paint();sync();
     }
     paused=true;refreshPreviewControls('done');return {events:events.filter(e=>e.u===previewHero.key).map(e=>e.kind),stats:previewStats,castDone:previewCastDone};
    });
    const kind=slot==='main'?'basic':slot;assert.equal(outcome.events.filter(e=>e===kind).length,1,id+'.'+slot+' cast exactly once');
    assert(outcome.castDone);
    return outcome;
   };
   const wind=await check('stormcaller','skill',0);assert(wind.stats.hit>=1&&wind.stats.damage>0);
   const sword=await check('swordsman','ult',3);assert.equal(sword.events.filter(k=>k==='swordFlash').length,7);
   const heal=await check('cleric','skill',2);assert(heal.stats.heal>0);
   await page.locator('#live-preview-hero').selectOption('ember');await page.locator('#live-preview-slot').selectOption('main');
   assert.equal(await page.evaluate(()=>paused&&b.time===0),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('lab-save-sentinel')),'safe');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);console.log(entry,width,'18 hero options; all slot choices; manual preparation, real wind/sword/cleric casts, rank switch and no automatic attack verified.');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
