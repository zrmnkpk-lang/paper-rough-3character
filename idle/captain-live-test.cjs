'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.CAPTAIN_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME||undefined,args:pack?pack.args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));
   if(process.env.STAGED_CAPTAIN_TEST)await page.route(new URL('.',url).href+'**',async route=>{
    const fs=require('fs'),rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
   });
   await page.goto(url);
   assert.equal(await page.evaluate(()=>typeof PaperLiveInk.captain),'function');
   const result=await page.evaluate(async()=>{
    r=P.startSquad('captain',['captain','cleric','ember']);r.enemySeed=23;
    r.party.find(q=>q.id==='captain').skills=[1,1,5];
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='captain'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:100000,max:100000,reach:20,cd:200,skill:200,rage:0});
    Object.assign(u,{x:1.95,y:4.20});Object.assign(friends[0],{x:1.60,y:5.60,hp:60000});Object.assign(friends[1],{x:4.12,y:5.70});
    foes.forEach((q,i)=>Object.assign(q,{x:[1.60,4.10,4.11][i],y:[3.20,1.80,.80][i]}));
    const sprite=new Image();sprite.src='assets/combat-vfx/captain-fleet-hull.webp?v=1';await sprite.decode().catch(e=>{throw Error("hull: "+e)});
    const events=[],pixels={},seen=new Set(),rays=[],positions=[],cups=[],fleetFx=[];let tossFrames=0;
    await motionSheet(captainTossArt).decode().catch(e=>{throw Error("throw: "+e)});
    await Promise.all(['tankard','splash','bubbles'].map(async k=>{const img=new Image();img.src='assets/vfx/captain-rum/'+k+'.webp?v=foam1';await img.decode().catch(e=>{throw Error(k+": "+e)})}));
    let paintedHull=0;const hullScales=[];let expectedHullScale=0;
    const realAdd=PaperBattleInk.add,realPaint=PaperLiveInk.captain;
    PaperBattleInk.add=(board,props)=>{
     if(['captain-ship-warning','captain-ship','captain-ship-sink'].includes(props.cue))fleetFx.push({cue:props.cue,p:props.p,t:props.t,end:props.end,radius:props.radius});
     if(props.cue==='captain-rum-cup')cups.push({from:props.from,to:props.to,duration:props.end-props.t});
     if(props.cue==='captain-ship')rays.push({from:props.from,to:props.to,edge:props.edge,duration:props.end-props.t});
     return realAdd(board,props);
    };
    PaperLiveInk.captain=(ctx,f)=>{
     if(f.cue==='captain-ship'){
      positions.push(f.p);expectedHullScale=Math.hypot(f.stern[0]-f.from[0],f.stern[1]-f.from[1])/384;
      if(!ctx.__fleetSpy){
       const draw=ctx.drawImage.bind(ctx);
       ctx.drawImage=(art,...args)=>{if(art instanceof HTMLImageElement&&art.src.includes('captain-fleet-hull')){
        paintedHull++;const m=ctx.getTransform();
        hullScales.push(Math.hypot(m.a,m.b)/Math.min(devicePixelRatio||1,1.6)/expectedHullScale);
       }return draw(art,...args)};
       ctx.__fleetSpy=true;
      }
     }
     return realPaint(ctx,f);
    };
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const f of present)f.follow?.();if(document.querySelector('#u'+u.key+' [data-sheet=rum-throw]'))tossFrames++;
      const cv=document.querySelector('.battle-ink'),cues=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of cues)seen.add(cue);
      if(!cues.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0,water=0;
      for(let j=0;j<data.length;j+=32)if(data[j+3]>50){n++;if(data[j+1]>data[j]+15&&data[j+2]>data[j]+17)water++;}
      for(const cue of cues)pixels[cue]=Math.max(pixels[cue]||0,cue==='captain-ship'?water:n);
     }
    }
    function cast(caster,kind){
     caster.cd=0;caster.rage=kind==='ult'?100:0;caster.skill=kind==='skill'?0:200;
     run(b.time+.05);caster.cd=200;
    }
    run(.08);
    const badge=()=>document.querySelector('#u'+u.key+' [data-status="rum"]');
    await badge().querySelector('img').decode().catch(e=>{throw Error('badge: '+e)});
    const states=[{count:badge().querySelector(".status-stacks").textContent,full:badge().dataset.full}];
    run(.55);states.push({count:badge().querySelector(".status-stacks").textContent,full:badge().dataset.full});
    if(events.filter(e=>e.kind==='skill'&&e.u===u.key).length!==1)throw Error('missing one real opening Shanty');
    cast(u,'skill');run(b.time+.50);states.push({count:badge().querySelector(".status-stacks").textContent,full:badge().dataset.full,title:badge().title});
    cast(u,'basic');run(b.time+.03);
    run(b.time+.35);
    cast(u,'ult');run(b.time+.62);
    const ship=events.find(e=>e.kind==='captainShip');
    run(ship.at+.57*ship.duration);
    window.captainProof={finish:()=>{
     run(ship.at+ship.duration+1.1);
     return {screen:document.documentElement.scrollWidth,fleetFx,tossFrames,cups,applications:events.filter(e=>e.kind==='rumApply').length,paintedHull,hullScales,shipDuration:ship.duration,cues:[...seen],pixels,states,positions,rays,from:xy(ship.start),to:xy(ship.end),width:ship.width,
      hit:events.filter(e=>e.kind==='captainShipHit').map(e=>e.v),buff:events.filter(e=>e.kind==='rumApply'&&e.action==='ult').map(e=>e.v),
      expectedHit:foes.slice(0,2).map(q=>q.key),expectedBuff:[friends[0].key,u.key],miss:events.some(e=>e.kind==='rumMiss')};
    }};
    return document.querySelector('.battle-ink')?.dataset.inkCues;
   });
   assert.match(result,/captain-ship/);
   if(process.env.CAPTAIN_SHOTS)await page.screenshot({path:process.env.CAPTAIN_SHOTS+'-'+width+'.png'});
   const final=await page.evaluate(()=>window.captainProof.finish());
   for(const cue of ['captain-ship','captain-ship-warning','captain-ship-sink','captain-ship-hit','captain-ship-rum','captain-rum-cup','captain-rum','captain-rum-burst'])
    assert(final.cues.includes(cue)&&final.pixels[cue]>(cue==='captain-ship'?140:1),cue+': '+JSON.stringify(final));
   assert.deepEqual(final.states.map(s=>[s.count,s.full]),[['1','false'],['2','false'],['3','true']]);assert.match(final.states[2].title,/回怒.*净化/);
   assert.ok(final.paintedHull>1,'painted hull decoded and rendered along route');
   assert.ok(final.hullScales.every(q=>Math.abs(q-1)<1e-6),'the artwork is scaled to the projected hull geometry');
   assert.ok(Math.abs(final.rays[0].duration-final.shipDuration)<1e-8,'art and hit timing share the same travel duration');

   const [warn,sail,sink]=final.fleetFx;assert.equal(warn.cue,'captain-ship-warning');assert.equal(sail.cue,'captain-ship');assert.equal(sink.cue,'captain-ship-sink');assert.equal(warn.radius,2);assert.equal(sink.radius,2.5);assert.deepEqual(warn.p,final.to);assert.deepEqual(sink.p,final.to);assert.equal(warn.t,sail.t);assert.equal(warn.end,sail.end);assert.ok(Math.abs(sink.t-sail.end)<.051);
   assert.ok(Math.abs(final.width-2.1)<1e-8);assert.equal(final.rays.length,1);assert.deepEqual(final.rays[0].from,final.from);assert.deepEqual(final.rays[0].to,final.to);
   assert(final.positions.every(p=>Math.abs(p[1]-final.positions[0][1])<1e-6));assert(final.positions.at(-1)[0]>final.positions[0][0]+50,'ship crossed the field in actual drawn frames');
   assert.deepEqual(final.hit,final.expectedHit);assert.deepEqual(final.buff.sort(),final.expectedBuff.sort());assert(!final.miss);
   assert(final.tossFrames>0,'dedicated cup throw pose sampled');assert.equal(final.cups.length,final.applications,'one cup per real allocation');assert(final.cups.every(c=>c.duration>=.399&&c.duration<=.661));assert.equal(final.screen,width);assert.deepEqual(errs,[]);
   console.log(width+'px: one moving nautical silhouette, radar-bounded wake, actual hit and rum arrivals, stacked tooltip, thrown cup / foam / cleanse pixels PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
