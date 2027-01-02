'use strict';
// Regression for the two reviewed basic attacks, on the actual game and workbench.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const D=require('./enemy-motion.js'),ids=['briarling','rootstalker'],version='attack20270102';
for(const id of ids){const times=D.times(id,'basic');assert.deepEqual(times,[0,.15,.3,.48,.67,.8]);assert.deepEqual(D.hero(id).actions.basic.keyposeABC,[0,2,4]);assert.equal(D.frame(id,'basic',.3).cell,2);assert.equal(D.frame(id,'basic',.8),null);assert(D.frame(id,'basic',0).src.endsWith('?v='+version));}
(async()=>{const br=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files']});try{
 for(const width of [1360,390]){
  const p=await br.newPage({viewport:{width,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const base=pathToFileURL(__dirname+'/').href;
  await p.goto(base+'index.html');await p.waitForFunction(()=>typeof enemyBeat==='function');
  const out=await p.evaluate(async ids=>{
   r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=0;r.enemySeed=37;field(true);cancelAnimationFrame(tick);
   const a=b.units.find(u=>!u.ally),el=document.getElementById('u'+a.key),pic=el.querySelector('.actor img');
   let n=0,root=0;
   for(const id of ids){
    const card=P.enemies.cards[id];Object.assign(a,{id,reach:card.reach,big:false,x:3,y:4});el.dataset.hero=id;el.dataset.size=P.enemies.bodyClass(card);el.dataset.enemyArt=card.art;el.dataset.tier=card.tier;pic.src=P.enemies.sprite(card);await pic.decode();
    const source=EM.frame(id,'basic',0).src;const im=enemySheet(source);await im.decode();if(im.naturalWidth!==5*(EM.frame(id,'basic',0).cellWidth||512)||im.naturalHeight!==320)throw Error('atlas size');
    for(const dir of [-1,1])for(let i=0;i<5;i++){acting.set(a.key,{type:'basic',enemyVariant:'basic',at:0,dir});enemyBeat(a,el,EM.times(id,'basic')[i]+.0001);const f=el.querySelector('.enemy-motion-frame:not([hidden])');if(!f||f.dataset.cell!==String(i)||f.dataset.src!==source||f.dataset.facing!==String(dir)||!getComputedStyle(f).filter.includes('enemy-paper-cut'))throw Error('bad pose '+id+' '+i);const b0=pic.getBoundingClientRect(),b1=f.getBoundingClientRect();root=Math.max(root,Math.abs(b0.bottom-(b1.top+b1.height*.9375)));n++;}
    enemyBeat(a,el,.801);if(pic.classList.contains('enemy-motion-hidden'))throw Error('idle restore '+id);
   }return {n,root};
  },ids);assert.equal(out.n,20);assert(out.root<2,JSON.stringify(out));
  for(const id of ids){
   await p.goto(base+'workbench.html#keypose?side=enemy&hero='+id+'&kind=basic');const f=p.frameLocator('#board-frame');const card=f.locator('[data-id='+id+']');await card.waitFor();assert.match(await card.locator('.badge').textContent(),/已实装/);
   assert.match(await card.locator('.note a').getAttribute('href'),new RegExp(id+'-basic-attack20270102\\.webp$'));
   await card.locator('.peak canvas').evaluate(c=>new Promise((resolve,reject)=>{let n=0;const tick=()=>{let d=c.getContext('2d').getImageData(0,0,640,320).data,count=0;for(let i=3;i<d.length;i+=4)if(d[i]>100)count++;if(count>2500)resolve();else if(++n>80)reject(Error('blank revised keypose'));else setTimeout(tick,50)};tick()}));
   await p.goto(base+'workbench.html#motion-enemy?enemy='+id+'&mode=basic');const m=p.frameLocator('#board-frame'),c=m.locator('[data-id='+id+']');await c.scrollIntoViewIfNeeded();await m.locator('#scrub').evaluate(e=>{e.value='300';e.dispatchEvent(new Event('input',{bubbles:true}));});await c.locator('canvas').nth(1).evaluate(c=>new Promise((resolve,reject)=>{let n=0;const tick=()=>{let d=c.getContext('2d').getImageData(0,0,640,320).data,count=0;for(let i=3;i<d.length;i+=4)if(d[i]>100)count++;if(count>2500)resolve();else if(++n>80)reject(Error('blank runtime preview'));else setTimeout(tick,50)};tick()}));await c.locator('xpath=.').evaluate(e=>new Promise((resolve,reject)=>{let n=0;const check=()=>{if(e.dataset.previewCell==='2')resolve();else if(++n>60)reject(Error('peak pose not displayed'));else setTimeout(check,50)};check()}));
  }assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);console.log(width,out,'two corrected basics render in both workbench panels, unchanged root/paper edge');await p.close();
 }
}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
