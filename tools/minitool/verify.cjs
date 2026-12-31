'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname,'../..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(),'traveler-test-'));
const desktop=process.argv.includes('--offline');
const zip = path.join(root,desktop?'release/traveler-offline.zip':'release/traveler-minitool.zip');
execFileSync(process.env.PYTHON || 'python',['-m','zipfile','-e',zip,folder]);
const url = pathToFileURL(path.join(folder,'index.html')).href;
const shot = async (page,name) => {
  if(process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
};
async function smoke(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true});
  page.setDefaultTimeout(9500);
  const errors = [];
  page.on('pageerror',e=>{console.error(e);errors.push(String(e));});
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  let disk=null, previous=null;
  await page.exposeFunction('readSave',()=>disk);
  await page.exposeFunction('writeSave',data=>{previous=disk;disk=data;});
  await page.addInitScript(offline => {
    let k=1; Math.random=()=>{k=k*16807%2147483647;return k/2147483647;};
    if(offline)return;
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:await window.readSave(),errMsg:'getStorage:ok'}),
      setStorage:async({data})=>{await window.writeSave(data);return {errMsg:'setStorage:ok'};},
      getWindowInfo:async()=>({windowWidth:innerWidth,windowHeight:innerHeight,
        safeArea:{top:22,bottom:innerHeight-20,left:innerWidth>innerHeight?32:0,right:innerWidth},menuButtons:{capsule:{bottom:57}}})
    }};
    for (const name of ['at','flatMap','findLastIndex']) delete Array.prototype[name];
    delete Object.hasOwn; delete Object.fromEntries; delete Element.prototype.replaceChildren;
    // Simulate these missing legacy APIs, not the entire Chrome 61 runtime.
    delete window.globalThis; delete String.prototype.replaceAll;
  },desktop);
  const cmd = name=> page.locator('[data-cmd="'+name+'"]').first().tap();
  const stage = ()=>desktop?page.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/party-v1'))):JSON.parse(JSON.parse(disk)['paper-dawn/party-v1']);
  try {
    await page.goto(url);
    await page.waitForSelector('.wax-seal-hit');
    console.log(width,'cover',await page.evaluate(()=>[Object.keys(Paper.heroes).length,Paper.stages.length,Object.keys(Paper.enemies.cards).length]));
    if(!desktop)assert.equal(await page.evaluate(()=>globalThis===window&&Object.keys(PaperMotionRegistrationData).length===18&&typeof String.prototype.replaceAll==='undefined'),true);
    if(!desktop)assert.ok(await page.evaluate(()=>{const b=document.querySelector('.book-cover').getBoundingClientRect();
      return Math.abs(b.top-57)<1 && travelerRect(document.querySelector('.book-cover')).width>travelerRect(document.querySelector('.book-cover')).height;}));
    const list=await page.evaluate(()=>[
      ...Object.values(Paper.enemies.cards).map(Paper.enemies.sprite),
      ...Paper.blessings.map(b=>'assets/'+b.icon+'.webp'),
      ...Paper.ids.flatMap(id=>[
        ...['idle','motion','duo-walk','duo-basic','portrait'].map(k=>'assets/heroes/'+id+'-'+k+'.webp'),
        ...['normal','ultimate'].map(k=>'assets/battle-portraits/'+id+'-'+k+'.webp'),
        ...['main','leader','skill','passive','ult'].map(k=>PaperRoleArt.url(id,k))
      ])
    ]);
    for(const file of list) assert.ok(file&&fs.existsSync(path.join(folder,file.split('?')[0])),String(file));
    if(!desktop&&width===390){
      const invalid=await page.evaluate(async()=>{
        const all=[...PaperDuo.ids.flatMap(id=>['walk','basic','skill','ult'].map(k=>PaperDuo.frame(id,k,0))),
          ...PaperEnemyMotion.ids.flatMap(id=>['basic','skill','ult'].map(k=>PaperEnemyMotion.frame(id,k,0)))];
        const rejected=[];
        for(const frame of all){
          if(!frame){rejected.push('missing frame');continue;}
          const image=new Image();image.src=frame.src;
          try{await image.decode();}catch(err){rejected.push(frame.src+': decode');continue;}
          if(!validHeroSheet(frame,image))rejected.push(frame.src+': '+image.naturalWidth+'x'+image.naturalHeight);
        }
        return rejected;
      });
      assert.deepEqual(invalid,[]);
      console.log('PASS • all hero and enemy current motion atlases accepted at packaged resolution');
    }
    await shot(page,'cover'+width);
    await page.locator('.wax-seal-hit').tap();
    await page.waitForTimeout(1120);await shot(page,'story'+width);
    await cmd('enter-tavern');
    await page.waitForSelector('.tavern-hero');
    const heroes=await page.locator('.tavern-hero').evaluateAll(els=>els.map(n=>n.dataset.hero));
    assert.equal(heroes.length,6);
    for(const id of heroes.slice(0,3)){await cmd('focus:'+id);await cmd('toggle-pick:'+id);}
    await cmd('focus:'+heroes[1]);await cmd('set-lead:'+heroes[1]);
    await page.waitForTimeout(380);
    await shot(page,'tavern'+width);
    await cmd('depart');
    await page.waitForSelector('.scene');
    await page.waitForTimeout(1550);
    assert.equal((await stage()).lead,heroes[1]);
    assert.equal(await page.locator('.cell').count(),32);
    console.log(width,'deployed',heroes.slice(0,3));
    await shot(page,'board'+width);
    await cmd('settings');await shot(page,'settings'+width);await cmd('close');
    const [leader,member]=(await stage()).party;
    await cmd('slot:'+leader.id);await cmd('field-hero:'+member.id);
    await cmd('slot:'+member.id);await cmd('cell:29');
    await page.waitForTimeout(200);
    assert.equal((await stage()).party[1].cell,29);
    await page.reload();await cmd('continue-game');
    await cmd('fight');await cmd('pause');await cmd('speed');await cmd('speed');await cmd('pause');
    await page.waitForTimeout(800);await shot(page,'battle'+width);
    await page.waitForSelector('[data-cmd="choose:0"]',{timeout:30000});
    await shot(page,'reward'+width);
    await cmd('report');await page.waitForSelector('dialog .report-table');await shot(page,'report'+width);await cmd('close');
    await cmd('choose:0');await page.waitForSelector('.scene');await page.waitForTimeout(300);
    if(!desktop)assert.ok(previous);
    assert.equal((await stage()).stage,1);assert.equal((await stage()).reports[0].result,'win');
    await page.reload();await cmd('continue-game');await page.waitForSelector('.scene');
    assert.equal(await page.evaluate(()=>r.stage),1);
    // Newly illustrated encounter in the exact built ZIP, with legacy APIs absent.
    await page.evaluate(()=>{
      r=P.startSquad('paladin',['paladin','ember','cleric']);
      Object.assign(r,{stage:2,wins:2,phase:'event',gold:40,activeEvent:{stage:2,id:'twilight_broker',type:'story',resolved:false,chosenOptionId:null,resultSummary:null,shopItems:[]}});
      render();
    });
    await page.waitForSelector('.event-diorama.has-bespoke:not(.is-folded)');
    assert.equal(await page.locator('.diorama-bubble h2').textContent(),'暮色典当客');
    const artwork=await page.evaluate(async()=>{
      const paths=[...document.querySelectorAll('.event-diorama img')].map(img=>img.src);
      paths.push(getComputedStyle(document.querySelector('.camp-book')).getPropertyValue('--event-background').match(/url\(["']?([^"')]+)["']?\)/)[1]);
      const result=[];
      for(const src of paths){const img=new Image();img.src=src;await img.decode();result.push([src,img.naturalWidth,img.naturalHeight]);}
      return result;
    });
    assert.equal(artwork.length,3);assert(artwork.every(([src,w,h])=>src.includes('twilight-broker-')&&w>0&&h>0));
    await page.waitForFunction(()=>[...document.querySelectorAll('.diorama-fold,.diorama-bubble')].every(el=>Number(getComputedStyle(el).opacity)>.99));
    assert.match(await page.locator('.camp-leaf').evaluate(el=>getComputedStyle(el).backgroundImage),/twilight-broker-spread/);
    await shot(page,'broker'+width);
    await cmd('event-option:purchase');await page.waitForSelector('.event-resolution');
    assert.equal((await stage()).gold,0);assert.equal((await stage()).pendingRewards[0].rarity,'uncommon');
    await page.reload();await cmd('continue-game');await page.waitForSelector('.event-resolution');
    assert.equal((await stage()).gold,0);assert.equal((await stage()).goldStats.spent,40);
    await cmd('event-continue');await page.waitForSelector('.economy-reward-progress');
    await cmd('choose:0');await page.waitForSelector('.scene');assert.equal((await stage()).stage,3);
    console.log(width,'PASS • Twilight Broker artwork, translated labels, purchase, reload and uncommon reward');
    // Real economy UI and save round-trip on both package targets.
    await page.evaluate(()=>{
      r=P.startSquad('cleric',['cleric','paladin','ember']);
      Object.assign(r,{stage:2,wins:2,phase:'event',gold:500,activeEvent:{stage:2,id:'boulder_trap',type:'story',resolved:false,chosenOptionId:null,resultSummary:null,shopItems:[]}});
      render();
    });
    await page.waitForSelector('.event-story-panel');await cmd('event-option:endure');await cmd('event-continue');
    await page.waitForSelector('.economy-reward-progress');await cmd('choose:0');await cmd('choose:0');await page.waitForSelector('.scene');
    assert.equal(await page.evaluate(()=>r.modifiers[0].remainingBattles),2);
    await page.evaluate(()=>{Object.assign(r,{stage:14,wins:14,phase:'event',activeEvent:null,gold:500});render();});
    await page.waitForSelector('.event-shop-panel');assert.equal(await page.locator('.shop-item').count(),7);
    const goldBefore=await page.evaluate(()=>r.gold);
    await page.locator('.shop-item:not([disabled])').first().tap();
    if(await page.locator('.resource-confirm').isVisible())await page.locator('.resource-confirm').tap();
    assert(await page.evaluate(()=>r.gold)<goldBefore);
    assert.equal(await page.locator('.shop-stamp').count(),1);
    if(!desktop){
      // Exercise both real settings controls in the same ZIP, then reopen
      // against the exact serialized platform-storage snapshot.
      const snapshot=await page.evaluate(()=>({stage:r.stage,gold:r.gold,relics:r.relics,
        shelf:r.activeEvent.shopItems.map(item=>({id:item.id,sold:!!item.sold}))}));
      assert(snapshot.relics.length>0);
      await cmd('settings');
      await cmd('set-lang:en');await cmd('ult-glass:off');await cmd('close');
      const deadline=Date.now()+5000;
      while(Date.now()<deadline){
        const saved=JSON.parse(disk||'{}');
        const run=JSON.parse(saved['paper-dawn/party-v1']||'null');
        if(saved['paper-dawn/language']==='en'&&saved['paper-dawn/ult-stage-glass']==='off'&&
          run?.stage===snapshot.stage&&run.gold===snapshot.gold&&
          run.activeEvent?.shopItems?.filter(item=>item.sold).length===1)break;
        await page.waitForTimeout(50);
      }
      assert.equal(JSON.parse(disk)['paper-dawn/language'],'en');
      assert.equal(JSON.parse(disk)['paper-dawn/ult-stage-glass'],'off');
      await page.reload();await page.waitForSelector('.book-cover');
      assert.equal(await page.evaluate(()=>window.travelerSaveNote),undefined);
      assert.equal(await page.evaluate(()=>PaperI18n.lang()),'en');
      await cmd('continue-game');await page.waitForSelector('.event-shop-panel');
      assert.deepEqual(await page.evaluate(()=>({stage:r.stage,gold:r.gold,relics:r.relics,
        shelf:r.activeEvent.shopItems.map(item=>({id:item.id,sold:!!item.sold}))})),snapshot);
      assert.equal(await page.locator('.shop-stamp').count(),1);
      await cmd('settings');
      assert.equal(await page.locator('[data-cmd="ult-glass:off"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('[data-cmd="set-lang:en"]').getAttribute('aria-pressed'),'true');
      await cmd('set-lang:zh');await cmd('ult-glass:on');await cmd('close');
      console.log(width,'PASS • language, glass setting, page, gold, relic and sold shelf survive reopen');
    }
    await cmd('shop-leave');await page.waitForSelector('.scene');
    // Test late recruitment and a full hand separately from the normal opening.
    await page.evaluate(()=>{
      r=P.startSquad('cleric',['cleric','paladin','ember']);
      Object.assign(r,{stage:10,wins:10,phase:'recruit',offer:['captain','hunter','druid']});
      P.join(r,'captain');
      Object.assign(r,{stage:28,wins:28,phase:'recruit',offer:['gunslinger','stormcaller','druid']});
      render();
    });
    const candidate=page.locator('.camp-candidate').nth(1);
    await page.waitForSelector('.camp-candidate[data-arrival="complete"]');
    await shot(page,'camp'+width);await candidate.tap();await page.waitForSelector('.scene');
    assert.equal(await page.locator('.slot').count(),5);
    await shot(page,'five'+width);
    if(!desktop){
      await page.setViewportSize({width:height,height:width});await page.waitForTimeout(350);
      assert.equal(await page.evaluate(()=>r.party.length),5);
      const src=page.locator('.roster .slot').first(),dst=page.locator('.cell.ally:not(.here)').last();
      const center=async locator=>{const b=await locator.boundingBox();return [b.x+b.width/2,b.y+b.height/2];};
      const [x,y]=await center(src),[u,v]=await center(dst);
      const client=await page.context().newCDPSession(page);
      const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
      await touch('touchStart',x,y);await touch('touchMove',(x+u)/2,(y+v)/2);
      await touch('touchMove',u,v);await touch('touchEnd');
      assert.equal(await page.evaluate(()=>r.party[0].cell),Number(await dst.getAttribute('data-cell')));
    }
    assert.deepEqual(errors,[]);
    console.log(width,'PASS • first win, report, reward, reload and stage 2');
  } catch(err){
    console.error(width,errors,await page.evaluate(()=>document.body.innerText.slice(0,240)));
    await shot(page,'failure'+width);throw err;
  } finally {await page.close();}
}
async function failureModes(browser) {
  const noJS = await browser.newPage({javaScriptEnabled:false});
  await noJS.goto(url);assert.ok(await noJS.locator('#opening h1').isVisible());await noJS.close();
  const page=await browser.newPage();
  await page.route('**/game.js',route=>route.abort());
  await page.goto(url);await page.waitForSelector('#opening button',{timeout:10000});
  await page.unroute('**/game.js');await page.locator('#opening button').click();
  await page.waitForSelector('.book-cover');assert.ok(await page.evaluate(()=>!!window.travelerSaveNote));
  await page.addInitScript(()=>{
    window.writes=0;
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:'{broken'}), setStorage:async()=>{window.writes++;}
    }};
  });
  await page.reload();await page.waitForSelector('.book-cover');
  assert.equal(await page.evaluate(()=>window.writes),0);
  assert.match(await page.evaluate(()=>window.travelerSaveNote),/保护/);
  await page.close();
  const inner=await browser.newPage();
  await inner.addInitScript(()=>{
    window.writes=0;
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify({
        'paper-dawn/language':'en','paper-dawn/ult-stage-glass':'off',
        'paper-dawn/party-v1':'{broken'
      }),errMsg:'getStorage:ok'}),setStorage:async()=>{window.writes++;}
    }};
  });
  await inner.goto(url);await inner.waitForSelector('.book-cover');
  assert.match(await inner.evaluate(()=>window.travelerSaveNote),/保护/);
  assert.equal(await inner.evaluate(()=>window.writes),0);
  await inner.close();
  console.log('PASS • static startup, script retry, no bridge, corrupt outer and inner save protection');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
  console.log('Chromium',browser.version());
  try {
    const results=await Promise.allSettled(desktop?[smoke(browser,844,390)]:
      [failureModes(browser),smoke(browser,390,844),smoke(browser,844,390),smoke(browser,667,375)]);
    for (const result of results) if(result.status==='rejected'){console.error(result.reason);process.exitCode=1;}
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;})
  .finally(()=>fs.rmSync(folder,{recursive:true,force:true,maxRetries:3}));
