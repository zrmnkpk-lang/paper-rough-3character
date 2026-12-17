'use strict';
// CHROME=/path/to/chromium node idle/projectile-material-test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const file=path.join(__dirname,u.pathname==='/'?'index.html':u.pathname);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
 fs.createReadStream(file).pipe(res)
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/fire-storybook.webp*',r=>r.fulfill({status:404,body:''}));
  const site='http://127.0.0.1:'+server.address().port+'/';
  await p.goto(site);
  await p.evaluate(()=>{
   r=P.run('ember');
   r.party=[{id:'ember',skills:[0,0,0],cell:29,hp:500}];r.phase='deploy';
   field(true);cancelAnimationFrame(tick);
   const board=document.querySelector('.board'),tag=PaperProjectiles.heroes.ember;
   const shot=PaperNormalShot.shoot(board,[20,60],()=>[64,60],tag,0,.24);
   window.materialShot=shot;
  });
  const projectile=p.locator('.authored-shot');
  await p.waitForFunction(()=>document.querySelector('.authored-shot')?.dataset.material==='fallback');
  assert.match(await projectile.locator('img').getAttribute('src'),/\/projectiles\/fire\.svg\?/);
  const q=await projectile.evaluate(el=>{
   const img=el.querySelector('img'),w=img.offsetWidth;
   return {x:parseFloat(el.style.left),y:parseFloat(el.style.top),duration:materialShot.a.effect.getTiming().duration,
    drawnPivot:parseFloat(getComputedStyle(img).transformOrigin)/parseFloat(getComputedStyle(img).width),
    correctPivot:PaperProjectiles.types.fire.fallbackAnchorX,w};
  });
  assert.equal(q.x,20);assert.equal(q.y,60);assert.equal(q.duration,240);assert.ok(q.w>0);
  assert.ok(Math.abs(q.drawnPivot-q.correctPivot)<.001,JSON.stringify(q));
  await p.goto(site+'character-art.html?character=hero:ember&asset=projectile.basic');
  const thumbnail=p.locator('[data-asset="projectile.basic"] img');
  await thumbnail.scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>Boolean(document.querySelector('[data-asset="projectile.basic"] img')?.src.includes('fire.svg')));
  assert.match(await thumbnail.getAttribute('src'),/\/projectiles\/fire\.svg\?/);
  assert.deepEqual(errors,[]);
  console.log('Missing WebP: legacy image appears in battle and art archive; the pivot, launch coordinates and flight time are unchanged.');
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser?.close();server.close()}
});
