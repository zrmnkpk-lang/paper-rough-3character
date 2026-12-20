'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url=process.env.SUPPORT_UPGRADE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:width===1440?950:844},reducedMotion:width===390?'reduce':'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message)); await page.goto(url);
  const result=await page.evaluate(async()=>{
   await Promise.all(['bronze-ward','white-facet','judgment-blade','healing-silk'].map(async a=>{
    const im=new Image();im.src='assets/support-vfx/'+a+'.webp?v=painted1';await im.decode();
   }));
   r=P.startSquad('cleric',['cleric','paladin','hunter']);r.enemySeed=23;field(true);cancelAnimationFrame(tick);
   const c=b.units.find(q=>q.id==='cleric'),p=b.units.find(q=>q.id==='paladin'),foes=b.units.filter(q=>!q.ally);
   b.units.filter(q=>q.ally).forEach((q,i)=>Object.assign(q,{x:1.86+i*.86,y:4.60-i*.48}));
   foes.forEach((q,i)=>Object.assign(q,{x:1.8+i*.90,y:.85-i%2*.48}));
   for(const q of b.units){Object.assign(q,{hp:q.ally?51000:100000,max:100000,cd:200,skill:200,rage:0,reach:20});shown[q.key].hp=q.hp;}
   c.skills=[5,5,5];p.skills=[5,5,5];
   const cues=new Set(),samples={},events=[],emitted=[],seenPoses=new Set(),add=PaperBattleInk.add;
   let doCapture=false;
   PaperBattleInk.add=(board,args)=>{emitted.push({cue:args.cue,t:args.t,end:args.end});return add(board,args)};
   function run(to,pace=.05){
    while(b.time<to-1e-6){
     b.step(pace);events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();
     for(const role of [c,p]){
      const pose=document.querySelector('#u'+role.key+' .motion-frame')?.dataset.motion;
      if(pose)seenPoses.add(role.id+':'+pose);
     }
     for(const f of present)f.follow?.();
     const canvas=document.querySelector('.battle-ink');if(!canvas)continue;
     const contents=canvas.dataset.inkCues?.split(' ').filter(Boolean)||[];
     for(const cue of contents)cues.add(cue);
     if(doCapture||Math.round(b.time*20)%4>1)continue;doCapture=true;
     const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
     let n=0;for(let i=3;i<data.length;i+=32)if(data[i]>32)n++;
     for(const cue of contents)samples[cue]=Math.max(samples[cue]||0,n);
     doCapture=false;
    }
   }
   c.cd=0;run(.10);c.cd=200;run(1.35);
   c.cd=c.skill=0;p.skill=0;run(1.42);c.cd=c.skill=p.cd=p.skill=200;run(2.65);
   c.cd=p.cd=0;c.rage=p.rage=100;run(2.70);c.cd=p.cd=200;run(4.35);
   run(14.65,.1);run(29.8,.25);run(31.6,.05);
   return{cues:[...cues],samples,emitted,seenPoses:[...seenPoses],width:document.documentElement.scrollWidth,
    healTicks:events.filter(e=>e.u===c.key&&e.action==='ult'&&['vitals','heal'].includes(e.kind)&&e.delta>0).length,
    shields:events.filter(e=>e.u===p.key&&e.kind==='shield'&&e.action==='ult'&&e.shieldDelta>0).length,
    verdictHits:events.filter(e=>e.u===c.key&&e.kind==='hit'&&e.action==='leader').length};
  });
  for(const cue of ['cleric-passive','cleric-skill','cleric-regen','cleric-regen-pulse','cleric-verdict','cleric-release-single','cleric-release-group','paladin-ward','paladin-dome','paladin-invulnerable','paladin-mend','paladin-release-single','paladin-release-group'])
   assert.ok(result.cues.includes(cue)&&result.samples[cue]>0,JSON.stringify({width,cue,result}));
  assert.equal(result.emitted.filter(x=>x.cue==='cleric-regen-pulse').length,result.healTicks);
  assert.equal(result.emitted.filter(x=>x.cue==='paladin-dome').length,result.shields);
  assert.equal(result.emitted.filter(x=>x.cue==='cleric-verdict').length,result.verdictHits);
  assert.equal(result.shields,3);assert.equal(result.verdictHits,3);
  assert.ok(result.seenPoses.some(p=>p.startsWith('cleric:')&&p.includes('cast')));
  assert.ok(result.seenPoses.some(p=>p.startsWith('paladin:')&&p.includes('cast')));
  assert.equal(result.width,width);assert.deepEqual(errors,[]);
  console.log(width+'px: 4 paint assets decode; all support cues paint; actual heal/shield/judgment counts match; both cast poses animate.');
  await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
