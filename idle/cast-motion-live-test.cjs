'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const target=process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--allow-file-access-from-files']});
 try{
  for(const [width,height,mode] of [[1440,900,'no-preference'],[390,844,'reduce']]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:mode}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto(target);
   const stats=await page.evaluate(()=>{
    const ids=P.ids,slots=['leader','passive','skill','ult'],phases=['windup','release','impact'],c=document.createElement('canvas');
    c.width=300;c.height=220;const ink=c.getContext('2d',{willReadFrequently:true});
    const samples=[],allTypes=new Set;
    for(const id of ids)for(const slot of slots){
     const skin=PaperCastMotion.profile(id,slot),sigs=new Set;allTypes.add(skin.type);
     for(const phaseName of phases)for(const age of [.22,.64]){
      ink.clearRect(0,0,300,220);
      if(!PaperCastMotion.paint(ink,skin,{p:[155,120],from:[72,116],to:[240,118],body:110,age,duration:1,key:13,low:false,still:false,phaseName,move:true}))throw Error('unable to paint '+id+' '+slot);
      const pixels=ink.getImageData(0,0,300,220).data;
      let hash=23,painted=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]){hash=Math.imul(hash,31)+j+pixels[j]|0;painted++;}
      if(painted<100)throw Error('empty frame: '+[id,slot,phaseName,age,painted].join('/'));
      sigs.add(hash);
     }
     samples.push(sigs.size);
    }
    r=P.startSquad('ember',['ember','cleric','paladin']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const all=b.units;for(const u of all)Object.assign(u,{hp:20000,max:20000,cd:200,skill:200,reach:99});
    const hero=all[0],priest=all[1],foe=all.find(u=>!u.ally),foeSkill=P.enemies.cards[foe.id].skill;
    hero.rage=100;hero.cd=0;hero.x=2.6;hero.y=5;foe.x=2.6;foe.y=3;
    priest.cd=0;priest.hp=5000;
    // Trigger a real enemy ultimate and player ultimate, not hand-authored playback events.
    foe.rage=100;foe.cd=0;
    let previous=0;const events=[],names=new Set();
    for(let j=0;j<50;j++){
     b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();
     for(const effect of present)effect.follow?.();
     const panel=document.querySelector('.battle-ink');for(const cue of panel?.dataset.inkCues?.split(' ')??[])if(cue)names.add(cue);
     if(panel)previous++;
    }
    return {samples,types:allTypes.size,names:[...names],ticks:previous,events:events.map(e=>e.kind),foeSkill:foeSkill.kind};
   });
   assert.equal(stats.samples.length,72);assert.equal(stats.types,18);
   assert.ok(stats.samples.every(n=>n===6),'all profiles animate throughout all three phases');
   assert.ok(stats.names.includes('cast-motion-leader-release')&&stats.names.includes('cast-motion-ult-windup')&&stats.names.includes('cast-motion-ult-release')&&stats.names.includes('cast-motion-ult-impact'),JSON.stringify(stats.names));
   assert.ok(stats.names.includes('cast-motion-passive-impact'),JSON.stringify(stats.names));
   assert.ok(stats.names.some(x=>x.startsWith('enemy-motion-cast-'))&&stats.names.some(x=>x.startsWith('enemy-motion-impact-')),JSON.stringify(stats.names));
   assert.ok(stats.events.includes('firewave')&&stats.ticks>12);
   assert.deepEqual(errors,[]);
   await page.close();console.log(width,mode,'72 profiles × 3 animated phases, live allied/enemy cue routing and original fire wave');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
