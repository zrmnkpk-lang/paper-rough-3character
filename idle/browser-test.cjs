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
   assert.equal(await page.locator('.book-cover').count(),1);
   assert.equal(await page.locator('.desk-prop-guide[data-cmd="guide"]').count(),1);
   assert.equal(await page.locator('.desk-prop-settings[data-cmd="settings"]').count(),1);
   assert.equal(await page.locator('.cover-ribbon[data-cmd="open-book"]').count(),1);
   const coverFit=await page.evaluate(()=>{const c=document.querySelector('.book-cover').getBoundingClientRect();return {w:c.width,h:c.height,vw:window.innerWidth,vh:window.innerHeight,oneScreen:document.documentElement.scrollHeight<=window.innerHeight+1}});
   assert.ok(Math.abs(coverFit.w-coverFit.vw)<=1&&Math.abs(coverFit.h-coverFit.vh)<=1&&coverFit.oneScreen,JSON.stringify(coverFit));
   await shot('cover');await act('.wax-seal-hit');
   assert.equal(await page.locator('.book-prologue').count(),1);
   assert.equal(await page.locator('.book-prologue .desk-bar button').count(),0);
   assert.equal(await page.locator('.book-prologue .book-nav-arrow.is-prev[data-cmd="cover"]').count(),1);
   assert.equal(await page.locator('.book-prologue .book-nav-arrow.is-next[data-cmd="enter-tavern"]').count(),1);
   assert.equal(await page.locator('.tavern-hotspot').count(),1);
   assert.equal(await page.locator('.origami-pine').count(),3);
   assert.match(await page.locator('.tavern-hanging-sign').innerText(),/戈多雷酒馆/);
   await shot('prologue');await command('enter-tavern');
   await page.waitForSelector('.tavern-hero');
   assert.equal(await page.locator('.book-tavern .desk-bar .bar-group:first-child button').count(),0);
   assert.equal(await page.locator('.book-tavern .book-nav-arrow.is-prev[data-cmd="prologue"]').count(),1);
   assert.equal(await page.locator('.tavern-hero').count(),6);
   assert.equal(await page.locator('.book-tavern .shelf').count(),0);
   assert.equal(await page.locator('.book-tavern .tavern-dock').count(),0);
   assert.equal(await page.locator('.book-tavern .desk-title').count(),0);
   assert.equal(await page.locator('.origami-tavern-walls').count(),0);
   assert.match(await page.locator('.spread-tavern-floor').evaluate(e=>getComputedStyle(e).backgroundImage),/spread-tavern-room\.webp/);
   assert.equal(await page.locator('.origami-tavern-bar').count(),1);
   assert.equal(await page.locator('.tavern-keeper-img').count(),1);
   const offered=await page.locator('.tavern-hero').evaluateAll(els=>els.map(el=>el.dataset.hero));
   assert.equal(new Set(offered).size,6);await page.reload();
   assert.deepEqual(await page.locator('.tavern-hero').evaluateAll(els=>els.map(el=>el.dataset.hero)),offered);
   await command('focus:'+offered[0]);
   const quote0=await page.locator('.keeper-quote').innerText();
   assert.ok(quote0.includes(await page.evaluate(id=>Paper.heroes[id].title,offered[0])),quote0);
   await command('toggle-pick:'+offered[0]);
   await command('focus:'+offered[1]);await command('toggle-pick:'+offered[1]);
   await command('focus:'+offered[2]);await command('toggle-pick:'+offered[2]);
   await command('focus:'+offered[1]);await command('set-lead:'+offered[1]);
   assert.equal(await page.locator('.tavern-exit-arrow.is-ready').count(),1);
   await shot('book');await command('depart');
   await page.waitForSelector('.book-departure');
   assert.equal(await page.locator('.depart-near').count(),3);
   assert.equal(await page.locator('.depart-far').count(),3);
   await page.waitForSelector('.book-loading',{timeout:6000});
   assert.equal(await page.locator('.book-loading .loading-bg-img').count(),1);
   assert.equal(await page.locator('.book-loading .loading-tip-note').count(),1);
   assert.equal(await page.locator('.book-loading .loading-bar-frame-img').count(),1);
   assert.equal(await page.locator('.book-loading .loading-bar-fill-img').count(),1);
   assert.equal(await page.locator('.book-loading .loading-bar-spark').count(),1);
   await page.waitForSelector('.scene',{timeout:8000});
   assert.equal((await state()).lead,offered[1]);
   assert.deepEqual((await state()).excluded,offered.slice(3));
   const presentation=await page.evaluate(()=>{
     const s=document.querySelector('.scene'),b=document.querySelector('.board'),tray=document.querySelector('.tray'),card=document.querySelector('.slot .card-face');
     const cardTop=Math.min(...[...s.querySelectorAll('.slot')].map(x=>x.getBoundingClientRect().top));
     const boardBottom=Math.max(...[...b.querySelectorAll('.cell')].map(x=>x.getBoundingClientRect().bottom));
     return {scale:getComputedStyle(s.querySelector('.roster')).transform,boardTop:(Math.min(...[...b.querySelectorAll('.cell')].map(x=>x.getBoundingClientRect().top))-s.getBoundingClientRect().top)/s.clientHeight,oneScreen:document.documentElement.scrollHeight<=window.innerHeight+1,tray:getComputedStyle(tray).backgroundColor,card:[card.clientWidth,card.clientHeight],portrait:card.querySelector('img').getAttribute('src'),clearance:cardTop-boardBottom};
   });
   assert.ok(presentation.boardTop>.25,JSON.stringify(presentation));
   assert.equal(presentation.tray,'rgba(0, 0, 0, 0)');
   assert.equal(presentation.oneScreen,true);
   assert.ok(presentation.clearance<0,JSON.stringify(presentation));
   assert.match(presentation.scale,/^matrix\(1, 0, 0, 1,/);
   const oldRoster=touch?Math.min(157,Math.max(90,height*.15)):Math.min(162,Math.max(86,height*.16));
   assert.ok(presentation.card[0]>30&&Math.abs(presentation.card[1]-(oldRoster-22)*1.3*1.22*1.10)<1,JSON.stringify(presentation));
   assert.match(presentation.portrait,/assets\/battle-portraits\/[a-z]+-normal\.webp/);
   assert.equal(await page.locator('.scene .roster .empty').count(),0);
   assert.equal(await page.locator('.scene .roster .slot').count(),3);
   assert.ok(await page.locator('.scene .roster .slot').evaluateAll(cards=>
    Math.abs(cards[0].getBoundingClientRect().left+cards.at(-1).getBoundingClientRect().right-innerWidth)<1));
   const faces=await page.locator('.slot').evaluateAll(slots=>slots.map(slot=>({id:slot.dataset.hero,front:slot.querySelector('.card-front img').getAttribute('src'),back:slot.querySelector('.card-back img').getAttribute('src')})));
   for(const {id,front,back} of faces){
    const cache=id==='swordsman'?'?proportion2':'';
    assert.equal(front,'assets/battle-portraits/'+id+'-normal.webp'+cache);
    assert.equal(back,'assets/battle-portraits/'+id+'-ultimate.webp'+cache);
   }
   await shot('field');assert.equal(await page.locator('.cell.ally').count(),15);
   assert.equal(await page.locator('.cell').count(),32);
   assert.deepEqual(await page.evaluate(()=>[1,2,3,4,5].map(row=>Paper.cells.filter(c=>c.row===row).length)),[6,7,6,7,6]);
   assert.deepEqual(await page.locator('.cell.neutral').evaluateAll(els=>els.map(x=>[+x.dataset.cell,x.disabled,getComputedStyle(x).backgroundColor])),[[12,true,'rgba(0, 0, 0, 0)'],[14,true,'rgba(0, 0, 0, 0)']]);
   assert.equal(await page.locator('[data-cell="37"],[data-cell="39"]').count(),0);
   assert.ok(await page.evaluate(async()=>{
     const ids=Object.keys(Paper.heroes);
     const portraits=await Promise.all(ids.flatMap(id=>['normal','ultimate'].map(async face=>{
       const image=new Image;image.src='assets/battle-portraits/'+id+'-'+face+'.webp';await image.decode();
       return image.naturalWidth===324&&image.naturalHeight===540;
     })));
     return portraits.length===36&&portraits.every(Boolean);
   }));
   const anchoring=await page.evaluate(()=>{
     const scene=document.querySelector('.scene'),bounds=scene.getBoundingClientRect();
     const tiles=[...scene.querySelectorAll('.cell')].map(el=>el.getBoundingClientRect());
     const x0=Math.min(...tiles.map(r=>r.left))/bounds.width,x1=Math.max(...tiles.map(r=>r.right))/bounds.width;
     const y0=Math.min(...tiles.map(r=>r.top))/bounds.height,y1=Math.max(...tiles.map(r=>r.bottom))/bounds.height;
     const standees=[...scene.querySelectorAll('.unit')];
     const zoom=parseFloat(getComputedStyle(scene).getPropertyValue('--actor-zoom'));
     const used=standees.every(el=>el.getBoundingClientRect().width>0);
     const covered=scene.querySelectorAll('.cell.ally');
     const canDropBehindCards=[...covered].some(el=>{
       const q=el.getBoundingClientRect();
       return [.60,.70,.80,.88].some(v=>{
         const x=q.left+q.width/2,y=q.top+q.height*v,stack=document.elementsFromPoint(x,y);
         return stack[0]?.closest('.slot')&&target({clientX:x,clientY:y})===el;
       });
     });
     return {y0,y1,x0,x1,zoom,used,canDropBehindCards};
   });
   assert.ok(Math.abs(anchoring.y0-.39)<.002&&Math.abs(anchoring.y1-.835)<.002&&anchoring.zoom===1.3&&anchoring.used,JSON.stringify(anchoring));
   if(!touch)assert.ok(Math.abs(anchoring.x0-.16)<.003&&Math.abs(anchoring.x1-.85)<.003&&anchoring.canDropBehindCards,JSON.stringify(anchoring));
   const offsets=await page.evaluate(()=>Paper.cells.map(c=>{
     const tile=document.querySelector('[data-cell="'+c.id+'"]').getBoundingClientRect();
     const board=document.querySelector('.board').getBoundingClientRect();
     const cx=tile.x+tile.width/2,cy=tile.y+tile.height/2;
     return [Math.abs(cx-board.left-board.width*(.5+(c.col-3.75+.5*(c.row%2))*.114))<1,
       Math.abs(cy-board.top-board.height*(.878+(c.row-3)*.156))<1,
       tile.left>=board.left&&tile.right<=board.right&&tile.top>=board.top&&Math.abs(tile.height-board.height*.208)<1,
       !c.ally||cy>=window.innerHeight||cy<0||document.elementsFromPoint(cx,cy).some(el=>el.dataset.cell===String(c.id))];
   }));
   assert.ok(offsets.flat().every(Boolean),JSON.stringify(offsets));
   assert.equal(await page.locator('.cell:enabled').count(),15);
   const split=await page.locator('.board').evaluate(board=>{
     const middle=board.getBoundingClientRect().left+board.clientWidth/2;
     const x=e=>e.getBoundingClientRect().left+e.getBoundingClientRect().width/2;
     const referee=document.createElement('span');referee.style.cssText='position:absolute;height:var(--standee-height)';
     board.append(referee);const standard=referee.getBoundingClientRect().height;referee.remove();
     const foes=[...board.querySelectorAll('.unit.foe')].map(e=>({kind:e.dataset.size,height:e.querySelector('.actor img').getBoundingClientRect().height}));
     return {left:[...board.querySelectorAll('.cell.ally,.unit.friend')].every(e=>x(e)<middle),right:[...board.querySelectorAll('.cell.enemy,.unit.foe')].every(e=>x(e)>middle),enemyLocked:[...board.querySelectorAll('.cell.enemy')].every(e=>e.disabled),standard,foes};
   });
   assert.ok(split.left&&split.right&&split.enemyLocked, JSON.stringify(split));
   const ratio={human:1,beast:2/3,flying:.8,large:1.25,boss:1.5};
   for(const foe of split.foes)assert.ok(Math.abs(foe.height-split.standard*ratio[foe.kind])<1,JSON.stringify({foe,split}));
   assert.match(await page.locator('.scene header small').innerText(),/第 1 \/ 16 关/);
   assert.equal(await page.locator('.scene .header-vine').count(),2);
   assert.equal(await page.locator('.scene .side-label').count(),0);
   assert.equal(await page.locator('.scene .roster-pedestal').count(),1);
   assert.equal(await page.locator('.scene .stage-progress').count(),1);
   assert.equal(await page.locator('.scene .stage-slot').count(),7);
   assert.equal(await page.locator('.scene .stage-dot').count(),4);
   assert.equal(await page.locator('.scene .stage-slot:nth-child(4) .stage-dot.now').count(),1);
   assert.equal(await page.locator('.scene header .settings-btn[data-cmd="settings"]').count(),1);
   assert.equal(await page.locator('.scene header [data-cmd="guide"],.scene header [data-cmd="reset"]').count(),0);
   await command('settings');await page.waitForSelector('dialog .settings-modal');
   assert.equal(await page.locator('dialog .settings-modal [data-cmd="guide"]').count(),1);
   assert.equal(await page.locator('dialog .settings-modal [data-cmd="restart-stage"]').count(),1);
   assert.equal(await page.locator('dialog .settings-modal [data-cmd="exit-cover"]').count(),1);
   await command('close');
   const partyBefore=(await state()).party;
   const id0=partyBefore[0].id,id=partyBefore[1].id,c0=partyBefore[0].cell,c1=partyBefore[1].cell;
   assert.equal(await page.locator('.scene .slot.chosen,.scene .cell.here').count(),0);
   await act('[data-cmd="field-hero:'+id0+'"]');
   assert.equal(await page.locator('.scene .slot.chosen[data-hero="'+id0+'"]').count(),1);
   assert.equal(await page.locator('.scene .unit.friend.is-selected[data-hero="'+id0+'"]').count(),1);
   await act('[data-cmd="field-hero:'+id0+'"]');
   assert.equal(await page.locator('.scene .slot.chosen,.scene .cell.here').count(),0);
   await act('[data-cmd="slot:'+id0+'"]');
   await act('[data-cmd="field-hero:'+id+'"]');
   const swapped=(await state()).party;
   assert.equal(swapped[0].cell,c1);assert.equal(swapped[1].cell,c0);
   assert.equal(await page.locator('.scene .slot.chosen,.scene .cell.here').count(),0);
   if(touch){await command('slot:'+id);await command('cell:29')}
   else{
    await page.locator('[data-cmd="slot:'+id+'"]').scrollIntoViewIfNeeded();
    const s=await page.locator('[data-cmd="slot:'+id+'"]').boundingBox(),d=await page.locator('[data-cell="29"]').boundingBox();
    await page.mouse.move(s.x+s.width/2,s.y+s.height/2);await page.mouse.down();
    await page.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:12});await page.mouse.up();
   }
   assert.equal((await state()).party[1].cell,29);
   assert.equal(await page.locator('.scene .slot.chosen,.scene .cell.here').count(),0);
   await page.reload();assert.equal((await state()).party[1].cell,29);
   await command('continue-game');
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
   // Decode the next encounter before reloading, rather than aborting its first image request.
   await page.locator('.unit.foe img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
   await page.reload();assert.equal((await state()).reports.length,1);
   await command('continue-game');
   await command('report');await page.waitForSelector('dialog .report-table');await command('close');
   assert.equal((await state()).stage,1);assert.equal((await state()).phase,'deploy');
   assert.equal(await page.locator('.scene .stage-dot').count(),5);
   assert.equal(await page.locator('.scene .stage-slot:nth-child(4) .stage-dot.now').count(),1);
   assert.deepEqual(errors,[]);console.log(width,'entry → roster → formation → reload → battle → reward → next stage OK');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
