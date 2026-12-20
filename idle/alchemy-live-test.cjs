'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errs=[];
   page.on('pageerror',error=>errs.push(error.message));await page.goto(url);
   assert.equal(await page.evaluate(()=>typeof PaperLiveInk.alchemy),'function');
   const result=await page.evaluate(async()=>{
    r=P.startSquad('alchemist',['alchemist','cleric','paladin']);r.enemySeed=23;
    field(true);cancelAnimationFrame(tick);
    const u=b.units.find(q=>q.id==='alchemist'),f=b.units.find(q=>!q.ally);
    const enemies=b.units.filter(q=>!q.ally);
    for(const q of b.units)Object.assign(q,{hp:100000,max:100000,reach:20,cd:200,skill:200,rage:0});
    Object.assign(u,{x:2.6,y:4.6,skills:[5,5,5]});
    Object.assign(b.units[1],{x:1.5,y:4.8});Object.assign(b.units[2],{x:3.5,y:4.8});
    enemies.forEach((q,i)=>Object.assign(q,{x:2.6+i*.13,y:3.0-i*.65}));
    const all=new Set(),pixels={},events=[];let duplicate=0;
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();
      duplicate+=document.querySelectorAll('[data-fx="projectile"][data-source="'+u.key+'"]').length;
      const cv=document.querySelector('.battle-ink'),cues=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of cues)all.add(cue);
      if(!cues.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;
      for(let j=3;j<data.length;j+=80)if(data[j]>35)++n;
      for(const cue of cues)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    run(.60);
    const idleMixes=events.filter(e=>e.kind==='alchemyMix').length;
    u.cd=0;run(.08+b.time);
    u.cd=200;run(1.65);
    const basic=events.filter(e=>e.u===u.key&&e.action==='basic'&&['alchemyMix','alchemyBottle','hit'].includes(e.kind)&&!e.dot);
    u.skill=0;u.cd=0;run(b.time+.08);
    u.cd=200;u.skill=200;run(3.10);
    const skill=events.filter(e=>e.u===u.key&&e.action==='skill'&&['alchemyMix','alchemyBottle'].includes(e.kind));
    u.rage=100;u.cd=0;run(b.time+.08);
    u.cd=200;run(4.35);
    const shape=(type,index=0,batchSize=1)=>{
     const test=document.createElement('canvas');test.width=280;test.height=180;
     const ctx=test.getContext('2d'),fx={cue:'alchemy-bottle',potion:type,index,batchSize,p:[100,100],from:[70,126],to:[205,126],body:112,still:true,age:.5,duration:1,phase:.5,key:7};
     PaperLiveInk.alchemy(ctx,fx);
     const rgba=ctx.getImageData(0,0,test.width,test.height).data,mask=new Uint8Array(rgba.length/4);
     for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4+3]>60?1:0;
     return mask.join('');
    };
    const silhouettes=new Set(P.heroBudget.alchemy.types.map(type=>shape(type))).size;
    const trajectories=new Set([0,1,2,3].map(index=>shape('corrosive',index,4))).size;
    const statuses=[...document.querySelectorAll('#u'+f.key+' .unit-statuses [data-status^="alchemy-"]')];
    await Promise.all(statuses.map(i=>i.decode()));
    const names=statuses.map(e=>e.title),assetSets=statuses.map(e=>e.getAttribute('src'));
    return {cues:[...all],pixels,duplicate,idleMixes,basic,skill,silhouettes,trajectories,stockUI:document.querySelectorAll('.alchemy-stock').length,names,assets:assetSets,width:document.documentElement.scrollWidth,events:events.filter(e=>e.kind.startsWith('alchemy')).map(e=>e.kind)};
   });
   for(const cue of ['alchemy-mix','alchemy-bottle','alchemy-apply','alchemy-bomb','alchemy-blast','alchemy-refund'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>(cue==='alchemy-blast'?70:1),cue+': '+JSON.stringify(result));
   assert.equal(result.stockUI,0);assert.equal(result.idleMixes,0);assert.equal(result.duplicate,0);
   assert.equal(result.silhouettes,5);assert.equal(result.trajectories,4);
   assert.deepEqual(result.basic.map(e=>e.kind),['alchemyMix','alchemyBottle','hit']);
   assert.equal(result.basic[0].potions[0],result.basic[1].potion);
   assert.equal(result.basic[1].potion,result.basic[2].alchemyPotion);
   assert(result.basic[0].at<result.basic[1].at&&result.basic[1].at<result.basic[2].at);
   const [mix,...group]=result.skill;
   assert.equal(mix.potions.length,4);assert.equal(group.length,4);
   assert(group.every((e,i)=>e.at===group[0].at&&e.index===i&&e.potion===mix.potions[i]));
   assert.equal(new Set(result.assets).size,5);
   assert(result.names.some(t=>t.includes('获得护盾量'))&&result.names.some(t=>t.includes('不影响技能')));
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   if(process.env.ALCHEMY_SHOTS)await page.screenshot({path:process.env.ALCHEMY_SHOTS+'-'+width+'.png'});
   console.log(width+'px: no stock or duplicate projectile, 5 distinct silhouettes/status icons, actual mixing, simultaneous volley and ultimate pixels PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
