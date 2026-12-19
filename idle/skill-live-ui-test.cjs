'use strict';
// NODE_PATH=/path/to/node_modules CHROME=/path/to/chromium node skill-live-ui-test.cjs
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const viewport of [{width:1440,height:950},{width:390,height:844}]){
   const page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
   const row=await page.evaluate(()=>{
    r=P.startSquad('ember',['ember','druid','blossom']);
    field(true);cancelAnimationFrame(tick);
    const [a,...others]=b.units, foes=others.filter(u=>!u.ally),q=foes[0],v=foes[1];
    const src={x:1.74,y:5},dst={x:1.74,y:0};
    const now=(at)=>{visual=at;paint();sync();for(const effect of present)effect.follow?.()};
    feedback({kind:'firewave',u:a.key,v:q.key,action:'ult',at:0,src,dst,width:4,travel:.64,delayed:true});
    now(.28);
    const front=document.querySelector('.live-skill-firewave'),board=front.parentElement;
    const finite=front.getBoundingClientRect().height/board.getBoundingClientRect().height;
    const movement=Number.parseFloat(front.style.left),screenLeft=xy(src)[0],screenRight=xy(dst)[0];
    now(.66);
    Object.assign(q,{burnStacks:2,weakness:7,sleep:5});
    Object.assign(v,{taunt:3,stun:1});
    now(.67);
    const status=q=>document.querySelector('#u'+q.key+' .unit-statuses');
    const first=status(q);
    const second=status(v);
    const badges=[...first.children].map(n=>n.dataset.status);
    const short=second.children.length;
    const unique=[...first.children].every(n=>n.getBoundingClientRect().width>0);
    feedback({kind:'fireball',u:a.key,v:q.key,action:'skill',delayed:true,at:1,src,dst:q,travel:.31});
    feedback({kind:'fireball',u:a.key,v:v.key,action:'skill',delayed:true,at:1,src,dst:v,travel:.31});
    now(1.09);
    const missiles=document.querySelectorAll('[data-spell=fireball]').length;
    Object.assign(q,{burnStacks:0,weakness:0,sleep:0});
    now(1.10);
    feedback({kind:'leader-visual',u:a.key,v:a.key,action:'leader',delayed:true,at:1.14,src,dst:a});
    feedback({kind:'burn',u:a.key,v:q.key,action:'basic',delayed:true,at:1.15,src,dst:q});
    now(1.22);
    const emberSignatures=[...board.querySelectorAll('.live-skill-art')].map(i=>i.dataset.skillFx).sort();
    return {finite,movement,screenLeft,screenRight,badges,short,unique,missiles,emberSignatures,cleared:first.children.length,width:document.documentElement.scrollWidth};
   });
   assert.ok(row.finite>.70&&row.finite<.74);
   // The CSS inline position is the start anchor; Web Animations drives the actual front.
   assert.ok(row.screenLeft<row.screenRight);
   assert.deepEqual(row.badges,['sleep','weakness','burn']);assert.equal(row.short,2);assert.equal(row.unique,true);
   assert.equal(row.missiles,2);assert.equal(row.cleared,0);assert.deepEqual(row.emberSignatures,['ember-smolder','ember-warmth']);assert.equal(row.width,viewport.width);assert.deepEqual(errors,[]);
   await page.close();
   console.log('skill delivery, status row, and fire wave UI',viewport.width,'PASS');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
