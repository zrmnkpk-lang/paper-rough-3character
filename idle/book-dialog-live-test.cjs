'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.env.BOOK_DIALOG_URL||require('node:url').pathToFileURL(__dirname+'/index.html').href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try {
  for(const [width,height] of [[1440,850],[390,844],[740,390]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),error=[];
   page.on('pageerror',e=>error.push(e.message));await page.goto(url);
   const modal=page.locator('#help');
   await page.evaluate(()=>{r=P.startSquad('hunter',['hunter','paladin','cleric']);save();r=null;cover();});
   await page.getByRole('button',{name:'点击火漆印章，翻开书页开始游戏',exact:true}).click();
   assert.equal(await modal.getAttribute('data-book-dialog'),'confirm');
   assert.equal(await modal.getByRole('heading',{name:'开始新游戏？'}).count(),1);
   assert.equal(await page.evaluate(()=>document.activeElement?.dataset.cmd),'close');
   const sizes=await page.evaluate(async()=>Promise.all(['cover-panel','wax-seal','button-gold','button-red','button-blue'].map(async name=>{
    const img=new Image;img.src='assets/interface-ui/dialog/'+name+'.webp';await img.decode();return img.naturalWidth;
   })));
   assert(sizes.every(n=>n>100));
   const tone=await modal.getByRole('button',{name:'确认开始新游戏'}).evaluate(e=>getComputedStyle(e,'::before').borderImageSource);
   assert.match(tone,/button-red\.webp/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(process.env.BOOK_DIALOG_SHOT)await page.screenshot({path:process.env.BOOK_DIALOG_SHOT+'-confirm-'+width+'.png'});
   await modal.getByRole('button',{name:'返回',exact:true}).click();
   assert.equal(await page.evaluate(()=>!!unfinishedCampaign()),true);
   await page.getByRole('button',{name:'打开设置',exact:true}).click();
   assert.equal(await modal.getAttribute('data-book-dialog'),'settings');
   assert.equal(await modal.locator('.book-dialog-frame').count(),1);
   await modal.getByRole('button',{name:'玩法说明与队伍详情'}).click();
   assert.equal(await modal.getAttribute('data-book-dialog'),'reading');
   assert.match(await modal.getAttribute('aria-labelledby'),/book-dialog-heading/);
   await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   await page.evaluate(()=>noticeDialog('进度未能保存','浏览器没有写入当前进度，本局仍保持打开。'));
   assert.equal(await modal.getAttribute('data-book-dialog'),'notice');
   assert.equal(await modal.getByRole('button',{name:'返回'}).count(),1);
   await modal.getByRole('button',{name:'返回'}).click();
   await page.evaluate(()=>{
    r=P.startSquad('hunter',['hunter','paladin','cleric']);
    const rows=[{id:'hunter',ally:true,alive:true,damage:123,healing:0,hpLost:6,shieldLost:1}];
    r.reports=[{stage:0,result:'loss',time:10,rows},{stage:0,result:'win',time:13,rows}];reportView();
   });
   assert.equal(await modal.getAttribute('data-book-dialog'),'report');
   assert.equal(await modal.locator('table').count(),2);
   await modal.locator('select').selectOption({index:1});
   assert.equal(await modal.getAttribute('data-book-dialog'),'report');
   assert.equal(await modal.locator('select').evaluate(e=>e===document.activeElement),true);
   await modal.getByRole('button',{name:'返回'}).click();await modal.waitFor({state:'hidden'});
   assert.deepEqual(error,[]);
   console.log(width+'×'+height+': supplied art, safe confirmation, cancel preserves save, settings, notices and expandable reports pass.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
