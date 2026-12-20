'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url=process.env.ICE_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,reducedMotion,interruption] of [[1440,950,'no-preference',true],[390,844,'reduce',false]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
   const info=await page.evaluate(async(interrupt)=>{
    const atlas='assets/heroes/frostmage-ult-hold.webp?v=icehold1';
    r=P.startSquad('frostmage',['frostmage','paladin','cleric']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='frostmage'),foe=b.units.find(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:55000,max:55000,reach:20,cd:90,skill:99,rage:0});
    Object.assign(u,{x:2.6,y:4.6,skills:[0,0,0],cd:0,rage:100});
    Object.assign(foe,{x:2.6,y:2.4});
    const pre=motionSheet(atlas);await pre.decode();
    const statuses=new Set(),actual=[];
    function advance(duration){
     const now=b.time+duration;
     while(b.time<now-1e-8){
      b.step();b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const fx of present)fx.follow?.();
      const n=document.querySelector('#u'+u.key+' .motion-frame'),canvas=document.querySelector('.battle-ink');
      if(u.iceChannel){
       actual.push({cell:n.dataset.cell,sheet:n.dataset.sheet,src:n.dataset.src,walk:u.walk,x:u.x,y:u.y,pending:n.classList.contains('sheet-pending')});
       for(const cue of canvas?.dataset.inkCues?.split(' ')||[])if(cue)statuses.add(cue);
      }
     }
    }
    advance(2.3);const started=!!u.iceChannel;
    if(interrupt){u.stun=b.time+1;advance(.15);}else advance(3.7);
    const canvas=document.querySelector('.battle-ink'),state=canvas?.dataset.inkCues?.split(' ')||[];
    const ended={channel:!!u.iceChannel,sheet:document.querySelector('#u'+u.key+' .motion-frame')?.dataset.sheet,
     caster:state.includes('ice-channel-body'),scene:state.includes('ice-field')};
    return {dims:[pre.naturalWidth,pre.naturalHeight],started,actual,statuses:[...statuses],ended};
   },interruption);
   assert.deepEqual(info.dims,[1024,320]);assert.equal(info.started,true);
   assert.ok(info.actual.length>20&&info.actual.every(s=>s.src.endsWith('?v=icehold1')&&s.sheet==='channel'&&!s.walk&&s.x===2.6&&s.y===4.6&&!s.pending));
   assert.deepEqual([...new Set(info.actual.map(s=>s.cell))].sort(),reducedMotion==='reduce'?['0']:['0','1']);
   assert.ok(info.statuses.includes('ice-channel-body')&&info.statuses.includes('ice-field'));
   assert.notEqual(info.ended.sheet,'channel');assert.equal(info.ended.channel,false);
   assert.equal(info.ended.caster,false);assert.equal(info.ended.scene,false);
   await page.goto(url.replace(/index\.html.*$/,'character-art.html?character=hero:frostmage'));
   const catalog=await page.evaluate(()=>{
    const row=PaperArtCatalog.assets('hero:frostmage').find(a=>a.id==='atlas.ult-hold');
    return [row?.path,row?.cols];
   });
   assert.deepEqual(catalog,['assets/heroes/frostmage-ult-hold.webp',2]);assert.deepEqual(errors,[]);
   console.log(width+'px Frost '+(interruption?'stun removes held stance, caster cue and blizzard':'reduced-motion hold until natural finish')+' PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
