'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const pack=process.env.STAGED_MATERIAL_TEST?(await import('/tmp/vfx-preview-deps/node_modules/@sparticuz/chromium/build/index.js')).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME||undefined,args:pack?pack.args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));
   if(pack)await page.route('https://zrmnkpk-lang.github.io/paper-rough-3character/idle/**',async route=>{const fs=require('fs'),rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue()});
   await page.goto(pack?'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/index.html?balance=official':process.env.WARDEN_LIVE_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   const r0=await page.evaluate(async()=>{
    r=P.startSquad('warden',['warden','paladin','cleric']);r.party.find(q=>q.id==='warden').skills=[0,0,0];field(true);cancelAnimationFrame(tick);
    await WardenVfxV2.load();if(!WardenVfxV2.ready())throw Error('materials missing');
    const u=b.units.find(q=>q.id==='warden'),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:10000,max:10000,cd:200,skill:200,rage:0,x:2.6,y:q.ally?4.2:3.5,reach:20,nextGuard:200});
    const draw=WardenVfxV2.draw,step=WardenVfxV2.step;let frames=0,steps=0,maxPixels=0;const phases=[];
    WardenVfxV2.draw=(c,f)=>{frames++;phases.push(f.phase);return draw(c,f)};
    WardenVfxV2.step=(c,f)=>{steps++;return step(c,f)};
    const events=[];
    const run=until=>{while(b.time<until-1e-8){b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();const cv=document.querySelector('.battle-ink');if(cv&&cv.dataset.inkCues?.includes('warden-execution')){const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let pixels=0;for(let j=3;j<a.length;j+=40)if(a[j]>60)pixels++;maxPixels=Math.max(maxPixels,pixels)}}};
    run(.05);const teamStealthed=b.units.filter(q=>q.ally).every(q=>document.querySelector('#u'+q.key).classList.contains('is-stealthy')&&Number(getComputedStyle(document.querySelector('#u'+q.key+' .actor')).opacity)<.9);u.cd=0;u.skill=0;run(.85);u.cd=200;u.skill=200;
    run(1.2);u.cd=0;u.rage=100;run(1.27);u.cd=200;run(2.95);
    const firstResult={steps,frames,maxPixels,phases,teamStealthed,teleports:events.filter(e=>e.kind==='teleport').length,ultHits:events.filter(e=>e.kind==='hit'&&e.u===u.key&&e.action==='ult').length,overflow:document.documentElement.scrollWidth>innerWidth};
    // Real dodge events, one for the assassin and one for the allied Paladin.
    r=P.startSquad('warden',['warden','paladin','cleric']);field(true);cancelAnimationFrame(tick);
    const heroes=b.units.filter(q=>q.ally),foe=b.units.find(q=>!q.ally),found=new Set(),dodges=new Set();let echoAlpha=0,echoNormal=false;
    for(const q of b.units)Object.assign(q,{hp:10000,max:10000,cd:200,skill:200,rage:0,x:2.6,y:q.ally?4.8:3.4,reach:20,nextGuard:200});
    const stepTick=()=>{b.step();for(const e of b.events){if(e.kind==='dodge')dodges.add(b.units[e.u].id);feedback(e)}visual=b.time;paint();sync();for(const g of document.querySelectorAll('.dodge-impression')){found.add(g.dataset.dodgeGhost);echoAlpha=Math.max(echoAlpha,Number(getComputedStyle(g).opacity));echoNormal=getComputedStyle(g).mixBlendMode==='normal';}};
    stepTick();
    for(const id of ['warden','paladin']){
     const target=heroes.find(q=>q.id===id);
     for(const q of heroes)q.y=q===target?3.51:5;
     for(let i=0;i<22&&!dodges.has(id);i++){foe.cd=0;foe.skill=200;foe.rage=0;stepTick();foe.cd=200;}
     for(let i=0;i<11;i++)stepTick();
    }
    while(b.time<6.1)stepTick();
    const restored=heroes.every(q=>!document.querySelector('#u'+q.key).classList.contains('is-stealthy'));
    return {...firstResult,found:[...found],dodges:[...dodges],restored,echoAlpha,echoNormal};
   });
   assert(r0.steps>0&&r0.frames>0&&r0.maxPixels>10,JSON.stringify(r0));assert.equal(r0.teleports,2);assert.equal(r0.ultHits,1);assert.equal(r0.overflow,false);assert.ok(r0.teamStealthed&&r0.restored);assert.ok(r0.found.includes('warden')&&r0.found.includes('paladin'),JSON.stringify(r0));assert(r0.echoAlpha>=.70&&r0.echoNormal,JSON.stringify(r0));assert.deepEqual(errs,[]);await page.close();console.log(width+'px: actual shadowstep and execution material renderer sampled; one actual ultimate hit.');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
