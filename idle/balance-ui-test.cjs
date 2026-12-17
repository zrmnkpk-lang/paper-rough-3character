'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const pageDir=process.env.BALANCE_BUILD||__dirname;
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8'};
const serve=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),file=path.join(pageDir,path.basename(url.pathname)||'index.html');
 if(!fs.existsSync(file)){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 return fs.createReadStream(file).pipe(res);
});
async function main(){
 await new Promise(ok=>serve.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+serve.address().port+'/balance.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  await page.goto(url);
  assert.equal(await page.locator('#rows tr[data-id]').count(),18);
  assert.equal(await page.locator('#enemy-count').textContent(),'51');
  const ember=page.locator('tr[data-id=ember]');
  assert.equal(await ember.locator('input[data-field=reach]').inputValue(),'3.8');
  assert.equal(await ember.locator('input[data-field=projectileSpeed]').inputValue(),'10');
  assert.equal(await page.locator('tr[data-id=paladin] input[data-field=projectileSpeed]').count(),0);
  assert.equal(await page.locator('#rows input[data-field=projectileSpeed]').count(),12);
  assert.equal(await page.locator('#auto-apply').isChecked(),true);
  assert.equal(await page.evaluate(()=>PaperBalance.inspectAutoApply()),null);
  assert.equal(await page.locator('.top .secondary').getAttribute('href'),'./?balance=official');
  await page.evaluate(()=>PaperBalance.writeDraft(Paper,{hero:{ember:{hp:330}},enemy:{}}));
  await page.reload();
  assert.equal(await ember.locator('input[data-field=hp]').inputValue(),'330');
  assert.equal(await page.locator('#save').isEnabled(),true);
  assert.equal(await page.evaluate(()=>PaperBalance.inspectAutoApply()),null);
  
  await ember.locator('input[data-field=reach]').fill('4');
  assert.equal(await ember.getByText('默认 3.8',{exact:true}).isVisible(),true);
  await ember.locator('input[data-field=projectileSpeed]').fill('12');
  assert.equal(await ember.getByText('默认 10',{exact:true}).isVisible(),true);
  await ember.locator('input[data-field=hp]').fill('349');
  await ember.locator('input[data-field=delay]').fill('1.26');
  assert.equal(await ember.locator('.derived').textContent(),'1.638');
  assert.equal(await page.locator('#draft-state').textContent(),'未保存');
  await page.locator('#save').click();
  await page.reload();
  assert.equal(await ember.locator('input[data-field=hp]').inputValue(),'349');
  assert.equal(await ember.locator('input[data-field=projectileSpeed]').inputValue(),'12');
  assert.equal(await page.locator('#draft-state').textContent(),'草稿已保存');
  assert.equal(await page.evaluate(()=>PaperBalance.getAutoApply()),true);
  assert.match(await page.locator('#draft-detail').textContent(),/下次打开游戏生效/);
  await page.locator('#auto-apply').uncheck();
  await page.locator('#save').click();
  await page.reload();
  assert.equal(await page.locator('#auto-apply').isChecked(),false);
  assert.equal(await page.evaluate(()=>PaperBalance.getAutoApply()),false);
  
  await page.locator('[data-side=enemy]').click();
  assert.equal(await page.locator('#rows tr[data-id]').count(),51);
  assert.equal(await page.locator('#rows input[data-field=projectileSpeed]').count(),26);
  await page.locator('#chapter').selectOption('2');
  assert.equal(await page.locator('#rows tr[data-id]').count(),17);
  await page.locator('#tier').selectOption('boss');
  assert.equal(await page.locator('#rows tr[data-id]').count(),1);
  const regent=page.locator('tr[data-id=regent]');
  await regent.locator('input[data-field=power]').fill('91.5432');
  await regent.locator('input[data-field=projectileSpeed]').fill('25');
  await page.locator('#copy').click();
  const text=await page.locator('#copy-text').inputValue();
  assert.match(text,/烬火祭司 \(ember\).*300 → 349/);
  assert.match(text,/\(regent\).*→ 91.5432.*弹道速度 10 → 25 单位\/秒/);
  await page.keyboard.press('Escape');
  await regent.locator('input[data-field=reach]').fill('11');
  assert.equal(await page.locator('#play').getAttribute('aria-disabled'),'true');
  assert.equal(await page.locator('#save').isDisabled(),true);
  await regent.locator('input[data-field=reach]').fill('1.2');
  const popup=page.waitForEvent('popup');
  await page.locator('#play').click();
  const preview=await popup;
  await preview.waitForURL(/balance=draft/);await preview.close();
  assert.match(await page.evaluate(()=>localStorage.getItem(PaperBalance.key)),/91.5432/);
  assert.equal(await page.evaluate(()=>PaperBalance.getAutoApply()),false);
  
  await regent.locator('button.row-reset').click();
  await page.locator('#only-changed').check();
  assert.equal(await page.locator('#rows tr[data-id]').count(),0);
  await page.locator('[data-side=hero]').click();
  assert.equal(await page.locator('#rows tr[data-id]').count(),1);
  page.once('dialog',d=>d.accept());
  await page.locator('#reset-all').click();await page.locator('#save').click();
  assert.equal(await page.locator('#draft-state').textContent(),'与正式版一致');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(PaperBalance.key))),{hero:{},enemy:{}});
  assert.deepEqual(issues,[]);
  if(process.env.SCREENSHOTS){await page.locator('#only-changed').uncheck();await page.screenshot({path:path.join(process.env.SCREENSHOTS,'balance-desktop.png')});}
  const mobile=await browser.newPage({viewport:{width:360,height:740}});await mobile.goto(url);
  assert.equal(await mobile.locator('#rows tr[data-id]').count(),18);
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=360),true);
  assert.equal(await mobile.locator('.table-scroll').evaluate(t=>t.scrollWidth>t.clientWidth),true);
  if(process.env.SCREENSHOTS)await mobile.screenshot({path:path.join(process.env.SCREENSHOTS,'balance-mobile.png')});
  console.log('Balance dashboard browser: 18 heroes, 51 enemies, filters, drafts, exact numbers, invalid blocking, isolated preview link, reset, desktop/mobile.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>serve.close());
