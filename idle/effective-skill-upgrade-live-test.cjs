'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
const url=process.env.EFFECTIVE_REWARD_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url+'?balance=official');
   await page.evaluate(()=>{
    r=P.startSquad('cleric',['cleric','swordsman','frostmage']);r.stage=0;r.wins=1;r.phase='reward';
    r.party.find(p=>p.id==='cleric').skills[2]=1;
    r.party.find(p=>p.id==='frostmage').skills[1]=4;
    r.offer=[{id:'cleric',i:2,lv:2,rarity:'rare'},{id:'frostmage',i:1,lv:5,rarity:'uncommon'},{id:'team',i:0,rarity:'common'}];
    rewardPage(P.stages[0]);
   });
   const text=await page.locator('.reward-choice .reward-changes').allTextContents();
   assert.match(text[0],/每秒治疗 14.4% → 19.2%/);assert.equal(text[1],'开战自动施放一次');assert.match(text[2],/0% → 3%/);
   assert.ok(!(await page.locator('.reward-choice').allTextContents()).join(' ').includes('Lv.'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   const description=await page.evaluate(()=>info('alchemist'));
   assert.ok(description.length>0&&!description.includes('每瓶独立随机选取一名全场存活敌人'),'game uses the compact player description');
   assert.deepEqual(errors,[]);await page.close();
   console.log(width+'px: real reward cards contain only numeric/mechanic deltas; concise copy and no overflows.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
