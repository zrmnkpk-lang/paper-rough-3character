'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const D=require('./duo-motion.js'),R=require('./hero-motion-registration.js'),P=require('./engine.js');
const count={basic:5,skill:7,ult:8},end={basic:.8,skill:1.2,ult:1.5};let candidates=[];
for(const id of D.ids)for(const kind of Object.keys(count)){
 if(!D.isRedrawn(id,kind))continue;
 const t=D.times(id,kind);
 assert.equal(t.length,count[kind]+1);assert.equal(t.at(-1),end[kind]);assert(t.every((x,j)=>!j||x>t[j-1]));
 for(let i=0;i<count[kind];i++){
  const f=D.frame(id,kind,t[i]);
  assert.equal(f.cell,i);assert.equal(f.cols,count[kind]);assert(f.redraw);
  assert.equal(D.frame(id,kind,t[i+1]-.0001).cell,i);
  assert.deepEqual(R.registration(f.src,i),[1,0,0]);
  assert(fs.existsSync(path.join(__dirname,f.src.split('?')[0])));
 }
 assert.equal(D.frame(id,kind,t.at(-1)),null);
 const release=kind==='basic'?.3:kind==='skill'?({captain:.44,swordsman:.44,witchdoctor:.44,bard:.44,alchemist:.44,axeman:.46}[id]??.53):({captain:.60,alchemist:.60}[id]??.62);
 assert.ok(t.some(x=>Math.abs(x-release)<1e-7),id+' '+kind+' missing real release '+release);
 const f=D.frame(id,kind,release);
 if(kind==='basic')assert.equal(f.pose,'strike');
 if(kind==='basic'&&require('./projectile-manifest.js').heroes[id])assert(D.anchorAt(f.src,f.cell),id+' missing basic weapon point');
 candidates.push([id,kind,t]);
}
assert(candidates.length,'at least one complete sequence');
console.log('Registered new actions:',candidates.length);
if(process.env.BROWSER_TEST==='1')(async()=>{
 const {chromium}=require('playwright');
 const pack=process.env.CHROME_PACKAGE?require(process.env.CHROME_PACKAGE):null;
 const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME,args:pack?pack.args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.GAME_URL||'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
 await page.route(base+'**',async route=>{const r=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html'),f=path.join(__dirname,r);if(fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({path:f});return route.abort();});
 await page.goto(base+'index.html?balance=official&skillLab=1',{waitUntil:'domcontentloaded'});
 await page.locator('#live-preview-hero').waitFor();
 const runtime=await page.evaluate(async candidates=>{
  let k=0;const out=[];
  for(const [id,kind,t] of candidates){
   r=P.run(id);P.join(r,id);field(true);cancelAnimationFrame(tick);
   await Promise.all(warmParty([id]).map(img=>img.decode()));
   const u=b.units.find(x=>x.id===id&&x.ally),el=document.getElementById('u'+u.key),pic=el.querySelector('.actor > img');
   const frameCells=[];
   for(const dir of [1,-1]){
    for(let i=0;i<t.length-1;i++){
     acting.set(u.key,{type:kind,at:0,dir});
     frame(u,el,pic,t[i]+.0001);const layer=el.querySelector('.motion-frame');
     if(!(/\/redraw(?:-abc)?\//.test(layer.dataset.src))||Number(layer.dataset.cell)!==i||layer.dataset.bodyRig!=='1,0,0'||layer.dataset.facing!==String(dir))throw Error(id+'.'+kind+' '+i+' '+JSON.stringify({...layer.dataset}));
     if(layer.style.getPropertyValue('--atk-x')||layer.style.getPropertyValue('--atk-sx'))throw Error('body doubly transformed '+id);
     k++;
    }
   }
   acting.set(u.key,{type:kind,at:0,dir:1});frame(u,el,pic,t.at(-1)+.001);
   if(el.querySelector('.motion-frame').dataset.motion!=='idle')throw Error('failed actual idle '+id+' '+kind);
   out.push([id,kind]);
  }
  return {k,out};
 },candidates);
 assert.equal(runtime.out.length,candidates.length);assert.deepEqual(errors,[]);
 await page.goto(base+'redraw-motion-review.html',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(450);
 assert.equal(await page.locator('.card').count(),18);
 for(const kind of ['basic','skill','ult']){
  await page.locator('[data-kind='+kind+']').click();
  const n=candidates.filter(x=>x[1]===kind).length;
  assert.equal(await page.locator('#count').textContent(),n+'/18 角色已重绘');
 }
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);
 console.log('Live rendering in both facings:',runtime.k,'poses, true idle and review viewport validated.');
 await page.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
