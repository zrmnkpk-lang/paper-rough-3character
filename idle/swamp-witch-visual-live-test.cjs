'use strict';
// Real combat playback only: seeded encounters and three actual basic releases, no synthetic status events.
const A=require('assert/strict'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1360,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:850},deviceScaleFactor:1}),issues=[];
   page.on('pageerror',e=>issues.push(e.message));await page.goto((process.env.WITCH_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href)+'?balance=official');
   await page.waitForFunction(()=>typeof P!=='undefined'&&typeof feedback==='function');
   const summary=await page.evaluate(async({shots})=>{
    const knownSeeds={sparrow:4,rabbit:5,frog:9},capture={},seen=new Set(),forms=[],moves=[],ends=[],phases={},shotLaunch=[],snakeTargets=[],potionTargets=[],statusChecks=[],materialStats=[];
    const prep=async seed=>{
     r=P.startSquad('swordsman',['swordsman','bard','ember']);r.stage=19;r.enemySeed=seed;r.bossChoices=['ch1-boss-2',null,null];field(true);cancelAnimationFrame(tick);
     const witch=b.units.find(q=>q.id==='swamp-witch'),party=b.units.filter(q=>q.ally);
     for(const q of b.units){Object.assign(q,{hp:1e5,max:1e5,cd:1000,skill:1000,stun:0,rage:0,x:2.61,y:q.ally?4:1});if(q!==witch)q.reach=100;Object.assign(shown[q.key],{hp:q.hp,max:q.max});}
     witch.power=100;witch.x=2.61;witch.y=2;party.forEach((q,i)=>q.y=3+i*.5);
     const board=document.querySelector('.board');
     await Promise.all([...board.querySelectorAll('.unit img')].map(i=>i.decode()));
     await Promise.all(['frog','rabbit','sparrow','snake'].map(async n=>{const im=new Image();im.src='assets/combat-vfx/witch-'+n+'.webp?v=witch1';await im.decode();materialStats.push([n,im.naturalWidth,im.naturalHeight]);}));
     const sample=document.createElement('canvas');sample.width=120;sample.height=75;const ctx=sample.getContext('2d',{willReadFrequently:true});
     let events=[],adds=[];const add=PaperBattleInk.add;PaperBattleInk.add=(bo,fx)=>{adds.push({cue:fx.cue,from:fx.from,to:fx.to,key:fx.actorKey});return add(bo,fx)};
     function step(n=1){
      for(let i=0;i<n;i++){
       b.step(.05);events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();
       for(const f of present)f.follow?.();
       const c=board.querySelector('.battle-ink');if(!c)continue;
       const cues=c.dataset.inkCues.split(' ').filter(x=>x.startsWith('swamp-'));cues.forEach(x=>seen.add(x));if(!cues.length)continue;
       ctx.clearRect(0,0,120,75);ctx.drawImage(c,0,0,120,75);const data=ctx.getImageData(0,0,120,75).data;let n=0,h=0;
       for(let j=3;j<data.length;j+=4)if(data[j]>=35){n++;h=Math.imul(h,31)+j+data[j]|0;}
       if(n>6){for(const cue of cues){(phases[cue]??=[]).push(h);if(shots&&!capture[cue]&&n>30)capture[cue]=c.toDataURL('image/png');}}
      }
     }
     function cast(kind){witch.cd=0;witch.skill=kind==='skill'?0:999;witch.rage=kind==='ult'?100:0;step(1);witch.cd=1000;}
     return {witch,party,board,step,cast,events,adds,restore:()=>PaperBattleInk.add=add};
    };
    for(const [form,seed] of Object.entries(knownSeeds)){
     const {witch,party,board,step,cast,events,adds,restore}=await prep(seed);
     try{
      cast('basic');step(20);
      const e=events.find(e=>e.kind==='witchPolymorph'),q=party.find(v=>v.key===e?.v);
      if(!q)throw Error('No actual polymorph with seed '+seed);
      const el=board.querySelector('#u'+q.key),animal=el.querySelector('.witch-animal-form');
      await animal?.decode();
      const original=el.querySelector('.actor > img:not(.witch-animal-form)'),box=board.getBoundingClientRect(),rect=animal?.getBoundingClientRect(),root=xy(q);
      forms.push({form:e.animal,seen:el.dataset.animal,live:el.classList.contains('is-polymorphed'),originalHidden:getComputedStyle(original).visibility==='hidden',newVisible:getComputedStyle(animal).visibility==='visible',loaded:animal.naturalWidth,src:animal.getAttribute('src'),footGap:Math.abs(rect.bottom-(box.top+box.height*root[1]/100)),footCenter:Math.abs((rect.left+rect.width*.5)-(box.left+box.width*root[0]/100)),badge:!!el.querySelector('[data-status=polymorph]')});
      const shot=adds.find(f=>f.cue==='swamp-shot');shotLaunch.push({from:shot?.from,dst:shot?.to,foot:xy(witch),weapon:PaperNormalShot.source(witch)?.weapon});
      const oldY=q.y;q.reach=.7;q.y=4;q.cd=1000;step(7);
      moves.push({form,walk:q.walk||q.y<4,stillAnimal:el.dataset.animal===form,loc:(Math.abs(parseFloat(el.style.left)-xy(q)[0])<.001)});
      q.cd=1000;q.skill=1000;while(b.time<e.until+.10)step(1);
      ends.push({form,restored:!el.classList.contains('is-polymorphed')&&!el.querySelector('.witch-animal-form')&&!el.querySelector('[data-status=polymorph]'),event:events.some(x=>x.kind==='witchPolymorphEnd'&&x.v===q.key)});
      if(form==='frog'){
       cast('skill');step(21);
       const targets=events.filter(e=>e.kind==='witchSnake').map(e=>e.v);
       snakeTargets.push({targets,cues:adds.filter(f=>f.cue==='swamp-snake').map(f=>f.key)});
       statusChecks.push(...targets.map(key=>!!board.querySelector('#u'+key+' [data-status=witchVenom]')));
       cast('ult');step(42);
       const recipients=events.filter(e=>e.kind==='witchPotion');
       potionTargets.push({targets:recipients.map(e=>e.v).sort((a,b)=>a-b),cues:adds.filter(f=>f.cue==='swamp-potion-serve').map(f=>f.key).sort((a,b)=>a-b),boons:recipients.map(e=>e.boon),ticks:events.filter(e=>e.kind==='witchPotionTick').length});
       statusChecks.push(...recipients.map(e=>!!board.querySelector('#u'+e.v+' [data-status=witchPotion]')));
      }
     }finally{restore()}
    }
    return {seen:[...seen],forms,moves,ends,phases:Object.fromEntries(Object.entries(phases).map(([k,v])=>[k,new Set(v).size])),shotLaunch,snakeTargets,potionTargets,statusChecks,materialStats,capture};
   },{shots:!!process.env.WITCH_SHOTS});
   A.deepEqual(summary.forms.map(f=>f.form).sort(),['frog','rabbit','sparrow']);
   for(const f of summary.forms){A.equal(f.seen,f.form);A.ok(f.live&&f.originalHidden&&f.newVisible&&f.loaded>100&&f.badge,JSON.stringify(f));A.ok(f.src.includes('witch-'+f.form+'.webp'));A.ok(f.footGap<12&&f.footCenter<23,'Animal not grounded '+JSON.stringify(f));}
   A.ok(summary.moves.every(x=>x.walk&&x.stillAnimal&&x.loc),JSON.stringify(summary.moves));
   A.ok(summary.ends.every(x=>x.restored&&x.event),JSON.stringify(summary.ends));
   A.ok(summary.shotLaunch.every(x=>x.from&&x.weapon==='soulfire'&&x.from[1]<x.foot[1]-10),JSON.stringify(summary.shotLaunch));
   A.deepEqual(summary.snakeTargets[0].targets,summary.snakeTargets[0].cues);
   A.deepEqual(summary.potionTargets[0].targets,summary.potionTargets[0].cues);A.equal(summary.potionTargets[0].targets.length,3);A.ok(summary.potionTargets[0].ticks>=summary.potionTargets[0].targets.length);
   A.ok(summary.statusChecks.every(Boolean));A.ok(summary.materialStats.every(([_,w,h])=>w>250&&h>250));
   for(const cue of ['swamp-shot','swamp-contact','swamp-transmute','swamp-revert','swamp-snake','swamp-venom-tick','swamp-potion-serve','swamp-potion-mend']){A.ok(summary.seen.includes(cue),cue);A.ok(summary.phases[cue]>=2,cue+' has no varying actual pixels');}
   A.deepEqual(issues,[]);
   if(process.env.WITCH_SHOTS){fs.mkdirSync(process.env.WITCH_SHOTS,{recursive:true});for(const [cue,image] of Object.entries(summary.capture))fs.writeFileSync(path.join(process.env.WITCH_SHOTS,width+'-'+cue+'.png'),Buffer.from(image.split(',')[1],'base64'));}
   console.log(width+'px: three real animal transformations, valid feet, combat walking, status, restoration; staff shot; two real serpent targets and actual potion recipients/ticks with changing Canvas pixels');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
