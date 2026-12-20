'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.AXE_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));await page.goto(url);
   assert.equal(await page.evaluate(()=>typeof PaperLiveInk.axeman),'function');
   await page.evaluate(()=>{
    r=P.startSquad('axeman',['axeman','cleric','paladin']);r.enemySeed=23;
    r.party.find(q=>q.id==='axeman').skills=[5,5,5];
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='axeman'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units){
     Object.assign(q,{hp:100000,max:100000,cd:200,skill:200,rage:0,reach:q===u?1.45:20});
     shown[q.key].hp=q.hp;
    }
    Object.assign(u,{x:2.60,y:4.50,hp:48000,power:60});shown[u.key].hp=u.hp;
    Object.assign(friends[0],{x:1.15,y:5.58});Object.assign(friends[1],{x:4.05,y:5.70});
    foes.forEach((q,i)=>Object.assign(q,{x:[2.60,1.80,4.10][i],y:[3.70,1.75,.90][i]}));
    const events=[],cues=new Set(),pixels={},spinFrames=[],bodyFacings=new Set();
    const real=PaperLiveInk.axeman;
    PaperLiveInk.axeman=(ctx,f)=>{
     if(f.cue==='axe-spin'){
      const score=xy(u),br=document.querySelector('.board').getBoundingClientRect();
      spinFrames.push({time:b.time,draw:f.p,actual:[score[0]*br.width/100,score[1]*br.height/100]});
     }
     return real(ctx,f);
    };
    const sprite=()=>document.querySelector('[data-hero=axeman].unit');
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const f of present)f.follow?.();
      const actor=sprite();
      if(actor.classList.contains('is-axe-spinning'))bodyFacings.add(actor.querySelector('.motion-frame').dataset.facing);
      const cv=document.querySelector('.battle-ink'),active=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(!active.length)continue;
      const dat=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let n=0;for(let j=3;j<dat.length;j+=64)if(dat[j]>48)++n;
      for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    function cast(kind){
     u.rage=kind==='ult'?100:0;u.cd=0;u.skill=kind==='skill'?0:200;run(b.time+.05);u.cd=200;
    }
    cast('skill');run(1.15);
    foes[0].y=2.20;
    const before=xy(u)[0];
    cast('ult');
    const first=events.find(e=>e.kind==='axeSpin');
    run(first.at+.83);
    window.axeProof={finish:()=>{
     run(first.at+2.13);
     const damaging=events.filter(e=>e.kind==='axeSpinTick').map(e=>e.at);
     const poseAtEnd=sprite().classList.contains('is-axe-spinning');
     cast('ult');const second=events.filter(e=>e.kind==='axeSpin').at(-1);
     run(second.at+.54);u.stun=b.time+1.55;run(b.time+.20);
     const interrupted=!sprite().classList.contains('is-axe-spinning')&&!document.querySelector('.battle-ink')?.dataset.inkCues?.split(' ').includes('axe-spin');
     run(b.time+1.42);
     return {screen:document.documentElement.scrollWidth,first,damaging,poseAtEnd,bodyFacings:[...bodyFacings],move:xy(u)[0]-before,interrupted,
      secondTicks:events.filter(e=>e.kind==='axeSpinTick'&&e.at>=second.at).length,
      slices:events.filter(e=>e.kind==='axeCleave').length,
      validAnchors:spinFrames.every(f=>Math.abs(f.draw[0]-f.actual[0])<.001&&Math.abs(f.draw[1]-f.actual[1])<.001),spinFrames:spinFrames.length,
      cues:[...cues],pixels};
    }};
   });
   if(process.env.AXE_SHOTS)await page.screenshot({path:process.env.AXE_SHOTS+'-'+width+'.png'});
   const result=await page.evaluate(()=>window.axeProof.finish());
   for(const cue of ['axe-windup','axe-cleave','axe-spin','axe-spin-tick','axe-lifesteal'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>2,cue+': '+JSON.stringify(result));
   assert.equal(result.first.radius,1.8);assert.equal(result.first.duration,2);
   assert.deepEqual(result.damaging.map(t=>Math.round((t-result.first.at)*100)/100),[.5,1,1.5,2]);
   assert.equal(result.slices,1);assert(result.move>10);assert(result.validAnchors&&result.spinFrames>30);
   assert.equal(result.bodyFacings.length,width===1440?2:1);
   assert(!result.poseAtEnd&&result.interrupted&&result.secondTicks===1);
   assert.equal(result.screen,width);assert.deepEqual(errs,[]);
   console.log(width+'px: heavy cut and true four-beat moving spin, grounded facing, HP cue, hard-stop cleanup, actual render pixels PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
