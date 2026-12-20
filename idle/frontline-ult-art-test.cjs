'use strict';
// Real board, event dispatcher, simulation clock, painters and live HUD; no
// fabricated skill events. Optionally save the actual frame for each hero.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.FRONT_ULT_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
const cases={axeman:'axe-spin',captain:'captain-ship-hit',swordsman:'sword-flash',warden:'warden-execution-kill',nightwatch:'nightwatch-stun-latch',tinkerer:'mech-deploy'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
  page.on('pageerror',e=>errs.push(e.message));await page.goto(url);
  for(const [id,cue] of Object.entries(cases)){
   const run=await page.evaluate(async({id,cue})=>{
    r=P.startSquad(id,[id,'cleric','ember']);r.enemySeed=23;
    const hero=r.party.find(u=>u.id===id);hero.skills=[1,1,5];field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id===id),enemies=b.units.filter(q=>!q.ally),allies=b.units.filter(q=>q.ally&&q!==u);
    for(const q of b.units){Object.assign(q,{hp:40000,max:40000,skill:200,cd:200,rage:0});shown[q.key].hp=q.hp;}
    Object.assign(u,{x:2.6,y:4.45,reach:1.5});allies.forEach((q,i)=>Object.assign(q,{x:1+i*3.2,y:5.3}));
    enemies.forEach((q,i)=>Object.assign(q,{x:2.6+(i%2)*.32,y:3.55-i*.74,facingX:1,facingY:0,stun:300,reach:20}));
    if(id==='warden'){enemies[0].hp=1;shown[enemies[0].key].hp=1;}
    const real=PaperBattleInk.add,shows=[],events=[],ages=[],marks=[];let first=null,holdCaptured=false,frozen;
    PaperBattleInk.add=(board,f)=>{if(f.cue===cue)shows.push({p:f.p,from:f.from,to:f.to,t:f.t,bonus:f.bonus});return real(board,f)};
    try{
     for(let j=0;j<135;j++){
      if(j===3){u.cd=0;u.rage=100;u.skill=200;}
      b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const p of present)p.follow?.();
      const cv=document.querySelector('.battle-ink');
      if(!cv?.dataset.inkCues.split(' ').includes(cue))continue;
      if(first===null)first=b.time;
      const pix=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let n=0,h=0;for(let k=3;k<pix.length;k+=128){if(pix[k]>42)n++;h=(h*31+pix[k])|0;}
      ages.push(n);marks.push(h);
      if(b.time>=first+.12){frozen=b.time;holdCaptured=true;break;}
     }
    }finally{PaperBattleInk.add=real;}
    return {id,cue,shows,first,frozen,holdCaptured,peak:Math.max(0,...ages),phases:new Set(marks).size,
     kinds:events.map(e=>e.kind),prior:events.filter(e=>e.kind==='execution-chain').map(e=>xy(e.previousDst)),
     realStun:events.filter(e=>e.kind==='stun'&&e.action==='ult'&&e.u===u.key).length,
     realHero:!!document.querySelector('.unit[data-hero="'+id+'"]'),width:document.documentElement.scrollWidth};
   },{id,cue});
   assert(run.holdCaptured&&run.peak>0&&run.realHero&&run.shows.length>0,JSON.stringify(run));
   assert.equal(run.width,width);if(width>390)assert(run.phases>1,JSON.stringify(run));
   if(id==='warden')assert.deepEqual(run.shows.map(f=>f.p),run.prior);
   if(id==='nightwatch')assert.equal(run.shows.length,run.realStun);
   if(id==='tinkerer')assert(run.shows.every(f=>f.bonus===1));
   if(id==='swordsman')assert.equal(run.shows[0].bonus,1);
   if(process.env.FRONT_ULT_SHOTS)await page.screenshot({path:path.join(process.env.FRONT_ULT_SHOTS,id+'-'+width+'.png')});
   console.log(width+'px '+id+': '+cue+' @ '+run.first.toFixed(2)+'s; '+run.peak+' painted samples');
  }
  assert.deepEqual(errs,[]);await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
