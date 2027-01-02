'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const [w,h,rm] of [[1440,900,'no-preference'],[390,844,'no-preference'],[390,844,'reduce']]){
   const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:rm});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official&skillPreview=nightwatch.ult&skillLab=1';
   await page.goto(url,{waitUntil:'load'});await page.locator('#live-preview-hero').waitFor();
   const result=await page.evaluate(async()=>{
    cancelAnimationFrame(tick);
    // A laboratory fixture parks the other units in place. Parking alone must
    // not make the entire field look stunned or show a 200-second status.
    const dummy=b.units.find(x=>x!==previewHero&&x.stun===200);
    if(!dummy)throw Error('no parked preview target');
    const dummyEl=document.getElementById('u'+dummy.key);sync();
    if(dummyEl.dataset.bodyMotion==='stun'||dummyEl.querySelector('[data-status="stun"]'))throw Error('fake stun in skill lab');
    const savedOrigin=dummy.statusOrigins?.stun;dummy.statusOrigins??={};
    dummy.statusOrigins.stun={id:'nightwatch',artSlot:'ult',until:b.time+2};sync();
    if(dummyEl.dataset.bodyMotion!=='stun'||!dummyEl.querySelector('[data-status="stun"]'))throw Error('real stun suppressed in skill lab');
    dummy.statusOrigins.stun=savedOrigin;
    r=P.run('nightwatch');P.join(r,'nightwatch');field(true);cancelAnimationFrame(tick);
    const hero=b.units.find(u=>u.ally),foe=b.units.find(u=>!u.ally);
    const unit=u=>document.getElementById('u'+u.key);
    for(const u of [hero,foe]){Object.assign(u,{cd:99,skill:99,rage:0,hp:100000,max:100000,reach:9});shown[u.key].hp=u.hp}
    const image=unit(foe).querySelector('img');await image.decode();
    const read=(u,t)=>{visual=t;paint();sync();present.forEach(p=>p.follow?.());const el=unit(u),actor=el.querySelector('.actor');
     let marker=actor.querySelector('.sole-proof');if(!marker){marker=document.createElement('i');marker.className='sole-proof';marker.style.cssText='position:absolute;width:0;height:0;left:50%;bottom:0;';actor.append(marker)}
     const foot=marker.getBoundingClientRect(),meter=el.querySelector('.life').getBoundingClientRect(),css=getComputedStyle(actor);
     return {mode:el.dataset.bodyMotion||'',roll:css.rotate,fold:css.transform,x:foot.x,y:foot.y,hud:meter.y,head:!!document.querySelector('.stun-head-pulse[data-actor="'+u.key+'"]')};};
    read(hero,0);const idle=[read(hero,.22),read(hero,.77),read(hero,1.26)],foeIdle=read(foe,.65);
    // Same simulation sample must always produce the same pose, even if wall time advances.
    const before=read(hero,.45);await new Promise(r=>setTimeout(r,70));const after=read(hero,.45);
    const block={};for(const [k,v] of Object.entries({walk:true,sleep:10,frozen:10,iceChannel:{end:8},bardChord:{start:0,end:8},axeSpin:{start:0,until:4},bastionRush:{phase:'pause'},bishopMoon:{start:0,until:8}})){
     hero[k]=v;block[k]=read(hero,.48).mode;delete hero[k];
    }
    acting.set(hero.key,{type:'basic',dir:1,at:.40});block.attack=read(hero,.50).mode;acting.clear();
    // All real roster IDs dispatch independently to the two state modes. No combat RNG, no definitions patched.
    const ids=[...P.ids,...Object.keys(P.enemies.cards)];let verified=0;
    for(const [i,id] of ids.entries()){
     const u={id,key:i,ally:i<P.ids.length,hp:50,pose:'idle',stun:0},el=document.createElement('div');
     syncPaperBody(u,el,true,false,false);const rest=el.dataset.bodyMotion||'';
     u.stun=5;syncPaperBody(u,el,true,false,false);
     if(rest!==(lessMotion.matches?'':'idle')||el.dataset.bodyMotion!=='stun')throw Error(id+' state missing');verified++;
    }
    for(const type of ['guard','tower']){
     const el=document.createElement('div'),u={id:'tinkerer',key:100,ally:true,hp:50,pose:'idle',summon:type};
     syncPaperBody(u,el,true,false,false);
     if((el.dataset.bodyMotion||'')!==(lessMotion.matches?'':'standby'))throw Error('mechanical standby');
     u.pending=true;syncPaperBody(u,el,true,false,false);if(el.dataset.bodyMotion)throw Error('standby over turret attack');
    }
    // Real Nightwatch ultimate against a pre-taunted enemy, including the existing one-shot head effect.
    Object.assign(hero,{x:2.6,y:2,skill:99,cd:0,rage:100,reach:9,pose:'idle',until:0});
    Object.assign(foe,{x:3,y:2,skill:99,cd:99,taunt:99,forced:hero.key,taunts:null});
    let real;for(let i=0;i<45&&!real;i++){b.step();for(const e of b.events){feedback(e);if(e.kind==='stun'&&e.u===hero.key)real=e}}
    if(!real)throw Error('no live stun');
    const t=scheduled.find(q=>q.key?.startsWith('stun-head:')).at;
    const advance=(to)=>{while(b.time+.05<=to+1e-7){b.step();b.events.forEach(feedback)}return read(foe,to)};
    advance(t+.08);const cue=advance(t+.25),mid=advance(t+.85),near=advance(t+1.06),again=advance(t+1.35);
    // Refresh the same status: phase is not restarted. Removing or expiring it takes effect at once.
    const old=foe.stun,refreshBefore=read(foe,b.time),u0=paperBodyTracks.get(unit(foe));foe.stun=old+.55;
    const refreshAfter=read(foe,b.time),same=u0===paperBodyTracks.get(unit(foe));
    const refreshed=advance(old+.01);foe.stun=b.time;const cleared=read(foe,b.time);
    foe.stun=b.time+.17;const restun=read(foe,b.time+.001),expired=advance(foe.stun+.001);
    // Keep a live combat pose on screen for evidence.
    foe.stun=b.time+2;read(foe,b.time);read(foe,b.time+.40);
    return {verified,ids:ids.length,heroes:P.ids.length,idle,foeIdle,before,after,block,cue,mid,near,again,same,refreshBefore,refreshAfter,refreshed,cleared,restun,expired};
   });
   const a=result;assert.equal(a.heroes,18);assert.equal(a.verified,a.ids);assert.equal(a.ids,71);
   assert.deepEqual(a.before,a.after);assert(Object.values(a.block).every(x=>!x),JSON.stringify(a.block));
   if(rm!=='reduce'){
    assert(a.idle.every(x=>x.mode==='idle'));assert.equal(a.foeIdle.mode,'idle');assert(new Set(a.idle.map(q=>q.roll)).size>1);
    assert(Math.hypot(a.idle[0].x-a.idle[2].x,a.idle[0].y-a.idle[2].y)<.10);assert.equal(a.idle[0].hud,a.idle[2].hud);
    assert.notEqual(a.mid.roll,a.near.roll);assert.notEqual(a.mid.fold,a.near.fold);
    assert(Math.hypot(a.mid.x-a.near.x,a.mid.y-a.near.y)<.10);
   }else{assert(a.idle.every(i=>!i.mode));assert.equal(a.mid.roll,a.near.roll)}
   assert.equal(a.cue.head,true);assert.equal(a.mid.head,false);
   for(const x of [a.mid,a.near,a.again,a.refreshed,a.restun])assert.equal(x.mode,'stun');
   assert(a.same);assert.equal(a.refreshAfter.roll,a.refreshBefore.roll);
   assert.notEqual(a.cleared.mode,'stun');assert.notEqual(a.expired.mode,'stun');
   assert.deepEqual(errors,[]);console.log([w,h,rm,a.verified+' IDs',a.mid.roll,a.near.roll,'foot drift '+Math.hypot(a.mid.x-a.near.x,a.mid.y-a.near.y)].join(' | '));
   if(process.env.PAPER_BODY_PROOF)await page.screenshot({path:path.join(process.env.PAPER_BODY_PROOF,'paper-state-'+w+'-'+rm+'.png')});
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
