'use strict';
const assert=require('node:assert/strict'), path=require('node:path');
const {pathToFileURL}=require('node:url'), {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'});
   const issues=[];page.on('pageerror',e=>issues.push(e.message));
   await page.goto(process.env.DUO_LIVE_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   const observed=await page.evaluate(()=>{
    const events=[];
    function scene(leader){
     r=P.startSquad(leader,[leader,...['hunter','warden','paladin'].filter(id=>id!==leader)]);
     field(true);cancelAnimationFrame(tick);
     const foe=b.units.filter(u=>!u.ally);
     foe.forEach((u,i)=>Object.assign(u,{x:2+i*.75,y:1.8,hp:1000+i*100,max:1000+i*100,cd:200,skill:200,reach:20}));
     b.units.filter(u=>u.ally).forEach((u,i)=>Object.assign(u,{x:2+i*.75,y:3.3,cd:200,skill:200}));
     const run=(s)=>{
      while(b.time<s-1e-7){
       b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();
       for(const layer of present)layer.follow?.();
      }
     };
     return {run,hunter:b.units.find(u=>u.id==='hunter'),warden:b.units.find(u=>u.id==='warden'),paladin:b.units.find(u=>u.id==='paladin')};
    }
    const h=scene('hunter');h.run(.05);
    const haste=!!document.querySelector('#u'+h.hunter.key+' [data-status=haste]');
    const hasteArt=!!document.querySelector('[data-ink-cues~="hunter-haste"]');
    h.hunter.cd=0;h.hunter.skill=20;h.hunter.rage=100;h.run(.35);
    const windup=document.querySelector('#u'+h.hunter.key+' .motion-frame')?.dataset.motion==='charge';
    h.run(.80);
    const shot=document.querySelector('[data-skill-fx="duo-rain-arrow"]');
    const highlight=!!document.querySelector('[data-ink-cues~="hunter-bow-twang"]');
    const trajectory=shot?.getAnimations()[0]?.effect?.getKeyframes().length;
    const release=document.querySelector('#u'+h.hunter.key+' .motion-frame')?.dataset.sheet==='rain-release';
    h.run(1.2);
    const rain=events.filter(e=>e.kind==='rain-arrow').length;
    const rainArt=!!document.querySelector('[data-skill-fx="duo-rain-arrow"]');
    const rainLanding=!!document.querySelector('[data-ink-cues~="hunter-rain-land"]');
    h.run(2.8);h.hunter.cd=0;h.hunter.skill=0;h.run(3.5);
    const piercing=events.some(e=>e.kind==='pierce-arrow');
    const pierceArt=!!document.querySelector('[data-skill-fx="duo-pierce-arrow"]');
    const w=scene('warden');w.run(.05);
    const stealth=document.querySelector('#u'+w.paladin.key+' [data-status=stealth] b')?.textContent;
    const rangedStealth=document.querySelector('#u'+w.hunter.key+' [data-status=stealth] b')?.textContent;
    const ownStealth=document.querySelector('#u'+w.warden.key+' [data-status=stealth] b')?.textContent;
    w.warden.cd=0;w.warden.skill=0;w.run(.75);
    const shadow=events.some(e=>e.kind==='teleport');
    const arriveArt=!!document.querySelector('[data-ink-cues~="warden-step"]');
    w.run(1.05);const nextStealth=document.querySelector('#u'+w.hunter.key+' [data-status=stealth] b')?.textContent;
    w.run(6.05);const expiredStealth=document.querySelectorAll('[data-status=stealth]').length;
    return {haste,hasteArt,rain,rainArt,windup,highlight,trajectory,release,rainLanding,piercing,pierceArt,stealth,ownStealth,rangedStealth,nextStealth,expiredStealth,shadow,arriveArt,width:document.documentElement.scrollWidth};
   });
   assert.deepEqual(observed,{haste:true,hasteArt:true,rain:8,rainArt:true,windup:true,highlight:true,trajectory:width===390?3:13,release:true,rainLanding:true,piercing:true,pierceArt:true,stealth:'60%',ownStealth:'60%',rangedStealth:'60%',nextStealth:'50%',expiredStealth:0,shadow:true,arriveArt:true,width});
   assert.deepEqual(issues,[]);
   await page.close();
   console.log('Actual duel skill gameplay events and DOM cues',width,'PASS');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
