'use strict';
// Real game entry, not a replacement event mock. Start independently from any cwd.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let playwright;try{playwright=require('playwright')}catch{playwright=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
const rect=async(page,selector)=>page.locator(selector).first().boundingBox();
const overlap=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const ensureVisible=async(page,selector)=>{await page.locator(selector).first().waitFor({state:'visible'});};
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem(location.pathname.endsWith('/en.html')?'paper-dawn/party-en-v1':'paper-dawn/party-v1')));
async function seed(page,base,{stage=14,eventId=null,gold=500,lang='zh',relics=[],modifier=false,enemySeed=20261229}={}){
 await page.goto(base+(lang==='en'?'en.html':'')+'?balance=official');
 await page.evaluate(({stage,eventId,gold,lang,relics,modifier,enemySeed})=>{
  const r=Paper.startSquad('paladin',['paladin','ember','hunter']);
  r.stage=stage;r.phase='event';r.gold=gold;r.enemySeed=enemySeed;r.relics=relics;r.goldStats={earned:gold,spent:0};
  if(eventId)r.activeEvent={stage,id:eventId,type:'story',resolved:false,chosenOptionId:null,resultSummary:null,shopItems:[]};
  if(modifier)r.modifiers=[{id:'crushed_armor',kind:'debuff',effectType:'allyDamageTakenMult',value:.2,remainingBattles:2,name:{zh:'震伤裂甲',en:'Cracked Armor'},description:{zh:'全队承伤+20%',en:'+20% damage taken'},icon:'⛨',sourceEventId:'boulder_trap'}];
  localStorage.setItem(lang==='en'?'paper-dawn/party-en-v1':'paper-dawn/party-v1',JSON.stringify(r));
 },{stage,eventId,gold,lang,relics,modifier,enemySeed});
 await page.reload();await page.locator('[data-cmd="continue-game"]').click();
}
async function anchors(page){
 const resource=await rect(page,'#resource-hud'),rail=await rect(page,'#build-hud'),header=await rect(page,'.game-header .header-core');
 assert(resource&&rail,'Missing resource HUD/build rail');
 assert(!overlap(resource,rail),JSON.stringify({resource,rail}));
 assert(!overlap(resource,header),JSON.stringify({resource,header}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal overflow');
 return {resource,rail,header};
}
async function receipts(browser,base,errors){
 for(const [lang,width,height,touch] of [['en',1440,900,false],['zh',390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch});
  page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(base+(lang==='en'?'en.html':'')+'?balance=official');
   if(lang==='en'){
    await page.locator('[data-cmd="guide"]').click();
    assert(await page.getByText('Every chapter has a shop; Chapter III has two.',{exact:false}).isVisible());
    assert.equal(await page.getByText('Other events can currently be continued without a reward.',{exact:false}).count(),0);
   }
   await seed(page,base,{stage:14,gold:500,lang,enemySeed:1});
   await ensureVisible(page,'.event-shop-panel');
   const card=id=>page.locator('[data-shop-id="'+id+'"]');
   const price=id=>card(id).locator('.shop-price').textContent();
   const activate=async id=>{
    if(touch){
     await card(id).tap();await ensureVisible(page,'.resource-confirm');
     await page.locator('.resource-confirm').tap();
    }else await card(id).click();
   };
   assert.equal((await state(page)).activeEvent.shopItems.find(i=>i.id==='relic-0').relicId,'merchant_crest');
   assert.equal(await price('blessing-0'),'◆50');assert.equal(await price('relic-0'),'◆110');
   await activate('blessing-0');assert.equal((await state(page)).gold,450);
   await activate('relic-0');
   async function verify(){
    const run=await state(page);
    assert.equal(run.gold,340);assert.equal(run.goldStats.spent,160);
    assert(run.relics.includes('merchant_crest'));
    for(const [id,paid] of [['blessing-0',50],['relic-0',110]]){
     const item=run.activeEvent.shopItems.find(i=>i.id===id);
     assert(item.sold);assert.equal(item.paidPrice,paid);assert(await card(id).isDisabled());
     assert.equal(await price(id),'◆'+paid);
    }
    assert.equal(await price('blessing-1'),'50◆43');
    assert.equal(await page.locator('.shop-stamp').count(),2);
   }
   await verify();
   await page.reload();await page.locator('[data-cmd="continue-game"]').click();await verify();
   await activate('blessing-1');assert.equal((await state(page)).gold,297);
   assert.equal(await price('blessing-1'),'50◆43');
   console.log('PASS Merchant Crest receipt',lang,width+'x'+height,touch?'touch':'mouse');
  }finally{await page.close();}
 }
}
async function broker(browser,base,errors){
 for(const [lang,width,height,touch,reduced] of [
  ['zh',1440,900,false,false],['en',1440,900,false,true],
  ['zh',390,844,true,false],['en',390,844,true,true],
  ['zh',844,390,true,true],['en',844,390,true,false]
 ]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'});
  page.on('pageerror',e=>errors.push(String(e)));
  const failed=[];page.on('response',res=>{if(res.status()>=400&&res.url().includes('/assets/event-scenes/twilight-broker'))failed.push(res.url())});
  try{
   const visit=gold=>seed(page,base,{stage:2,eventId:'twilight_broker',gold,lang});
   await visit(40);
   await ensureVisible(page,'.event-diorama.has-bespoke:not(.is-folded)');
   assert.equal(await page.locator('.event-choice').count(),3);
   assert.equal(await page.locator('.diorama-npc').count(),1);
   assert.equal(await page.locator('.diorama-prop').count(),1);
   assert.equal(await page.locator('.diorama-bubble h2').textContent(),lang==='en'?'The Twilight Broker':'暮色典当客');
   const decoded=await page.evaluate(async()=>{
    const paths=[...document.querySelectorAll('.event-diorama img')].map(img=>img.src);
    paths.push(getComputedStyle(document.querySelector('.camp-book')).getPropertyValue('--event-background').match(/url\(["']?([^"')]+)["']?\)/)[1]);
    const info=[];
    for(const src of paths){const img=new Image();img.src=src;await img.decode();info.push([src,img.naturalWidth,img.naturalHeight]);}
    return info;
   });
   assert.equal(decoded.length,3);assert(decoded.every(([url,w,h])=>url.includes('twilight-broker-')&&w>0&&h>0));
   await anchors(page);
   const bubble=await rect(page,'.diorama-bubble'),choice=await rect(page,'.event-story-panel'),hud=await rect(page,'#resource-hud');
   assert(!overlap(bubble,choice)&&!overlap(bubble,hud)&&!overlap(choice,hud),JSON.stringify({lang,width,bubble,choice,hud}));
   const purchase=page.locator('[data-cmd="event-option:purchase"]');
   assert.match(await purchase.textContent(),/40/);
   if(!touch){
    await purchase.hover();assert.match(await page.locator('.diorama-bubble-copy').textContent(),lang==='en'?/Forty coins/:/四十枚金币/);
    const wager=page.locator('[data-cmd="event-option:wager"]');
    await wager.focus();assert.match(await page.locator('.diorama-bubble-copy').textContent(),lang==='en'?/brass scale/:/天平/);
   }
   const activate=locator=>touch?locator.tap():locator.click();
   await activate(purchase);await ensureVisible(page,'.event-resolution');
   let run=await state(page);assert.equal(run.gold,0);assert.equal(run.goldStats.spent,40);
   assert.equal(run.pendingRewards.length,1);assert.equal(run.pendingRewards[0].rarity,'uncommon');
   const anim=await page.locator('.diorama-burst').evaluate(el=>getComputedStyle(el).animationName);
   assert.equal(anim,reduced?'none':'diorama-burst',lang+' '+width+' reduced='+reduced);
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'broker-'+lang+'-'+width+'.png')});
   await page.reload();await page.locator('[data-cmd="continue-game"]').click();await ensureVisible(page,'.event-resolution');
   run=await state(page);assert.equal(run.gold,0);assert.equal(run.goldStats.spent,40);assert.equal(run.pendingRewards.length,1);
   await activate(page.locator('[data-cmd="event-continue"]'));await ensureVisible(page,'.economy-reward-progress');
   run=await state(page);assert.equal(run.eventRewardProgress.total,1);assert(run.offer.every(o=>o.rarity==='uncommon'));
   await activate(page.locator('[data-cmd="choose:0"]'));await ensureVisible(page,'.scene');
   run=await state(page);assert.equal(run.stage,3);assert.equal(run.gold,0);
   await visit(39);assert(await page.locator('[data-cmd="event-option:purchase"]').isDisabled());assert.equal((await state(page)).gold,39);
   await activate(page.locator('[data-cmd="event-option:leave"]'));await ensureVisible(page,'.event-resolution');
   assert.equal((await state(page)).gold,54);assert.deepEqual(failed,[]);
   console.log('PASS Broker',lang,width+'x'+height,touch?'touch':'mouse',reduced?'reduced':'normal');
  }finally{await page.close();}
 }
}
(async()=>{
 await new Promise(done=>server.listen(8278,'127.0.0.1',done));
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await playwright.chromium.launch({headless:true,executablePath:pack?await pack.executablePath():process.env.CHROMIUM||process.env.CHROME||'/usr/bin/chromium',args:pack?pack.args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const errors=[],base='http://127.0.0.1:8278/idle/';
 try{
  if(!process.env.BROKER_ONLY)await receipts(browser,base,errors);
  if(process.env.RECEIPT_ONLY){assert.deepEqual(errors,[]);return;}
  await broker(browser,base,errors);
  if(process.env.BROKER_ONLY){assert.deepEqual(errors,[]);return;}
  const desk=await browser.newPage({viewport:{width:1440,height:900}});desk.on('pageerror',e=>errors.push(String(e)));
  await seed(desk,base,{stage:2,eventId:'boulder_trap',gold:150,modifier:false});
  await ensureVisible(desk,'.event-story-panel');assert.equal(await desk.locator('.event-choice').count(),2);await anchors(desk);
  await desk.locator('[data-cmd="event-option:endure"]').click();await ensureVisible(desk,'.event-resolution');
  assert.equal((await state(desk)).modifiers[0].remainingBattles,2);
  await desk.locator('[data-cmd="event-continue"]').click();await ensureVisible(desk,'.economy-reward-progress');assert.equal(await desk.locator('.reward-choice').count(),3);
  await desk.locator('[data-cmd="choose:0"]').click();await ensureVisible(desk,'.economy-reward-progress');
  assert.equal((await state(desk)).eventRewardProgress.claimed,1);
  await desk.locator('[data-cmd="choose:0"]').click();await ensureVisible(desk,'.scene');assert.equal((await state(desk)).stage,3);
  await seed(desk,base,{stage:14,gold:500,relics:['old_wick','paper_swallow'],modifier:true});
  await ensureVisible(desk,'.event-shop-panel');assert.equal(await desk.locator('.shop-item').count(),7);assert.equal(await desk.locator('.shop-relic').count(),2);await anchors(desk);
  const before=await state(desk),first=desk.locator('.shop-item:not([disabled])').first();
  await first.hover();await ensureVisible(desk,'#build-popover');await first.click();
  const after=await state(desk);assert(after.gold<before.gold);assert.equal(await desk.locator('.shop-stamp').count(),1);
  const shelf=after.activeEvent.shopItems.map(i=>[i.id,i.relicId,i.offer,i.sold]);
  await desk.reload();await desk.locator('[data-cmd="continue-game"]').click();
  assert.deepEqual((await state(desk)).activeEvent.shopItems.map(i=>[i.id,i.relicId,i.offer,i.sold]),shelf);
  await desk.locator('.resource-gold').hover();await ensureVisible(desk,'#build-popover');
  await desk.locator('[data-cmd="shop-leave"]').click();await ensureVisible(desk,'.scene');assert.equal((await state(desk)).stage,15);
  await seed(desk,base,{stage:14,gold:0});await desk.locator('.shop-item:not([disabled])').first().click();
  assert.equal((await state(desk)).gold,0);assert.equal(await desk.locator('.shop-stamp').count(),0);
  await desk.close();
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});touch.on('pageerror',e=>errors.push(String(e)));
  await seed(touch,base,{stage:32,gold:300,lang:'en',relics:['old_wick','ash_amulet','cracked_chalice','iron_anvil','paper_swallow'],modifier:true});
  await ensureVisible(touch,'.event-shop-panel');await anchors(touch);
  const firstMobile=touch.locator('.shop-item:not([disabled])').first();const g=(await state(touch)).gold;
  await firstMobile.tap();await ensureVisible(touch,'.resource-confirm');assert.equal((await state(touch)).gold,g);await touch.locator('.resource-confirm').tap();assert((await state(touch)).gold<g);
  assert.equal(await touch.locator('.shop-item').count(),7);await ensureVisible(touch,'[data-cmd="shop-leave"]');
  await touch.close();
  const landscape=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});landscape.on('pageerror',e=>errors.push(String(e)));
  await seed(landscape,base,{stage:50,gold:190,lang:'en',relics:['old_wick','ash_amulet'],modifier:true});
  await anchors(landscape);await ensureVisible(landscape,'.event-shop-panel');
  const footer=await rect(landscape,'.shop-footer'),book=await rect(landscape,'.camp-book');
  assert(footer.y+footer.height<=390+1,JSON.stringify({footer,book}));
  assert.equal(await landscape.locator('.shop-item').count(),7);
  assert.deepEqual(errors,[]);
  console.log('PASS live event decision + stacked HUD + 2-round queue + shop purchase / persistence / insufficient funds / leave + portrait tap confirm + English landscape');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

