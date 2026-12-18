'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const key='paper-dawn/character-art-v1';
const server=http.createServer(async(req,res)=>{
 try{
  const file=new URL(req.url,'http://localhost').pathname.slice(1),ext=path.extname(file);
  assert.ok(/^[a-z0-9_./-]+$/i.test(file)&&!file.split('/').includes('..'));
  const body=await fs.readFile(path.join(__dirname,file));
  res.setHeader('Content-Type',{'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'}[ext]||'application/octet-stream');res.end(body);
 }catch{res.writeHead(404).end()}
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/character-art.html';
  for(const fallback of [false,true]){
   const ctx=await browser.newContext();
   if(fallback)await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
   const a=await ctx.newPage(),b=await ctx.newPage(),stale=await ctx.newPage();
   const go=(p,hero,slot)=>p.goto(url+'?character=hero:'+hero+'&asset=skill.'+slot+'.overview');
   const fill=(p,t)=>p.locator('#note-text').fill(t);
   const submit=p=>p.locator('#feedback-form > button').first().click();
   const read=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   const verify=(p,message)=>p.waitForFunction(src=>new RegExp(src).test(document.querySelector('#notice').textContent),message.source);
   await Promise.all([go(a,'ember','leader'),go(b,'paladin','main'),go(stale,'hunter','main')]);
   assert.equal(await a.evaluate(()=>!!navigator.locks),!fallback);
   await fill(a,'队长：增伤改为护盾');
   await fill(b,'普攻：延长前摇');
   if(fallback){await submit(a);await submit(b)}else await Promise.all([submit(a),submit(b)]);
   await verify(a,/批注已保存/);await verify(b,/批注已保存/);
   const ids=['hero:ember/skill.leader.overview','hero:paladin/skill.main.overview'];
   assert.deepEqual((await read(a)).feedback.map(o=>o.characterId+'/'+o.assetId).sort(),ids);
   await stale.locator('.record-tools summary').click();
   const download=stale.waitForEvent('download');await stale.locator('#export').click();
   const exported=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
   assert.deepEqual(exported.feedback.map(o=>o.characterId+'/'+o.assetId).sort(),ids);

   await Promise.all([go(a,'ember','leader'),go(b,'ember','leader')]);
   await b.locator('[data-note=edit]').click();await fill(b,'待处理草稿');
   await a.locator('[data-note=toggle]').click();await verify(a,/已更新批注/);await submit(b);
   await verify(b,/另一标签页.*未覆盖/);
   assert.equal(await b.locator('#note-text').inputValue(),'待处理草稿');
   assert.equal((await read(b)).feedback.find(o=>o.characterId==='hero:ember').status,'done');
   b.once('dialog',d=>d.accept());
   await b.locator('[data-note=delete]').click();await verify(b,/未覆盖/);
   assert.equal((await read(b)).feedback.length,2);
   await ctx.close();
  }
  console.log('Two tabs: independent notes merge, stale edit/delete is rejected with draft intact, including sequential no-Web-Locks fallback.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
