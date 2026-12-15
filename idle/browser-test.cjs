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
   assert.equal(await page.locator('.bookmark').count(),10);
   await shot('book');await command('start');await shot('pick');await act('.pick');await act('.pick');
   await shot('field');assert.equal(await page.locator('.cell:not(.enemy)').count(),15);
   const split=await page.locator('.board').evaluate(board=>{
     const middle=board.getBoundingClientRect().left+board.clientWidth/2;
     const x=e=>e.getBoundingClientRect().left+e.getBoundingClientRect().width/2;
     const size=s=>{const r=board.querySelector(s).getBoundingClientRect();return [r.width,r.height]};
     return {left:[...board.querySelectorAll('.cell:not(.enemy),.unit.friend')].every(e=>x(e)<middle),right:[...board.querySelectorAll('.cell.enemy,.unit.foe')].every(e=>x(e)>middle),enemyLocked:[...board.querySelectorAll('.cell.enemy')].every(e=>e.disabled),ally:size('.unit.friend'),foe:size('.unit.foe')};
   });
   assert.ok(split.left&&split.right&&split.enemyLocked, JSON.stringify(split));
   for(let axis=0;axis<2;axis++)assert.ok(Math.abs(split.ally[axis]-2*split.foe[axis])<1, JSON.stringify(split));
   const id=(await state()).party[1].id;
   if(touch){await command('slot:'+id);await command('cell:20')}
   else{
    const s=await page.locator('[data-cmd="slot:'+id+'"]').boundingBox(),d=await page.locator('[data-cell="20"]').boundingBox();
    await page.mouse.move(s.x+s.width/2,s.y+s.height/2);await page.mouse.down();
    await page.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:12});await page.mouse.up();
   }
   assert.equal((await state()).party[1].cell,20);
   await page.reload();assert.equal((await state()).party[1].cell,20);
   await command('fight');await command('pause');await command('speed');await command('speed');
   await command('pause');await page.waitForTimeout(550);await shot('battle');
   await page.waitForSelector('[data-cmd="choose:0"]',{timeout:14000});await shot('reward');await command('choose:0');
   assert.equal((await state()).stage,1);assert.equal((await state()).phase,'deploy');
   assert.deepEqual(errors,[]);console.log(width,'entry → roster → formation → reload → battle → reward → next stage OK');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
