'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));
   await page.goto(pathToFileURL(path.join(__dirname,width===390?'en.html':'index.html')).href+'?balance=official');
   const copy=await page.evaluate(()=>[0,1,2].map(slot=>JSON.stringify(PaperSkillCopy.brief(P.heroBudget,'ember',slot,0))));
   assert.match(copy[0],width===390?/50%.*2s/:/2秒.*50%/);assert.match(copy[1],/175%/);assert.match(copy[2],/2.5/);
   const result=await page.evaluate(()=>{
    r=P.startSquad('ember',['ember','druid','blossom']);
    field(true);cancelAnimationFrame(tick);
    const a=b.units[0];for(const u of b.units)Object.assign(u,{hp:100000,max:100000,cd:200,skill:200});
    Object.assign(a,{x:2.6,y:5,cd:0,rage:100});
    let wave,started;const run=()=>{b.step();for(const e of b.events){if(e.kind==='firewave')wave=e;if(e.kind==='ult'&&e.u===a.key)started=e.at;feedback(e);}};
    while(!wave&&b.time<2)run();
    if(!wave)throw Error('expected fire wave');
    const board=document.querySelector('.board'),world=board.closest('.world');
    const projected=pos=>{const bb=board.getBoundingClientRect(),wb=world.getBoundingClientRect();return (bb.left-wb.left+xy(pos)[0]*bb.width/100)/wb.width*100;};
    const seek=t=>{visual=t;paint();sync();for(const f of present)f.follow?.();return +(world.querySelector('[data-ember-fx=wave]')?.dataset.front);};
    seek(wave.at);
    const actual=seek(wave.at+wave.travel);
    return {actual,expected:projected(wave.dst),expectedTravel:(wave.src.y-wave.dst.y)/P.heroBudget.rules.emberWaveSpeed,actualTravel:wave.travel,windup:wave.at-started};
   });
   assert.ok(Math.abs(result.actual-result.expected)<.5,JSON.stringify(result));
   assert.ok(Math.abs(result.actualTravel-result.expectedTravel)<1e-8);
   assert.ok(Math.abs(result.windup-.62)<1e-8);
   assert.deepEqual(errs,[]);
   await page.close();
   console.log(width+'px: fire animation reaches the full battle edge on the accelerated simulation clock');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
