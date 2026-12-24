'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,mode] of [[1400,900,'no-preference'],[390,844,'no-preference'],[390,844,'reduce']]){
   const pg=await browser.newPage({viewport:{width,height},reducedMotion:mode});
   const issues=[];pg.on('pageerror',e=>issues.push(e.message));
   await pg.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
   const data=await pg.evaluate(async()=>{
    const out={};
    r=Paper.run('hunter');
    for(const id of ['hunter','blossom','gunslinger']){r.phase='recruit';r.offer=[id];Paper.join(r,id)}
    for(let seed=1;seed<1000;seed++){
     const pick=Paper.enemies.draw(Paper.stages[0],3,Paper.enemies.seeded(seed,0));
     if(pick.some(x=>x.id==='archer')){r.enemySeed=seed;break}
    }
    field(true);cancelAnimationFrame(tick);
    await Promise.all([...document.querySelectorAll('.actor img')].map(i=>i.decode()));
    const h=b.units.find(u=>u.id==='hunter'),foe=b.units.find(u=>u.id==='archer');
    const board=document.querySelector('.board');
    function queue(src,dst,t){
     const e={u:src.key,v:dst.key,at:t,action:'basic',src:{x:src.x,y:src.y},dst:{x:dst.x,y:dst.y}};
     feedback({...e,kind:'basic'});feedback({...e,kind:'hit'});
    }
    function advance(t){visual=t;paint();sync();for(const q of present)q.follow?.()}
    function shot(u){return document.querySelector('.authored-shot[data-source="'+u.key+'"]')}
    const motion=()=>document.querySelector('#u'+h.key+' .motion-frame').dataset.motion;
    const foePhase=()=>document.querySelector('#u'+foe.key).dataset.enemyBeat;
    const actor=u=>document.querySelector('#u'+u.key+' .actor > img');
    queue(h,foe,0);queue(foe,h,0);
    advance(.07);out.ready=motion();out.early=!!shot(h)||!!shot(foe);
    advance(.08);out.lift=motion();out.foe_ready=foePhase();
    advance(.15);out.foe_windup=foePhase();out.windup=motion();out.before=!!shot(h)||!!shot(foe);
    advance(.299);out.stillBefore=!!shot(h)||!!shot(foe);
    advance(.3);out.foe_release=foePhase();out.release=motion();
    const a=shot(h),c=shot(foe);
    if(!a||!c)throw Error('Expected authored shots from both sides');
    await Promise.all([a,c].map(i=>i.querySelector('img').decode()));
    const heroCell=document.querySelector('#u'+h.key+' .motion-frame'),point=PaperProjectiles.heroes.hunter;
    const marker=document.createElement('i');
    marker.style.cssText='position:absolute;left:'+100*point.x+'%;top:'+100*point.y+'%;width:0;height:0';
    heroCell.append(marker);
    const mark=marker.getBoundingClientRect(),plane=board.getBoundingClientRect();
    marker.remove();
    const start={x:parseFloat(a.style.left),y:parseFloat(a.style.top)};
    out.anchorError=Math.hypot(plane.left+plane.width*start.x*.01-mark.left,plane.top+plane.height*start.y*.01-mark.top);
    out.enemyNotCenter=Math.abs(parseFloat(c.style.left)-xy(foe)[0]);
    out.flip=getComputedStyle(actor(foe)).transform;
    out.pixels=a.querySelector('img').getBoundingClientRect().width;
    out.shapes=[a.dataset.weapon,c.dataset.weapon];
    const life=n=>n.getAnimations()[0].effect.getTiming().duration/1000;
    const heroFlight=life(a),foeFlight=life(c);
    advance(.3+heroFlight/2);out.travel=Math.hypot(parseFloat(a.style.left)-start.x,parseFloat(a.style.top)-start.y);
    advance(.61);out.foe_hold=foePhase();out.hold=motion();
    advance(Math.max(.61,.301+heroFlight,.301+foeFlight));out.gone=!shot(h)&&!shot(foe);
    advance(.67);out.recover=motion();
    advance(.8);out.foe_idle=foePhase();out.idle=motion();
    return out;
   });
   assert.equal(data.ready,'ready');assert.equal(data.lift,'lift');assert.equal(data.windup,'windup');assert.equal(data.release,'strike');
   assert.equal(data.hold,await pg.evaluate(()=>PaperDuo.isNatural('hunter','basic'))?'follow-through':'strike');assert.equal(data.recover,'recover');assert.equal(data.idle,'idle');
   assert.deepEqual(['ready','windup','release','hold','idle'].map(k=>data['foe_'+k]),['ready','windup','strike','strike','idle']);
   assert.ok(!data.early&&!data.before&&!data.stillBefore&&data.gone,JSON.stringify(data));
   assert.ok(data.anchorError<1.5&&data.enemyNotCenter>1,JSON.stringify({width,mode,data}));
   assert.match(data.flip,/^matrix\(-1,/);
   assert.ok(data.travel>.5&&data.pixels>30,JSON.stringify(data));
   assert.deepEqual(data.shapes,['arrow','arrow']);assert.deepEqual(issues,[]);
   console.log(width,mode,'normal strike origins, silhouette, travel and 0/.08/.15/.30/.67/.80 cues passed');
   await pg.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

