'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage();
  const messages=[];page.on('pageerror',e=>messages.push(String(e)));page.on('dialog',d=>d.accept());
  // Exercise the picker/handle contract without opening native OS dialogs in an automated test.
  await page.addInitScript(()=>{
   const key='paper-dawn/character-art-v1';
   const boot={schemaVersion:1,descriptions:[],feedback:[]};
   let data=JSON.stringify(boot);
   const handle={
    name:'qa-shared-review.json',
    getFile:async()=>new File([data],'qa-shared-review.json',{type:'application/json'}),
    requestPermission:async()=>'granted',
    createWritable:async()=>{let next;return {write:async s=>{next=s},close:async()=>{data=next},abort:async()=>{}}}
   };
   window.showOpenFilePicker=async()=>[handle];
   window.showSaveFilePicker=async()=>{data='';return handle};
   window.readReviewMock=()=>JSON.parse(data);
   window.setReviewMock=v=>{data=JSON.stringify(v)};
   window.readReviewCache=()=>JSON.parse(localStorage.getItem(key));
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'character-art.html')).href+'?character=hero:hunter&asset=projectile.basic');
  await page.locator(".record-tools summary").click();
  await page.locator('#bind-open').click();
  await page.getByText('正在使用：qa-shared-review.json').waitFor();
  const area=page.locator('#note-text'), submit=page.locator('#feedback-form button').first();
  await area.fill('让箭矢实体更清楚');
  await submit.click();
  await page.waitForFunction(()=>window.readReviewMock().feedback.length===1);
  const state=await page.evaluate(()=>window.readReviewMock());
  assert.equal(state.feedback[0].characterId,'hero:hunter');
  assert.equal(state.feedback[0].assetId,'projectile.basic');
  assert.equal(state.feedback[0].status,'open');
  await page.evaluate(state=>{
   const q=state.feedback[0],at=new Date(Date.now()+2000).toISOString();
   q.updatedAt=at;q.status='done';q.completion={at,changeRef:'qa-commit',summary:'实体动画已核对',assetIds:['projectile.basic']};
   window.setReviewMock(state);
  },state);
  await area.fill('这一条不能覆盖 Agent 的状态');
  await submit.click();
  await page.getByText(/共享文件已被更新/).waitFor();
  assert.equal((await page.evaluate(()=>window.readReviewMock())).feedback[0].status,'done');
  assert.equal((await page.evaluate(()=>window.readReviewCache())).feedback[0].status,'open');
  await page.locator('#bind-reload').click();
  await page.getByText(/实体动画已核对.*qa-commit/).waitFor();
  assert.equal((await page.evaluate(()=>window.readReviewCache())).feedback[0].status,'done');
  await page.locator('[data-note=delete]').click();
  await page.waitForFunction(()=>window.readReviewMock().feedback.length===0);
  await page.locator('#bind-close').click();
  await page.getByText('浏览器本地记录',{exact:true}).waitFor();
  assert.deepEqual(messages,[]);
  console.log('Asset-scoped save → shared file; concurrent Agent write protected; reload and delete sync.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
