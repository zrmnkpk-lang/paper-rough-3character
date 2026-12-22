'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),{readFile}=require('node:fs/promises'),path=require('node:path');
const Balance=require('./balance-core.js'),Paper=require('./engine.js'),{chromium}=require('playwright');
const official=Balance.baseline(Paper);
assert.equal(Object.keys(official.hero).length,18);
assert.equal(Object.keys(official.enemy).length,51);
assert.ok(Object.values(official.enemy).some(x=>!Number.isInteger(x.hp)&&!Number.isInteger(x.power)));
for(const [group,rows] of Object.entries(official))
 for(const [id,patch] of Object.entries(rows))assert.deepEqual(Balance.normalize(Paper,{[group]:{[id]:patch}}),{hero:{},enemy:{}});
for(const patch of [{hp:0},{hp:NaN},{hp:'10'},{hp:100001},{power:Infinity},{reach:10.01},{delay:.01},{delay:1.23456},{tier:'boss'}])
 assert.throws(()=>Balance.normalize(Paper,{enemy:{hound:patch}}));
assert.throws(()=>Balance.normalize(Paper,JSON.parse('{"hero":{"__proto__":{"hp":1}}}')));
assert.equal({}.hp,undefined);

const media={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 const target=path.resolve(__dirname,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!target.startsWith(__dirname+path.sep)){res.writeHead(403).end();return}
 try{const data=await readFile(target);res.writeHead(200,{'Content-Type':media[path.extname(target)]||'application/octet-stream'}).end(data)}
 catch{res.writeHead(404).end()}
});

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const home='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const issues=[];page.on('pageerror',e=>issues.push(e.message));
   await page.goto(home);
   assert.equal(await page.locator('.balance-trial-banner').count(),0);
   const saved=await page.evaluate(()=>{
    const run=P.run('ember');P.join(run,'ember');run.stage=3;run.phase='deploy';
    localStorage.setItem(key,JSON.stringify(run));sessionStorage.setItem(stageKey,'tavern');
    const hero={ember:{hp:401,power:52,reach:4.5,delay:1.5}},enemy={};
    for(const name in P.enemies.cards)enemy[name]={hp:350,power:22.625,reach:1.4,delay:.95};
    PaperBalance.writeDraft(P,{hero,enemy});
    const before=localStorage.getItem(PaperBalance.key);
    try{PaperBalance.writeDraft(P,{hero:{ember:{hp:0}},enemy:{}});}catch{}
    if(before!==localStorage.getItem(PaperBalance.key))throw Error('Invalid save overwrote the valid draft');
    return {run:localStorage.getItem(key),offer:localStorage.getItem(drawKey),squad:localStorage.getItem(squadKey),stage:sessionStorage.getItem(stageKey)};
   });
   await page.goto(home+'?v=cache');
   assert.equal(await page.locator('.balance-trial-banner').count(),0,'prior drafts never auto-opt-in');
   assert.equal(await page.evaluate(()=>PaperBalance.inspectAutoApply()),null);
   await page.goto(home+'?balance=draft');
   await page.locator('.balance-trial-banner').getByText('草稿试玩 · 52 位已调整').waitFor();
   assert.equal(await page.locator('.book-cover').count(),1,'separate fresh trial');
   assert.equal(await page.getByRole('link',{name:'进入正式版'}).getAttribute('href'),'./?balance=official');
   const outcome=await page.evaluate(()=>{
    r=P.run('ember');P.join(r,'ember');r.stage=9;r.phase='deploy';save();setBookStage('prologue');
    field(false);
    const [ally,enemy]=b.units;
    return {ally:[ally.max,ally.hp,ally.power,ally.reach,ally.delay],enemy:[enemy.max,enemy.power,enemy.reach,enemy.delay],
     run:localStorage.getItem(key),offer:localStorage.getItem(drawKey),squad:localStorage.getItem(squadKey),stage:sessionStorage.getItem(stageKey),
     display:info('ember'),ordinaryPoolCount:P.enemies.pools[0].weak[0].length};
   });
   assert.deepEqual(outcome.ally,[401,401,52,4.5,1.5*1.3]);
   assert.deepEqual(outcome.enemy,[350*1.117,22.625*1.117,1.4,.95*1.3]);
   assert.match(outcome.display,/生命 401 · 攻击 52 · 射程 4.5 · 间隔 1.95 秒/);
   assert.equal(outcome.ordinaryPoolCount,4);
   for(const k of ['run','offer','squad','stage'])assert.equal(outcome[k],saved[k]);
   await page.getByRole('link',{name:'进入正式版'}).click();
   assert.equal(await page.locator('.balance-trial-banner').count(),0);
   await page.getByRole('button',{name:'继续游戏'}).click();
   assert.deepEqual(await page.evaluate(()=>[r.stage,r.party[0].hp,P.heroes.ember.hp,P.enemies.cards.hound.hp]),
    [3,official.hero.ember.hp,official.hero.ember.hp,official.enemy.hound.hp]);
   await page.evaluate(()=>localStorage.setItem(PaperBalance.key,'{"hero":{"ember":{"hp":"700"}}}'));
   await page.goto(home+'?balance=draft');
   await page.locator('.balance-trial-banner').getByText('草稿无效 · 使用正式数值').waitFor();
   assert.equal(await page.evaluate(()=>P.heroes.ember.hp),official.hero.ember.hp);
   await page.goto(home+'?balance=official');
   assert.equal(await page.evaluate(()=>{
    PaperBalance.writeDraft(P,{hero:{ember:{hp:411}}});PaperBalance.setAutoApply(true);
    return P.heroes.ember.hp;
   }),official.hero.ember.hp,'saving does not change an already-open game');
   await page.goto(home+'?v=cache');
   await page.locator('.balance-trial-banner').getByText('已自动应用草稿 · 1 位已调整').waitFor();
   await page.evaluate(()=>{r=P.run('ember');P.join(r,'ember');r.stage=3;r.phase='deploy';save()});
   await page.reload();
   await page.getByRole('button',{name:'继续游戏'}).click();
   assert.deepEqual(await page.evaluate(()=>[r.stage,r.party[0].hp,P.heroes.ember.hp,localStorage.getItem(key)]),[3,411,411,saved.run]);
   await page.goto(home+'?balance=official');
   await page.getByRole('button',{name:'继续游戏'}).click();
   assert.deepEqual(await page.evaluate(()=>[r.stage,r.party[0].hp,P.heroes.ember.hp]),[3,official.hero.ember.hp,official.hero.ember.hp]);
   await page.evaluate(()=>PaperBalance.writeDraft(P,{hero:{ember:{hp:412}}}));
   await page.goto(home);
   assert.deepEqual(await page.evaluate(()=>[r,P.heroes.ember.hp,localStorage.getItem(key)]),[null,412,saved.run],'new effective stats start clean variant');
   await page.goto(home+'?balance=official');
   await page.evaluate(()=>{PaperBalance.clearDraft();PaperBalance.setAutoApply(true)});
   await page.goto(home);
   assert.equal(await page.locator('.balance-trial-banner').count(),0,'empty draft never changes story route');
   await page.evaluate(()=>{PaperBalance.writeDraft(P,{hero:{ember:{hp:499}}});PaperBalance.setAutoApply(false)});
   await page.reload();
   assert.equal(await page.locator('.balance-trial-banner').count(),0);
   assert.equal(await page.evaluate(()=>PaperBalance.inspectAutoApply()),false);
   assert.deepEqual(issues,[]);
   await page.close();
   console.log(width,'formal save untouched; manual and auto variants, persistence, next-open only and enemy scaling verified');
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
