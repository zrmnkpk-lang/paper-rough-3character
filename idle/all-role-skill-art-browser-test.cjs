'use strict';
// Exercise the public workbench deep link, not a synthetic icon gallery.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const serve=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),f=path.join(__dirname,u.pathname.replace(/^\/idle\//,''));if(!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end()}});
(async()=>{await new Promise(r=>serve.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
for(const width of [1440,390]){
const page=await browser.newPage({viewport:{width,height:840}}),base='http://127.0.0.1:'+serve.address().port+'/idle/workbench.html#art?character=';
for(const [id,n] of [['enemy:gate-shield',4],['enemy:regent',3],['enemy:bastion',4],['hero:bard',5]]){
 await page.goto(base+id);const frame=page.frameLocator('#board-frame');await frame.locator('#skill-section').waitFor();
 const imgs=frame.locator('#skill-section .skill-art-focus img');await imgs.first().waitFor();
 await page.waitForTimeout(100);assert.equal(await imgs.count(),n,id);
 const paths=await imgs.evaluateAll(async els=>Promise.all(els.map(async el=>{await el.decode();if(el.naturalWidth<100)throw Error(el.src);return el.getAttribute('src')})));
 assert(paths.every(p=>p.includes('/'+id.split(':')[1]+'-')));
 if(id==='enemy:bastion'&&width===1440){
 const x=await frame.locator('#skill-section').evaluate(async()=>{
 const paths=new Set();for(const k of PaperSkillLibrary.characterIds)for(const q of PaperSkillLibrary.forCharacter(k)){if(q.status==='live')paths.add(PaperRoleArt.url(k,q.slot))}
 for(const src of paths){if(!src)throw Error('empty live path');const img=new Image();img.src=src;await img.decode();if(img.naturalWidth<100)throw Error(src);}
 return paths.size;});assert.equal(x,253);
 }
}
await page.close();
}
console.log('Actual workbench 1440px/390px: enemy, boss, hero & proc icons; all 253 images decoded.');}finally{await browser?.close();await new Promise(r=>serve.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});
