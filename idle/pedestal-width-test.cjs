'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1344,756],[390,844],[667,375]]){
   const page=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
   await page.goto(require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   for(const battle of [false,true]){
    const samples=[];
    for(const count of [3,4,5]){
     samples.push(await page.evaluate(([count,battle])=>{
      r=P.startSquad('hunter',['hunter','warden','cleric']);for(const id of ['ember','blossom'].slice(0,count-3)){
       r.phase='recruit';r.offer=[id];P.join(r,id);
      }
      r.phase='deploy';field(battle);cancelAnimationFrame(tick);
      const roster=document.querySelector('.scene .roster').getBoundingClientRect(),dock=document.querySelector('.roster-pedestal').getBoundingClientRect();
      const cards=[...document.querySelectorAll('.scene .slot')].map(el=>el.getBoundingClientRect());
      return {count:cards.length,rosterWidth:roster.width,dockLeft:dock.left,dockRight:dock.right,
       cardWidth:cards[0].width,center:(cards[0].left+cards.at(-1).right)/2,
       dockCenter:(dock.left+dock.right)/2,viewport:innerWidth};
     },[count,battle]));
    }
    for(let i=0;i<samples.length;i++){
     const one=samples[i],full=samples.at(-1);
     assert.equal(one.count,i+3);
     for(const prop of ['rosterWidth','dockLeft','dockRight','cardWidth'])assert.ok(Math.abs(one[prop]-full[prop])<1,JSON.stringify(samples));
     assert.ok(Math.abs(one.center-one.dockCenter)<1&&one.dockLeft>=-1&&one.dockRight<=one.viewport+1,JSON.stringify(samples));
    }
   }
   await page.close();console.log(width,height,'3/4/5 cards retain the fixed five-card pedestal in deployment and battle');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
