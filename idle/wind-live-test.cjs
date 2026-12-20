'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.WIND_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1440,950],[390,844]]){
   const page=await browser.newPage({viewport:{width,height}}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));
   await page.goto(url);
   const result=await page.evaluate(async()=>{
    r=P.startSquad('stormcaller',['stormcaller','cleric','ember']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='stormcaller'),enemy=b.units.filter(q=>!q.ally);
    for(const q of b.units){Object.assign(q,{hp:50000,max:50000,reach:20,cd:200,skill:200});}
    Object.assign(u,{x:2.6,y:4.6,skills:[5,1,5]});
    enemy.forEach((q,i)=>Object.assign(q,{x:2.6+i*.15,y:2.8-i*.55,rage:20}));
    const cues=new Set(),events=[],pixels={},bounds={};
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const fx of present)fx.follow?.();
      const canvas=document.querySelector('.battle-ink');
      const active=canvas?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(active.length&&Math.round(b.time*20)%3===1){
       const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       let n=0;for(let j=3;j<data.length;j+=64)if(data[j]>48)n++;
       for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
      }
      if(active.includes('wind-opening'))bounds.opening=canvas.getBoundingClientRect().width;
     }
    }
    run(.55);
    const haste=document.querySelectorAll('[data-status=haste]').length;
    const slow=document.querySelectorAll('[data-status=moveSlow]').length;
    u.cd=0;u.skill=0;run(1.75);
    const attack=document.querySelector('[data-status=attackSlow]');if(attack)await attack.decode();
    const suppress=document.querySelector('[data-status=rageSuppressed]');if(suppress)await suppress.decode();
    const icons=[attack?.naturalWidth||0,suppress?.naturalWidth||0];
    u.cd=0;u.skill=200;u.rage=100;run(5.55);
    return {cues:[...cues],pixels,bounds,icons,haste,slow,kinds:events.filter(e=>e.u===u.key).map(e=>e.kind),width:document.documentElement.scrollWidth};
   });
   for(const cue of ['wind-opening','wind-haste','wind-slow','wind-attack-slow','wind-line','wind-knock','wind-vortex','wind-burst','wind-exhaust']){
    assert(result.cues.includes(cue)&&result.pixels[cue]>0,cue+': '+JSON.stringify(result));
   }
   assert.equal(result.haste,3);assert.equal(result.slow,3);assert(result.icons.every(x=>x>0));
   assert(result.bounds.opening>=width);assert.equal(result.width,width);
   assert(result.kinds.includes('wind-drain')&&result.kinds.includes('stun'));assert.deepEqual(errs,[]);
   console.log(width+'px live Stormcaller cues, actual engine effects, status images and no overflow PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
