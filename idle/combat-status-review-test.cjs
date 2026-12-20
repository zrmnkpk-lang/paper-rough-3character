'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),A=require('./combat-status-art.js');
const S=A.assets.filter(a=>a.status);assert.equal(S.length,14);assert.equal(A.assets.length,17);
assert.equal(new Set(S.map(a=>A.icon(a.id))).size,14);assert.equal(new Set(A.assets.map(a=>A.cue(a.id))).size,17);
assert.ok(A.assets.every(a=>a.ms>=250&&a.ms<=500));
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
try {
 const url=pathToFileURL(path.join(__dirname,'combat-status-review.html')).href;
 for(const width of [1440,390,320]){
  const p=await b.newPage({viewport:{width,height:960}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())});
  await p.goto(url);assert.equal(await p.locator('#icons [data-icon]').count(),16);
  assert.equal(await p.locator('#stage').isVisible(),false);
  assert.equal(await p.locator('#cue img').count(),0);
  await p.locator('#icons [data-icon=attack-slow]').click();
  assert.match(await p.locator('#large-icon').getAttribute('src'),/attack-slow\.svg$/);
  await p.locator('#large-icon').evaluate(e=>e.decode());
  assert.equal(await p.locator('#cue img').count(),0);
  await p.locator('#icons [data-icon=taunt]').click();
  assert.equal(await p.locator('#large-icon').getAttribute('alt'),'嘲讽状态图标');
  assert.equal(await p.locator('#cue img').count(),0);
  assert.equal(await p.locator('#replay').isVisible(),false);
  assert.equal(await p.locator('#cue-source').isVisible(),false);
  await p.locator('[data-mode=effect]').click();
  assert.equal(await p.locator('#icon-preview').isVisible(),false);
  assert.equal(await p.locator('#applications [data-effect]').count(),14);
  assert.equal(await p.locator('#gains [data-effect]').count(),3);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  if(width===1440||width===390)await p.screenshot({path:'/tmp/状态效果验收-'+width+'.png',fullPage:true});
  await p.locator('#freeze').check();
  for(const a of A.assets){
   await p.locator('button[data-effect="'+a.id+'"]').click();
   assert.equal(await p.locator('#preview-name').innerText(),a.label);
   assert.equal(await p.locator('#cue').getAttribute('data-anchor'),a.anchor);
   assert.equal(await p.locator('#cue').getAttribute('data-phase'),'poster');
   assert.equal(await p.locator('#cue .cue-bitmap, #cue-back .cue-bitmap').count(),2);
   await p.locator('#cue .cue-bitmap').evaluate(e=>e.decode());
   assert.equal(await p.locator('#stage .hud-icons').count(),0);
   assert.match(await p.locator('#cue-source').getAttribute('href'),new RegExp('/'+a.id+'\\.webp(?:\\?shape3)?$'));
   assert.equal(await p.locator('#icon-source').isVisible(),false);
  }
  await p.locator('#freeze').uncheck();
  await p.locator('#replay').click();assert.equal(await p.locator('#cue').getAttribute('data-phase'),'playing');
  await p.locator('#cue[data-phase=idle]').waitFor({state:'attached'});assert.equal(await p.locator('#cue').evaluate(e=>getComputedStyle(e).opacity),'0');
  await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#replay').click();assert.equal(await p.locator('#cue').evaluate(e=>getComputedStyle(e).animationName),'none');
  await p.locator('#contrast').check();assert.ok(await p.locator('#stage.light').count());
  await p.locator('[data-mode=icon]').click();
  assert.equal(await p.locator('#large-icon').getAttribute('alt'),'嘲讽状态图标');
  assert.equal(await p.locator('#cue img,#cue-back img').count(),0);
  await p.goto(url+'?effect=shield');
  assert.equal(await p.locator('#preview-name').innerText(),'护盾');
  assert.equal(await p.locator('#stage').isVisible(),true);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('16 icons and 17 cues: all assets, 3 viewport widths, one-shot completion, reduced motion and preview interactions pass.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
