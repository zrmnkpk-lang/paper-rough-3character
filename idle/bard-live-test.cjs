'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.BARD_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));await page.goto(url);
   assert.equal(await page.evaluate(()=>typeof PaperLiveInk.bard),'function');
   const result=await page.evaluate(async()=>{
    r=P.startSquad('bard',['bard','cleric','ember']);r.enemySeed=23;
    r.party.find(q=>q.id==='bard').skills=[5,5,5];field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='bard'),friends=b.units.filter(q=>q.ally&&q!==u),foes=b.units.filter(q=>!q.ally);
    for(const q of b.units){
     Object.assign(q,{hp:100000,max:100000,cd:200,skill:200,rage:0,reach:20});
     shown[q.key].hp=q.hp;
    }
    const [soft,heavy]=friends;
    Object.assign(u,{x:2.6,y:4.6,power:55});Object.assign(soft,{x:1.2,y:5.10,hp:72000,power:80});shown[soft.key].hp=soft.hp;
    Object.assign(heavy,{x:3.8,y:5.25,hp:49000,power:105});shown[heavy.key].hp=heavy.hp;
    foes.forEach((q,i)=>Object.assign(q,{x:[2.6,1.5,4.21][i],y:[3.25,2.05,1.05][i],power:5}));
    const events=[],cues=new Set(),pixels={},paths=[];
    const add=PaperBattleInk.add;
    PaperBattleInk.add=(board,props)=>{
     if(props.cue.startsWith('bard-note'))paths.push({cue:props.cue,from:props.from,to:props.to});
     return add(board,props);
    };
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();for(const f of present)f.follow?.();
      const cv=document.querySelector('.battle-ink'),active=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of active)cues.add(cue);
      if(!active.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let n=0;for(let j=3;j<data.length;j+=64)if(data[j]>35)++n;
      for(const cue of active)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    function cast(type){
     u.rage=0;u.cd=0;u.skill=type==='skill'?0:200;run(b.time+.05);u.cd=200;
    }
    run(.10);const opening=events.filter(e=>e.kind==='bardNote'||e.kind==='bardMarch').length;
    for(let i=0;i<3;i++){cast('basic');run(b.time+.94);}
    const attack=document.querySelector('#u'+heavy.key+' [data-status="bardAttack"]');
    await attack.decode();const attackBadge=attack.getAttribute('src');
    for(let i=3;i<9;i++){cast('basic');run(b.time+.94);}
    cast('skill');run(b.time+.85);
    const march=events.filter(e=>e.kind==='bardMarch'),notes=events.filter(e=>e.kind==='bardNote');
    const speed=document.querySelector('#u'+heavy.key+' [data-status="haste"]');await speed.decode();
    const hasteBadge=speed.getAttribute('src'),oldUltDamage=events.filter(e=>e.action==='skill'&&e.kind==='hit').length;
    const kit=P.heroBudget.bard;
    return {cues:[...cues],pixels,opening,paths,march,notes,hasteBadge,attackBadge,bard:u.key,heavy:heavy.key,width:document.documentElement.scrollWidth,
     expectedDuration:kit.hasteSeconds*(1+kit.buffBonus),skillEventsDamage:oldUltDamage};
   });
   for(const cue of ['bard-note-attack','bard-note-heal','bard-note-rage','bard-march'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>3,cue+': '+JSON.stringify(result));
   assert.equal(result.opening,0);assert.equal(result.skillEventsDamage,0);
   assert.deepEqual(result.notes.map(e=>e.tone),['attack','attack','heal','heal','rage','rage']);
   for(let i=0;i<6;i+=2){
    assert.equal(result.notes[i].at,result.notes[i+1].at);assert.notEqual(result.notes[i].v,result.notes[i+1].v);
    assert.notDeepEqual(result.paths[i].to,result.paths[i+1].to);
   }
   assert.deepEqual(result.march.map(e=>e.v),[result.bard,result.heavy]);
   assert(result.march.every(e=>e.duration===result.expectedDuration));
   assert.match(result.attackBadge,/attack-up\.svg$/);assert.match(result.hasteBadge,/\/haste\.webp$/);
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   console.log(width+'px: three distinct synced tone cues, two physical note paths, generic attack/haste status, true March only, no opener effects');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
