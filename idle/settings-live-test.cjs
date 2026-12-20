'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.SETTINGS_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try {
  for(const [width,height] of [[1440,950],[390,844],[740,390]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
   const modal=page.locator('dialog#help'), menu=modal.locator('.settings-modal');
   await page.getByRole('button',{name:'打开设置',exact:true}).click();
   await menu.getByRole('heading',{name:'设置',exact:true}).waitFor();
   assert.equal(await menu.getByRole('link').count(),3);
   assert.equal(await menu.getByRole('button',{name:'重抽酒馆候选英雄'}).count(),1);
   const set=async(name,key)=>{
    await menu.getByRole('button',{name,exact:true}).click();
    assert.equal(await menu.getByRole('button',{name,exact:true}).getAttribute('aria-pressed'),'true');
    assert.deepEqual(await page.evaluate(()=>[Stage.quality,localStorage.getItem(qualityKey)]),[key,key]);
   };
   await set('流畅','low');await set('高清','high');
   await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'打开设置');
   await page.evaluate(()=>{r=P.startSquad('druid',['druid','warden','ember']);r.enemySeed=23;field(false);});
   await page.getByRole('button',{name:'设置',exact:true}).click();await menu.waitFor();
   assert.equal(await modal.locator('.book-dialog-wax').count(),1);
   assert.match(await menu.locator('.settings-ribbon').innerText(),/宫外林地.*1 \/ 16 关/);
   assert.equal(await modal.evaluate(el=>el.matches(':modal')),true);
   const bounds=await menu.evaluate(el=>{
    const d=el.closest('dialog'),b=d.getBoundingClientRect(),c=el.querySelector('.settings-back').getBoundingClientRect();
    return [b.left,b.right,b.top,b.bottom,c.bottom,document.documentElement.scrollWidth];
   });
   assert(bounds[0]>=0&&bounds[1]<=width&&bounds[2]>=0&&bounds[3]<=height&&bounds[4]<=height&&bounds[5]===width,JSON.stringify(bounds));
   if(process.env.SETTINGS_SHOTS)await page.screenshot({path:process.env.SETTINGS_SHOTS+'-'+width+'.png'});
   await menu.getByRole('button',{name:'重开本关',exact:true}).click();
   await modal.getByRole('heading',{name:'重新开始本关？'}).waitFor();
   assert.ok(await page.evaluate(()=>!!r&&r.stage===0));
   await modal.getByRole('button',{name:'返回',exact:true}).click();
   await page.evaluate(()=>field(true));await page.getByRole('button',{name:'设置',exact:true}).click();
   await menu.waitFor();
   const t=await page.evaluate(()=>b.time);await page.waitForTimeout(150);
   assert.equal(await page.evaluate(()=>b.time),t);
   await menu.getByRole('button',{name:'返回',exact:true}).click();
   await page.waitForFunction(t=>b.time>t,t);
   await page.getByRole('button',{name:'设置',exact:true}).click();
   await menu.getByRole('button',{name:'回到首页',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'继续游戏',exact:true}).count() || await page.locator('.desk-prop-continue').count(),1);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width+'×'+height+': settings frame, graphics controls, safe reset, save-to-cover and battle pause pass.');
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
