'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const base=process.env.BRAND_LIVE_URL||pathToFileURL(__dirname+'/').href;
const game='旅者之书：戈多雷的酒馆';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 for(const [width,height,reducedMotion] of [[1440,950,'no-preference'],[390,844,'reduce']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'index.html?balance=official');
  assert.equal(await page.title(),game);
  assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),game);
  const cover=page.locator('.cover-front-img');
  assert.equal(await cover.getAttribute('alt'),game+'封面');
  assert.deepEqual(await cover.evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]},null),[708,856]);
  assert.match(await cover.getAttribute('src'),/book-cover-traveler\.webp$/);
  if(reducedMotion!=='reduce'){
   await page.evaluate(async()=>{await Stage.preload(['assets/book-cover-traveler.webp']);});
   if(base.startsWith('file:'))await page.waitForFunction(()=>!!window.StageInlineTextures?.['assets/book-cover-traveler.webp']);
  }
  if(process.env.BRAND_SHOT)await page.screenshot({path:process.env.BRAND_SHOT+'-'+width+'.png'});
  await page.getByRole('button',{name:'打开设置',exact:true}).click();
  assert.equal((await page.locator('.settings-ribbon').innerText()).trim(),game);
  await page.getByRole('button',{name:'玩法说明与队伍详情',exact:true}).click();
  await page.getByRole('heading',{name:game,exact:true}).waitFor();
  await page.getByRole('button',{name:'返回',exact:true}).click();
  await page.getByRole('button',{name:'点击火漆印章，翻开书页开始游戏',exact:true}).click();
  await page.waitForFunction(()=>bookStage!=='cover');
  for(const [file,title] of [['workbench.html','游戏工作台'],['character-art.html','角色美术资产库'],['balance.html','基础数值看板']]){
   await page.goto(base+file);assert.equal(await page.title(),title+' · '+game);
  }
  assert.deepEqual(errors,[]);
  console.log(width+'px: new title and cover, live modal, open-book action and linked tool titles verified.');
  await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
