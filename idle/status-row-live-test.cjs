'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=process.env.STATUS_LIVE_URL||require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
try {
 for(const [width,height] of [[1440,950],[390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  const result=await page.evaluate(()=>{
   r=P.startSquad('frostmage',['frostmage','paladin','hunter']);
   field(true);cancelAnimationFrame(tick);
   const u=b.units.find(q=>!q.ally), row=document.querySelector('#u'+u.key+' .unit-statuses'), t=b.time;
   for(const [key] of liveStatusSpec) u[key]=t+12;
   Object.assign(u,{heat:100,chill:90,burnStacks:3,witchPoisonUntil:t+10,witchPoisonStacks:4,rum:[{until:t+10}]});
   const sizes=()=>[...row.children].map(c=>{const r=c.getBoundingClientRect();return {x:r.left,right:r.right,top:r.top,bottom:r.bottom};});
   syncUnitStatuses(u,row.parentNode,t);
   const first=[...row.children].map(ch=>[ch.dataset.status,ch.querySelector('b')?.textContent||null]),rects=sizes();
   const hidden=Number(row.dataset.hiddenStatuses), labels=row.getAttribute('aria-label');
   u.overheat=t;u.chillUntil=t;syncUnitStatuses(u,row.parentNode,t);
   const next=[...row.children].map(c=>c.dataset.status);
   u.heat=0;u.burnStacks=0;u.witchPoisonStacks=0;u.rum=[];
   for(const [key] of liveStatusSpec)u[key]=0;
   syncUnitStatuses(u,row.parentNode,t);
   return {first,rects,hidden,labels,next,empty:row.childElementCount===0&&getComputedStyle(row).display==='none',width:document.documentElement.scrollWidth};
  });
  assert.equal(result.first.length,8);assert(result.hidden>0);
  assert.deepEqual(result.first.slice(0,5),[['overheat','12s'],['chill','90'],['rum','1'],['poison','4'],['burn','3']]);
  assert.deepEqual(result.next.slice(0,4),['heat','rum','poison','burn']);
  assert(result.labels.includes('冻结')&&result.labels.includes('急速')&&result.labels.includes('寒意'));
  for(let i=1;i<8;i++){assert(Math.abs(result.rects[i].top-result.rects[0].top)<1);assert(result.rects[i].x>=result.rects[i-1].right);}
  assert(result.empty);assert.equal(result.width,width);assert.deepEqual(errors,[]);
  console.log(width+'px: single row of 8; counters advance/expire; no wrapping, overlap or overflow');
  await page.close();
 }
} finally {await browser.close();}})().catch(err=>{console.error(err);process.exitCode=1;});
