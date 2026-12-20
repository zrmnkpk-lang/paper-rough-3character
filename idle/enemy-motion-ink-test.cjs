'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<canvas width="1000" height="650"></canvas>');
  for(const f of ['enemy-data.js','live-vfx-enemy-motion.js'])await page.addScriptTag({path:path.join(__dirname,f)});
  const check=await page.evaluate(()=>{
   const bind=PaperEnemyMotion.cue,paint=PaperLiveInk.enemyMotion;
   const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
   function render(cue,id,phase,{low=false,still=false}= {}){
    const w=canvas.width,h=canvas.height,eventKey=829;
    ctx.clearRect(0,0,w,h);ctx.save();
    const handled=paint(ctx,{
     cue,id,key:eventKey,p:[500,363],from:[280,288],to:[680,284],dir:1,age:phase*.82,duration:.82,
     phase,body:121,rX:325,rY:212,w,h,still,low
    });ctx.restore();
    const d=ctx.getImageData(0,0,w,h).data;
    let count=0,sum=0,peak=0,xTotal=0;
    for(let i=3;i<d.length;i+=4)if(d[i]>6){
     count++;peak=Math.max(peak,d[i]);sum=(sum+Math.imul((i>>2)+1,d[i]+d[i-2]*7+d[i-1]*13))>>>0;
     xTotal+=(i>>2)%w;
    }
    return {handled,count,sum,peak,cx:count?xTotal/count:0};
   }
   const spells=[],mistakes=[];
   for(const card of Object.values(PaperEnemies.cards)){
    for(const action of ['skill','ult']){
     const cast=bind(card,action,'cast'),impact=bind(card,action,'impact'),maybe=[...['flight','area'].map(phase=>bind(card,action,phase)).filter(Boolean)];
     if(!cast||!impact)mistakes.push(card.id+':'+action+': missing cast/impact');
     for(const state of [cast,impact,...maybe]){
      const before=render(state,card.id,.26),after=render(state,card.id,.67);
      if(!before.handled||before.count<8||after.count<8||before.sum===after.sum)mistakes.push(card.id+':'+action+':'+state);
     }
     spells.push([card.id,action,cast,impact,maybe]);
    }
   }
   const base='enemy-motion-flight-hit';
   const early=render(base,'archer',.22),late=render(base,'archer',.72),still=render(base,'archer',.72,{still:true});
   const sameBoss=['bastion','boss','regent'].map(id=>render('enemy-motion-area-all',id,.44).sum);
   const native=render('enemy-motion-area-all','boss',.44),budget=render('enemy-motion-area-all','boss',.44,{low:true});
   return {spells:spells.length,mistakes,early,late,still,sameBoss,native,budget,
    wrongBasic:bind(PaperEnemies.cards.archer,'basic','impact','hit'),
    doubleStatus:bind(PaperEnemies.cards.briarling,'skill','impact','mark'),
    actualHit:bind(PaperEnemies.cards.briarling,'skill','impact','hit'),
    passiveShield:bind(PaperEnemies.cards['thorn-vicar'],'basic','impact','shield'),
    passiveHit:bind(PaperEnemies.cards.hound,'basic','impact','hit'),
    passiveMark:bind(PaperEnemies.cards['spore-moth'],'basic','impact','mark'),
    passiveHeal:bind(PaperEnemies.cards['mire-wraith'],'basic','impact','heal')};
  });
  assert.equal(check.spells,102);assert.deepEqual(check.mistakes,[]);
  assert.ok(check.late.cx>check.early.cx+100,'travelling projectile paint should advance along its route');
  assert.ok(check.still.cx<315&&check.still.count<check.late.count,'reduced motion keeps a source glint instead of a travelling projectile');
  assert.equal(new Set(check.sameBoss).size,3,'bosses have different signatures even on the same cue');
  assert.ok(check.budget.peak>35&&check.budget.sum!==check.native.sum,'low quality preserves the telegraph but economizes detail');
  assert.equal(check.wrongBasic,null);assert.equal(check.doubleStatus,null);
  assert.equal(check.actualHit,'enemy-motion-impact-mark');
  assert.deepEqual([check.passiveShield,check.passiveHit,check.passiveMark,check.passiveHeal],
   ['enemy-motion-impact-shield','enemy-motion-impact-hit','enemy-motion-impact-mark','enemy-motion-impact-selfheal']);
  assert.deepEqual(errors,[]);
  console.log('Enemy Canvas motion: all 51 enemies / 102 active slots, all 4 passive families, moving trajectories, boss signatures, low/reduced modes passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
