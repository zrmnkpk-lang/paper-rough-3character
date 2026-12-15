'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try {
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()));
  await p.goto(url);
  const good=await p.evaluate(async()=>{
   await Promise.all(preloaded.map(i=>i.decode()));
   return [P.ids.length,preloaded.length,P.stages.length];
  });
  assert.deepEqual(good,[18,18,39]);
  const stage=async party=>p.evaluate(ids=>{
   r=P.run(ids[0]); r.party=ids.map((id,i)=>{const u={id,skills:[3,3,3],cell:P.cells.filter(c=>c.ally)[i*4].id};u.hp=P.maxHP(r,u)-30;return u});
   r.phase='deploy';r.stage=18; r.wins=18; field(true);
   // Fixture: bring a foe into range so the real auto-combat step emits a cast.
   const u=b.units[0],v=b.units.find(q=>!q.ally);v.x=u.x;v.y=u.y-1.03;
   b.units.forEach(z=>{z.cd=z===u?.05:5;z.walk=false});
   u.rage=100;return {u:u.key,v:v.key};
  },party);
  // Real battle and renderer: same box throughout phases; ice grows on enemy side, not mage.
  await stage(['frostmage','swordsman','hunter','paladin','cleric']);
  await p.waitForSelector('#u0 [data-motion="charge"]');const art=p.locator('#u0 .motion-frame');
  const a=await art.boundingBox();
  await p.waitForSelector('#u0 [data-motion="cast"]');
  const c=await art.boundingBox();
  assert.ok(Math.abs(a.width-c.width)<.3&&Math.abs(a.height-c.height)<.3);
  const ice=p.locator('.paper-fx.ground[data-fx="hit"]');await ice.first().waitFor();
  assert.ok(await ice.count()>=2);
  const actual=await p.evaluate(()=>[...document.querySelectorAll('.paper-fx.ground[data-fx=hit]')].every(n=>[...b.units.filter(q=>!q.ally)].some(q=>Math.abs(parseFloat(n.style.left)-xy(q)[0])<2)));
  assert.ok(actual);
  // Pause holds VFX at its present animation time.
  await p.locator('[data-cmd=pause]').click();const t=await ice.first().evaluate(e=>e.getAnimations()[0].currentTime);
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'ice-cast.png')});
  await p.waitForTimeout(160);assert.equal(await ice.first().evaluate(e=>e.getAnimations()[0].currentTime),t);
  await p.locator('[data-cmd=pause]').click();
  await p.waitForSelector('#u0 [data-motion="settle"]');
  const q=await art.boundingBox();assert.ok(Math.abs(q.width-a.width)<.3&&Math.abs(q.height-a.height)<.3);
  // New allies: buff is independently drawn on every member.
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['bard','nightwatch','captain']);
  await p.waitForSelector('#u0 [data-motion="cast"]');
  await p.waitForFunction(()=>document.querySelectorAll('.paper-fx[data-fx=anthem]').length===3);
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'bard-cast.png')});
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['stormcaller','blossom','witchdoctor','alchemist','tinkerer']);
  await p.waitForFunction(()=>document.querySelectorAll('.paper-fx.ground[data-fx=hit]').length>=2);
  await p.evaluate(()=>cancelAnimationFrame(tick));
  await stage(['tinkerer','blossom','witchdoctor','alchemist','stormcaller']);
  await p.waitForFunction(()=>document.querySelectorAll('.paper-fx.ground[data-fx=shield]').length===5);
  assert.deepEqual(errors,[]);
  console.log('18 atlases, 39 stages; synced charge/cast/settle; invariant hero sizing; real enemy ice; pause; bard team FX, storm area, mechanist shields OK');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
