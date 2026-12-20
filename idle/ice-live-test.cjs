'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.ICE_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,level] of [[1440,950,5],[390,844,1]]){
   const page=await browser.newPage({viewport:{width,height}}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));await page.goto(url);
   const result=await page.evaluate(async level=>{
    r=P.startSquad('frostmage',['frostmage','paladin','cleric']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='frostmage'),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:50000,max:50000,reach:20,cd:200,skill:200});
    Object.assign(u,{x:2.6,y:4.6,skills:[5,level,level]});
    foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.15,y:2.8-i*.55}));
    const cues=new Set(),pixels={},events=[];
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const fx of present)fx.follow?.();
      const canvas=document.querySelector('.battle-ink');
      const active=canvas?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(active.length&&Math.round(b.time*20)%3===1){
       const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       let n=0;for(let j=3;j<data.length;j+=64)if(data[j]>35)n++;
       for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
      }
     }
    }
    run(.05);
    if(level===1){u.cd=u.skill=0;run(.1);}
    u.cd=u.skill=200;run(2);
    const chill=document.querySelector('[data-status=chill] img'),cool=document.querySelector('[data-status=iceCooling]');
    await Promise.all([chill?.decode(),cool?.decode()]);
    const icons=[chill?.naturalWidth||0,cool?.naturalWidth||0];
    const stacks=document.querySelector('[data-status=chill] b')?.textContent;
    u.cd=0;u.skill=200;u.rage=100;run(5.2);
    const anchored=!!u.iceChannel&&document.querySelector('#u'+u.key+' .motion-frame').dataset.motion==='cast'&&!u.walk;
    const frozen=!!document.querySelector('[data-status=frozen]');
    run(10.35);
    const ended=!u.iceChannel&&!document.querySelector('[data-ink-cues~="ice-field"]');
    return {cues:[...cues],pixels,icons,anchored,frozen,stacks,ended,ticks:events.filter(e=>e.u===u.key&&e.kind==='ice-field-tick').length,width:document.documentElement.scrollWidth};
   },level);
   for(const cue of ['ice-field','ice-field-tick','ice-chill','ice-freeze','ice-shatter','ice-cooling','ice-cooling-tick'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>0,cue+': '+JSON.stringify(result));
   assert(result.icons.every(x=>x>0));assert(result.anchored&&result.frozen&&result.ended);
   assert.equal(result.stacks,level===5?'32':'16');assert.equal(result.ticks,(level===5?7:5)*3);
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   console.log(width+'px actual ice casts: '+(level===5?7:5)+' field ticks per enemy, hold pose, HUD, crystalline freeze and shatter PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
