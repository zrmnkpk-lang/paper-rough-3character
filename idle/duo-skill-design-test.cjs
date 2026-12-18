'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),D=require('./duo-skill-design-data.js');
const rel=file=>path.join(__dirname,file);
assert.equal(D.rows.length,8);assert.equal(new Set(D.rows.map(s=>s.key)).size,8);
assert.equal(D.applications['hunter.leader'].statusId,D.applications['warden.skill'].statusId);
assert.notEqual(D.applications['hunter.leader'].cue,D.applications['warden.skill'].cue);
const event={statusId:'haste',event:'statusApplied',outcome:'applied',recipient:'target'};
assert.equal(D.applied('hunter.leader',event).cue,'quick-string');
assert.equal(D.applied('warden.skill',event).cue,'shadow-haste');
for(const patch of [{outcome:'refresh'},{outcome:'blocked'},{event:'impact'},{recipient:null},{statusId:'stun'}]){
 assert.equal(D.applied('hunter.leader',{...event,...patch}),null);
}
assert.equal(D.applied('hunter.ult',event),null);
for(const row of D.rows)for(const a of row.art){
 assert.ok(D.assets[a],a);assert.equal(fs.readFileSync(rel(D.file(a))).subarray(8,12).toString(),'WEBP');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  for(const width of [1440,390,320]){
   const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    window.paint=[];
    const f=CanvasRenderingContext2D.prototype.drawImage,c=CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.drawImage=function(img,...rest){
     const a=this.getTransform();
     window.paint.push({src:img.src,xy:[a.e,a.f]});return f.call(this,img,...rest)
    };
   });
   await p.goto(process.env.DUO_URL||pathToFileURL(rel('duo-skill-design.html')).href);
   await p.waitForLoadState('load');
   assert.equal(await p.locator('#tabs button').count(),8);
   for(const row of D.rows){
    await p.locator('#tabs [data-key="'+row.key+'"]').click();
    assert.equal(await p.locator('#name').innerText(),row.title);
    assert.equal(await p.locator('#assets article').count(),row.art.length);
    assert.equal(await p.locator('#phases button').count(),row.phases.length);
    assert.match(await p.locator('#return-skill').getAttribute('href'),new RegExp('skill\\.'+row.slot+'\\.overview'));
   }
   await p.locator('[data-key="hunter.ult"]').click();
   await p.locator('#assets img').evaluateAll(a=>Promise.all(a.map(i=>i.decode())));
   async function draw(time){
    return p.locator('#time').evaluate((el,t)=>{window.paint=[];el.value=t;el.dispatchEvent(new Event('input'));return window.paint},time);
   }
   for(const [skill,time,asset,targets] of [['hunter.leader',.22,'quick-string',4],['warden.skill',.72,'shadow-haste',1]]){
    await p.locator('[data-key="'+skill+'"]').click();
    await p.locator('#assets img').evaluateAll(a=>Promise.all(a.map(i=>i.decode())));
    assert.match(await p.locator('#application-sheet').innerText(),/BODY_CENTER/);
    assert.ok(await p.locator('#application-outcome').isVisible());
    const drawAsset=(frame,name)=>frame.filter(x=>x.src.endsWith('/'+name+'.webp'));
    const fresh=await draw(time);
    assert.equal(drawAsset(fresh,asset).length,targets);
    assert.equal(drawAsset(fresh,'haste').length,targets);
    await p.locator('#application-outcome').selectOption('blocked');
    const blocked=await draw(time);
    assert.equal(drawAsset(blocked,asset).length,0);
    assert.equal(drawAsset(blocked,'haste').length,0);
    await p.locator('#application-outcome').selectOption('refresh');
    const refresh=await draw(time);
    assert.equal(drawAsset(refresh,asset).length,0);
    assert.equal(drawAsset(refresh,'haste').length,targets);
   }
   await p.locator('[data-key="hunter.ult"]').click();
   let frame=await draw(1.14);
   let arrows=frame.filter(i=>i.src.endsWith('/rain-arrow.webp'));
   assert.equal(arrows.length,8);assert.equal(new Set(arrows.map(a=>a.xy.join(','))).size,8);
   await p.locator('[data-key="warden.ult"]').click();
   await p.locator('#assets img').evaluateAll(a=>Promise.all(a.map(i=>i.decode())));
   frame=await draw(1.89);
   assert.ok(frame.some(i=>i.src.endsWith('/execution-slash.webp')));
   await p.locator('#outcome').uncheck();
   frame=await draw(1.89);
   assert.ok(!frame.some(i=>i.src.endsWith('/execution-slash.webp')));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);
   await p.goto(pathToFileURL(rel('character-art.html')).href+'?character=hero%3Ahunter');
   assert.equal(await p.locator('a[href^="duo-skill-design.html"]').count(),4);
   await p.close();
  }
  console.log('Eight skills, assets, eight distinct arrow trajectories, actual kill branch and responsive board verified.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
