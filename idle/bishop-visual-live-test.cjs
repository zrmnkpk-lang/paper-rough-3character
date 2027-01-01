'use strict';
const A=require('assert/strict'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1360,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:850},deviceScaleFactor:1}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.BISHOP_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href)+'?balance=official');
   await page.waitForFunction(()=>typeof field==='function');
   const data=await page.evaluate(async({capture})=>{
    r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=39;r.enemySeed=37;r.bossChoices=['ch1-boss-1','ch2-boss-1',null];field(true);cancelAnimationFrame(tick);
    const bishop=b.units.find(u=>u.id==='boss'),party=b.units.filter(u=>u.ally),world=document.querySelector('.world'),board=document.querySelector('.board');
    for(const u of b.units){Object.assign(u,{hp:90000,max:100000,cd:999,skill:999,rage:0,power:20,stun:0});if(u!==bishop)u.reach=100;Object.assign(shown[u.key],{hp:u.hp,max:u.max});}
    bishop.power=100;Object.assign(bishop,{x:2.61,y:1.25});party.forEach((u,i)=>Object.assign(u,{x:[1.74,2.61,3.48][i],y:[3.6,4.2,3.8][i]}));party[0].hp=50000;
    await Promise.all([...board.querySelectorAll('.unit img')].map(i=>i.decode()));
    const channel=EM.channel('boss','ult'),mat=new Image();mat.src='assets/combat-vfx/bishop-eclipse-moon.webp?v=moon1';await mat.decode();
    const plates=await Promise.all(['bishop-corona-plasma','bishop-umbra-veil'].map(async name=>{
     const im=new Image();im.src='assets/combat-vfx/'+name+'.webp?v=eclipse2';await im.decode();
     const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,96,96);
     const px=ctx.getImageData(0,0,96,96).data;let clear=0,visible=0;
     for(let k=3;k<px.length;k+=4){if(px[k]<4)clear++;if(px[k]>55)visible++;}
     return {name,width:im.naturalWidth,clear,visible};
    }));
    await Promise.all([...['basic','skill','ult'].map(k=>enemySheet(EM.frame('boss',k,0).src).decode()),enemySheet(channel.frames[0].src).decode()]);
    sync();const taintBefore=party.map(u=>({name:board.querySelector('#u'+u.key+' [data-status=bishopTainted]')?.getAttribute('aria-label'),flag:u.bishopTainted}));
    const events=[],adds=[],seen=new Set(),frames={},skyViews=[],shots={},corrosionViews=[],skyFrames=[];
    const thumb=document.createElement('canvas');thumb.width=144;thumb.height=84;const ctx=thumb.getContext('2d',{willReadFrequently:true});
    let n=0;function pixelHash(c){ctx.clearRect(0,0,144,84);ctx.drawImage(c,0,0,144,84);let n=0,h=0,d=ctx.getImageData(0,0,144,84).data;for(let i=3;i<d.length;i+=4)if(d[i]>22){n++;h=(Math.imul(h,31)+i+d[i])|0;}return [n,h];}
    const old=PaperBattleInk.add;PaperBattleInk.add=(bo,fx)=>{adds.push({cue:fx.cue,key:fx.actorKey});return old(bo,fx)};
    function step(count=1){for(let j=0;j<count;j++){
     b.step(.05);events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
     const sky=world.querySelector('.bishop-moon-sky'),loop=board.querySelector('#u'+bishop.key+' .enemy-motion-frame:not([hidden])');
     if(bishop.bishopMoon){
      const expected=EM.channelFrame('boss','ult',Math.max(0,visual-bishop.bishopMoon.start)),actual=loop?.dataset;
      skyViews.push({step:bishop.bishopMoon.step,has:!!sky,phase:Number(sky?.dataset.phase),cell:Number(actual?.cell),expected:expected?.cell,source:actual?.src,properZ:!!sky&&Number(getComputedStyle(sky).zIndex)<Number(getComputedStyle(board).zIndex)&&getComputedStyle(sky).pointerEvents==='none'});
     }
     if(sky&&n++%8===1){const [pixels,hash]=pixelHash(sky);skyFrames.push([pixels,hash]);if(capture&&!shots.sky&&bishop.bishopMoon?.step>=4)shots.sky=sky.toDataURL('image/png');}
     const c=board.querySelector('.battle-ink');if(c){
      const cues=c.dataset.inkCues.split(' ').filter(k=>k.startsWith('bishop-'));cues.forEach(k=>seen.add(k));
      if(cues.length){const [pixels,hash]=pixelHash(c);if(pixels>12)for(const k of cues){(frames[k]??=[]).push(hash);if(capture&&!shots[k])shots[k]=c.toDataURL('image/png');}}
     }
    }}
    function cast(kind){bishop.cd=0;bishop.skill=kind==='skill'?0:999;bishop.rage=kind==='ult'?100:0;step();bishop.cd=1000;}
    let channelEvents,naturalEnd,afterInterrupt,corrosionBefore,corrosionAfter,taintAfter,interruptEvents;
    try{
     // Random real casts accumulate per-target permanent stacks and update a
     // distinct leftmost counter, never the ordinary vulnerability badge.
     for(let i=0;i<4;i++){cast('skill');step(25);corrosionViews.push(...party.filter(u=>u.bishopCorrosionStacks).map(u=>{const el=board.querySelector('#u'+u.key),s=el.querySelector('[data-status=bishopCorrosionStacks]');return{key:u.key,stack:u.bishopCorrosionStacks,shown:s?.querySelector('b')?.textContent,left:s===el.querySelector('.unit-statuses>*')}}));}
     const n=events.length;cast('ult');step(181);channelEvents=events.slice(n);naturalEnd={hasState:!!bishop.bishopMoon,hasSky:!!world.querySelector('.bishop-moon-sky')};
     // The actual second channel is interrupted by a hard control. Observe
     // the world layer and any further hits, not a fake visual timer.
     const start=events.length;cast('ult');for(let i=0;i<55&&(!bishop.bishopMoon||bishop.bishopMoon.step<2);i++)step();
     bishop.stun=b.time+1.3;step(1);afterInterrupt={state:!!bishop.bishopMoon,sky:!!world.querySelector('.bishop-moon-sky')};step(28);interruptEvents=events.slice(start);
     corrosionBefore=party.map(u=>u.bishopCorrosionStacks||0);
     bishop.hp=0;step(1);corrosionAfter=party.map(u=>u.bishopCorrosionStacks||0);
     taintAfter=party.map(u=>!!board.querySelector('#u'+u.key+' [data-status=bishopTainted]'));
     return {plates,taintBefore,taintAfter,corrosionBefore,corrosionAfter,corrosionViews,skyViews,skyFrames,material:[mat.naturalWidth,mat.naturalHeight],source:channel.frames[0].src,
      casts:events.filter(e=>e.kind==='bishopCorrosion').map(e=>[e.v,e.stacks]),corrosionAdds:adds.filter(f=>f.cue==='bishop-corrosion').map(f=>f.key),
      moonStart:channelEvents.find(e=>e.kind==='bishopMoonStart'),ticks:channelEvents.filter(e=>e.kind==='bishopMoonTick').map(e=>[e.step,e.at,e.multiplier]),hits:channelEvents.filter(e=>e.kind==='bishopMoonHit').map(e=>[e.v,e.step,e.stacks,e.multiplier]),
      hitCount:events.filter(e=>e.kind==='bishopMoonHit').length,hitAdds:adds.filter(f=>f.cue==='bishop-moon-strike').length,moonEnd:channelEvents.find(e=>e.kind==='bishopMoonEnd'),naturalEnd,afterInterrupt,interruptEvents:interruptEvents.filter(e=>['bishopMoonTick','bishopMoonEnd'].includes(e.kind)),seen:[...seen],frames:Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,new Set(v).size])),shots};
    }finally{PaperBattleInk.add=old}
   },{capture:!!process.env.BISHOP_SHOTS});
   A.ok(data.taintBefore.every(x=>x.flag&&x.name.includes('35%')));A.ok(data.taintAfter.every(x=>!x));A.deepEqual(data.corrosionBefore,data.corrosionAfter);A.ok(data.corrosionBefore.some(x=>x>0));
   A.equal(data.casts.length,4);A.deepEqual(data.corrosionAdds,data.casts.map(x=>x[0]));A.ok(data.corrosionViews.every(x=>x.left&&x.shown===String(x.stack)));
   A.ok(data.skyViews.length>120&&data.skyViews.every(x=>x.has&&x.properZ&&x.source===data.source&&x.cell===x.expected));A.deepEqual([...new Set(data.skyViews.map(x=>x.cell))].sort(),[0,1,2,3]);
   A.ok(data.skyFrames.every(x=>x[0]>80)&&new Set(data.skyFrames.map(x=>x[1])).size>8);A.ok(data.material[0]===512&&data.material[1]===512);
   A.ok(data.plates.length===2&&data.plates.every(i=>i.width===512&&i.clear>500&&i.visible>250),'both independently transparent detailed plates decoded');
   A.deepEqual(data.ticks.map(x=>x[0]),[1,2,3,4,5,6,7,8]);for(const [step,at,value] of data.ticks){A.ok(Math.abs(at-data.moonStart.at-step)<1e-6);A.ok(Math.abs(value-(.8+(step-1)*.6/7))<1e-6);}
   for(const [,,stacks,value] of data.hits)A.ok(Number.isFinite(value)&&stacks>=0);A.equal(data.hitAdds,data.hitCount);A.equal(data.hits.length,24);
   A.equal(data.moonEnd.reason,'completed');A.ok(Math.abs(data.moonEnd.at-data.moonStart.at-8)<1e-6);A.deepEqual(data.naturalEnd,{hasState:false,hasSky:false});A.deepEqual(data.afterInterrupt,{state:false,sky:false});A.equal(data.interruptEvents.at(-1).reason,'interrupted');A.equal(data.interruptEvents.filter(e=>e.kind==='bishopMoonTick').length,2);
   for(const cue of ['bishop-corrosion','bishop-moon-rise','bishop-moon-chant','bishop-moon-strike']){A.ok(data.seen.includes(cue),cue);A.ok(data.frames[cue]>=2,cue+' did not draw changing real pixels');}
   A.deepEqual(errors,[]);if(process.env.BISHOP_SHOTS){fs.mkdirSync(process.env.BISHOP_SHOTS,{recursive:true});for(const [k,v] of Object.entries(data.shots))fs.writeFileSync(path.join(process.env.BISHOP_SHOTS,width+'-'+k+'.png'),Buffer.from(v.split(',')[1],'base64'));}
   console.log(width+'px: live taint -35%, corrosion stack counters, 8 timed hits/24 real recipients, 4 authored channel frames, evolving realistic sky beneath HUD/units, exact normal and stun exit; no stale sky or taint.');await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
