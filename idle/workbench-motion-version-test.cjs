'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const D=require('./duo-motion'),ids=['axeman','gunslinger','druid','nightwatch','blossom','bard','tinkerer'],kinds=['basic','skill','ult'],version=id=>['bard','tinkerer'].includes(id)?'abc20261229b':'abc20261229',needsUpdate=(id,k)=>['axeman','gunslinger','bard','tinkerer'].includes(id)||k!=='basic',previous=process.env.PREVIOUS_ART||__dirname;
const oldURLs=ids.flatMap(id=>kinds.filter(k=>needsUpdate(id,k)).flatMap(k=>['assets/heroes/redraw-abc/'+id+'-'+k+'.webp?v=abc1','assets/keys/'+id+'-'+k+'.webp']));
const newURLs=ids.flatMap(id=>kinds.filter(k=>needsUpdate(id,k)).flatMap(k=>[D.frame(id,k,0).src,'assets/keys/'+id+'-'+k+'.webp?v='+version(id)]));
assert(newURLs.every(u=>u.endsWith('?v='+version(u.match(/\/([^/]+)-(?:basic|skill|ult)\.webp/)[1]))));
// The earlier author-approved basic poses and previous 3-hero refresh remain intact.
for(const id of ['druid','nightwatch','blossom'])assert(D.frame(id,'basic',0).src.endsWith('?v=abc1'));
for(const id of ['frostmage','hunter','warden'])for(const k of kinds)assert(D.frame(id,k,0).src.endsWith('?v=abc20261228'));
const hits=new Set();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=decodeURIComponent(u.pathname).replace(/^\//,'');hits.add(p+u.search);
 if(p==='warm.html'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return res.end(oldURLs.map(u=>'<img src="'+u+'">').join('')+'<script src="duo-motion.js?v=abc20261228"></script>')}
 const useOld=oldURLs.includes(p+u.search)||p+u.search==='duo-motion.js?v=abc20261228';
 const f=path.join(useOld?previous:__dirname,p);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':p.endsWith('.html')?'no-cache':'public,max-age=86400'});fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/',pack=process.env.CHROME_PACKAGE?require(process.env.CHROME_PACKAGE):null;
 try{for(const warm of (process.env.TEST_MODE==='clean'?[false]:process.env.TEST_MODE==='returning'?[true]:[true,false])){
 const b=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME,args:pack?pack.args:['--no-sandbox']});
 try{
  const ctx=await b.newContext({viewport:{width:warm?1440:390,height:warm?900:844}}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  if(warm){await p.goto(base+'warm.html',{waitUntil:'load'});assert(oldURLs.every(u=>hits.has(u)));}
  hits.clear();
  for(const k of kinds){
   for(const id of ids.filter(id=>needsUpdate(id,k))){
    await p.goto(base+'workbench.html#keypose?hero='+id+'&kind='+k,{waitUntil:'domcontentloaded'});
    const f=p.frameLocator('#board-frame');
    await f.locator('.card').first().waitFor();
    assert.equal(await f.locator('.card').count(),1);
    assert.match(await f.locator('header').first().textContent(),/动作版本 b79b93d/);
    await f.locator('.pose:nth-child(3) canvas').evaluate(c=>new Promise((resolve,reject)=>{let n=0;const check=()=>{const d=c.getContext('2d').getImageData(0,0,640,320).data;let count=0;for(let i=3;i<d.length;i+=4)if(d[i]>100)count++;if(count>3500)resolve();else if(++n>60)reject(Error('blank pose'));else setTimeout(check,50)};check()}));
    assert.equal(await f.locator('.note a').first().getAttribute('href'),'assets/keys/'+id+'-'+k+'.webp?v='+version(id));
   }
   await p.goto(base+'workbench.html#motion-hero',{waitUntil:'domcontentloaded'});const f=p.frameLocator('#board-frame');await f.locator('.card').first().waitFor();await f.locator('[data-kind='+k+']').click();assert.match(await f.locator('header').first().textContent(),/动作版本 b79b93d/);
   for(const id of ids.filter(id=>needsUpdate(id,k))){const card=f.locator('[data-id='+id+']');await card.scrollIntoViewIfNeeded();assert.match(await card.locator('.twins').textContent(),/历史旧版.*当前实装/);
    const source=D.frame(id,k,0).src;
    // Scrub to a real action frame instead of racing the intersection observer
    // and playback clock on small viewports.
    await f.locator('#scrub').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},({basic:300,skill:530,ult:620}[k]));
    for(let n=0;n<50&&!hits.has(source);n++)await p.waitForTimeout(100);
    assert(hits.has(source),'missing '+source);
    await card.locator('canvas').nth(1).evaluate(c=>new Promise((resolve,reject)=>{let n=0;const check=()=>{const d=c.getContext('2d').getImageData(0,0,640,320).data;let count=0;for(let i=3;i<d.length;i+=4)if(d[i]>100)count++;if(count>3500)resolve();else if(++n>60)reject(Error('blank runtime pose'));else setTimeout(check,50)};check()}));
    if(id==='gunslinger'&&k==='basic'){
     await f.locator('#flip').click();assert.equal(await f.locator('#flip').getAttribute('aria-pressed'),'true');
     await f.locator('#speed').click();assert.equal(await f.locator('#speed').getAttribute('aria-pressed'),'true');
     await f.locator('#flip').click();await f.locator('#speed').click();
    }
   }
  }
  assert(newURLs.every(u=>hits.has(u)),'new atlas or keypose was not requested');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),warm?1440:390);assert.deepEqual(errors,[]);console.log(warm?'returning browser: all 36 versioned assets loaded':'clean mobile: all 36 versioned assets loaded');
 }finally{await b.close()}}}finally{srv.close()}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});
