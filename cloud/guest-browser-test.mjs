import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {guestAPI} from './guest-worker.mjs';
import {testDB} from './test-db.mjs';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist/cloud-public'),env={GUEST_DB:testDB()};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=http.createServer(async(req,res)=>{
 try{
  const origin='http://localhost:'+server.address().port,url=new URL(req.url,origin);
  if(url.pathname.startsWith('/api/')){
   const chunks=[];for await(const ch of req)chunks.push(ch);const body=Buffer.concat(chunks);
   const result=await guestAPI(new Request(url,{method:req.method,headers:req.headers,body:body.length?body:undefined}),env);
   result.headers.forEach((v,k)=>res.setHeader(k,v));res.writeHead(result.status);res.end(Buffer.from(await result.arrayBuffer()));return;
  }
  let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(dist+path.sep)&&file!==dist){res.writeHead(403).end();return}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)&&fs.existsSync(file+'.html'))file+='.html';
  if(!fs.existsSync(file)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(500).end(String(e))}
});
await new Promise(resolve=>server.listen(0,'localhost',resolve));
const base='http://localhost:'+server.address().port,browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/?balance=draft&skillLab=1');await page.waitForFunction(()=>typeof readCampaign==='function'&&!!PaperGuest.profile());
  const a=await page.evaluate(()=>({id:PaperGuest.profile(),preview:skillPreview,balanceMode,dev:document.querySelector('.skill-playback-bar')!==null,save:readCampaign()}));
  assert.equal(a.preview,null);assert.equal(a.balanceMode,false);assert.equal(a.dev,false);assert.equal(a.save,null);
  const stored=await page.evaluate(async()=>{r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=4;writeCampaign(r);return PaperGuest.flush()});assert(stored);
  // Same signed-in guest and one canonical cloud save on both locale entry points.
  await page.goto(base+'/en.html');await page.waitForFunction(()=>typeof readCampaign==='function');
  assert.deepEqual(await page.evaluate(()=>[PaperGuest.profile(),readCampaign().stage,key]),[a.id,4,'paper-dawn/party-v1']);
  await page.evaluate(()=>openSettings());
  assert.equal(await page.locator('.settings-resources').count(),0);
  await page.locator('[data-cmd=guest-account]').click();await page.locator('#guest-create').click();
  await page.waitForFunction(id=>typeof PaperGuest!=='undefined'&&typeof readCampaign==='function'&&PaperGuest.profile()!==id,a.id);
  const second=await page.evaluate(()=>({id:PaperGuest.profile(),save:readCampaign()}));assert.notEqual(second.id,a.id);assert.equal(second.save,null);
  await page.evaluate(()=>openSettings());await page.locator('[data-cmd=guest-account]').click();await page.locator('[data-profile-id="'+a.id+'"]').click();
  await page.waitForFunction(id=>typeof readCampaign==='function'&&PaperGuest.profile()===id,a.id);
  assert.equal(await page.evaluate(()=>readCampaign().stage),4);
  // A new browser identity cannot obtain the prior account by guessing its ID.
  const stranger=await browser.newContext({viewport:{width,height:844}}),other=await stranger.newPage();
  await other.goto(base+'/');await other.waitForFunction(()=>typeof readCampaign==='function');
  assert.notEqual(await other.evaluate(()=>PaperGuest.profile()),a.id);assert.equal(await other.evaluate(()=>readCampaign()),null);await stranger.close();
  if(width===1440){
   // Simulate a real interrupted network write and recover the journal after reload.
   await page.route('**/api/guest/save',route=>route.abort('internetdisconnected'));
   const offline=await page.evaluate(async()=>{r=readCampaign();r.stage=5;writeCampaign(r);return PaperGuest.flush()});
   assert.equal(offline,false);assert.equal(await page.locator('#guest-sync-warning').count(),1);
   await page.unroute('**/api/guest/save');page.on('dialog',d=>d.accept());
   await page.reload();await page.waitForFunction(()=>typeof readCampaign==='function');
   assert.equal(await page.evaluate(()=>readCampaign().stage),5);
   assert(await page.evaluate(()=>PaperGuest.flush()));
   // Two tabs cannot overwrite a newer cloud revision silently.
   const otherTab=await context.newPage();await otherTab.goto(base+'/en.html');await otherTab.waitForFunction(()=>typeof readCampaign==='function');
   assert(await otherTab.evaluate(async()=>{r=readCampaign();r.stage=6;writeCampaign(r);return PaperGuest.flush()}));
   assert.equal(await page.evaluate(async()=>{r=readCampaign();r.stage=7;writeCampaign(r);return PaperGuest.flush()}),false);
   assert.match(await page.locator('#guest-sync-warning').textContent(),/newer cloud save|另一页面/);
   await otherTab.reload();await otherTab.waitForFunction(()=>typeof readCampaign==='function');
   assert.equal(await otherTab.evaluate(()=>readCampaign().stage),6);await otherTab.close();
  }
  assert.equal((await context.request.get(base+'/workbench.html')).status(),404);
  assert.deepEqual(errors,[]);await context.close();
  console.log(width+'px: official profile, cross-language real save, creation/switching, fresh browser isolation, no dev UI.');
 }
 const local=await browser.newContext(),page=await local.newPage(),requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto(pathToFileURL(path.join(root,'idle/index.html')).href+'?balance=official');
 await page.waitForFunction(()=>typeof readCampaign==='function');
 assert.equal(await page.evaluate(()=>typeof PaperGuest),'undefined');
 await page.evaluate(()=>{r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=3;writeCampaign(r)});
 assert.equal(await page.evaluate(()=>readCampaign().stage),3);assert(!requests.some(u=>u.includes('/api/guest/')));
 console.log('Raw file:// HTML: no account, no cloud requests, ordinary dev save works.');
 await local.close();
}finally{await browser.close();server.close()}
