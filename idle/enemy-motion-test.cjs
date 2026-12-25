'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('./enemy-motion.js'),E=require('./enemy-data.js'),P=require('./engine.js');
const cases=[];for(const id of D.ids.filter(id=>!process.env.ENEMY_FILTER||process.env.ENEMY_FILTER.split(',').includes(id)))for(const k of ['basic','skill','ult']){
 if(!D.has(id,k))continue;const t=D.times(id,k),mode=D.hero(id).actions[k].mode,proc=k==='skill'&&E.cards[id].skill.every;
 assert.equal(t.length,{basic:6,skill:8,ult:9}[k]);assert.equal(t.at(-1),proc?.8:k==='basic'?.8:k==='skill'?1.2:1.8);
 for(let i=0;i<t.length-1;i++){const f=D.frame(id,k,t[i]);assert.equal(f.cell,i);assert(fs.existsSync(path.join(__dirname,f.src.split('?')[0])))}
 const release=k==='basic'||proc?.3:k==='skill'?.53:.62;
 assert(t.some(x=>Math.abs(x-release)<1e-7));
 if(E.cards[id].far&&k==='basic')assert(D.point(D.frame(id,k,release).src,D.frame(id,k,release).cell));
 cases.push([id,k,t,!!proc]);
}
console.log(cases.length,'enemy clip plans verified');
if(process.env.BROWSER_TEST==='1')(async()=>{const {chromium}=require('playwright'),pack=require(process.env.CHROME_PACKAGE);const browser=await chromium.launch({executablePath:await pack.executablePath(),args:pack.args});try{
const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
const base='https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
await p.route(base+'**',async r=>{const f=path.join(__dirname,decodeURIComponent(new URL(r.request().url()).pathname.split('/idle/')[1]||'index.html'));if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.abort()});
await p.goto(base+'index.html?balance=official&skillLab=1',{waitUntil:'domcontentloaded'});await p.locator('#live-preview-hero').waitFor();
const outcome=await p.evaluate(async cases=>{
 let n=0,maxRoot=0,maxAnchor=0;
 for(const [id,k,t,proc] of cases){
  r=P.run('paladin');P.join(r,'paladin');field(true);cancelAnimationFrame(tick);
  const a=b.units.find(u=>!u.ally),el=document.getElementById('u'+a.key),card=P.enemies.cards[id],pic=el.querySelector('.actor img');
  Object.assign(a,{id,reach:card.reach,big:card.tier==='boss',x:3,y:4});
  el.dataset.hero=id;el.dataset.size=P.enemies.bodyClass(card);el.dataset.enemyArt=card.art;el.dataset.tier=card.tier;pic.src=P.enemies.sprite(card);await pic.decode();
  await Promise.all(['basic','skill','ult'].filter(z=>PaperEnemyMotion.has(id,z)).map(z=>enemySheet(PaperEnemyMotion.frame(id,z,0).src).decode()));
  for(const dir of [-1,1])for(let i=0;i<t.length-1;i++){
   acting.set(a.key,{type:proc?'basic':k,enemyVariant:k,at:0,dir});enemyBeat(a,el,t[i]+.0001);
   const f=el.querySelector('.enemy-motion-frame'),want=PaperEnemyMotion.frame(id,k,t[i]);
   if(!f||f.hidden||f.dataset.cell!==String(i)||f.dataset.src!==want.src||f.dataset.facing!==String(dir)||!pic.classList.contains('enemy-motion-hidden'))throw Error(id+' '+k+' '+i+' bad motion');
   const b0=pic.getBoundingClientRect(),b1=f.getBoundingClientRect();maxRoot=Math.max(maxRoot,Math.abs(b0.bottom-(b1.top+b1.height*.9375)));
   if(a.reach>=2){const pin=PaperEnemyMotion.point(f.dataset.src,i);if(pin){const board=el.parentNode,s=PaperNormalShot.point(f,board,{x:.5,y:.5}),rect=board.getBoundingClientRect(),actual=[rect.left+s[0]/100*rect.width,rect.top+s[1]/100*rect.height],expect=[b1.left+(dir===1?pin.x:1-pin.x)*b1.width,b1.top+pin.y*b1.height];maxAnchor=Math.max(maxAnchor,Math.hypot(actual[0]-expect[0],actual[1]-expect[1]));}}
   n++;
  }
  enemyBeat(a,el,t.at(-1)+.001);if(!el.querySelector('.enemy-motion-frame')?.hidden||pic.classList.contains('enemy-motion-hidden'))throw Error('idle restore '+id);
 }
 return {n,maxRoot,maxAnchor};
},cases);assert(outcome.maxRoot<2,JSON.stringify(outcome));assert(outcome.maxAnchor<1,JSON.stringify(outcome));assert.deepEqual(errors,[]);console.log(outcome);
await p.goto(base+'enemy-motion-review.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(300);assert.equal(await p.locator('.card').count(),51);await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);assert.deepEqual(errors,[]);await p.close();
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
