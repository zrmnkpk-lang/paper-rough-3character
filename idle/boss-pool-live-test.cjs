'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let playwright;try{playwright=require('playwright')}catch{playwright=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
const overlaps=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
(async()=>{
 await new Promise(done=>server.listen(8277,'127.0.0.1',done));
 const browser=await playwright.chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
 for(const [lang,width,height] of [['zh',1440,900],['en',390,844],['zh',844,390],['en',667,375]]){
  const mobile=width<900,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',res=>{if(res.status()>=400&&res.url().includes('event-question.svg'))errors.push(res.url())});
  const url='http://127.0.0.1:8277/idle/'+(lang==='en'?'en.html':'')+'?balance=official';
  try{
   await page.goto(url);await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
   // Force the newly authored third slot to verify its real portrait and lock.
   await page.evaluate(()=>{r=P.startSquad('paladin',['paladin','ember','cleric']);r.bossChoices=['ch1-boss-3',null,null];render()});
   await page.locator('.scene').waitFor();
   const boss=page.locator('.stage-progress .stage-boss-endpoint .is-boss');
   async function verifyBoss(id,card,now=false){
    assert.equal(await boss.count(),1);assert.equal(await boss.getAttribute('data-boss-slot'),id);assert.equal(await boss.getAttribute('data-boss-card'),card);
    assert.equal(await boss.locator('img').evaluate(async im=>{await im.decode();return im.naturalWidth>0&&im.naturalHeight>0}),true);
    assert.equal(await boss.getAttribute('aria-current'),now?'step':null);
    assert.equal(await page.locator('.stage-dot.is-boss').count(),1);
    assert.equal(await boss.isVisible(),true);
    const b=await boss.boundingBox(),hud=await page.locator('#resource-hud').boundingBox(),settings=await page.locator('.settings-btn').boundingBox();
    assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({width,b}));
    assert(!overlaps(b,hud)&&!overlaps(b,settings),JSON.stringify({b,hud,settings}));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
   }
   await verifyBoss('ch1-boss-3','demon-assassin');
   assert.equal(await boss.locator('.boss-slot-index').count(),0);assert.match(await boss.getAttribute('title'),lang==='en'?/Demon Hunter|Assassin/:/猎魔刺客/);
   const events=page.locator('.stage-dot.is-event');
   assert.equal(await events.count(),1);assert.equal(await events.locator('img').getAttribute('src'),'assets/interface-ui/event-question.svg');
   assert(await events.locator('img').evaluate(async im=>{await im.decode();return im.naturalWidth>0}));
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'start-'+lang+'-'+width+'.png')});
   await page.reload();await page.locator('[data-cmd="continue-game"]').click();await verifyBoss('ch1-boss-3','demon-assassin');
   for(const [stage,type] of [[2,'story'],[10,'recruit'],[14,'shop']]){
    await page.evaluate(({stage,type})=>{r.stage=stage;r.wins=stage;r.activeEvent=null;r.phase=type==='recruit'?'recruit':'event';r.offer=type==='recruit'?['hunter','druid','captain']:[];render()},{stage,type});
    await page.locator('.camp-recruit').waitFor();await verifyBoss('ch1-boss-3','demon-assassin');
    const dot=page.locator('.stage-dot.now');assert.equal(await dot.getAttribute('data-event-type'),type);
    assert.equal(await dot.locator('img').getAttribute('src'),'assets/interface-ui/event-question.svg');
   }
   await page.evaluate(()=>{r.stage=19;r.wins=19;r.phase='deploy';r.activeEvent=null;r.offer=[];render()});
   await page.locator('.scene').waitFor();await verifyBoss('ch1-boss-3','demon-assassin',true);
   assert.equal(await page.evaluate(()=>b.bossSlotId),'ch1-boss-3');
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'boss-'+lang+'-'+width+'.png')});
   await page.locator('[data-cmd="fight"]').click();await page.locator('.battle').waitFor();
   assert.equal(await page.evaluate(()=>b.units.find(u=>u.bossSlotId)?.id),'demon-assassin');
   assert.equal(await page.evaluate(()=>b.bossSlotId),'ch1-boss-3');
   // Genuine engine win/choose transitions, but no need to replay 19 pages.
   await page.evaluate(()=>{b.units.filter(u=>!u.ally).forEach(u=>u.hp=0)});
   await page.locator('.reward-page [data-cmd="choose:0"]').waitFor({timeout:20000});
   assert.equal(await page.evaluate(()=>r.bossChoices[1]),null);
   await page.locator('.reward-page [data-cmd="choose:0"]').click();await page.locator('.scene:not(.battle)').waitFor();
   assert.equal(await page.evaluate(()=>r.stage),20);
   const id=await page.evaluate(()=>r.bossChoices[1]);assert.match(id,/^ch2-boss-[123]$/);
   await verifyBoss(id,'boss');
   await page.reload();await page.locator('[data-cmd="continue-game"]').click();await verifyBoss(id,'boss');
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width+'x'+height,'pinned portrait, three event types, reload, preview/fight, chapter transition');
  }finally{await page.close()}
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
