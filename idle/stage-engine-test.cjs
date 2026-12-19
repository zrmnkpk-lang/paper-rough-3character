'use strict';
// CHROME=/path/to/chromium node idle/stage-engine-test.cjs
// Optional SHOTS directory. Real WebGL2 draws, stepped stage clock for deterministic animation sampling.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'index.html')).href;
const sizes=[[1920,1080],[2560,1080],[1280,800],[1024,768],[844,390],[1000,999],[1001,1000],[390,844]];
const shots=process.env.SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const errors=[];
async function newPage(browser,options={}){
 const page=await browser.newPage({viewport:{width:900,height:600},deviceScaleFactor:options.dpr||1,reducedMotion:options.reduced?'reduce':'no-preference'});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))});
 await page.addInitScript(opts=>{
  Object.defineProperty(navigator,'hardwareConcurrency',{value:opts.cores??8});
  Object.defineProperty(navigator,'deviceMemory',{value:opts.memory??8});
  if(opts.noGL){
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)};
  }
  if(opts.real)return;
  const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
  let clock=100,seq=0;
  const pending=new Map();
  window.requestAnimationFrame=fn=>{
   if(fn.name!=='ambientTick')return raf(fn);
   pending.set(--seq,fn);return seq;
  };
  window.cancelAnimationFrame=id=>id<0?pending.delete(id):cancel(id);
  window.stepStage=(ms=40)=>{
   clock+=ms;
   const callbacks=[...pending.values()];
   pending.clear();
   if(callbacks.length>1)throw Error('Duplicate stage frame requests');
   const prev=Stage.getDebugState();
   const start=performance.now();
   callbacks.forEach(fn=>fn(clock));
   const cpu=performance.now()-start;
   const d=Stage.getDebugState();
   if(d.frameCount!==prev.frameCount){
    const key=prev.transitionActive||prev.transientFX?'transition':prev.ultActive?'ultimate':prev.activeTrails?'volley':prev.currentScene;
    const row=window.peaks[key]??={calls:0,submitMs:0,cpuMs:0,frames:0,samples:[]};
    row.samples.push(cpu);
    row.frames++;row.calls=Math.max(row.calls,d.drawCalls);
    row.cpuMs=Math.max(row.cpuMs,+cpu.toFixed(2));
    row.submitMs=Math.max(row.submitMs,+d.lastSubmitMs.toFixed(2));
   }
   return d;
  };
  window.peaks={};
  window.frames=(n=1,ms=125)=>{let d;for(let i=0;i<n;i++)d=stepStage(ms);return d};
  window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
 },options);
 await page.goto(url);
 if(!options.noGL){
  await page.evaluate(async()=>{
   if(!Stage.ready)throw Error('WebGL2 required for stage tests');
   await Stage.preload(['book-cover-front','book-open-shell','spread-forest-art','spread-tavern-floor','popup-pine-left','popup-pine-right','popup-tavern-walls','popup-tavern-bar','tavern-building','tavern-keeper','loading-book-spread'].map(x=>'assets/'+x+'.webp'));
  });
 }
 if(options.real||options.noGL)return page;
 await page.evaluate(()=>{
  // Inspect submitted transforms, independent of the stage's anchor cache.
  THREE.Scene.prototype.onAfterRender=function(renderer,scene,camera){
   window.rendererUnderTest=renderer;
   window.submitted=[];
   scene.traverseVisible(obj=>{if(obj.isMesh)submitted.push(obj)});
  };
  window.toPixel=(mesh,x=0,y=0,index=null)=>{
   const v=new THREE.Vector3(x,y,0);
   if(index!==null){const m=new THREE.Matrix4();mesh.getMatrixAt(index,m);v.applyMatrix4(m)}
   return Stage.worldToScreen(v.applyMatrix4(mesh.matrixWorld));
  };
  window.rect=selector=>document.querySelector(selector).getBoundingClientRect();
  window.deviation=(p,x,y)=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y));
  window.boxError=(mesh,box,index=null)=>{
   check(mesh,'missing submitted mesh');
   const h=index===null?.5:0;
   return Math.max(...[-.5,.5].flatMap(x=>[0,1].map(y=>deviation(toPixel(mesh,x,y-h,index),box.left+(x+.5)*box.width,box.bottom-y*box.height))));
  };
  window.popupError=kind=>{
   const selectors=kind==='forest'?['.pine-mid img','.tavern-card-img','.pine-left img','.pine-right img']:['.origami-tavern-walls img','.tavern-keeper-img','.origami-tavern-bar img'];
   const batch=submitted.find(m=>m.geometry.attributes.aLayer);
   check(batch&&batch.count===2+selectors.length*2,'incomplete '+kind+' cutouts');
   return Math.max(...selectors.map((sel,i)=>boxError(batch,rect(sel),batch.count-selectors.length+i)));
  };
  window.loading=()=>{
   pendingRun=P.startSquad('hunter',['hunter','warden','ember']);
   showLoadingPage();cancelAnimationFrame(loadingRaf);
   applyLoadingProgress(document.querySelector('.book-loading'),46);
  };
  window.deploy=async(ch=0)=>{
   pendingRun=null;r=P.startSquad('hunter',['hunter','warden','ember']);r.stage=16*ch;field(false);
   await Stage.preload(stageAssets(r));
  };
  window.volley=(clock=0)=>{
   for(let i=0;i<24;i++)Stage.playProjectileTrail({fromPx:[50,40+i*10],toPx:[360,130],theme:i%2?'fire':'steel',startClock:clock});
   Stage.stepBattleClock(clock+.13,false,1);
  };
  stepStage();
 });
 return page;
}
async function shot(page,name){
 if(shots)await page.screenshot({animations:'disabled',path:path.join(shots,name+'.jpg'),quality:86});
}
async function matrix(page){
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});await page.waitForTimeout(150);
  const result=await page.evaluate(async()=>{
   r=null;pendingRun=null;cover();
   await Promise.all([...document.images].map(img=>img.decode()));
   const d=frames(2);
   check(d.viewport.w===innerWidth&&d.viewport.h===innerHeight,'resize debounce failed');
   let roundTrip=0;
   for(const z of [-.08,0,.25,2.55])for(const [x,y] of [[0,0],[innerWidth,innerHeight],[31.9,147.15],[innerWidth*.5,innerHeight*.5]])
    roundTrip=Math.max(roundTrip,deviation(Stage.worldToScreen(Stage.screenToWorld(x,y,z)),x,y));
   const seal=rect('.wax-seal-hit'),wax=submitted.find(m=>m.material.uniforms?.uSpin);
   const halo=deviation(toPixel(wax),seal.left+seal.width/2,seal.top+seal.height/2);
   const closed=rect('.book-front-cover');
   openBookFromCover();
   const initial=boxError(submitted.find(m=>m.renderOrder===20),closed);
   let end;
   for(let i=0;i<14;i++){end=frames();if(!end.transitionActive)break}
   check(!end.transitionActive,'openBook did not finish');
   const open=rect('.book-open-base');
   check(getComputedStyle(document.querySelector('.book-open-base')).opacity==='1','late paper fade');
   const half={left:open.left,top:open.top,width:open.width/2,height:open.height,bottom:open.bottom};
   const landing=Math.max(boxError(submitted.find(m=>m.renderOrder===3),half),
    boxError(submitted.find(m=>m.renderOrder===2),{...half,left:half.left+half.width}));
   return {roundTrip,halo,initial,landing};
  });
  const opened=await page.evaluate(async()=>{
   await Promise.all([...document.querySelectorAll('.book-diorama img')].map(img=>img.decode()));
   frames(2);
   return innerWidth>innerHeight?popupError('forest'):Stage.getDebugState().popupCount;
  });
  await shot(page,width+'-forest');
  const tavern=await page.evaluate(async()=>{
   book();await Promise.all([...document.querySelectorAll('.book-diorama img')].map(img=>img.decode()));
   frames(2);
   if(innerWidth>innerHeight){
    check(rect('.keeper-bubble').bottom<=rect('.bar-note-wrap').top,'overlapping tavern text');
    check([...document.querySelectorAll('.tavern-tag')].every(el=>el.getBoundingClientRect().bottom<=innerHeight+1),'clipped tavern tag');
   }
   return innerWidth>innerHeight?popupError('tavern'):Stage.getDebugState().popupCount;
  });
  await shot(page,width+'-tavern');
  const spark=await page.evaluate(()=>{
   loading();frames(2);
   const track=rect('.loading-bar-track'),bead=submitted.find(m=>m.renderOrder===20);
   return deviation(toPixel(bead),track.left+track.width*.46,track.top+track.height*.5);
  });
  const data={...result,opened,tavern,spark};
  console.log(width,height,'max px',Math.max(...Object.values(data)).toFixed(4));
  assert.ok(data.roundTrip<.01&&Object.values(data).every(v=>v<=1),JSON.stringify(data));
 }
 for(const scene of ['prologue','tavern']){
  await page.evaluate(key=>{pendingRun=null;key==='prologue'?prologue():book()},scene);
  for(const [w,h] of [[1000,999],[1001,1000],[1000,1001],[1001,1000],[1000,999]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);
   const info=await page.evaluate(()=>{
    const d=frames(2);return [d.layoutMode,d.popupCount,getComputedStyle(document.querySelector('.desk-camera')).perspective,document.body.dataset.stageLayout];
   });
   const mode=w>h?'desktop-book':scene==='tavern'?'portrait-tavern':'portrait-book';
   assert.equal(info[0],mode);assert.equal(info[3],mode);
   assert.equal(info[1],w>h?(scene==='tavern'?3:4):0);
   if(w>h)assert.equal(info[2],'none');
  }
 }
}
async function stress(page){
 await page.setViewportSize({width:760,height:480});
 await page.waitForTimeout(130);
 const metrics=await page.evaluate(async()=>{
  const history=[],coverHistory=[];
  for(let round=0;round<10;round++){
   r=null;pendingRun=null;cover();
   Stage.setQuality(round%2?'low':'high');
   for(let i=0;i<5;i++)Stage.resize(750+round*2+i*11,480+i*3);
   Stage.resize();
   frames(2);openBookFromCover();frames(11);
   check(!Stage.getDebugState().transitionActive,'stuck cover');
   book({flip:'enter'});frames(10);
   loading();frames(2);
   await deploy(round%3);
   Stage.turnPage(null,null,{mode:'arrive',duration:.35});
   frames(5);
   const ready=Stage.getDebugState();
   check(ready.precompiled&&ready.leafKeys.some(k=>k.startsWith('vp:battleVista:')),'missing viewport texture');
   check(ready.leafKeys.filter(k=>k.startsWith('openHalves:')).length===2,'spread pair missing');
   for(let i=0;i<5;i++){
    volley(i);
    const v=frames();
    check(v.activeTrails===16&&v.drawCalls===3,'volley '+JSON.stringify(v));
    const before=rendererUnderTest.info.programs.length;
    check(Stage.playUltimateCard({id:r.party[i%3].id}),'unexpected DOM fallback');
    const peak=frames(3);
    check(peak.shards===(round%2?10:16)&&peak.drawCalls<=6,'shatter '+JSON.stringify(peak));
    check(rendererUnderTest.info.programs.length===before,'first-cast shader compile');
    frames(6);
    Stage.stepBattleClock(i+1,false,1);
    check(!frames().ultActive,'stuck ultimate');
   }
   const d=Stage.getDebugState();
   check(d.rawImages<=18&&d.textures<=24&&d.leafTextures<=11&&d.memory.textures<=24&&d.memory.geometries<=9,'unbounded '+JSON.stringify(d));
   check(!d.retiredLeaves&&!d.activeTrails&&!d.transientFX,'effect leak');
   history.push([d.textures,d.leafTextures,d.memory.geometries,d.memory.textures]);
   Stage.resize(820,420);
   check(!Stage.getDebugState().leafKeys.some(k=>k.startsWith('vp:')),'stale viewport');
   Stage.resize();
   r=null;cover();
   const clean=frames();
   check(!clean.imageKeys.some(k=>/vista-|battle-portraits/.test(k)),'retained combat images');
   coverHistory.push([clean.memory.textures,clean.memory.geometries,clean.rawImages]);
  }
  const stable=history.slice(2).every((row,i)=>row.every((n,j)=>n<=history[i%2][j]));
  check(stable,'growing GPU caches: '+JSON.stringify(history));
  check(coverHistory.every(row=>row.every((v,i)=>v<=coverHistory[0][i])),'cover leak '+JSON.stringify(coverHistory));
  // Change the bucket during a live page turn without flushing the cache via a quality change.
  await deploy();
  for(let i=0;i<6;i++){
   Stage.turnPage(null,null,{mode:'arrive',duration:.35});
   frames();
   Stage.resize(900+i*60,480);
   const live=Stage.getDebugState();
   check(live.retiredLeaves>0&&!live.leafKeys.some(k=>k.startsWith('vp:')),'live turn eviction');
   const done=frames(5);
   check(!done.retiredLeaves&&done.memory.textures<=24,'retained turn textures');
  }
  await deploy(1);
  check(!Stage.getDebugState().imageKeys.includes('assets/vista-woods.webp'),'previous chapter retained');
  r=null;cover();Stage.resize();frames(2);
  let queries=0,reads=0;
  const select=document.querySelector,box=Element.prototype.getBoundingClientRect;
  document.querySelector=function(...args){queries++;return select.apply(this,args)};
  Element.prototype.getBoundingClientRect=function(){reads++;return box.call(this)};
  try{frames(8)}finally{document.querySelector=select;Element.prototype.getBoundingClientRect=box}
  check(queries===0&&reads===0,'ambient layout polling '+queries+'/'+reads);
  for(const q of ['low','high']){
   Stage.setQuality(q);frames(2);
   const a=Stage.getDebugState().frameCount;
   const diff=frames(144,1000/144).frameCount-a;
   check(Math.abs(diff-(q==='low'?30:60))<=1,'frame pacing '+q+' '+diff);
  }
  for(const key of ['cards','finale']){
   Stage.setScene(key);
   const count=Stage.getDebugState().frameCount;
   check(frames(4).frameCount===count&&!Stage.getDebugState().ambientRunning,'static draw');
  }
  cover();frames();
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
  check(!frames().ambientRunning,'hidden stage');
  delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  check(frames().ambientRunning,'visibility resume');
  Stage.burstWaxSeal({rect:rect('.wax-seal-hit')});frames();
  const late=Stage.preload(['assets/battle-portraits/hunter-normal.webp']);
  Stage.dispose();await late;
  const d=Stage.getDebugState();
  check(!d.textures&&!d.rawImages&&!d.leafTextures&&!d.transientFX&&!d.activeTrails&&!d.ambientRunning,'dispose incomplete');
  check(!rendererUnderTest.info.memory.textures&&!rendererUnderTest.info.memory.geometries,'renderer memory leak');
  for(const row of Object.values(peaks)){
   row.samples.sort((a,b)=>a-b);
   row.p95Ms=+row.samples[Math.ceil(row.samples.length*.95)-1].toFixed(2);
   delete row.samples;
  }
  return {history,cover:coverHistory[0],peaks,disposed:d.memory};
 });
 console.log(JSON.stringify(metrics));
 for(const [key,row] of Object.entries(metrics.peaks)){
  // CPU time to submit a drawn frame, including software WebGL backpressure. GPU completion is asynchronous.
  assert.ok(row.frames>0&&row.p95Ms<=50&&row.cpuMs<1000,'stalled frame '+key);
  if(key!=='transition')assert.ok(row.calls<=(key==='ultimate'?6:3),key+': '+row.calls);
 }
}
async function fallbacks(browser){
 // Also exercise native rAF and a real context loss mid-turn where the extension is exposed.
 const live=await newPage(browser,{real:true});
 await live.waitForFunction(()=>Stage.getDebugState().frameCount>=3);
 const pausedAt=await live.evaluate(()=>{
  openSettings();
  return Stage.getDebugState().frameCount;
 });
 await live.waitForTimeout(140);
 assert.equal(await live.evaluate(()=>Stage.getDebugState().frameCount),pausedAt);
 await live.evaluate(()=>D.close());
 await live.waitForFunction(n=>Stage.getDebugState().frameCount>n,pausedAt);
 await live.evaluate(()=>{
  prologue();
  window.turnDone=0;
  Stage.turnPage(null,null,{mode:'enter',onDone:()=>window.turnDone++});
  if(!Stage.getDebugState().transitionActive)throw Error('turn did not start');
  const canvas=document.querySelector('#stage-canvas');
  const lose=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
  if(lose)lose.loseContext();
  else canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
 });
 await live.waitForFunction(()=>Stage.mode==='fallback'&&document.querySelector('.book-flip-canvas'));
 await live.waitForFunction(()=>window.turnDone===1&&!document.querySelector('.book-flip-canvas'));
 await live.close();
 const low=await newPage(browser,{cores:4,dpr:2});
 const read=page=>page.evaluate(()=>Stage.getDebugState());
 assert.equal((await read(low)).quality,'low');
 assert.equal((await read(low)).viewport.dpr,1.25);
 await low.evaluate(()=>{frames();openSettings()});
 assert.equal((await read(low)).ambientRunning,false);
 const key=low.locator('[data-cmd="stage-quality"]');
 await key.click();
 assert.equal((await read(low)).quality,'high');
 await low.reload();
 assert.equal((await read(low)).quality,'high');
 await low.evaluate(()=>openSettings());await key.click();await low.reload();
 assert.equal(await low.evaluate(()=>localStorage.getItem('paper-dawn/stage-quality')),'low');
 await low.close();
 const reduced=await newPage(browser,{reduced:true,memory:4});
 assert.equal((await read(reduced)).quality,'low');
 assert.equal(await reduced.evaluate(()=>{const a=frames(2);return !a.ambientRunning&&frames(20).frameCount===a.frameCount}),true);
 await reduced.close();
 for(const noGL of [false,true]){
  const page=await newPage(browser,{noGL});
  if(!noGL){
   await page.evaluate(async()=>{
    await deploy();
    const file='assets/battle-portraits/hunter-ultimate.webp';
    window.StageInlinePortraits={...window.StageInlinePortraits};delete window.StageInlinePortraits[file];
    if(Stage.playUltimateCard({id:'hunter'}))throw Error('missing inline art accepted');
   });
   await domUltimate(page);
   await page.evaluate(()=>{r=null;cover();frames();document.querySelector('#stage-canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))});
  }
  assert.equal((await read(page)).mode,'fallback');
  assert.equal(await page.locator('.wax-ring').evaluate(el=>getComputedStyle(el).opacity!=='0'),true);
  await page.evaluate(()=>{prologue();Stage.turnPage(null,null,{mode:'enter'})});
  assert.equal(await page.locator('.book-flip-canvas').count(),1);
  await page.evaluate(()=>{
   pendingRun=P.startSquad('hunter',['hunter','warden','ember']);showLoadingPage();cancelAnimationFrame(loadingRaf);
   applyLoadingProgress(document.querySelector('.book-loading'),42);
  });
  await page.waitForTimeout(180);
  assert.ok(await page.locator('.loading-bar-spark').evaluate(el=>Number(getComputedStyle(el).opacity)>0));
  await domUltimate(page);
  await page.close();
 }
}
async function domUltimate(page){
 const at=await page.evaluate(()=>{
  r=P.startSquad('hunter',['hunter','warden','ember']);field(true);cancelAnimationFrame(tick);
  const a=b.units[0],q=b.units.find(u=>!u.ally);
  feedback({u:a.key,v:q.key,action:'ult',kind:'ult',at:0,src:a,dst:q});
  return [1.5,2.05].map(t=>{visual=t;sync();return document.querySelector('.slot').classList.contains('ulting')});
 });
 assert.deepEqual(at,[true,false]);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await newPage(browser);
  await matrix(page);
  await stress(page);
  await page.close();
  await fallbacks(browser);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
