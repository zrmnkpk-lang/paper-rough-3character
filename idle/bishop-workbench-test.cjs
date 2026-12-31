'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let playwright;try{playwright=require('playwright')}catch{playwright=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
(async()=>{
 await new Promise(done=>server.listen(8295,'127.0.0.1',done));
 const browser=await playwright.chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
   for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base='http://127.0.0.1:8295/idle/workbench.html?v=bishop1';
    await page.goto(base+'#enemies');let frame=page.frameLocator('#board-frame');
    let card=frame.locator('.card[data-id=boss]');await card.waitFor();
    assert.equal(await frame.locator('.card').count(),53);
    assert.equal(await card.locator('h3').textContent(),'暮月主教');
    for(const stage of ['1','20']){
     await frame.locator('#stage').selectOption(stage);
     assert.deepEqual((await card.locator('dd').allTextContents()).slice(0,3),['2,625','87.5','3.5']);
    }
    const text=await card.innerText();
    for(const word of ['玷污','35%','腐蚀','200%','10%','7','暗月','80%','140%','8','20'])assert(text.includes(word),word);
    await card.locator('details summary').click();const english=await card.locator('details').innerText();assert.match(english,/healing/i);assert.match(english,/corrosion/i);assert.match(english,/moon/i);
    await page.goto(base+'#art?character=enemy:boss');
    frame=page.frameLocator('#board-frame');await frame.locator('#skill-section').waitFor();
    const rows=await frame.locator('#skill-section').evaluate(()=>PaperSkillLibrary.forCharacter('enemy:boss').map(x=>[x.slot,x.name,x.mechanic]));
    assert.deepEqual(rows.slice(1).map(x=>x.slice(0,2)),[['passive','玷污'],['skill','腐蚀'],['ult','暗月']]);
    const ui=await frame.locator('#skill-section').innerText();for(const v of ['玷污','腐蚀','暗月'])assert(ui.includes(v),v);
    if(width===1440){
     await page.goto(base+'#keypose?side=boss&hero=boss&kind=ult');frame=page.frameLocator('#board-frame');
     const poses=frame.locator('.card[data-id=boss]');await poses.waitFor();
     assert.match(await poses.locator('.badge').textContent(),/复用关键帧.*已实装/);
     await poses.locator('.peak canvas').evaluate(async c=>{const end=Date.now()+6000;while(Date.now()<end){const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>120)n++;if(n>3000)return;await new Promise(r=>setTimeout(r,100));}throw Error('new keypose pixels absent')});
     await page.goto(base+'#motion-enemy?enemy=boss&mode=ult');frame=page.frameLocator('#board-frame');
     const motion=frame.locator('.card[data-id=boss]');await motion.waitFor();
     assert.match(await motion.locator('.status').textContent(),/专属持续施法已实装/);
     const counts=await motion.evaluate(()=>['basic','skill','ult'].map(kind=>PaperEnemyMotion.frame('boss',kind,0).cols));assert.deepEqual(counts,[5,7,8]);
     const held=await motion.evaluate(async()=>{const f=PaperEnemyMotion.previewFrame('boss','ult',2);const im=new Image();im.src=f.src;await im.decode();return [f.pose,im.naturalWidth,PaperEnemyMotion.previewDuration('boss','ult')]});assert.match(held[0],/channel/);assert.deepEqual(held.slice(1),[2048,9.53]);
    }
    // Real new selected portrait persists from chapter start to final page
    // while exact combat attributes are independent of ordinary stage scaling.
    await page.goto('http://127.0.0.1:8295/idle/?balance=official');
    await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
    await page.evaluate(()=>{r=P.startSquad('paladin',['paladin','ember','cleric']);r.bossChoices=['ch1-boss-3','ch2-boss-1',null];r.stage=20;r.wins=20;r.phase='deploy';render()});
    const boss=page.locator('.stage-progress .stage-boss-endpoint .is-boss');
    assert.equal(await boss.getAttribute('data-boss-card'),'boss');assert.equal(await boss.locator('img').evaluate(async i=>{await i.decode();return i.naturalHeight>0}),true);
    assert.equal(await boss.locator('.boss-slot-index').count(),0);
    await page.reload();await page.locator('[data-cmd="continue-game"]').click();assert.equal(await boss.getAttribute('data-boss-slot'),'ch2-boss-1');
    await page.evaluate(()=>{r.stage=39;r.wins=39;r.phase='deploy';render()});
    assert.equal(await page.evaluate(()=>b.units.find(u=>u.bossSlotId).id),'boss');
    assert.deepEqual(await page.evaluate(()=>{const u=b.units.find(x=>x.bossSlotId);return [u.max,u.power,u.reach]}),[2625,87.5,3.5]);
    await page.locator('.unit.foe.giant img').evaluate(async i=>{await i.decode();return i.naturalHeight});
    assert.deepEqual(errors,[]);console.log(width,'actual enemy codex, art skill rows, bilingual, portrait persists, actual boss stats');await page.close();
   }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
