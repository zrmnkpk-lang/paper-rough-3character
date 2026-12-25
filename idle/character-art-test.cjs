const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const C=require('./character-art-catalog');
assert.equal(C.roster.length,69);
assert.equal(new Set(C.roster.map(c=>c.id)).size,69);
for(const q of C.roster){
 assert.equal(C.get(q.id),q);
 const assets=C.assets(q.id);
 assert.equal(new Set(assets.map(a=>a.id)).size,assets.length);
 for(const a of assets)assert.ok(fs.existsSync(path.join(__dirname,a.path)),a.path);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:880}}),errors=[];
   p.on('pageerror',x=>errors.push(x.message));
   p.on('requestfailed',x=>{if(!x.failure()?.errorText.includes('ABORTED'))errors.push(x.url())});
   const url=pathToFileURL(path.join(__dirname,'character-art.html')).href;
   await p.goto(url+'?character=hero%3Awarden&asset=atlas.basic');
   assert.equal(await p.locator('#characters .char-link').count(),69);
   assert.equal(await p.locator('[data-scope="atlas.basic"][aria-pressed=true]').count(),1);
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('#library-detail img')].map(i=>{i.loading='eager';return i.decode()})));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   await p.locator(".description-box summary").click();
   await p.locator('#desc').fill('保留剪纸边和原始光影');
   await p.locator('#description button').click();
   await p.getByRole('status').filter({hasText:'角色描述已保存'}).waitFor();
   await p.locator('#note-text').fill('测试批注：动作图第 2 帧');
   await p.locator('#feedback-form > button').first().click();
   await p.locator('.note[data-status=open]').waitFor();
   await p.reload();
   assert.equal(await p.locator('#desc').inputValue(),'保留剪纸边和原始光影');
   assert.equal(await p.locator('.note[data-status=open]').count(),1);
   await p.locator('[data-note="toggle"]').click();
   await p.locator('.note[data-status=done]').waitFor();
   assert.equal(await p.locator('.note[data-status=done]').count(),1);
   const json=await p.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/character-art-v1')));
   assert.equal(json.feedback[0].assetId,'atlas.basic');
   json.feedback[0].completion={at:new Date().toISOString(),changeRef:'abc123',summary:'修正透明边距',assetIds:['atlas.basic']};
   p.once('dialog',d=>d.accept());
   await p.locator('#file').setInputFiles({name:'review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(json))});
   await p.locator('.completion').waitFor();
   assert.match(await p.locator('.completion').innerText(),/abc123.*atlas.basic/);
   p.once('dialog',d=>d.accept());
   await p.locator('[data-note=delete]').click();
   await p.locator('.note').waitFor({state:'detached'});
   assert.equal(await p.locator('.note').count(),0);
   if(width===390)await p.locator("#roster-toggle").click();
   await p.locator('#search').fill('knight');
   await p.locator('[data-character="enemy:knight"]').click();
   assert.match(p.url(),/enemy%3Aknight/);
   assert.equal(await p.locator('[data-asset=standing]').count(),1);
   await p.goto(url+'?character=hero%3Ahunter&asset=projectile.anchor');
   if(C.assets('hero:hunter').some(a=>a.id==='projectile.anchor')){
    const box=await p.locator('.library-anchor-sheet').evaluate(el=>{
     const q=el.getBoundingClientRect(),cs=getComputedStyle(el),dot=el.querySelector('i').getBoundingClientRect();
     return {ratio:q.width/q.height,image:cs.backgroundImage,size:cs.backgroundSize,pos:cs.backgroundPosition,x:(dot.x+dot.width/2-q.x)/q.width,y:(dot.y+dot.height/2-q.y)/q.height};
    });
    const a=C.assets('hero:hunter').find(a=>a.id==='projectile.anchor');
    assert.ok(box.image.includes(a.image.split('?')[0]));assert.equal(box.size,(a.cols*100)+'% 100%');assert.ok(Math.abs(parseFloat(box.pos)-100*a.cell/(a.cols-1))<.1);
    assert.ok(Math.abs(box.ratio-1.6)<.012,JSON.stringify(box));assert.ok(Math.abs(box.x-a.point.x)<.004&&Math.abs(box.y-a.point.y)<.004,JSON.stringify(box));
    assert.equal(await p.locator('[data-scope="projectile.anchor"][aria-pressed=true]').count(),1);
   }
   const dl=p.waitForEvent('download');
   await p.locator(".record-tools summary").click();
   await p.locator('#export').click();
   assert.equal((await dl).suggestedFilename(),'character-art-review.json');
   assert.deepEqual(errors,[]);
   await p.close();
  }
  console.log('69 catalog entries verified, desktop/mobile asset rendering and local feedback lifecycle passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
