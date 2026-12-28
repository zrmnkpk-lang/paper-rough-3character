'use strict';
const assert=require('node:assert/strict');let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}
(async()=>{
 const pack=process.env.CHROME_PACKAGE?(await import(process.env.CHROME_PACKAGE)).default:null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME,args:pack?pack.args:['--no-sandbox']});
 try{for(const [entry,width,height] of [['index.html',1440,900],['en.html',390,844]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.GAME_URL||'http://localhost:8273/idle/';
 if(process.env.STAGED_EVENT_TEST)await page.route(base+'**',async route=>{
  const fs=require('fs'),path=require('path'),rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),file=path.join(__dirname,rel);
  if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});return route.continue();
 });
 const url=base+entry+'?balance=official';
 await page.goto(url);await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
 const click=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible').first().click();
 await page.evaluate(()=>{r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=1;r.wins=1;render()});
 await click('fight');await page.evaluate(()=>{b.units.filter(u=>!u.ally).forEach(u=>u.hp=0)});
 await page.locator('.reward-page [data-cmd="choose:0"]').waitFor();await click('choose:0');
 await page.locator('.camp-event').waitFor();
 assert.equal(await page.locator('.camp-event').getAttribute('data-event-id'),'ch1-event-3');
 assert.equal(await page.locator('.camp-candidate').count(),0);assert.equal(await page.locator('.camp-ally').count(),3);
 assert.equal(await page.locator('.stage-dot.now').getAttribute('data-event-type'),'story');
 assert.equal(await page.locator('.stage-progress').getAttribute('aria-valuemax'),'20');
 assert.equal(await page.locator('[data-cmd="fight"]').count(),0);assert.equal(await page.locator('.reward-page').count(),0);
 assert.equal(await page.evaluate(()=>b),null);
 const pageSnapshot=await page.evaluate(()=>JSON.stringify(r));
 await page.reload();await click('continue-game');await page.locator('.camp-event').waitFor();
 assert.equal(await page.evaluate(()=>JSON.stringify(r)),pageSnapshot);
 const layout=await page.locator('.event-story-panel').evaluate(n=>{const b=n.getBoundingClientRect(),p=n.parentElement.getBoundingClientRect();return {inside:b.left>=p.left&&b.right<=p.right&&b.bottom<=p.bottom,overflow:document.documentElement.scrollWidth>innerWidth}});
 assert(layout.inside&&!layout.overflow,JSON.stringify(layout));
 const simpleOption=await page.evaluate(()=>P.eventCatalog.events[r.activeEvent.id].options.find(o=>P.eventCatalog.eligible(o,r.gold)&&o.effects.every(e=>!['grantBlessings','randomBranch'].includes(e.type)))?.id);
 assert(simpleOption);await click('event-option:'+simpleOption);
 await page.locator('.event-resolution').waitFor();await click('event-continue');await page.locator('.scene:not(.battle)').waitFor();
 assert.equal(await page.evaluate(()=>r.stage),3);assert.equal(await page.evaluate(()=>b.time),0);
 // Feed an actual previous battle victory into each recruit stop and verify that
 // the saved choice survives reopening and joins exactly once, then deployment.
 for(const [previous,size] of [[9,3],[27,4]]){
  await page.evaluate(({previous,size})=>{
   if(size===4&&r.party.length===3){r.phase='recruit';r.offer=['hunter'];P.join(r,'hunter')}
   r.stage=previous;r.wins=previous;r.phase='reward';r.offer=P.drawRewards(r,()=>.2);render()
  },{previous,size});
  await click('choose:0');await page.locator('.camp-recruit:not(.camp-event)').waitFor();
  assert.equal(await page.locator('.camp-ally').count(),size);assert.equal(await page.locator('.camp-candidate').count(),3);
  assert.equal(await page.locator('.stage-dot.now').getAttribute('data-event-type'),'recruit');
  const theme=size===3?'forest':'town';
  const art=await page.locator('.camp-book').evaluate(async el=>{
   const path=el.style.getPropertyValue('--event-background').match(/url\("(.+)"\)/)[1],bg=new Image();bg.src=path;await bg.decode();
   const props=[...el.querySelectorAll('.camp-pine')];await Promise.all([...props,...el.querySelectorAll('.camp-body>img'),...el.querySelectorAll('.camp-canopy img')].map(i=>i.decode()));
   return {theme:el.dataset.campTheme,path,w:bg.naturalWidth,h:bg.naturalHeight,props:props.map(i=>i.getAttribute('src'))};
  });
  assert.equal(art.theme,theme);assert.equal(art.path,theme==='forest'?'assets/spread-forest-art.webp':'assets/event-scenes/recruit-town.webp');assert(art.w>=1000&&art.h>=560);
  assert(art.props.every(f=>f.includes(size===3?'popup-pine':'scenery/city-')));
  assert.equal(await page.locator('.camp-canopy img').count(),size===3?14:0);
  if(theme==='forest'){
   const rootData=await page.locator('.camp-book').evaluate(el=>{
    const b=el.getBoundingClientRect(),rel=(q)=>({x:(q.left+q.width*.5-b.left)/b.width*100,y:(q.bottom-b.top)/b.height*100,w:q.width,h:q.height});
    return {grove:[...el.querySelectorAll('.camp-rooted-tree img')].map(q=>rel(q.getBoundingClientRect())),front:[...el.querySelectorAll('.camp-pine')].map(q=>rel(q.getBoundingClientRect()))};
   });
   assert(rootData.grove.every(q=>q.y>=54&&q.y<=66&&q.w>0&&q.h>0),JSON.stringify(rootData));
   assert(rootData.front.every(q=>q.y>=79&&q.y<=84&&q.x>=12&&q.x<=88.3&&q.w>0),JSON.stringify(rootData));
  }
  if(process.env.CAMP_SCENE_SHOTS){
   await page.waitForTimeout(350);await page.screenshot({path:process.env.CAMP_SCENE_SHOTS+'-'+theme+'-'+width+'.jpg',quality:86});
  }
  const candidate=await page.locator('.camp-candidate').first().getAttribute('data-camp-hero');
  const saved=await page.evaluate(()=>JSON.stringify(r));
  await page.reload();await click('continue-game');
  assert.equal(await page.evaluate(()=>JSON.stringify(r)),saved);
  await click('join:'+candidate);await page.locator('.scene:not(.battle)').waitFor();
  const state=await page.evaluate(()=>({stage:r.stage,wins:r.wins,party:r.party,time:b.time}));
  assert.equal(state.stage,previous+2);assert.equal(state.wins,previous+2);
  assert.equal(state.party.length,size+1);assert.equal(state.party.at(-1).id,candidate);
  assert.deepEqual(state.party.at(-1).skills,Array(3).fill(size===4?1:0));assert.equal(state.time,0);
 }
 assert.deepEqual(errors,[]);console.log(entry,width,height,'battle → reward → story → reload → deploy, both recruitment events, no overflow or JS errors');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
