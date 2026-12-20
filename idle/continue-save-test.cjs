'use strict';
// CHROME=/path/to/chromium node idle/continue-save-test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const home=require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
const slot='paper-dawn/party-v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1344,756],[390,844]]){
   const mobile=width<500,page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const button=page.getByRole('button',{name:'继续游戏',exact:true});
   const click=cmd=>page.locator('[data-cmd="'+cmd+'"]').first()[mobile?'tap':'click']();
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
   const checkSave=(phase,stage=0)=>page.evaluate(([k,phase,stage])=>{
    const run=Paper.startSquad('hunter',['hunter','warden','cleric']);
    run.phase=phase;run.stage=stage;run.wins=phase==='end'?Paper.stages.length:stage;
    if(phase==='reward')run.offer=[{id:'team',i:0,lv:1,rarity:'common'}];
    if(phase==='recruit')run.offer=['blossom','druid','ember'];
    localStorage.setItem(k,JSON.stringify(run));return run;
   },[slot,phase,stage]);
   await page.goto(home);
   // The wooden plate is decorative; all three controls are sibling overlays.
   const desk=await page.locator('.desk-surface').evaluate(async el=>{
    const css=getComputedStyle(el),plate=getComputedStyle(el,"::before");
    const url=plate.backgroundImage.match(/^url\("(.+)"\)$/)[1];
    const img=new Image;img.src=url;await img.decode();
    return {art:url.split('/').at(-1),size:[img.naturalWidth,img.naturalHeight],
     canReceiveInput:css.pointerEvents!=='none',crisp:css.transform==='none'&&plate.filter.includes('#cover-desk-detail'),
     controls:[...el.closest('.book-cover').querySelectorAll('.cover-desk-props button')].map(x=>x.dataset.cmd),
     nested:el.querySelectorAll('button').length};
   });
   assert.deepEqual(desk,{art:'desk-bg.webp?v=clean-desk1',size:[1344,756],canReceiveInput:false,crisp:true,
    controls:['guide','settings','continue-game'],nested:0});
   await click('guide');assert.equal(await page.locator('dialog').isVisible(),true);await click('close');

   assert.equal(await button.isDisabled(),true);
   const visual=await button.evaluate(async el=>{
    const pic=el.querySelector('img');await pic.decode();
    const key=el.getBoundingClientRect(),seal=document.querySelector('.wax-seal-hit').getBoundingClientRect();
    return {left:key.left,bottom:key.bottom,width:innerWidth,height:innerHeight,keyRight:key.right,sealLeft:seal.left,sealBottom:seal.bottom,keyTop:key.top,
     color:getComputedStyle(el.querySelector('.continue-label')).color,filter:getComputedStyle(pic).filter,clip:getComputedStyle(pic).clipPath};
   });
   assert.ok(visual.left>=0&&visual.left<.12*visual.width&&visual.bottom>.85*visual.height&&visual.bottom<=visual.height+1,JSON.stringify(visual));
   assert.ok(visual.keyRight<=visual.sealLeft+3||visual.keyTop>=visual.sealBottom,JSON.stringify(visual));
   assert.equal(visual.color,'rgb(180, 175, 168)');assert.match(visual.filter,/grayscale\(1\)/);assert.notEqual(visual.clip,'none');
   assert.equal(await save(),null);
   const old=await checkSave('deploy',3);
   await page.reload();assert.equal(await button.isEnabled(),true);
   assert.equal(await button.locator('img').evaluate(img=>getComputedStyle(img).clipPath),'none');
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'continue-active-'+width+'.png')});
   await click('continue-game');assert.equal(await page.locator('.scene').count(),1);
   assert.deepEqual(await save(),old);
   await click('settings');await click('exit-cover');assert.equal(await button.isEnabled(),true);
   assert.deepEqual(await save(),old,'returning to cover must not clear the save');
   await click('open-book');assert.equal(await page.getByRole('heading',{name:'开始新游戏？'}).count(),1);
   await click('close');assert.deepEqual(await save(),old,'cancel must preserve the save');
   await click('open-book');await click('confirm-new');assert.equal(await save(),null);
   assert.equal(await page.locator('.book-prologue').count(),1);
   await click('enter-tavern');await page.waitForSelector('.tavern-hero');
   const offered=await page.locator('.tavern-hero').evaluateAll(els=>els.map(el=>el.dataset.hero));
   for(const id of offered.slice(0,3)){await click('focus:'+id);await click('toggle-pick:'+id)}
   await click('depart');await page.waitForSelector('.scene');
   const fresh=await save();assert.equal(fresh.stage,0);assert.deepEqual(fresh.party.map(p=>p.id),offered.slice(0,3));
   await page.reload();await click('continue-game');assert.deepEqual(await save(),fresh);
   for(const [phase,stage,cmd] of [['reward',2,'choose:0'],['recruit',8,'join:blossom']]){
    await checkSave(phase,stage);
    await page.reload();await click('continue-game');
    assert.equal((await save()).phase,phase);
    await page.locator('[data-cmd="'+cmd+'"]').first().waitFor();
   }
   const completed=await checkSave('end',47);
   await page.reload();assert.equal(await button.isDisabled(),true);
   assert.deepEqual(await save(),completed,'the ended slot is not resumable or silently cleared');
   await click('open-book');assert.equal(await page.locator('.book-prologue').count(),1);
   assert.equal(await save(),null,'a new game replaces an ended slot without warning');
   await click('cover');
   await page.evaluate(k=>localStorage.setItem(k,'{not a save'),slot);
   await page.reload();assert.equal(await button.isDisabled(),true);
   assert.deepEqual(errors,[]);await page.close();
   console.log(width,'cover placement and art, disabled/active, resume, safe overwrite, reward/recruit, end and invalid save OK');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
