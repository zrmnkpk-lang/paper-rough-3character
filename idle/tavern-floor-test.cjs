'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
const guests=['alchemist','druid','axeman','stormcaller','warden','gunslinger'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,fallback] of [[1992,1200,false],[1440,810,true],[844,390,false],[390,844,false]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(({guests,fallback})=>{
    localStorage.setItem('paper-dawn/party-v1/lead-offer',JSON.stringify(guests));
    sessionStorage.setItem('paper-dawn/party-v1/book-stage','tavern');
    if(fallback){
     const native=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(type,...rest){return type.startsWith('webgl')?null:native.call(this,type,...rest)};
    }
   },{guests,fallback});
   await p.goto(url);
   const cards=p.locator('.tavern-hero');
   await cards.first().waitFor();
   const sample=()=>p.evaluate(()=>{
    const cast=document.querySelector('.tavern-cast'),bubble=document.querySelector('.keeper-bubble').getBoundingClientRect();
    const rect=cast.getBoundingClientRect();
    return {stage:document.body.dataset.stageMode,bubble:[bubble.right,bubble.width,bubble.height],mid:rect.left+rect.width*.5,
     hero:[...cast.querySelectorAll('.tavern-hero')].map(el=>{
      const sty=getComputedStyle(el),spot=el.querySelector('.tavern-spot').getBoundingClientRect();
      const tag=el.querySelector('.tavern-tag').getBoundingClientRect();
      const unit=k=>parseFloat(sty.getPropertyValue(k));
      const id=el.dataset.hero,pose=tavernPose(id,[...cast.children].indexOf(el));
      return {id,x:unit('--tx'),y:unit('--ty'),scale:unit('--room-depth'),lean:unit('--stance-lean'),
       tag:[tag.left,tag.right,tag.bottom],ground:[spot.left+spot.width/2,spot.top+spot.height/2],pose};
     })};
   });
   const first=await sample();
   assert.equal(first.hero.length,6);
   if(fallback)assert.equal(first.stage,'fallback');
   assert.equal(new Set(first.hero.map(e=>e.lean)).size,6);
   assert.ok(Math.max(...first.hero.slice(0,3).map(e=>e.scale))<Math.min(...first.hero.slice(3).map(e=>e.scale)));
   for(const e of first.hero){
    assert.ok(e.x>52&&e.x<85&&e.y>64&&e.y<78,JSON.stringify(e));
    assert.ok(e.tag[0]>=0&&e.tag[1]<=width&&e.tag[2]<height,JSON.stringify(e));
    if(width>height)assert.ok(e.ground[0]>first.mid,JSON.stringify(e));
   }
   if(width>=1440)assert.ok(first.bubble[1]>=600&&first.bubble[2]>=height*.18&&first.bubble[0]<first.mid+width*.03);
   for(const id of guests){
    await p.locator('[data-cmd="focus:'+id+'"]').click({timeout:2200});
    assert.ok(await p.locator('.tavern-hero[data-hero="'+id+'"].focused').count());
   }
   assert.deepEqual((await sample()).hero.map(e=>e.pose),first.hero.map(e=>e.pose));
   await p.reload();await cards.first().waitFor();
   assert.deepEqual((await sample()).hero.map(e=>e.pose),first.hero.map(e=>e.pose),'same offer keeps its stance');
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'tavern-floor-'+width+'.png')});
   assert.deepEqual(errors,[]);
   console.log(width,fallback?'CSS fallback':'default','floor anchors, perspective, clickable guests, stable stances, keeper card');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
