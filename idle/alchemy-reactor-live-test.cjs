'use strict';
// Run against the same buttons players use; the test never changes enemy HP or damage.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 let args=['--no-sandbox','--allow-file-access-from-files'],chrome=process.env.CHROME;
 if(process.env.CHROME_PACKAGE){const m=(await import(process.env.CHROME_PACKAGE)).default;chrome=await m.executablePath();args.push(...m.args)}
 // The battle ink is Canvas2D. Use its real CSS-stage fallback in software CI.
 args.push('--disable-webgl');
 const browser=await chromium.launch({executablePath:chrome,args});
 try{
 for(const width of [1280,390]){
  const pg=await browser.newPage({viewport:{width,height:width===390?844:760},deviceScaleFactor:1,reducedMotion:width===390?'reduce':'no-preference'}),err=[];
  pg.on('pageerror',e=>{err.push(e.message);console.error('pageerror',e.message)});
  const url=process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
  await pg.goto(url+'?balance=official&skillLab=1&skillPreview=alchemist.skill',{waitUntil:'domcontentloaded'});
  await pg.locator('#live-preview-play').waitFor();
  await pg.evaluate(()=>{
   // Instrument the actual game's draw callback without replacing any effects.
   const real=PaperLiveInk.alchemy;
   window.report={};window.wantShot=false;
   PaperLiveInk.alchemy=function(ctx,fx){
    const ok=real(ctx,fx);if(!ok)return false;
    const slot=fx.cue,rec=report[slot]??={frames:0,phases:new Set(),slots:new Set(),shots:{}};
    rec.frames++;rec.phases.add(Math.floor(10*fx.age/fx.duration));
    if(slot==='alchemy-bottle')rec.slots.add(fx.index+':'+fx.potion);
    if(window.wantShot&&slot==='alchemy-blast'){
     const t=fx.age/fx.duration,k=t<.12?'strike':t<.36?'crown':t<.63?'fall':'stain';
     if(!rec.shots[k])rec.shots[k]=ctx.canvas.toDataURL('image/png');
    }
    return true;
   }
  });
  for(const slot of ['main','skill','ult']){
   await pg.selectOption('#live-preview-slot',slot);await pg.selectOption('#live-preview-rank','1');
   await pg.evaluate(make=>{window.report={};window.wantShot=make;},!!process.env.ALCHEMY_PROOF&&width===1280);
   const target=slot==='ult'?'alchemy-blast':'alchemy-apply';
   const result=await pg.evaluate(({target,slot})=>{
    document.querySelector('#live-preview-play').click();cancelAnimationFrame(tick);
    // Advance the game's unmodified render/physics loop, not a synthetic draw fixture.
    // Real-time waits under a software compositor can skip phases during image capture.
    for(let i=0;i<34;i++){loop(last+100.001);cancelAnimationFrame(tick);}
    return {report:Object.fromEntries(Object.entries(window.report).map(([k,v])=>[k,{frames:v.frames,phases:[...v.phases],slots:[...v.slots],shots:v.shots}])),width:document.documentElement.scrollWidth,fx:document.querySelector('.battle-ink')?.dataset.inkCues||''};
   },{target,slot});
   assert.equal(result.width,width);assert(!result.fx.includes('material:alchemy'));
   assert(result.report[slot==='ult'?'alchemy-bomb':'alchemy-bottle']?.frames>0);
   assert(result.report[target].phases.length>=3);
   if(slot==='skill')assert.equal(result.report['alchemy-bottle'].slots.length,3);
   if(slot==='ult'&&process.env.ALCHEMY_PROOF&&width===1280){for(const [k,src] of Object.entries(result.report[target].shots))fs.writeFileSync(process.env.ALCHEMY_PROOF+'-'+k+'.png',Buffer.from(src.split(',')[1],'base64'));}
   console.log(width,slot,Object.fromEntries(Object.entries(result.report).map(([k,v])=>[k,[v.frames,v.phases.length,v.slots.length]])));
  }
  assert.deepEqual(err,[]);await pg.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
