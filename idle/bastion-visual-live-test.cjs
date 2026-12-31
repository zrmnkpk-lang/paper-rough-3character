'use strict';
// Uses the same combat scene, routing, actor frames and Canvas renderer as an ordinary battle.
// No synthetic "play cue" shortcut. Checks both phone/desktop layouts and all three charge legs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1360,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:850},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));const url=process.env.ENEMY_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
   await page.goto(url+'?balance=official');await page.waitForFunction(()=>typeof field==='function');
   const result=await page.evaluate(async({capture})=>{
    r=P.startSquad('cleric',['cleric','hunter','ember']);r.stage=19;r.bossChoices=['ch1-boss-1',null,null];field(true);cancelAnimationFrame(tick);
    const byHero=b.units.filter(u=>u.ally),boss=b.units.find(u=>u.id==='bastion'),guard=b.units.find(u=>!u.ally&&!u.big),board=document.querySelector('.board');
    if(!boss||!guard)throw Error('Test needs a real captain and escort');
    for(const u of b.units){Object.assign(u,{cd:999,skill:999,rage:0,power:20,hp:90000,max:100000,reach:u===boss?1.24:15});Object.assign(shown[u.key],{hp:u.hp,max:u.max});}
    const put=(u,x,y)=>Object.assign(u,{x,y,walk:false});
    put(boss,2.61,2);put(guard,2.61,2.55);put(byHero[0],2.61,3.25);put(byHero[1],3.48,3.40);put(byHero[2],.87,.7);
    // Warm the unchanged full-body model and its source shield before sampling pixels.
    const material=new Image();material.src='assets/combat-vfx/gatekeeper-tower-shield.webp?v=gate1';await material.decode();
    await Promise.allSettled(Array.from(document.querySelectorAll('.unit img'),q=>q.decode()));
    const events=[],seen=new Set(),frames=[],directions=new Set(),captures={},adds=[],pauses=[],shieldStops=[];
    const probe=document.createElement('canvas');probe.width=150;probe.height=90;const probeCtx=probe.getContext('2d',{willReadFrequently:true});
    const add=PaperBattleInk.add;PaperBattleInk.add=(bo,fx)=>{adds.push({cue:fx.cue,rad:fx.radius,from:fx.from,to:fx.to});return add(bo,fx)};
    const step=()=>{
     b.step(.05);events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();
     for(const f of present)f.follow?.();
     const c=board.querySelector('.battle-ink'),cues=(c?.dataset.inkCues||'').split(' ');for(const cue of cues)seen.add(cue);
     const activeShield=cues.includes('gate-charge')||cues.includes('gate-charge-pause');
     if(boss.bastionRush?.phase==='pause')pauses.push({leg:boss.bastionRush.leg,held:cues.includes('gate-charge-pause'),moving:cues.includes('gate-charge')});
     else if(!boss.bastionRush&&activeShield)shieldStops.push({at:b.time,cues});
     if(!c)return;
     if(boss.bastionRush?.phase==='dash')directions.add(document.querySelector('#u'+boss.key+' .enemy-motion-frame')?.dataset.facing);
     const kind=['gate-shield-slam','gate-charge','gate-charge-pause','gate-guard-link','foe-ult-gatefall-strike','gate-brake'].find(k=>cues.includes(k));
     if(!kind)return;
     probeCtx.clearRect(0,0,150,90);probeCtx.drawImage(c,0,0,150,90);const data=probeCtx.getImageData(0,0,150,90).data;let count=0,hash=0;
     for(let i=3;i<data.length;i+=4)if(data[i]>48){count++;hash=(Math.imul(hash,31)+i+data[i])|0;}
     if(count>0)frames.push([kind,count,hash]);
     if(capture&&!captures[kind]&&count>20)captures[kind]=c.toDataURL('image/png');
    };
    try{
     boss.skill=0;boss.cd=0;
     for(let i=0;i<25;i++)step();
     // An allied basic aimed at the nearest escort must produce a brief guard cue.
     byHero[0].cd=0;put(guard,2.61,3.18);put(byHero[0],2.61,3.25);
     for(let i=0;i<30;i++)step();
     put(byHero[1],3.48,4.5);put(byHero[2],.87,.7);boss.rage=100;boss.cd=0;
     for(let i=0;i<210&&events.filter(e=>e.kind==='bastionChargeStop').length<3;i++)step();
     for(let i=0;i<5;i++)step();
     // Replay an actual ultimate to prove an interrupted pause removes the held shield.
     // Do not mix the second cast's events with the first cast's three-leg assertions.
    }finally{PaperBattleInk.add=add}
    const replay=()=>{b.events.forEach(feedback);visual=b.time;paint();sync();return (board.querySelector('.battle-ink')?.dataset.inkCues||'').split(' ');};
    const repeatUntil=phase=>{boss.rage=100;boss.cd=0;boss.stun=0;for(let i=0;i<80;i++){b.step(.05);replay();if(boss.bastionRush?.phase===phase)return true;}return false;};
    const heldBeforeStun=repeatUntil('pause')&&((board.querySelector('.battle-ink')?.dataset.inkCues||'').includes('gate-charge-pause'));
    boss.stun=b.time+1;
    b.step(.05);const stunnedCues=replay();
    boss.stun=0;
    const heldBeforeDeath=repeatUntil('dash')&&((board.querySelector('.battle-ink')?.dataset.inkCues||'').split(' ').includes('gate-charge'));
    boss.hp=0;b.step(.05);const deathCues=replay();
    return {seen:[...seen],stops:events.filter(e=>e.kind==='bastionChargeStop').map(e=>e.reason),legs:events.filter(e=>e.kind==='bastionChargeStart').map(e=>e.leg),
     pauses,shieldStops,heldBeforeStun,stunnedCues,heldBeforeDeath,deathCues,
     direction:[...directions],radii:adds.filter(f=>f.cue==='gate-charge'||f.cue==='gate-shield-slam').map(f=>[f.cue,f.rad]),
     shieldPixels:material.naturalHeight,frames,captures};
   },{capture:!!process.env.BASTION_OUT});
   assert.deepEqual(result.legs,[1,2,3]);assert.deepEqual(result.stops,['arrival','arrival','arrival']);
   for(const cue of ['gate-shield-slam','gate-guard-link','gate-charge','gate-charge-pause','foe-ult-gatefall-wind','foe-ult-gatefall-strike','gate-brake'])assert.ok(result.seen.includes(cue),width+' missing '+cue+'; actual='+result.seen.join(','));
   for(const [cue,rad] of result.radii)assert.equal(rad,cue==='gate-shield-slam'?2:1.6);
   assert.equal(result.radii.length,4);
   assert.deepEqual([...new Set(result.pauses.map(q=>q.leg))],[1,2]);
   assert.ok(result.pauses.length>=16&&result.pauses.every(q=>q.held&&!q.moving),'missing giant shield or persistent forward wake during charge pauses: '+JSON.stringify(result.pauses));
   assert.ok(result.frames.some(f=>f[0]==='gate-charge-pause'&&f[1]>10),'paused shield has no actual pixels');
   assert.deepEqual(result.shieldStops,[],'shield visible after the final stop');
   assert.ok(result.heldBeforeStun&&!result.stunnedCues.some(c=>c==='gate-charge'||c==='gate-charge-pause'),'hard stun retained enlarged shield or interrupted hold never drew');
   assert.ok(result.heldBeforeDeath&&!result.deathCues.some(c=>c==='gate-charge'||c==='gate-charge-pause'),'death retained enlarged shield or interrupted dash never drew');
   for(const kind of ['gate-shield-slam','gate-charge'])assert.ok(new Set(result.frames.filter(([k])=>k===kind).map(f=>f[2])).size>=3,kind+' lacks distinct rendered frames');
   assert.ok(result.shieldPixels>300);assert.deepEqual(errors,[]);
   if(process.env.BASTION_OUT){fs.mkdirSync(process.env.BASTION_OUT,{recursive:true});for(const [k,data] of Object.entries(result.captures))fs.writeFileSync(path.join(process.env.BASTION_OUT,width+'-'+k+'.png'),Buffer.from(data.split(',')[1],'base64'));}
   console.log(width+'px: guard, slam, enlarging shield, 3 moving contact arcs, uninterrupted shield through both rests, no forward wakes during rests; stun/death cleanup; physical radii 2 / 1.6.');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
