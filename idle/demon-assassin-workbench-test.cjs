'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let playwright;try{playwright=require('playwright')}catch{playwright=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
(async()=>{
 await new Promise(done=>server.listen(8293,'127.0.0.1',done));
 const browser=await playwright.chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
   for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base='http://127.0.0.1:8293/idle/workbench.html?v=assassin1';
    await page.goto(base+'#enemies');let frame=page.frameLocator('#board-frame');
    let card=frame.locator('.card[data-id=demon-assassin]');await card.waitFor();
    assert.equal(await frame.locator('.card').count(),53);
    assert.equal(await card.locator('h3').textContent(),'猎魔刺客');
    for(const stage of ['1','20']){
     await frame.locator('#stage').selectOption(stage);
     assert.deepEqual((await card.locator('dd').allTextContents()).slice(0,3),['1,575','70','1.2']);
    }
    const text=await card.innerText();
    for(const word of ['击弱','3%','10','禁默','280%','7','4','封喉','500%','1.5个百分点'])assert(text.includes(word),word);
    await card.locator('details summary').click();const english=await card.locator('details').innerText();assert.match(english,/silence/i);assert.match(english,/dart/i);assert.match(english,/1.5/);
    await page.goto(base+'#art?character=enemy:demon-assassin');
    frame=page.frameLocator('#board-frame');await frame.locator('#skill-section').waitFor();
    const rows=await frame.locator('#skill-section').evaluate(()=>PaperSkillLibrary.forCharacter('enemy:demon-assassin').map(x=>[x.slot,x.name,x.mechanic]));
    assert.deepEqual(rows.slice(1).map(x=>x.slice(0,2)),[['passive','击弱'],['skill','禁默'],['ult','封喉']]);
    const ui=await frame.locator('#skill-section').innerText();for(const v of ['击弱','禁默','封喉'])assert(ui.includes(v),v);
    if(width===1440){
     await page.goto(base+'#keypose?side=boss&hero=demon-assassin&kind=basic');frame=page.frameLocator('#board-frame');
     const poses=frame.locator('.card[data-id=demon-assassin]');await poses.waitFor();
     assert.match(await poses.locator('.badge').textContent(),/新绘关键帧.*已实装/);
     await poses.locator('.peak canvas').evaluate(async c=>{const end=Date.now()+6000;while(Date.now()<end){const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>120)n++;if(n>3000)return;await new Promise(r=>setTimeout(r,100));}throw Error('new keypose pixels absent')});
     await page.goto(base+'#motion-enemy?enemy=demon-assassin&mode=basic');frame=page.frameLocator('#board-frame');
     const motion=frame.locator('.card[data-id=demon-assassin]');await motion.waitFor();
     assert.match(await motion.locator('.status').textContent(),/已重绘/);
     const counts=await motion.evaluate(()=>['basic','skill','ult'].map(kind=>PaperEnemyMotion.frame('demon-assassin',kind,0).cols));assert.deepEqual(counts,[5,7,8]);
    }
    // Real new selected portrait persists from chapter start to final page
    // while exact combat attributes are independent of ordinary stage scaling.
    await page.goto('http://127.0.0.1:8293/idle/?balance=official');
    await page.waitForFunction(()=>typeof P!=='undefined'&&typeof render==='function');
    await page.evaluate(()=>{r=P.startSquad('paladin',['paladin','ember','cleric']);r.bossChoices=['ch1-boss-3',null,null];render()});
    const boss=page.locator('.stage-progress .stage-boss-endpoint .is-boss');
    assert.equal(await boss.getAttribute('data-boss-card'),'demon-assassin');assert.equal(await boss.locator('img').evaluate(async i=>{await i.decode();return i.naturalHeight>0}),true);
    assert.equal(await boss.locator('.boss-slot-index').count(),0);
    await page.reload();await page.locator('[data-cmd="continue-game"]').click();assert.equal(await boss.getAttribute('data-boss-slot'),'ch1-boss-3');
    await page.evaluate(()=>{r.stage=19;r.wins=19;r.phase='deploy';render()});
    assert.equal(await page.evaluate(()=>b.units.find(u=>u.bossSlotId).id),'demon-assassin');
    assert.deepEqual(await page.evaluate(()=>{const u=b.units.find(x=>x.bossSlotId);return [u.max,u.power,u.reach]}),[1575,70,1.2]);
    await page.locator('.unit.foe.giant img').evaluate(async i=>{await i.decode();return i.naturalHeight});
    assert.deepEqual(errors,[]);console.log(width,'actual enemy codex, art skill rows, bilingual, portrait persists, actual boss stats');await page.close();
   }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
