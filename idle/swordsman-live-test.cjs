'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.SWORD_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const pack=process.env.CHROME_PACKAGE?require(process.env.CHROME_PACKAGE):process.env.STAGED_MATERIAL_TEST?(await import('/tmp/vfx-preview-deps/node_modules/@sparticuz/chromium/build/index.js')).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME||undefined,args:pack?pack.args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of (process.env.SWORD_VIEWPORT?[Number(process.env.SWORD_VIEWPORT)]:[1440,390])){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));
   if(pack)await page.route('https://zrmnkpk-lang.github.io/paper-rough-3character/idle/**',async route=>{const fs=require('fs'),rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue()});
   await page.goto(pack?'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/index.html?balance=official':url);
   const result=await page.evaluate(async()=>{
    r=P.startSquad('swordsman',['swordsman','cleric','ember']);r.enemySeed=23;
    r.party.find(q=>q.id==='swordsman').skills=[5,5,5];field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='swordsman'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally),enemy=foes[0];
    for(const q of b.units){
     Object.assign(q,{hp:100000,max:100000,cd:200,skill:200,rage:0,reach:q===u?1.4:20});shown[q.key].hp=q.hp;
    }
    Object.assign(u,{x:2.6,y:4.6,power:55});Object.assign(friends[0],{x:1.18,y:5.08});Object.assign(friends[1],{x:3.85,y:5.24});
    foes.forEach((q,i)=>Object.assign(q,{x:[2.6,1.5,4.21][i],y:[3.57,2.05,1.05][i],power:5}));
    const strike=PaperDuo.frame('swordsman','basic',.327);
    await motionSheet(strike.src).decode();
    await Promise.all(swordGhostArt.map(src=>motionSheet(src).decode()));
    const ev=[],cues=new Set(),pixels={},tracked=[],ghosts=new Map(),counters=[],flashes=[];
    const add=PaperBattleInk.add;
    PaperBattleInk.add=(board,f)=>{
     if(f.cue==='sword-counter')counters.push(f.t);
     if(f.cue==='sword-flash')flashes.push({time:f.t,to:f.to,from:f.from});
     return add(board,f);
    };
    const actor=()=>document.querySelector('[data-hero=swordsman].unit');
    function run(to){
     while(b.time<to-1e-7){
      b.step();ev.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
      if(u.swordFlurry)tracked.push([u.x,u.y,actor().style.left,actor().style.top,getComputedStyle(actor().querySelector('.actor')).visibility]);
      for(const n of document.querySelectorAll('.sword-reflection')){
       const which=n.dataset.swordGhost+':'+n.dataset.beat;
       if(!ghosts.has(which)){const rig=PaperMotionRig.swordFlash[Number(n.dataset.swordPose)-1], normalizedHeight=rig?n.getBoundingClientRect().height*242/(rig.height*rig.scale):null;ghosts.set(which,{which,left:Number(n.style.left.match(/(-?[\d.]+)%/)?.[1]),top:Number(n.style.top.match(/(-?[\d.]+)%/)?.[1]),art:n.dataset.swordArt,height:normalizedHeight,reference:Number(n.dataset.visibleHeight),rig:n.dataset.bodyRig});}
      }
      const cv=document.querySelector('.battle-ink'),active=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(!active.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;
      for(let j=3;j<data.length;j+=72)if(data[j]>48)++n;
      for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    function cast(type){
     u.rage=type==='ult'?100:0;u.cd=0;u.skill=type==='skill'?0:200;
     run(b.time+.05);u.cd=200;
    }
    run(.10);const normalHeight=swordOpticalHeight(document.querySelector('.board'));cast('skill');run(1.50);
    const guard=actor().querySelector('[data-status="swordGuardUntil"]');await guard.decode();
    cast('basic');
    const seq=acting.get(u.key),ordinary=e=>e.kind==='basic'&&e.u===u.key;
    for(let i=0;i<14&&!ev.some(e=>e.kind==='swordCounter');i++){
     enemy.cd=0;enemy.skill=200;enemy.rage=0;run(b.time+.05);enemy.cd=200;
    }
    const noCadenceReset=acting.get(u.key)===seq&&u.cd>199.1;
    run(2.62);
    cast('ult');
    const start=ev.find(e=>e.kind==='swordFlurry');
    const immuneBadge=actor().querySelector('[data-status="immune"]')?.alt;
    run(start.until+.46);
    const slash=ev.filter(e=>e.kind==='swordFlash');
    const projected=slash.map(e=>({landing:xy(e.landing),from:xy(e.from)}));
    const ghostList=[...ghosts.values()].filter(q=>q.which.startsWith('flash:'));
    return {normalHeight,width:document.documentElement.scrollWidth,cues:[...cues],pixels,tracked,ghostList,counters,flashes,projected,noCadenceReset,
     guard:guard.getAttribute('src'),immuneBadge,start,slash,ordinary:ev.filter(ordinary).length,
     counterHits:ev.filter(e=>e.kind==='hit'&&e.swordStrike==='counter').length,flashHits:ev.filter(e=>e.kind==='hit'&&e.swordStrike==='flash').length,
     noEndGhost:!document.querySelector('.sword-reflection'),noEndPose:!actor().classList.contains('is-sword-flurrying')};
   });
   for(const name of ['sword-guard','sword-counter','sword-counter-cut','sword-flurry','sword-flash'])
    assert(result.cues.includes(name)&&result.pixels[name]>2,name+': '+JSON.stringify(result));
   assert.match(result.guard,/sword-guard\.svg$/);assert.equal(result.immuneBadge,'无敌');
   assert(result.noCadenceReset&&result.ordinary===1&&result.counterHits>0);
   assert.equal(result.slash.length,7);assert.equal(result.flashHits,7);assert.equal(result.ghostList.length,7);
   for(let i=0;i<7;i++){
    const [x,y]=result.projected[i].landing,g=result.ghostList[i],effect=result.flashes[i];
    assert.equal(g.which,'flash:'+(i+1));assert.match(g.art,/^strike-[12]$/);assert.equal(g.rig,'anatomical-flash');
    assert(g.reference>0&&Math.abs(g.height/result.normalHeight-1)<.03,'optical equality '+JSON.stringify(g)+' normal '+result.normalHeight);
    assert(Math.abs(g.left-x)<.001&&Math.abs(g.top-y)<.001);
    assert(Math.abs(effect.time-result.start.at-(i+1)*.2)<1e-6);
    assert.deepEqual(effect.to,result.projected[i].landing);assert.deepEqual(effect.from,result.projected[i].from);
   }
   assert(result.tracked.length>20&&new Set(result.tracked.map(x=>x.join(','))).size===1);
   assert(result.tracked.every(row=>row[4]==='hidden'),'body must be invisible throughout actual flurry');
   assert.equal(new Set(result.ghostList.map(row=>row.art)).size,2,'both attack poses are sampled');
   assert(result.noEndGhost&&result.noEndPose);assert.equal(result.width,width);assert.deepEqual(errs,[]);
   console.log(width+'px: normal optical '+result.normalHeight.toFixed(2)+'px; ghost heights '+result.ghostList.map(q=>q.height.toFixed(2)).join(', ')+'; seven strikes and actual body hidden.');
   // Keep the page alive until the browser closes (single-process Chromium).
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
