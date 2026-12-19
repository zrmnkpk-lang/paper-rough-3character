'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const TYPES={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const target=path.resolve(__dirname,'.'+new URL(req.url,'http://localhost').pathname);
 if(!target.startsWith(__dirname+'/')||!fs.existsSync(target))return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':TYPES[path.extname(target)]||'application/octet-stream'});
 fs.createReadStream(target).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const cases={paladin:'群光庇护',nightwatch:'镇夜震击',ember:'燎原火浪',druid:'荆棘缠绕',blossom:'眠风',cleric:'长祝'};
  for(const width of [1440,390,320]){
   const p=await browser.newPage({viewport:{width,height:890},reducedMotion:'reduce'}), errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>r.status()>=400&&errors.push(r.status()+': '+r.url()));
   await p.goto('http://127.0.0.1:'+server.address().port+'/skill-production.html?hero=ember&skill=ult');
   assert.equal(await p.locator('#view-title').textContent(),cases.ember);
   assert.equal(await p.locator('.fx.drive').count(),1);
   assert.equal(await p.locator('.area.wave').count(),1);
   await p.locator('[data-slot=skill]').click();
   assert.equal(await p.locator('.fx.bolt').count(),3);
   assert.equal(await p.locator('.area.circle').count(),1);
   assert.match(await p.locator('#stage-caption').textContent(),/半径 3/);
   await p.locator('[data-slot=ult]').click();
   const signatureSources=new Set();
   for(const [id,name] of Object.entries(cases)){
    await p.locator('[data-hero="'+id+'"]').click();
    assert.equal(await p.locator('#view-title').textContent(),name);
    assert.match(await p.getByRole('link',{name:'角色资产与批注'}).getAttribute('href'),new RegExp('hero%3A'+id+'.*skill.ult.overview'));
    for(const slot of ['leader','passive','skill','ult']){
     await p.locator('[data-slot='+slot+']').click();
     assert.match(p.url(),new RegExp('hero='+id+'.*skill='+slot));
     assert.equal(await p.locator('#sheet ol li').count(),3);
     const rows=await p.locator('#effects img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')));
     assert.ok(rows.length,id+'.'+slot+' has a dedicated effect');
     const unique=[...new Set(rows)];
     assert.equal(unique.length,1,id+'.'+slot+' has a single signature source');
     assert.equal(signatureSources.has(unique[0]),false,id+'.'+slot+' must not copy another skill');
     signatureSources.add(unique[0]);
     for(const image of await p.locator('#effects img').all())assert.ok(await image.evaluate(i=>i.decode().then(()=>i.naturalWidth>0,()=>false)),id+'.'+slot+' preview asset decodes');
    }
    await p.locator('#replay').click();
   }
   assert.equal(signatureSources.size,24);
   await p.getByRole('link',{name:'24 招一起比较'}).click();
   assert.equal(await p.locator('#all-samples img').count(),24);
   const proof=await p.evaluate(async()=>{
    const images=[...document.images];await Promise.all(images.map(i=>i.decode().catch(()=>false)));return {missing:images.filter(i=>i.naturalWidth===0).map(i=>i.src),wide:document.documentElement.scrollWidth>innerWidth};
   });
   assert.deepEqual(proof,{missing:[],wide:false});assert.deepEqual(errors,[]);
   if(process.env.SHOT&&width===1440){await p.locator('[data-hero=ember]').click();await p.screenshot({path:process.env.SHOT,fullPage:true});}
   await p.close();
  }
  console.log('Skill production: 3 viewports, 6 heroes, 24 selectors with different source art, 3 fireballs, effect and icon loads, deep links');
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exitCode=1;});
