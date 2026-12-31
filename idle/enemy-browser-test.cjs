'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=f=>new URL(f,process.env.ENEMY_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const viewport of [{width:1400,height:1000},{width:390,height:844}]){
   const pg=await browser.newPage({viewport});
   const errors=[];pg.on('pageerror',e=>errors.push(String(e)));pg.on('requestfailed',r=>errors.push(r.url()));
   await pg.goto(url('workbench.html#enemies'));
   const gallery=await (await pg.locator('#board-frame').elementHandle()).contentFrame();
   await gallery.locator('.card').first().waitFor();
   assert.equal(await gallery.locator('.card').count(),53);
   assert.equal(await gallery.locator('.enemy-standard > div').count(),2);
   for(const [id,text] of [['root-pikeman','26.67%'],['briarling','25%'],['wood-oracle','106.67%']]){
    assert.ok((await gallery.locator('.card[data-id="'+id+'"]').innerText()).includes(text));
   }
   assert.match(await gallery.locator('.enemy-rule').innerText(),/不露正常人脸.*更灰的纸边/);
   assert.equal(await gallery.locator('#enemy-paper-cut').count(),1);
   assert.match(await gallery.locator('.figure img').first().evaluate(i=>getComputedStyle(i).filter),/#enemy-paper-cut/);
   assert.equal(await gallery.locator('.figure img').first().evaluate(i=>getComputedStyle(i).objectFit),'scale-down');
   await gallery.evaluate(async()=>Promise.all([...document.querySelectorAll('.card img')].map(i=>{i.loading='eager';return i.decode()})));
   assert.ok(await gallery.evaluate(()=>[...document.querySelectorAll('.card img')].every(i=>i.naturalWidth>150&&i.naturalHeight>150&&Math.max(i.naturalWidth,i.naturalHeight)>=380)));
   assert.ok(await gallery.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await gallery.locator('#tier').selectOption('boss');
   assert.deepEqual(await gallery.locator('.card h3').allTextContents(),['城门卫队长','沼泽女巫','猎魔刺客','暮月主教','辉日摄政王']);
   const demon=gallery.locator('.card[data-id=demon-assassin]');
   assert.match(await demon.innerText(),/击弱[\s\S]+禁默[\s\S]+封喉/);
   assert.deepEqual(await demon.locator('dd').allTextContents(),['1,575','70','1.2']);
   const witch=gallery.locator('.card[data-id=swamp-witch]');
   assert.match(await witch.innerText(),/变形术[\s\S]+剧毒之触[\s\S]+魔药/);
   assert.deepEqual(await witch.locator('dd').allTextContents(),['1,680','84','3.5']);
   const captain=gallery.locator('.card[data-id=bastion]');
   assert.match(await captain.innerText(),/援护[\s\S]+盾击[\s\S]+甲盾冲击/);
   assert.deepEqual(await captain.locator('dd').allTextContents(),['2,100','70','1.24']);
   await gallery.locator('#stage').selectOption('20');
   assert.deepEqual(await captain.locator('dd').allTextContents(),['2,100','70','1.24']);
   await gallery.locator('#stage').selectOption('1');
   await gallery.locator('#tier').selectOption('weak');
   await gallery.locator('#chapter').selectOption('0');
   assert.equal(await gallery.locator('.card[data-id="knight"]').count(),0);
   await gallery.locator('#chapter').selectOption('1');
   assert.equal(await gallery.locator('.card[data-id="knight"]').count(),1);
   await gallery.locator('#chapter').selectOption('2');
   await gallery.locator('#range').selectOption('far');
   await gallery.locator('#tier').selectOption('strong');
   assert.equal(await gallery.locator('.card').count(),4);
   const hp=await gallery.locator('.card dd').first().innerText();
   await gallery.locator('#stage').selectOption('20');
   assert.notEqual(await gallery.locator('.card dd').first().innerText(),hp);
   assert.match(await gallery.locator('#rule').innerText(),/\+23%.*100%/);
   if(process.env.ENEMY_SHOTS)await pg.screenshot({path:path.join(process.env.ENEMY_SHOTS,'gallery-'+viewport.width+'.png')});
   await pg.goto(url('index.html'));
   await pg.evaluate(()=>{
    r=Paper.run('paladin');r.enemySeed=443;r.bossChoices[0]='ch1-boss-1';for(let i=0;i<3;i++)Paper.join(r,i?r.offer[0]:r.lead,()=>0);
    r.stage=59;r.wins=59;render();
   });
   for(const [stage,name] of [[19,'城门卫队长'],[39,'暮月主教'],[59,'辉日摄政王']]){
    await pg.evaluate(stage=>{r.stage=stage;r.wins=stage;render()},stage);
    assert.equal(await pg.locator('.unit.foe.giant img').getAttribute('alt'),name);
   }
   assert.match(await pg.locator('.scene header small').innerText(),/第 20 \/ 20/);
   assert.equal(await pg.locator('.unit.foe').count(),3);
   assert.equal(await pg.locator('.unit.foe.giant img').getAttribute('alt'),'辉日摄政王');
   assert.equal(await pg.locator('#enemy-paper-cut').count(),1);
   assert.ok(await pg.locator('.unit.foe .actor img').evaluateAll(imgs=>imgs.every(i=>getComputedStyle(i).filter.includes('#enemy-paper-cut'))));
   assert.ok(await pg.locator('.unit.friend .actor img').evaluateAll(imgs=>imgs.every(i=>!getComputedStyle(i).filter.includes('#enemy-paper-cut'))));
   const positions=await pg.locator('.unit.foe').evaluateAll(e=>e.map(x=>x.dataset.hero));
   await pg.locator('[data-cmd=fight]').click();
   assert.deepEqual(await pg.locator('.unit.foe').evaluateAll(e=>e.map(x=>x.dataset.hero)),positions);
   await pg.evaluate(()=>b.units.filter(x=>!x.ally).forEach(x=>x.hp=0));
   await pg.locator('.finale').waitFor({timeout:8500});
   assert.equal(await pg.locator('.picks').count(),0);
   assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem('paper-dawn/party-v1')).reports.at(-1).stage),59);
   assert.deepEqual(errors,[]);
   console.log(viewport.width,'everyone decoded, gallery filters and scale, final Boss preserves preview and ends with no reward');
   await pg.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
