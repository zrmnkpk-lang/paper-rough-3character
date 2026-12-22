'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const expected={
 axeman:['axe-cleave','axe-spin'],paladin:['paladin-ward','paladin-dome'],nightwatch:['nightwatch-challenge','nightwatch-quake'],
 ember:['ember-orb-hit','fire-front'],frostmage:['ice-cooling','ice-field'],stormcaller:['wind-line','wind-vortex'],
 hunter:['hunter-pierce','hunter-rain-land'],gunslinger:['gunslinger-impact','gunslinger-impact'],alchemist:['alchemy-apply','alchemy-blast'],
 druid:['druid-thorn-aura','druid-vines'],blossom:['blossom-weak','blossom-sleep-target'],cleric:['cleric-skill','cleric-regen'],
 witchdoctor:['witch-rejuvenation','witch-burst'],bard:['bard-march','bard-chord'],tinkerer:['mech-deploy','mech-deploy']
};
(async()=>{
 const args=['--no-sandbox','--allow-file-access-from-files'];let chrome=process.env.CHROME;
 if(process.env.STAGED_MATERIAL_TEST){const p=(await import('/tmp/vfx-preview-deps/node_modules/@sparticuz/chromium/build/index.js')).default;chrome=await p.executablePath();args.push(...p.args);}
 const browser=await chromium.launch({executablePath:chrome,args});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:850},deviceScaleFactor:1});
   const errs=[];page.on('pageerror',e=>errs.push(e.message));
   if(process.env.STAGED_MATERIAL_TEST)await page.route('https://zrmnkpk-lang.github.io/paper-rough-3character/idle/**',async route=>{
    const rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
   });
   for(const [id, wanted] of Object.entries(expected)){
    const url=process.env.STAGED_MATERIAL_TEST?'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/index.html':process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
    await page.goto(url+'?balance=official',{waitUntil:'domcontentloaded',timeout:90000});
    const result=await page.evaluate(async ({id,wanted})=>{
     const materials=PaperMaterialVFX,imgs=materials.warmParty([id]);
     await Promise.all(imgs.map(i=>i.decode()));
     // Real pixel proof: same texture, two continuous sample times. Every
     // cue must render nonzero alpha, and pixels must change between times.
     const c=document.createElement('canvas');c.width=c.height=400;const cx=c.getContext('2d');
     function sample(cue,t){
      cx.clearRect(0,0,400,400);
      const f={cue,id,p:[200,235],from:[60,230],to:[340,180],rX:125,rY:100,body:100,phase:t/1.2,age:t,duration:1.2,dir:1,low:false,still:false};
      const ok=cue==='fire-front'?materials.flameFront(cx,200,200,130,t,1,1,false):materials.draw(cx,f);
      if(!ok)return null;
      const a=cx.getImageData(0,0,400,400).data;let sum=0,n=0,weighted=0;
      for(let j=3;j<a.length;j+=4){if(a[j]>15)n++;sum+=a[j];weighted+=(j%719)*a[j]}
      return [n,sum,weighted];
     }
     const frames=wanted.map(q=>[q,sample(q,.31),sample(q,.64)]);
     const records={};
     for(let i=0;i<2;i++){
      const slot=i?'ult':'skill';r=PaperSkillPreview.create(P,id,slot,1);field(true);cancelAnimationFrame(tick);
      const u=PaperSkillPreview.arrange(b,id,slot);if(slot==='ult'){u.rage=100;u.cd=0}else {u.skill=0;u.cd=0}
      // Keep health and roster fixed while observing actual emitted material.
      const seen=new Set(),events=[];for(let k=0;k<180;k++){
       b.step(1/30);b.events.forEach(e=>{events.push(e.kind);feedback(e)});visual=b.time;paint();sync();
       for(const q of document.querySelector('.battle-ink')?.dataset.inkCues?.split(' ')||[])seen.add(q);
       if(k===2){u.skill=200;u.cd=200}
      }
      records[slot]={seen:[...seen],events,overflow:document.documentElement.scrollWidth>innerWidth};
     }
     return {frames,records};
    },{id,wanted});
    for(const [cue,a,b] of result.frames){assert.ok(a&&b&&a[0]>30&&b[0]>30,id+' '+cue+' empty');assert.notDeepEqual(a,b,id+' '+cue+' stationary');}
    for(const [i,slot] of ['skill','ult'].entries()){
     const r=result.records[slot];assert.equal(r.overflow,false);
     // Fire's independently rendered wave is not on PaperBattleInk.
     if(wanted[i]==='fire-front')assert.ok(r.events.includes('firewave'),id+' no real wave');
     else assert.ok(r.seen.includes('material:'+wanted[i]),id+' '+slot+' missing '+wanted[i]+' '+JSON.stringify(r.seen));
    }
    console.log(width,id,'loaded, varying RGBA, real cast material cues');
   }
   assert.deepEqual(errs,[]);await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
