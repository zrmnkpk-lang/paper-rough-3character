'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.CHORD_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));await page.goto(url);
   const result=await page.evaluate(()=>{
    r=P.startSquad('bard',['bard','cleric','ember']);r.enemySeed=23;
    r.party.find(q=>q.id==='bard').skills=[5,5,5];field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='bard'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units){
     Object.assign(q,{hp:100000,max:100000,cd:200,skill:200,rage:0,reach:20});
     shown[q.key].hp=q.hp;
     if(q.ally)Object.assign(q,{hp:72000+q.key*3000,marked:45,weakness:45});
    }
    Object.assign(u,{x:2.6,y:4.6,power:55});Object.assign(friends[0],{x:1.18,y:5.08,power:88});Object.assign(friends[1],{x:3.85,y:5.24,power:130});
    foes.forEach((q,i)=>Object.assign(q,{x:[2.6,1.5,4.21][i],y:[3.25,2.05,1.05][i],power:5}));
    const ev=[],cues=new Set(),pixels={},notes=[],cleanses=[],staff=[];
    const add=PaperBattleInk.add,draw=PaperLiveInk.bard;
    PaperBattleInk.add=(board,props)=>{
     if(props.cue.startsWith('bard-note'))notes.push({t:props.t,cue:props.cue,to:props.to});
     if(props.cue==='bard-cleanse')cleanses.push({t:props.t,p:props.p});
     return add(board,props);
    };
    PaperLiveInk.bard=(ctx,f)=>{
     if(f.cue==='bard-chord'){
      const pt=xy(u),br=document.querySelector('.board').getBoundingClientRect();
      staff.push({t:b.time,display:f.p,expected:[pt[0]*br.width/100,pt[1]*br.height/100]});
     }
     return draw(ctx,f);
    };
    const sprite=()=>document.querySelector('[data-hero=bard].unit .motion-frame');
    function run(to){
     while(b.time<to-1e-7){
      b.step();ev.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
      const cv=document.querySelector('.battle-ink'),active=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(!active.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;
      for(let j=3;j<data.length;j+=88)if(data[j]>33)++n;
      for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    function cast(){
     u.rage=100;u.cd=0;run(b.time+.05);u.cd=200;
     return ev.filter(e=>e.kind==='bardChord').at(-1);
    }
    run(.10);const first=cast();
    run(first.at+.43);
    const beforeFirstPulse=ev.filter(e=>e.kind==='bardNote').length;
    const playingEarly=sprite().dataset.action==='ult'&&sprite().dataset.motion==='cast';
    run(first.at+2.1);u.x+=.25;u.y-=.10;
    run(first.at+2.47);
    const playingLate=sprite().dataset.action==='ult'&&sprite().dataset.motion==='cast';
    const title=document.querySelector('.cast-name[data-actor="'+u.key+'"]')?.textContent;
    run(first.until+.9);
    const completed=ev.find(e=>e.kind==='bardChordEnd');
    const noScoreAfter=!document.querySelector('.battle-ink')?.dataset.inkCues?.split(' ').includes('bard-chord');
    const endedPose=sprite().dataset.action!=='ult';
    const firstNotes=ev.filter(e=>e.kind==='bardNote'&&e.at<=first.until+1e-7);
    const firstCleanses=ev.filter(e=>e.kind==='cleanse'&&e.at<=first.until+1e-7);
    const n=notes.slice(),c=cleanses.slice();
    const second=cast();
    run(second.at+.76);u.stun=b.time+1.55;run(b.time+.36);
    const stop=ev.filter(e=>e.kind==='bardChordEnd').at(-1);
    const earlyStop=!document.querySelector('.battle-ink')?.dataset.inkCues?.split(' ').includes('bard-chord');
    const earlyPose=sprite().dataset.action!=='ult';
    run(b.time+.9);
    return {width:document.documentElement.scrollWidth,cues:[...cues],pixels,first,second,beforeFirstPulse,playingEarly,playingLate,title,completed,stop,noScoreAfter,
     endedPose,earlyStop,earlyPose,firstNotes,firstCleanses,notes:n,cleanses:c,secondNotes:ev.filter(e=>e.kind==='bardNote'&&e.at>=second.at),
     tracked:staff.length>50&&staff.every(x=>Math.abs(x.display[0]-x.expected[0])<.001&&Math.abs(x.display[1]-x.expected[1])<.001),
     moved:new Set(staff.map(x=>x.display.join(','))).size>1};
   });
   for(const cue of ['bard-chord','bard-cleanse','bard-note-attack','bard-note-heal','bard-note-rage'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>2,cue+': '+JSON.stringify(result));
   assert.equal(result.beforeFirstPulse,0);assert(result.playingEarly&&result.playingLate&&result.tracked&&result.moved);
   assert(!result.completed.interrupted&&result.noScoreAfter&&result.endedPose&&result.stop.interrupted&&result.earlyStop&&result.earlyPose);
   assert.equal(result.secondNotes.length,2);
   const steps=Math.round(result.first.duration/.5);
   assert.equal(result.firstNotes.length,steps*2);assert.equal(result.notes.length,result.firstNotes.length);
   for(let i=0;i<result.notes.length;i+=2){
    const a=result.firstNotes[i],b=result.firstNotes[i+1],va=result.notes[i],vb=result.notes[i+1];
    assert(Math.abs(a.at-result.first.at-(i/2+1)*.5)<1e-6);
    assert(a.at===b.at&&va.t===a.at&&vb.t===b.at&&a.v!==b.v);
    assert.equal(va.cue,'bard-note-'+a.tone);assert.notDeepEqual(va.to,vb.to);
   }
   assert(result.firstCleanses.length>0&&result.firstCleanses.every(e=>e.status&&e.action==='ult'));assert.equal(result.cleanses.length,result.firstCleanses.length);
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   console.log(width+'px: continuous grounded score, live paired beats without visual delay, targeted cleanses, normal and hard-stop cleanup');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
