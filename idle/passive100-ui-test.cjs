'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errs=[];
   page.on('pageerror',e=>errs.push(e.message));
   await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   await page.locator('.book-cover').waitFor();
   for(const [id,expected] of [['cleric',/治疗.*90%/s],['swordsman',/450%/],['bard',/270%/],['ember',/100%/],['hunter',/50%.*300%/s],['witchdoctor',/16\.67%/]]){
    await page.evaluate(id=>popup(info(id,[0,0,0])),id);
    const d=page.locator('dialog');await d.locator('details summary').first().click();
    assert.match(await d.locator('details').first().innerText(),expected);
    await d.locator('[data-cmd="close"]').click();
   }
   const active=await page.evaluate(()=>Object.values(P.enemies.cards).filter(c=>c.skill.every).length);
   assert.equal(active,16);assert.deepEqual(errs,[]);
   await page.close();console.log(width,'six updated hero descriptions and all authored enemy passives loaded');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1);});
