const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined});try{
for(const [width,height] of [[1440,1100],[390,844]]){
 const p=await b.newPage({viewport:{width,height}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',e=>errors.push(e.url()));
 await p.goto(pathToFileURL(path.join(__dirname,'portrait-review.html')).href);
 const t=await p.evaluate(async()=>{
  const pics=[...document.images];await Promise.all(pics.map(x=>x.decode()));
  await Promise.all([...new Set([...document.querySelectorAll('.paper-mini,.card-front,.card-back')].map(el=>getComputedStyle(el,'::after').backgroundImage))].map(async css=>{const img=new Image;img.src=css.match(/url\("?([^")]+)"?\)/)[1];await img.decode();}));
  const tiles=[...document.querySelectorAll('article')].map(row=>{
   const [avatar,bookmark]=row.querySelectorAll('.paper-mini'),[normal,glass]=row.querySelectorAll('.card-turn');
   const border=x=>getComputedStyle(x,'::after').backgroundImage;
   const src=x=>x.querySelector('img').getAttribute('src'),q=x=>x.getBoundingClientRect();
   const faceBody=x=>[x.offsetWidth,x.offsetHeight];
   const full=row.querySelector('.paper-full-preview'),whole=full.querySelector('img'),fit=getComputedStyle(whole);
   return {whole:[whole.getAttribute('src'),full.getAttribute('href'),fit.objectFit,fit.backgroundColor],colors:[getComputedStyle(avatar).backgroundColor,getComputedStyle(bookmark).backgroundColor],srcs:[src(avatar),src(bookmark),src(normal),src(glass.querySelector('.card-back'))],borders:[border(avatar),border(bookmark),border(normal.querySelector('.card-front')),border(glass.querySelector('.card-back'))],dims:[faceBody(normal.querySelector('.card-front')),faceBody(glass.querySelector('.card-back'))],images:[avatar,bookmark].map(el=>{const img=el.querySelector('img'),rect=q(img);return [rect.height,q(el).height,Math.abs(rect.width/rect.height-img.naturalWidth/img.naturalHeight)]})};
  });return {tiles,count:pics.length,innerWidth,scrollWidth:document.documentElement.scrollWidth};
 });
 assert.equal(t.tiles.length,18);assert.equal(t.count,126);assert.equal(t.scrollWidth,t.innerWidth);
 for(const a of t.tiles){assert.equal(a.colors[0],a.colors[1]);assert.equal(a.srcs[0],a.srcs[1]);assert.deepEqual(a.whole,[a.srcs[0],a.srcs[0],'contain','rgba(0, 0, 0, 0)']);assert.match(a.srcs[0],/-idle.webp/);assert.match(a.srcs[2],/-normal.webp/);assert.match(a.srcs[3],/-ultimate.webp/);assert.equal(new Set(a.borders).size,4);assert.ok(a.borders.every(x=>x.startsWith('url(')),JSON.stringify(a.borders));assert.deepEqual(a.dims[0],a.dims[1]);assert.ok(a.images.every(d=>d[0]>2*d[1]&&d[2]<.01));}
 assert.deepEqual(errors,[]);console.log(width,'18 sets, 3 portrait sources / 4 frame variants verified');
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
 await p.locator('[data-cmd="open-book"]').first().click();
 await p.locator('[data-cmd="enter-tavern"]').first().click();
 await p.waitForSelector('.tavern-hero');
 assert.equal(await p.locator('.tavern-hero').count(),6);
 assert.equal(await p.locator('.book-tavern .shelf').count(),0);
 await p.evaluate(async()=>Promise.all([...document.querySelectorAll('.tavern-hero img')].map(x=>x.decode())));
 assert.ok((await p.locator('.tavern-hero img').evaluateAll(els=>els.map(x=>x.src))).every(x=>x.includes('-idle.webp')));
 const scenes=[];
 for(const n of [0,16,32]) scenes.push(await p.evaluate(async n=>{
  r=Paper.run('bard');for(const id of ['bard','alchemist','warden','paladin','hunter']){r.phase='recruit';r.offer=[id];Paper.join(r,id)}r.stage=n;selected='bard';field(false);
  const all=s=>[...document.querySelectorAll(s)], box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
  await Promise.all(all('.stage-props img,.slot img').map(i=>i.decode()));
  const plate=document.querySelector('.plate');
  const cells=all('.cell.ally'),covered=cells.some(el=>{
   const q=el.getBoundingClientRect();
   return [.62,.75,.88].some(v=>{const x=q.left+q.width*.5,y=q.top+q.height*v,hit=document.elementFromPoint(x,y);return hit?.closest('.slot')&&target({clientX:x,clientY:y})===el});
  });
  return {board:all('.cell').map(box),cards:all('.slot').map(box),hud:box(document.querySelector('.controls')),covered,
   props:all('.stage-props img').map(i=>i.naturalWidth),keep:getComputedStyle(plate,'::before').backgroundImage,height:document.documentElement.scrollHeight};
 },n));
 for(const s of scenes){assert.equal(s.height,height);assert.deepEqual(s.board,scenes[0].board);assert.deepEqual(s.cards,scenes[0].cards);}
 assert.deepEqual(scenes.map(x=>x.props.length),[0,2,2]);assert.equal(scenes[0].keep,'none');assert.equal(scenes[1].keep,'none');assert.match(scenes[2].keep,/throne-highkeep/);
 if(width===1440)assert.ok(scenes.every(x=>x.covered));
 console.log(width,'3 chapters: fixed anchors, decoded foreground, third-chapter keep and covered tile targeting');
 await p.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
