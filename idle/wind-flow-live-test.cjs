'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME||undefined,args:pack?pack.args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const [width,motion] of [[1440,'no-preference'],[390,'reduce']]){
   const page=await browser.newPage({viewport:{width,height:850},reducedMotion:motion}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const base='https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
   if(process.env.STAGED_WIND_TEST)await page.route(base+'**',async route=>{
    const rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
   });
   await page.goto((process.env.GAME_URL||base+'index.html')+'?balance=official',{waitUntil:'domcontentloaded'});
   const result=await page.evaluate(async()=>{
    const materials=PaperMaterialVFX;await Promise.all(materials.warmParty(['stormcaller']).map(i=>i.decode()));
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const sample=(t)=>{
     c.clearRect(0,0,800,500);
     const f={cue:'wind-line',id:'stormcaller',key:7,age:t,duration:1.5,phase:t/1.5,p:[500,250],from:[100,250],to:[700,250],rX:160,rY:100,body:130,worldLength:3,worldWidth:2,dir:1,still:matchMedia('(prefers-reduced-motion: reduce)').matches,low:false,w:800,h:500};
     // Use a stationary foot reference for the procedural layer, then compare
     // actual local shape and intensity across successive times.
     c.save();PaperLiveInk.wind(c,f);c.restore();c.save();materials.draw(c,f);c.restore();
     const d=c.getImageData(0,0,800,500).data;let n=0,s=0,k=0;
     for(let j=3;j<d.length;j+=4){if(d[j]>15)n++;s+=d[j];k+=(j%997)*d[j]}
     return [n,s,k];
    };
    const samples=[.30,.52,.74,.96].map(sample);
    // Actual combat, real event geometry and draw activity.
    r=PaperSkillPreview.create(P,'stormcaller','skill',0);field(true);cancelAnimationFrame(tick);
    const u=PaperSkillPreview.arrange(b,'stormcaller','skill');u.skill=0;u.cd=0;
    const cues=[],events=[],seen=new Set();const add=PaperBattleInk.add;
    PaperBattleInk.add=(board,props)=>{if(props.cue==='wind-line')cues.push({from:props.from,to:props.to,length:props.worldLength,width:props.worldWidth,moving:props.moving,duration:props.end-props.t});return add(board,props)};
    for(let i=0;i<100;i++){
     b.step(1/30);b.events.forEach(e=>{events.push(e.kind);feedback(e)});visual=b.time;paint();sync();
     if(i===2){u.skill=200;u.cd=200}
     const data=document.querySelector('.battle-ink')?.dataset.inkCues||'';data.split(' ').forEach(q=>seen.add(q));
    }
    return {samples,cues,events,seen:[...seen]};
   });
   assert.equal(result.cues.length,1);
   assert.equal(result.cues[0].length,3);assert.equal(result.cues[0].width,2);
   assert.equal(result.cues[0].moving,true);assert.notDeepEqual(result.cues[0].from,result.cues[0].to);
   assert(result.seen.includes('wind-line')&&result.seen.includes('material:wind-line'));
   assert(result.samples.every(x=>x[0]>100));assert.equal(new Set(result.samples.map(x=>x.join(','))).size,4);
   assert.deepEqual(errors,[]);
   console.log(width+'px '+motion+': true moving ray, projected 3×2 extent, four distinct flowing-material frames.');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
