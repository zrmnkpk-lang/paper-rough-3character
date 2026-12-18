'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())});
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href;
   await page.goto(url+'?character=hero%3Awarden&asset=skill.main.fx.release');
   assert.equal(await page.locator('.skill-panel').count(),5);
   assert.equal(await page.locator('.skill-frame').count(),15);
   const skill=page.locator('[data-asset="skill.skill.copy"]');
   assert.doesNotMatch(await skill.innerText(),/等效|预算/);
   assert.equal(await skill.locator('.skill-mechanic').innerText(),await page.evaluate(()=>'基础（Lv.0） · '+Paper.heroBudget.describe('warden','skill',0).mechanic));
   await skill.locator('.skill-levels summary').click();
   const levels=await skill.locator('.skill-levels p').allTextContents();
   assert.equal(levels.length,5);
   assert.doesNotMatch(levels[3],/质变|无敌/);
   assert.match(levels[4],/Lv\.5 · 质变.*无敌/);
   assert.ok(levels[4].endsWith(await page.evaluate(()=>Paper.heroBudget.describe('warden','skill',5).mechanic)));
   assert.doesNotMatch(levels.join(''),/等效|预算/);
   await skill.locator('.skill-levels summary').click();
   const decoded=await page.evaluate(async()=>{
    const imgs=[...document.querySelectorAll('#skill-section img')];
    await Promise.all(imgs.map(i=>i.decode()));
    return {n:imgs.length,w:document.documentElement.scrollWidth,distinct:new Set(imgs.map(i=>i.src)).size,firstWidths:[...document.querySelectorAll('.skill-panel:first-of-type .skill-image')].map(i=>i.getBoundingClientRect().width)};
   });
   assert.equal(decoded.n,20);assert.equal(decoded.w,width);assert.equal(decoded.distinct,20);
   assert.ok(decoded.firstWidths.every(n=>n>260),JSON.stringify(decoded.firstWidths));
   assert.equal(await page.locator('.scope [data-scope="skill.main.fx.release"][aria-pressed=true]').count(),1);
   const t=page.locator('[data-asset="skill.main.fx.release"]');
   await t.locator('[data-zoom]').click();
   assert.ok(await page.locator('#skill-zoom').isVisible());
   assert.equal(await page.locator('#zoom-image').getAttribute('src'),await t.locator('img').getAttribute('src'));
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#skill-zoom').isVisible(),false);
   await t.locator('[data-zoom]').click();await page.locator('#zoom-feedback').click();
   await page.locator('#note-text').fill('仅修改释放帧颜色');
   await page.locator('#feedback-form > button').first().click();
   assert.match(await page.locator('#review .note').innerText(),/仅修改释放帧颜色/);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/character-art-v1')).feedback[0].assetId),'skill.main.fx.release');
   await page.locator('[data-asset="skill.passive.copy"] .skill-note').click();assert.equal(await page.locator('#target').inputValue(),'skill.passive.copy');
   await page.locator('[data-asset="skill.ult.icon"] .skill-note').click();assert.equal(await page.locator('#target').inputValue(),'skill.ult.icon');
   assert.equal(await page.locator('.skill-overview').count(),5);
   const leader=page.locator('[data-asset="skill.leader.overview"]'),basic=page.locator('[data-asset="skill.main.overview"]');
   assert.match(await leader.locator('.skill-class').innerText(),/队长技能/);
   assert.match(await leader.innerText(),/夜行令.*仅选为队长时生效.*25%/s);
   assert.match(await basic.locator('.skill-class').innerText(),/普攻/);
   assert.doesNotMatch(await basic.innerText(),/夜行令/);
   for(const [slot,text] of [['leader','队长：调整增伤触发'],['main','普攻：调整动作'],['skill','小技能：缩短冷却'],['ult','大招：调整作用人数']]){
    const panel=page.locator('[data-asset="skill.'+slot+'.overview"]');
    await panel.locator('.skill-overview').click();
    assert.equal(await page.locator('#target').inputValue(),'skill.'+slot+'.overview');
    await page.locator('#note-text').fill(text);
    await page.locator('#feedback-form > button').first().click();
    await panel.locator('.skill-review-count').filter({hasText:'1'}).waitFor();
    assert.equal(await page.locator('#review .note p').innerText(),text);
   }
   await page.goto(url+'?character=hero:warden&asset=skill.skill.overview');
   assert.equal(await page.locator('#review .note p').innerText(),'小技能：缩短冷却');
   assert.equal(await page.locator('#target').inputValue(),'skill.skill.overview');
   assert.equal(await page.locator('.review-target[data-asset="skill.skill.overview"]').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);
   await page.goto(url+'?character=enemy%3Aknight');
   assert.equal(await page.locator('.skill-panel').count(),4);
   assert.equal(await page.locator('[data-asset="skill.leader.overview"]').count(),0);
   assert.match(await page.locator('[data-asset="skill.main.overview"] .skill-class').innerText(),/普攻/);
   assert.equal(await page.locator('.skill-frame').count(),12);
   assert.equal(await page.locator('.skill-overview').count(),4);
   await page.close();
  }
  console.log('Skill cards: separate leader and basic, independent feedback, no enemy leader, desktop/mobile rendering and legacy deep links verified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
