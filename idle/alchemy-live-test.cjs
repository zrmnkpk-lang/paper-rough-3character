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
    const all=new Set(),pixels={},events=[];
    function run(to){
     while(b.time<to-1e-7){
      b.step();events.push(...b.events);b.events.forEach(feedback);
      visual=b.time;paint();sync();
      const cv=document.querySelector('.battle-ink'),cues=cv?.dataset.inkCues?.split(' ').filter(Boolean)||[];
      for(const cue of cues)all.add(cue);
      if(!cues.length)continue;
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;
      for(let j=3;j<data.length;j+=80)if(data[j]>35)++n;
      for(const cue of cues)pixels[cue]=Math.max(pixels[cue]||0,n);
     }
    }
    run(3.15);
    const el=document.querySelector('[data-hero=alchemist].unit'),rack=el.querySelector('.alchemy-stock'),initial=rack.getAttribute('aria-label');
    u.alchemyStock.splice(0,u.alchemyStock.length,'corrosive','toxin','adhesive','frailty','coolant','toxin');sync();
    const stock=[...rack.querySelectorAll('[data-potion]')].map(e=>[e.dataset.potion,+e.innerText]);
    const bounds=rack.getBoundingClientRect(),hud=el.querySelector('.life').getBoundingClientRect();
    const pos=[bounds.right<hud.left+hud.width/2,bounds.top>hud.bottom,bounds.width];
    u.skill=0;u.cd=0;run(5.50);
    u.skill=200;u.rage=100;u.cd=0;run(7.2);
    const statuses=[...document.querySelectorAll('#u'+f.key+' .unit-statuses [data-status^="alchemy-"]')];
    await Promise.all(statuses.map(i=>i.decode()));
    const names=statuses.map(e=>e.title),assetSets=statuses.map(e=>e.getAttribute('src'));
    return {cues:[...all],pixels,initial,stock,pos,names,assets:assetSets,width:document.documentElement.scrollWidth,events:events.filter(e=>e.kind.startsWith('alchemy')).map(e=>e.kind)};
   });
   for(const cue of ['alchemy-bottle','alchemy-apply','alchemy-bomb','alchemy-blast','alchemy-refund'])
    assert(result.cues.includes(cue)&&result.pixels[cue]>(cue==='alchemy-blast'?70:1),cue+': '+JSON.stringify(result));
   assert.match(result.initial,/药剂库存.+1 瓶/);
   assert.deepEqual(result.stock,[['corrosive',1],['toxin',2],['adhesive',1],['frailty',1],['coolant',1]]);
   assert(result.pos[0]&&result.pos[1]&&result.pos[2]>0,JSON.stringify(result.pos));
   assert.equal(new Set(result.assets).size,5);
   assert(result.names.some(t=>t.includes('获得护盾量'))&&result.names.some(t=>t.includes('不影响技能')));
   assert.equal(result.width,width);assert.deepEqual(errs,[]);
   if(process.env.ALCHEMY_SHOTS)await page.screenshot({path:process.env.ALCHEMY_SHOTS+'-'+width+'.png'});
   console.log(width+'px: rack position/count groups, 5 decoded icons/labels, actual travel/impact/explosion/refund and frame pixels PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
