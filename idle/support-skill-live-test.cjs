'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.SUPPORT_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:840},reducedMotion:width===390?'reduce':'no-preference'}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));await page.goto(url);
   const result=await page.evaluate(async()=>{
    const icons=await Promise.all(['cleric','bard','blossom'].flatMap(id=>['leader','main','passive','skill','ult'].map(async slot=>{
     const img=new Image();img.src='assets/skill-icons-role/'+id+'-'+slot+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];
    })));
    r=P.startSquad('cleric',['cleric','bard','blossom']);r.enemySeed=23;field(true);cancelAnimationFrame(tick);
    const cl=b.units.find(u=>u.id==='cleric'),bl=b.units.find(u=>u.id==='blossom');
    for(const q of b.units){
     Object.assign(q,{hp:q.ally?51000:100000,max:100000,cd:200,skill:200,rage:0,reach:20});
     shown[q.key].hp=q.hp;
    }
    Object.assign(bl,{x:2.6,y:4.3,power:25});
    const shots=[],cues=new Set(),events=[],pixels={},add=PaperBattleInk.add;
    PaperBattleInk.add=(board,args)=>{if(/^(blossom-petal-mark|cleric-regen-pulse)$/.test(args.cue))shots.push({cue:args.cue,t:args.t,p:args.p});return add(board,args);};
    function run(to){while(b.time<to-1e-7){
     b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
     const cv=document.querySelector('.battle-ink'),active=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
     for(const cue of active)cues.add(cue);if(!active.some(x=>/(petal-mark|regen-pulse)$/.test(x)))continue;
     const bytes=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let j=3;j<bytes.length;j+=48)if(bytes[j]>22)++n;
     for(const cue of active)pixels[cue]=Math.max(n,pixels[cue]||0);
    }}
    bl.cd=0;run(.05);bl.cd=200;run(1.2);
    const m=events.find(e=>e.u===bl.key&&e.kind==='mark'),fx=shots.find(s=>s.cue==='blossom-petal-mark');
    cl.cd=0;cl.rage=100;run(2.8);
    const actualClericHeals=events.filter(e=>e.u===cl.key&&e.kind==='heal'&&e.action==='ult'&&e.delta>0).length;
    return {icons,pixels,cues:[...cues],shots,m,fx,actualClericHeals,bodyWidth:document.documentElement.scrollWidth};
   });
   assert.equal(result.icons.length,15);
   for(const size of result.icons)assert.deepEqual(size,[192,192]);
   for(const cue of ['blossom-petal-mark','cleric-regen','cleric-regen-pulse'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>2,cue+': '+JSON.stringify(result));
   assert(result.fx.t>result.m.at);
   assert.equal(result.shots.filter(s=>s.cue==='cleric-regen-pulse').length,result.actualClericHeals);
   assert.equal(result.bodyWidth,width);assert.deepEqual(errors,[]);
   console.log(width+'px: all 15 icons decode; target-hit petal effect and real slow-heal ticks draw without overflow');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
