'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.MECH_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,level] of [[1440,950,5],[390,844,1]]){
   const page=await browser.newPage({viewport:{width,height}}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));await page.goto(url);
   if(process.env.MECH_SHOTS)await page.exposeFunction('mechBeforeDestruction',()=>page.screenshot({path:process.env.MECH_SHOTS+'-pair-'+width+'.png'}));
   const result=await page.evaluate(async level=>{
    r=P.startSquad('tinkerer',['tinkerer','cleric','paladin']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='tinkerer'),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:100000,max:100000,reach:20,cd:200,skill:200});
    Object.assign(u,{x:2.6,y:4.6,skills:[5,5,level]});
    Object.assign(b.units[1],{x:1.5,y:4.8});Object.assign(b.units[2],{x:3.5,y:4.8});
    foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.13,y:3.2-i*.65}));
    const cues=new Set(),pixels={},poses=new Set(),points=new Map(),events=[];
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const fx of present)fx.follow?.();
      const canvas=document.querySelector('.battle-ink');
      const active=canvas?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(active.length&&Math.round(b.time*20)%3===1){
       const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       let n=0;for(let j=3;j<data.length;j+=64)if(data[j]>40)n++;
       for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
      }
      for(const el of document.querySelectorAll('[data-mech=tower]')){
       poses.add(el.dataset.mechPose);(points.get(el.id)||points.set(el.id,new Set()).get(el.id)).add(el.style.left+':'+el.style.top);
      }
     }
    }
    u.cd=u.skill=0;run(.95);u.cd=0;u.skill=200;u.rage=100;run(2.8);
    const tower=document.querySelector('[data-mech=tower] .mech-head img'),guard=document.querySelector('[data-mech=guard] img');
    await Promise.all([tower.decode(),guard.decode()]);
    const art=[tower.naturalWidth,guard.naturalWidth];
    const rect=el=>el.getBoundingClientRect();
    const hero=document.querySelector('#u'+b.units[2].key),baseline=rect(hero.querySelector('.actor>img')).height;
    const footprint=[...document.querySelectorAll('.mech-unit')].map(el=>{
     const body=rect(el.querySelector('.mech-body')),unit=rect(el),life=rect(el.querySelector('.life'));
     const sprite=el.querySelector('.mech-base');
     return {h:body.height,ratio:body.width/body.height,artRatio:sprite.naturalWidth/sprite.naturalHeight,
      xError:Math.abs(body.left+body.width/2-unit.left-unit.width/2),baseError:Math.abs(unit.bottom-body.bottom),
      healthGap:body.top-life.bottom};
    });
    if(footprint.some(x=>!Number.isFinite(x.artRatio))){
     await Promise.all([...document.querySelectorAll('.mech-base')].map(im=>im.decode()));
     footprint.forEach((x,i)=>{const im=document.querySelectorAll('.mech-base')[i];x.artRatio=im.naturalWidth/im.naturalHeight;});
    }
    if(window.mechBeforeDestruction)await window.mechBeforeDestruction();

    const g=b.units.find(q=>q.summon==='guard');g.hp=1;foes[0].cd=0;foes[0].skill=200;foes[0].rage=0;run(4.1);
    return {cues:[...cues],pixels,poses:[...poses],art,towers:points.size,fixed:[...points.values()].every(s=>s.size===1),baseline,footprint,slots:document.querySelectorAll('.slot').length,events:events.filter(e=>e.kind==='hit'&&b.units[e.u]?.summon==='tower').length,width:document.documentElement.scrollWidth};
   },level);
   for(const cue of ['mech-deploy','mech-taunt','mech-shot','mech-muzzle','mech-impact','mech-burst'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>0,cue+': '+JSON.stringify(result));
   assert.ok(result.baseline>0);
   for(const m of result.footprint){
    assert.ok(m.h*.98>=result.baseline,'opaque art should match or exceed a neutral hero '+JSON.stringify({m,baseline:result.baseline}));
    assert.ok(Math.abs(m.ratio-m.artRatio)<.004,'preserve art aspect ratio');
    assert.ok(m.xError<1&&m.baseError<1&&m.healthGap>0,'feet, health and center stay anchored '+JSON.stringify(m));
   }
   assert(result.art.every(x=>x>0));assert(result.poses.includes('aim')&&result.poses.includes('recoil')&&result.poses.includes('return'));
   assert(result.fixed&&result.events>0);assert.equal(result.towers,level===5?2:1);assert.equal(result.slots,3);
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   if(process.env.MECH_SHOTS)await page.screenshot({path:process.env.MECH_SHOTS+'-live-'+width+'.png'});
   await page.goto(new URL('mechanical-review.html',url).href);
   assert(await page.locator('article').count()===2);
   await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(process.env.MECH_SHOTS)await page.screenshot({path:process.env.MECH_SHOTS+'-cards-'+width+'.png'});
   console.log(width+'px live constructs: isolated art, standstill, turret aim/recoil, real projectile and blast, separate card page PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
