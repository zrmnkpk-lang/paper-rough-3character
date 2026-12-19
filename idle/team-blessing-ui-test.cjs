'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href);
   await page.locator('.book-cover').waitFor();
   await page.evaluate(()=>{
    r=P.startSquad('hunter',['hunter','warden','cleric']);r.phase='reward';r.wins=1;
    r.offer=[{id:'team',i:6,rarity:'common'},{id:'hunter',i:2,lv:5},{id:'team',i:4,rarity:'uncommon'}];
    selected=r.lead;render();
   });
   const reward=page.locator('.reward-page');
   assert.match(await reward.evaluate(el=>getComputedStyle(el).backgroundImage),/gradient/);
   assert.equal(await reward.locator('.paper-mini-bookmark').count(),3);
   assert.equal(await reward.locator('.reward-skill').count(),1);
   assert.match(await reward.locator('.reward-skill img').getAttribute('src'),/hunter-ult\.webp$/);
   assert.deepEqual(await reward.locator('.pick').evaluateAll(cards=>cards.map(c=>
    getComputedStyle(c,'::before').borderImageSource.match(/reward-(\w+)\.png/)[1])),['common','rare','uncommon']);
   assert.ok(await reward.locator('.reward-skill').evaluate(el=>{
    const badge=el.getBoundingClientRect(),arch=el.previousElementSibling.getBoundingClientRect();
    return getComputedStyle(el,'::after').backgroundImage.includes('skill-ring-standard.svg')&&
     badge.top<arch.bottom&&badge.bottom>arch.bottom&&Math.abs(badge.left+badge.right-arch.left-arch.right)<1;
   }));
   assert.equal(await reward.locator('.reward-info,footer').count(),0);
   const full=await page.evaluate(()=>P.heroBudget.describe('hunter',2,5).mechanic);
   assert.equal(await reward.locator('.reward-choice').nth(1).locator('aside p').innerText(),full);
   const layout=await reward.evaluate(el=>{
    const title=el.querySelector('.header-banner-plate').getBoundingClientRect();
    const header=el.querySelector('.game-header').getBoundingClientRect();
    const card=el.querySelector('.reward-choice').getBoundingClientRect();
    const copy=[...el.querySelectorAll('.reward-choice aside p')].map(p=>{
     const b=p.getBoundingClientRect(),c=p.closest('.reward-choice').getBoundingClientRect();
     return {fits:p.scrollHeight<=p.clientHeight+1&&b.bottom<=c.bottom-3,clamp:getComputedStyle(p).webkitLineClamp};
    });
    const group=el.querySelector('.picks').getBoundingClientRect(),bounds=el.getBoundingClientRect();
    const areaBottom=bounds.bottom-parseFloat(getComputedStyle(el).paddingBottom);
    return {top:title.top,headerBottom:header.bottom,cardTop:card.top,w:card.width,h:card.height,copy,
     above:group.top-header.bottom,below:areaBottom-group.bottom};
   });
   assert.ok(Math.abs(layout.top)<=1&&layout.cardTop>=layout.headerBottom&&layout.h>layout.w*1.75,JSON.stringify(layout));
   assert.ok(layout.copy.every(x=>x.fits&&x.clamp==='none'),JSON.stringify(layout));
   assert.ok(layout.above>=-1&&layout.below>=-1&&Math.abs(layout.above-layout.below)<=1,JSON.stringify(layout));
   if(width>1000)assert.ok(layout.above>10,'the centered block should not hug the header');
   await page.evaluate(()=>{r.offer=[{id:'team',i:6,rarity:'common'},{id:'cleric',i:0,lv:1},{id:'team',i:4,rarity:'uncommon'}];render()});
   const commonLayout=await reward.evaluate(el=>{
    const group=el.querySelector('.picks').getBoundingClientRect(),heading=el.querySelector('.game-header').getBoundingClientRect();
    const bottom=el.getBoundingClientRect().bottom-parseFloat(getComputedStyle(el).paddingBottom);
    return [group.top-heading.bottom,bottom-group.bottom];
   });
   assert.ok(commonLayout.every(x=>x>=-1)&&Math.abs(commonLayout[0]-commonLayout[1])<=1,JSON.stringify(commonLayout));
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'reward-'+width+'.png'),fullPage:width===390});
   const longest=await page.evaluate(()=>{
    const options=P.ids.flatMap(id=>[0,1,2].flatMap(i=>[1,2,3,4,5].map(lv=>({id,i,lv}))));
    const ranked=options.map(o=>({o,text:P.heroBudget.describe(o.id,o.i,o.lv).mechanic}))
      .sort((a,b)=>b.text.length-a.text.length).slice(0,3);
    r.offer=ranked.map(x=>x.o);render();
    return ranked.map(x=>x.text);
   });
   assert.deepEqual(await reward.locator('.reward-choice p').allInnerTexts(),longest);
   assert.ok(await reward.locator('.reward-choice p').evaluateAll(els=>els.every(p=>{
    const b=p.getBoundingClientRect(),c=p.closest('.reward-choice').getBoundingClientRect();
    return p.scrollHeight<=p.clientHeight+1&&b.bottom<=c.bottom-3;
   })),'longest current skill descriptions remain visible');
   await page.evaluate(()=>{
    r=P.startSquad('paladin',['paladin','hunter','cleric']);r.phase='reward';r.wins=1;
    // Render the seven descriptors together to exhaustively check styling and
    // copy. Actual generated offers remain three choices.
    r.attributeBoost[5]=90000;
    r.offer=P.pool(r).filter(x=>x.id==='team'&&x.rarity==='common');selected=r.lead;render();
   });
   const picks=page.locator('.picks .pick');
   assert.equal(await picks.count(),7);
   const markup=await picks.allInnerTexts();
   const expected=['全队最大生命 +3%','全队攻击力 +3%','全队怒气获取 +3%','远程英雄攻击力 +3.4%','近战英雄攻击力 +3.6%','近战英雄最大生命 +4.5%','远程英雄攻速 +3.4%'];
   expected.forEach((msg,i)=>assert.ok(markup[i].includes(msg),markup[i]));
   assert.match(markup[5],/累计 \+13.5%/);
   assert.doesNotMatch(markup.join(''),/Lv\./);
   await picks.nth(5).click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>P.boostValue(r,5)),.135);
   await page.evaluate(()=>guide());
   const help=await page.locator('dialog').innerText();
   assert.match(help,/近战英雄最大生命 \+13.5%/);
   assert.doesNotMatch(help,/NaN%/);
   await page.locator('[data-cmd="close"]').click();
   await page.evaluate(()=>{
    r.stage=15;r.wins=16;r.phase='reward';
    r.party.forEach((p,i)=>p.skills[2]=i===0?4:5);
    r.offer=P.drawRewards(r,()=>0);render();
   });
   assert.equal(await picks.count(),1);
   assert.equal(await picks.locator('.reward-tier').textContent(),'稀有');
   assert.match(await picks.innerText(),/Lv\.5 \/ 5/);
   assert.doesNotMatch(await picks.innerText(),/质变/);
   await picks.click();
   await page.locator('.scene').waitFor();
   assert.equal(await page.evaluate(()=>r.stage),16);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width,'reward labels, selected scope and cumulative help validated');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
