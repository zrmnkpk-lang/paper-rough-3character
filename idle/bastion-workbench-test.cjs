'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let playwright;try{playwright=require('playwright')}catch{playwright=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{let f=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
(async()=>{
 await new Promise(done=>server.listen(8291,'127.0.0.1',done));
 const browser=await playwright.chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:900}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const base='http://127.0.0.1:8291/idle/workbench.html?v=gatekeeper1';
   await page.goto(base+'#enemies');let frame=page.frameLocator('#board-frame');
   let card=frame.locator('.card[data-id=bastion]');await card.waitFor();
   assert.equal(await card.locator('h3').textContent(),'城门卫队长');
   for(const stage of ['1','20']){
    await frame.locator('#stage').selectOption(stage);
    assert.deepEqual(await card.locator('dd').allTextContents(),['2,100','70','1.24']);
   }
   const text=await card.innerText();
   for(const word of ['援护','20%','盾击','200%','12','6','甲盾冲击','300%','1.6','0.5'])assert(text.includes(word),word);
   await card.locator('details summary').click();
   const english=await card.locator('details').innerText();
   for(const word of ['Interpose','Shield Slam','Bulwark Charge','Cooldown: 12s','1.6','0.5'])assert(english.includes(word),word);
   await page.goto(base+'#art?character=enemy:bastion');
   frame=page.frameLocator('#board-frame');await frame.locator('#skill-section').waitFor();
   const data=await frame.locator('#skill-section').evaluate(()=>({rows:PaperSkillLibrary.forCharacter('enemy:bastion').map(x=>[x.slot,x.name,x.mechanic]),slots:[...document.querySelectorAll('[data-skill-slot]')].map(x=>x.dataset.skillSlot)}));
   assert.deepEqual(data.rows.map(x=>x.slice(0,2)),[['main','铜塔猛击'],['passive','援护'],['skill','盾击'],['ult','甲盾冲击']]);
   const ui=await frame.locator('#skill-section').innerText();for(const v of ['援护','盾击','甲盾冲击'])assert(ui.includes(v),v);
   assert.deepEqual(errors,[]);console.log(width,'actual workbench enemy codex and art skills, CN/EN, stat preview');await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
