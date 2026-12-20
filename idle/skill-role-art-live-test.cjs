'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const root=process.env.ROLE_ART_URL||require('node:url').pathToFileURL(__dirname+'/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(root+'skill-art-index.html');
   const grid=await page.evaluate(async()=>{
    const imgs=Array.from(document.querySelectorAll('.st img'));imgs.forEach(i=>i.loading='eager');
    await Promise.all(imgs.map(i=>i.decode()));
    const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');
    const signatures=imgs.map(im=>{
     ctx.clearRect(0,0,32,32);ctx.drawImage(im,0,0,32,32);
     const d=ctx.getImageData(0,0,32,32).data;
     return d.filter((_,i)=>i%17===0).join('.');
    });
    return {n:imgs.length,unique:new Set(signatures).size,scroll:document.documentElement.scrollWidth};
   });
   a.deepEqual(grid,{n:90,unique:90,scroll:width});
   await page.locator('#filter').fill('四星斩');
   a.equal(await page.locator('[data-hero]:visible').count(),1);
   a.equal(await page.locator('[data-hero]:visible').getAttribute('data-hero'),'swordsman');
   await page.locator('a[title="大招 · 四星斩"]').click();await page.locator('#skill-ult-overview').waitFor();
   const picked=page.locator('#skill-ult-overview .skill-art-focus');await picked.click();
   a.match(await page.locator('#zoom-image').getAttribute('src'),/skill-icons-role\/swordsman-ult\.webp$/);
   await page.goto(root+'index.html?balance=official');
   const swaps=await page.evaluate(()=>Paper.ids.flatMap(id=>['passive','skill','ult'].map((slot,i)=>rewardIllustration(id,i,null).includes(PaperRoleArt.url(id,slot)))));
   a.equal(swaps.length,54);a.ok(swaps.every(Boolean));
   const panel=await page.evaluate(()=>Paper.ids.every(id=>PaperRoleArt.slots.every(slot=>info(id).includes(PaperRoleArt.url(id,slot)))));
   a.ok(panel,'all five icons appear in the in-game hero information panel');
   a.deepEqual(errors,[]);
   await page.close();console.log(width+'px: all 90 images unique & decoded, filter/deep link/zoom and all 54 upgrade rewards share paths.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
