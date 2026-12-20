'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const cases={
 hunter:{frames:[.66,1.33,1.60],wanted:['hunter-bow-twang','hunter-rain','hunter-rain-land']},
 gunslinger:{frames:[.34,.69,1.04],wanted:['gunslinger-sniper','gunslinger-muzzle-heavy','gunslinger-heavy-flight','gunslinger-impact','gunslinger-wound']},
 ember:{frames:[.36,.87,1.33],wanted:[]},
 frostmage:{frames:[.82,1.83,6.8],wanted:['ice-channel-body','ice-field','ice-field-tick']},
 stormcaller:{frames:[.95,2.51,2.84],wanted:['wind-vortex','wind-burst']},
 witchdoctor:{frames:[.92,1.21,1.5],wanted:['witch-burst']}
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1440,900],[390,844]]) {
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(process.env.VFX_CAPTURES)fs.mkdirSync(process.env.VFX_CAPTURES,{recursive:true});
   for(const [id,{frames,wanted}] of Object.entries(cases)){
    await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
    await page.locator('.book-cover').waitFor();
    await page.evaluate(id=>{
     r=Paper.startSquad(id,[id,'cleric','paladin']);r.enemySeed=23;
     field(true);cancelAnimationFrame(tick);
     const u=b.units.find(q=>q.ally&&q.id===id),foe=b.units.filter(q=>!q.ally);
     const level=innerWidth<600?0:5;
     for(const q of b.units)Object.assign(q,{hp:50000,max:50000,cd:90,skill:90,stun:0,reach:20});
     Object.assign(u,{x:2.6,y:6,skills:[0,level,level],rage:0});
     foe.forEach((q,i)=>Object.assign(q,{x:2.4+i*.15,y:5.2-i*1.46,rage:45}));
     if(id==='gunslinger'){
      Object.assign(foe[2],{hp:20000,shield:1000}); // actual shield branch
      u.heat=93;
     }
     shown=b.units.map(v=>({...v,shieldPeak:v.shield}));visual=0;paint();sync();
     const seen={},events=[],ink=[],phases={},shots=[];
     const draw=PaperBattleInk.add;
     PaperBattleInk.add=(el,f)=>{
      ink.push({cue:f.cue,p:f.p,from:f.from,to:f.to,bonus:f.bonus,t:f.t,end:f.end});
      return draw(el,f);
     };
     const act=()=>{
      b.step(1/30);
      for(const e of b.events){events.push({kind:e.kind,action:e.action,source:e.u,ammo:e.ammo,travel:e.travel,at:e.at,v:e.v,stacks:e.stacks,duration:e.duration,shieldDelta:e.shieldDelta});feedback(e);}
      visual=b.time;paint();sync();for(const prop of present)prop.follow?.();
      const mount=document.querySelector('#u'+u.key+' .motion-frame');
      const c=document.querySelector('.battle-ink');
      for(const cue of c?.dataset.inkCues?.split(' ').filter(Boolean)||[])seen[cue]??=b.time;
      for(const node of document.querySelectorAll('[data-ember-fx]'))phases[node.dataset.emberFx]??=b.time;
      const bullet=document.querySelector('[data-ammo="armor-piercing"]');
      if(bullet){
       const expected=PaperNormalShot.point(mount,document.querySelector('.board'),sniperReleaseMuzzle);
       shots.push({appearance:bullet.dataset.material,time:b.time,x:parseFloat(bullet.style.left),y:parseFloat(bullet.style.top),expected,pose:mount.dataset.motion});
      }
     };
     if(id==='witchdoctor'){u.cd=0;while(b.time<.31)act();}
     u.rage=100;u.cd=0;
     window.sampleTo=t=>{while(b.time<t-1e-7)act();return {time:b.time,events,seen,ink,phases,shots,u:u.key,overflow:document.documentElement.scrollWidth,active:document.querySelector('.battle-ink')?.dataset.inkCues||'',wave:!!document.querySelector('[data-ember-fx=wave]')};};
    },id);
    for(let i=0;i<frames.length;i++){
     const sample=await page.evaluate(t=>sampleTo(t),frames[i]);
     if(process.env.VFX_CAPTURES)await page.screenshot({path:path.join(process.env.VFX_CAPTURES,width+'-'+id+'-'+i+'.jpg'),type:'jpeg',quality:91});
    }
    const sample=await page.evaluate(()=>sampleTo(10));
    const actual=sample.events.filter(e=>e.source===sample.u);
    const ult=actual.find(e=>e.kind==='ult');
    assert.ok(ult,id+' never cast');
    for(const cue of wanted)assert.ok(cue in sample.seen,id+' missing '+cue+' '+JSON.stringify(sample.seen));
    assert.equal(sample.overflow,width);
    switch(id){
     case 'hunter':{
      const arrows=actual.filter(e=>e.kind==='rain-arrow'),flight=sample.ink.filter(e=>e.cue==='hunter-rain');
      const lands=sample.ink.filter(e=>e.cue==='hunter-rain-land'),hits=actual.filter(e=>e.kind==='hit'&&e.action==='ult');
      assert.equal(arrows.length,8);assert.equal(flight.length,8);assert.equal(lands.length,hits.length);
      assert.ok(arrows.every((e,i)=>Math.abs(e.travel-(flight[i].end-flight[i].t))<1e-7)); break;
     }
     case 'gunslinger':{
      const hit=actual.find(e=>e.ammo==='armor-piercing'),first=sample.shots[0],shot=sample.ink.find(e=>e.cue==='gunslinger-heavy-flight');
      const land=sample.ink.find(e=>e.cue==='gunslinger-impact');
      assert.ok(hit.shieldDelta<0&&land.bonus===3);
      assert.ok(first.appearance==='raster'&&first.pose==='cast'&&Math.hypot(first.x-first.expected[0],first.y-first.expected[1])<6);
      assert.ok(Math.abs(shot.end-land.t)<.06);assert.equal(sample.ink.filter(e=>e.cue==='gunslinger-wound').length,1);break;
     }
     case 'ember':{
      const wave=actual.find(e=>e.kind==='firewave');assert.ok(wave.travel>0);
      for(const part of ['charge','wave','impact'])assert.ok(part in sample.phases);
      assert.ok(!sample.wave);break;
     }
     case 'frostmage':{
      const field=actual.find(e=>e.kind==='ice-field');
      assert.equal(field.duration,width===1440?7:5);
      const ticks=actual.filter(e=>e.kind==='ice-field-tick');
      assert.ok(ticks.length>=field.duration);
      assert.equal(sample.ink.filter(e=>e.cue==='ice-field-tick').length,ticks.length);
      assert.ok(!sample.active.includes('ice-field'));break;
     }
     case 'stormcaller':{
      const start=actual.find(e=>e.kind==='wind-vortex'),burst=actual.find(e=>e.kind==='wind-burst');
      assert.ok(Math.abs(burst.at-start.at-2)<1e-7);assert.ok(sample.seen['wind-burst']>=burst.at-1e-7);
      assert.ok(!sample.active.includes('wind-vortex'));break;
     }
     case 'witchdoctor':{
      const hits=actual.filter(e=>e.kind==='witchBurst'),draws=sample.ink.filter(e=>e.cue==='witch-burst');
      assert.equal(draws.length,hits.length);assert.ok(hits.some(e=>e.stacks>0));
      assert.deepEqual(draws.map(e=>e.bonus),hits.map(e=>e.stacks));break;
     }
    }
    console.log(width,id,'real skill, event timing, attachment/cleanup, no overflow');
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
