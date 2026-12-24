'use strict';
// Playwright test shared with the release test harness. TEST_URL may point to the live /idle/ page.
const assert=require('node:assert/strict');
async function verifyCamp(page,{capture}={}){
 const rows=[];
 for(const [width,height] of [[1440,900],[844,390],[390,844]]){
  await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
  for(const ch of [0,1])for(const mode of ['event','recruit','story']){
   const row=await page.evaluate(async({ch,mode})=>{
    const id='paladin',group=['paladin','hunter','swordsman','axeman','cleric'];
    r=P.run(id);r.stage=P.stages.findIndex(s=>s.ch===ch&&s.eventType===(mode==='story'?'story':'recruit'));
    if(r.stage<0)throw Error('chapter recruit definition missing');
    r.party=group.slice(0,mode==='recruit'?4:5).map((id,i)=>({id,cell:P.cells.filter(x=>x.ally)[i].id,skills:[0,0,0]}));r.phase=mode==='story'?'event':mode;r.offer=['cleric','ember','warden'];r.lead=id;cards();
    const scene=document.querySelector('.camp-recruit'),book=scene.querySelector('.camp-book'),tree=scene.querySelector('.camp-pine-right');
    if(mode==='recruit'){if(!PaperCampRecruit.join(A,'cleric',()=>true,()=>{}))throw Error('fifth invite was not accepted');}
    const people=[...scene.querySelectorAll('.camp-ally,.camp-candidate[data-chosen]')];if(people.length!==5)throw Error('expected five occupied positions: '+people.length);
    const dir=book.dataset.campTheme,treeZ=+getComputedStyle(tree).zIndex,zs=people.map(e=>+getComputedStyle(e).zIndex);
    const calc=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height};};
    const tr=calc(tree),br=calc(book);let overlap=0;
    if(!tr.w)throw Error('missing right prop box');tree.style.pointerEvents='auto';for(const e of people)e.style.pointerEvents='auto';
    for(const hero of people){const r=calc(hero);if(r.w<1||r.h<1||r.b>br.b||r.r>br.r)throw Error('party figure clipped');
     const l=Math.max(r.l,tr.l),t=Math.max(r.t,tr.t),right=Math.min(r.r,tr.r),bottom=Math.min(r.b,tr.b);
     if(l>=right||t>=bottom)continue;overlap++;
     if(t>=innerHeight||bottom<=0||l>=innerWidth||right<=0)continue;
     const stack=document.elementsFromPoint((l+Math.min(right,innerWidth-1))/2,(Math.max(t,0)+Math.min(bottom,innerHeight-1))/2);
     const ti=stack.indexOf(tree),hi=stack.indexOf(hero);if(ti>=0&&hi>=0&&ti<hi)throw Error('right prop rendered over '+hero.dataset.campMember);
    }
    tree.style.pointerEvents='';for(const e of people)e.style.pointerEvents='';
    return {theme:dir,mode,treeZ,minPartyZ:Math.min(...zs),maxPartyZ:Math.max(...zs),foot:Math.round((tr.b-br.t)/br.h*100),overlap};
   },{ch,mode});
   assert.equal(row.theme,mode==='story'?'default':ch===0?'forest':'town');assert(row.minPartyZ>row.treeZ,JSON.stringify(row));
   rows.push({width,height,...row});
   if(capture&&mode==='event'&&width!==390)await capture(width,height,row.theme,page);
  }
 }
 return rows;
}
module.exports=verifyCamp;
if(require.main===module)(async()=>{const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),b=await chromium.launch({executablePath:process.env.CHROME||undefined});try{const p=await b.newPage();await p.goto(process.env.TEST_URL||pathToFileURL(path.join(__dirname,'index.html')).href);console.log(await verifyCamp(p));}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
