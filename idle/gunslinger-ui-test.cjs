'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href);
   await page.locator('.book-cover').waitFor();
   const data=await page.evaluate(()=>{
    r=Paper.startSquad('gunslinger',['gunslinger','paladin','ember']);
    const member=r.party[0];
    member.skills=[4,0,0];r.phase='reward';r.wins=1;
    r.offer=[{id:'gunslinger',i:0,lv:5},{id:'gunslinger',i:1,lv:1},{id:'gunslinger',i:2,lv:1}];
    render();
    const cards=[...document.querySelectorAll('.pick')].map(e=>e.innerText);
    r.phase='deploy';field(true);cancelAnimationFrame(tick);
    const gun=b.units[0],q=b.units.find(u=>!u.ally);
    for(const u of b.units)Object.assign(u,{stun:99,cd:99,skill:99});
    Object.assign(gun,{stun:0,cd:0,rage:100,heat:90});
    q.hp=10000;q.max=10000;q.x=gun.x;q.y=gun.y-3;
    for(const u of b.units)if(!u.ally&&u!==q)u.hp=u.max=15000;
    b.step(.05);b.events.forEach(feedback);
    b.step(.62);b.events.forEach(feedback);
    visual=b.time;paint();sync();
    const status=[...document.querySelectorAll('[data-status]')].map(el=>el.textContent);
    const shot=!!document.querySelector('[data-ammo="armor-piercing"]');
    return {cards,status,shot};
   });
   assert.match(data.cards[0],/枪管过热.*普攻速度降低 50%.*持续 2 秒/s);
   assert.match(data.cards[1],/快速飞弹.*护盾造成双倍伤害/s);
   assert.match(data.cards[2],/穿甲狙击.*无法获得治疗或新护盾/s);
   assert.doesNotMatch(data.cards.join(''),/质变/);
   assert.ok(data.status.includes('过热')&&data.status.includes('重伤'),JSON.stringify(data));
   assert.ok(data.shot,JSON.stringify(data));
   assert.deepEqual(errors,[]);
   console.log(width,'full reward text, ammunition and combat statuses passed');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
