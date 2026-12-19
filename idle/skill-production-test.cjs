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
   assert.equal(await p.locator('.ember-preview-canvas').count(),1);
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
     const silent=['paladin.leader','paladin.passive','nightwatch.passive','ember.leader','druid.leader','blossom.leader'].includes(id+'.'+slot);
     if(silent){
      assert.equal(await p.locator('#effects img').count(),0);
      assert.equal(await p.locator('#sheet .quiet-icon').count(),1);
      assert.equal(await p.locator('#replay').isVisible(),false);
     }else{
      assert.equal(await p.locator('#sheet ol li').count(),3);
      for(const phase of [1,2,3]){
       await p.locator('#frames [data-frame="'+phase+'"]').click();
       assert.equal(await p.locator('#stage').getAttribute('data-frame'),String(phase));
      }
      const rows=await p.locator('#effects img').all();
      if(id==='ember'&&slot==='ult'){
       const canvas=p.locator('.ember-preview-canvas');
       await p.locator('#frames [data-frame="2"]').click();
       assert.ok(await canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>100)));
      }else assert.ok(rows.length,id+'.'+slot);
      for(const image of rows)assert.ok(await image.evaluate(i=>i.decode().then(()=>i.naturalWidth>0,()=>false)),id+'.'+slot+' asset decodes');
     }
     const key=await p.locator('#samples img').nth(['leader','passive','skill','ult'].indexOf(slot)).getAttribute('src');
     assert.equal(signatureSources.has(key),false,id+'.'+slot+' must not copy another skill');signatureSources.add(key);
    }
    await p.locator('#replay').click();
   }
   assert.equal(signatureSources.size,24);
   await p.locator('[data-hero=cleric]').click();await p.locator('[data-slot=leader]').click();
   for(const n of [1,2,3])assert.ok(await p.locator('#effects .verdict[data-phase="'+n+'"][data-asset="cleric-verdict-'+n+'"]').count()>0);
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
