'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try {
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.RANGED_ART_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   await page.locator('.book-cover').waitFor();
   const report=await page.evaluate(async()=>{
    const roles=['hunter','gunslinger','alchemist','tinkerer'];
    const slots=['leader','main','passive','skill','ult'];
    const images=await Promise.all(roles.flatMap(id=>slots.map(async slot=>{
     const img=new Image();img.src='assets/skill-icons-role/'+id+'-'+slot+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];
    })));
    async function record(id,mode,setup){
     r=Paper.startSquad(id,[id,'paladin','ember']);
     field(true);cancelAnimationFrame(tick);
     const lead=b.units.find(u=>u.id===id),foes=b.units.filter(u=>!u.ally);
     for(const u of b.units)Object.assign(u,{stun:99,skill:99,cd:99});
     Object.assign(lead,{stun:0,cd:0,skill:mode==='skill'?0:99,rage:mode==='ult'?100:0,skills:[5,5,5],x:2,y:3.2});
     foes.forEach((q,i)=>Object.assign(q,{hp:1e5,max:1e5,x:1.6+i*.70,y:2.1+i*.12}));
     setup?.(lead,foes);
     const times={},kinds={},views=[];
     let upcast=false,shieldCue=false,hasSharedSlow=false,firstShot=Infinity;
     for(let k=0;k<112;k++){
      b.step(.05);
      for(const event of b.events){
       const kind=event.u===lead.key?event.kind:null;
       if(kind)(kinds[kind]??=[]).push([event.at,event.ammo??event.type??event.potion??null]);
       feedback(event);
      }
      visual=b.time;paint();sync();
      for(const state of present)state.follow?.();
      const tree=document.querySelector('#u'+lead.key+' .motion-frame');
      if(tree?.dataset.sheet==='rain-release'&&tree.style.backgroundPosition==='0% 0%'&&!tree.classList.contains('sheet-pending'))upcast=true;
      const canvas=document.querySelector('.battle-ink');
      for(const effect of canvas?.dataset.inkCues?.split(' ').filter(Boolean)||[])times[effect]??=b.time;
      if(document.querySelector('[data-source="'+lead.key+'"][data-ammo]'))firstShot=Math.min(firstShot,b.time);
      if(document.querySelector('.mech-unit[data-mech="guard"]'))shieldCue=true;
      const slow=document.querySelector('[data-status="alchemy-adhesive"]');
      if(slow?.getAttribute('src')?.endsWith('/slow.webp'))hasSharedSlow=true;
      if(k===30||k===51)views.push(document.documentElement.scrollWidth);
      if(k>=5&&lead.rage<100)lead.skill=lead.cd=99;
      // Let image preload resolve in the real browser while retaining the combat clock.
      if(k%5===0)await new Promise(resolve=>setTimeout(resolve,2));
     }
     return {kinds,views,times,upcast,firstShot,shieldCue,hasSharedSlow};
    }
    return {images,
     hunter:await record('hunter','ult'),
     gun:await record('gunslinger','ult',u=>u.heat=90),
     alchemy:await record('alchemist','ult'),
     guard:await record('tinkerer','skill'),
     tower:await record('tinkerer','ult')
    };
   });
   assert.equal(report.images.length,20);assert.ok(report.images.every(([w,h])=>w===h&&w>=176));
   assert.equal(report.hunter.kinds['rain-arrow'].length,8);
   assert.ok(report.hunter.upcast,JSON.stringify(report.hunter));
   assert.ok(report.hunter.times['hunter-rain']>=report.hunter.kinds['rain-arrow'][0][0]-1e-8);
   const launch=report.gun.kinds.hit.find(x=>x[1]==='armor-piercing')[0],v=report.gun.times;
   assert.ok(v['gunslinger-sniper']<launch);
   assert.ok(v['gunslinger-muzzle-heavy']>=launch-1e-8);
   assert.ok(report.gun.firstShot>=launch-1e-8);
   assert.ok(v['gunslinger-impact']>=launch-1e-8&&v['gunslinger-wound']>=launch-1e-8);
   assert.ok(v['gunslinger-overheat']>=launch-1e-8);
   for(const cue of ['alchemy-bomb','alchemy-blast','alchemy-potion-hold'])assert.ok(report.alchemy.times[cue]>0,cue);
   assert.ok(report.alchemy.hasSharedSlow);
   assert.ok(report.guard.shieldCue&&report.guard.kinds['mech-spawn'].some(([,x])=>x==='guard'));
   assert.ok(report.tower.kinds['mech-spawn'].some(([,x])=>x==='tower'));
   assert.ok(report.guard.times['mech-deploy']>0&&report.tower.times['mech-deploy']>0);
   assert.ok(['hunter','gun','alchemy','guard','tower'].every(x=>report[x].views.every(n=>n===width)));
   assert.deepEqual(errors,[]);
   console.log(width+'px: decoded 20 circles; airborne bow release and 8 arrows; true release time for muzzle/impact; shared alchemy status; both mech deployments.');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
