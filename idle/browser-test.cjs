// CHROME=/path/to/browser node browser-test.cjs   (requires playwright)
// Optional SHOTS directory for visual review. No production test hooks.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1280,800],[390,844]]){
   const touch=width===390;
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('requestfailed',req=>errors.push(req.url()));
   await page.addInitScript(()=>{let k=1;Math.random=()=>{k=k*16807%2147483647;return k/2147483647}});
   await page.goto(process.env.GAME_URL||require('node:url').pathToFileURL(path.resolve(__dirname,'index.html')).href);
   const act=async s=>page.locator(s).first()[touch?'tap':'click']();
   const command=n=>act('[data-cmd="'+n+'"]');
   const shot=async n=>{if(process.env.SHOTS){await page.waitForTimeout(400);await page.screenshot({path:path.join(process.env.SHOTS,n+width+'.png')})}};
   const state=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/party-v1')));
   assert.equal(await page.locator('.shelf .bookmark').count(),5);
   const offered=await page.locator('.shelf .bookmark').evaluateAll(els=>els.map(el=>el.dataset.hero));
   assert.equal(new Set(offered).size,5);await page.reload();
   assert.deepEqual(await page.locator('.shelf .bookmark').evaluateAll(els=>els.map(el=>el.dataset.hero)),offered);
   await shot('book');await command('start');await shot('pick');await act('.pick');await act('.pick');
   const presentation=await page.evaluate(()=>{
     const s=document.querySelector('.scene'),b=document.querySelector('.board'),tray=document.querySelector('.tray'),card=document.querySelector('.slot .card-face');
     const cardTop=Math.min(...[...s.querySelectorAll('.slot,.empty')].map(x=>x.getBoundingClientRect().top));
     const boardBottom=Math.max(...[...b.querySelectorAll('.cell')].map(x=>x.getBoundingClientRect().bottom));
     return {boardTop:(b.offsetTop+b.clientHeight*.31)/s.clientHeight,tray:getComputedStyle(tray).backgroundColor,card:[card.clientWidth,card.clientHeight],portrait:card.querySelector('img').getAttribute('src'),clearance:cardTop-boardBottom};
   });
   assert.ok(presentation.boardTop>.37,JSON.stringify(presentation));
   assert.equal(presentation.tray,'rgba(0, 0, 0, 0)');
   assert.ok(presentation.clearance>=14,JSON.stringify(presentation));
   const oldRoster=touch?Math.min(157,Math.max(90,height*.15)):Math.min(162,Math.max(86,height*.16));
   assert.ok(presentation.card[0]>30&&Math.abs(presentation.card[1]-(oldRoster-22)*1.3*1.22*1.10)<1,JSON.stringify(presentation));
   assert.match(presentation.portrait,/assets\/heroes\/[a-z]+-(?:portrait|battle-card)\.webp/);
   const faces=await page.locator('.slot').evaluateAll(slots=>slots.map(slot=>({id:slot.dataset.hero,front:slot.querySelector('.card-front img').getAttribute('src'),back:slot.querySelector('.card-back img').getAttribute('src')})));
   for(const {id,front,back} of faces){
    assert.match(front,new RegExp(id+(['hunter','warden','ember'].includes(id)?'-battle-card':'-portrait')+'\\.webp'));
    assert.ok(back.endsWith('/ult-'+id+'.webp'));
   }
   await shot('field');assert.equal(await page.locator('.cell.ally').count(),15);
   assert.equal(await page.locator('.cell').count(),32);
   assert.deepEqual(await page.evaluate(()=>[1,2,3,4,5].map(row=>Paper.cells.filter(c=>c.row===row).length)),[6,7,6,7,6]);
   assert.deepEqual(await page.locator('.cell.neutral').evaluateAll(els=>els.map(x=>[+x.dataset.cell,x.disabled,getComputedStyle(x).backgroundColor])),[[12,true,'rgba(0, 0, 0, 0)'],[14,true,'rgba(0, 0, 0, 0)']]);
   assert.equal(await page.locator('[data-cell="37"],[data-cell="39"]').count(),0);
   const offsets=await page.evaluate(()=>Paper.cells.map(c=>{
     const tile=document.querySelector('[data-cell="'+c.id+'"]').getBoundingClientRect();
     const board=document.querySelector('.board').getBoundingClientRect();
     const cx=tile.x+tile.width/2,cy=tile.y+tile.height/2;
     return [Math.abs(cx-board.left-board.width*(.5+(c.col-3.75+.5*(c.row%2))*.114))<1,
       Math.abs(cy-board.top-board.height*(.774+(c.row-3)*.156))<1,
       tile.left>=board.left&&tile.right<=board.right&&tile.top>=board.top&&Math.abs(tile.height-board.height*.208)<1,
       !c.ally||document.elementFromPoint(cx,cy)?.dataset.cell===String(c.id)];
   }));
   assert.ok(offsets.flat().every(Boolean),JSON.stringify(offsets));
   assert.equal(await page.locator('.cell:enabled').count(),15);
   const split=await page.locator('.board').evaluate(board=>{
     const middle=board.getBoundingClientRect().left+board.clientWidth/2;
     const x=e=>e.getBoundingClientRect().left+e.getBoundingClientRect().width/2;
     const size=s=>{const r=board.querySelector(s).getBoundingClientRect();return [r.width,r.height]};
     return {left:[...board.querySelectorAll('.cell.ally,.unit.friend')].every(e=>x(e)<middle),right:[...board.querySelectorAll('.cell.enemy,.unit.foe')].every(e=>x(e)>middle),enemyLocked:[...board.querySelectorAll('.cell.enemy')].every(e=>e.disabled),ally:size('.unit.friend'),foe:size('.unit.foe')};
   });
   assert.ok(split.left&&split.right&&split.enemyLocked, JSON.stringify(split));
   for(let axis=0;axis<2;axis++)assert.ok(Math.abs(split.ally[axis]-split.foe[axis])<1, JSON.stringify(split));
   const id=(await state()).party[1].id;
   if(touch){await command('slot:'+id);await command('cell:29')}
   else{
    const s=await page.locator('[data-cmd="slot:'+id+'"]').boundingBox(),d=await page.locator('[data-cell="29"]').boundingBox();
    await page.mouse.move(s.x+s.width/2,s.y+s.height/2);await page.mouse.down();
    await page.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:12});await page.mouse.up();
   }
   assert.equal((await state()).party[1].cell,29);
   await page.reload();assert.equal((await state()).party[1].cell,29);
   await command('fight');await command('pause');await command('speed');await command('speed');
   await command('pause');await page.waitForTimeout(550);await shot('battle');
   await page.waitForSelector('[data-cmd="choose:0"]',{timeout:18000});await shot('reward');
   const logged=(await state()).reports;
   assert.equal(logged.length,1);assert.equal(logged[0].stage,0);assert.equal(logged[0].result,'win');
   assert.ok(logged[0].rows.some(row=>row.ally&&row.damage>0));
   await command('report');await page.waitForSelector('dialog .report-table');
   assert.equal(await page.locator('dialog .report-table').count(),2);
   const labels=await page.locator('dialog .report-table th[scope="col"]').allTextContents();
   for(const heading of ['造成伤害','有效治疗','承受伤害'])assert.ok(labels.includes(heading));
   const numbers=await page.locator('dialog .report-table td small').allTextContents();assert.ok(numbers.every(s=>s.includes('生命')&&s.includes('护盾')));
   await shot('report');await command('close');await command('choose:0');
   await page.reload();assert.equal((await state()).reports.length,1);
   await command('report');await page.waitForSelector('dialog .report-table');await command('close');
   assert.equal((await state()).stage,1);assert.equal((await state()).phase,'deploy');
   assert.deepEqual(errors,[]);console.log(width,'entry → roster → formation → reload → battle → reward → next stage OK');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
