'use strict';
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const base=process.env.AUDIO_LIBRARY_URL||'http://127.0.0.1:8239/idle/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{for(const width of [1400,390]){
  const p=await b.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500}), errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.goto(base+'workbench.html');await p.locator('a[href="audio-library.html"]').click();assert.equal(await p.locator('.record').count(),18);
  assert.equal(await p.locator('[data-sound]').count(),54);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await p.locator('#query').fill('gunslinger');assert.equal(await p.locator('.record').count(),1);
  await p.locator('[data-sound$=":ult"]').click();await p.waitForFunction(()=>document.querySelector('#now').textContent.startsWith('已播完'));
  await p.locator('.character-link').click();assert.equal(await p.locator('.character-top h2').innerText(),'火枪手');await p.getByRole('link',{name:'试听该角色音效 ↗'}).click();
  assert.equal(await p.locator('.record').count(),1);assert.equal(await p.locator('#query').inputValue(),'hero:gunslinger');
  await p.locator('[data-group=enemy]').click();assert.equal(await p.locator('.record').count(),51);assert.equal(await p.locator('[data-sound]').count(),await p.evaluate(()=>153-Object.values(Paper.enemies.cards).filter(c=>c.skill.every).length));
  await p.locator('#query').fill('暮月主教');assert.equal(await p.locator('.record').count(),1);await p.locator('[data-sound$=":ult"]').click();await p.waitForFunction(()=>document.querySelector('#now').textContent.startsWith('已播完'));
  await p.locator('[data-group=shared]').click();assert.equal(await p.locator('.record').count(),9);
  await p.locator('#query').fill('绝无此声');assert.equal(await p.locator('.record').count(),0);await p.locator('#reset-search').click();assert.equal(await p.locator('.record').count(),9);
  await p.locator('[data-group=world]').click();assert.equal(await p.locator('.record').count(),4);
  for(const [id,name] of [['tavern','戈多雷酒馆'],['battle','战场']]){await p.locator('[data-sound="world:'+id+'"]').click();await p.waitForFunction(x=>document.querySelector('#now').textContent==='场景 · '+x,name);await p.locator('#stop').click();assert.equal(await p.locator('#stop').isDisabled(),true)}
  assert(!requests.some(url=>url.includes('/ambience/tavern.mp3')));assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>localStorage.getItem('paper-dawn/party-v1')),null);
  await p.close();console.log(width+': workbench, role deep links, enemy bindings, search, four scene mixes, actual decoding, playback/stop and no save verified.');
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
