'use strict';
const assert=require('node:assert/strict'), path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height,reducedMotion] of [[1440,920,'no-preference'],[390,844,'reduce'],[320,740,'reduce']]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(__dirname,'skill-motion-review.html')).href);
   const stage=page.locator('#preview'),who=page.locator('#who'),slots=page.locator('#slots');
   await stage.locator('#skill-name').getByText('极寒领域',{exact:true}).waitFor();
   assert.equal(await who.locator('option').count(),18);
   assert.equal(await slots.locator('button').count(),4);
   assert.equal(await stage.getAttribute('data-renderer'),'hero');
   const hasInk=()=>page.locator('canvas').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((a,i)=>i%4===3&&a>10));
   assert.equal(await hasInk(),true);
   const actors=await who.locator('option').evaluateAll(xs=>xs.map(x=>x.value));
   for(const id of actors){
    await who.selectOption(id);
    for(const slot of ['leader','passive','skill','ult']){
     await slots.locator('[data-slot="'+slot+'"]').click();
     assert.equal(await stage.getAttribute('data-actor'),id);
     assert.equal(await stage.getAttribute('data-slot'),slot);
     assert.equal(await stage.getAttribute('data-renderer'),'hero');
     assert.notEqual(await page.locator('#mechanic').textContent(),'');
    }
   }
   await page.getByRole('button',{name:'敌人',exact:true}).click();
   assert.equal(await who.locator('option').count(),51);
   await who.selectOption('hound');await slots.getByRole('button',{name:'被动',exact:true}).click();
   assert.equal(await stage.getAttribute('data-renderer'),'enemy');assert.equal(await hasInk(),true);
   await who.selectOption('regent');await slots.getByRole('button',{name:'大招',exact:true}).click();
   await page.locator('[data-phase="windup"]').click();
   assert.equal(await stage.getAttribute('data-phase'),'windup');
   assert.equal(await hasInk(),true);
   await page.locator('#replay').click();
   assert.equal(await stage.getAttribute('data-playing'),'true');
   await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>.12);
   await page.locator('#play').click();
   assert.equal(await stage.getAttribute('data-playing'),'false');
   const before=await page.locator('#seek').inputValue();
   await page.evaluate(()=>document.activeElement.blur());
   await page.keyboard.press('ArrowRight');
   assert.ok(Number(await page.locator('#seek').inputValue())>Number(before));
   await page.keyboard.press('Space');
   assert.equal(await stage.getAttribute('data-playing'),'true');
   await page.keyboard.press('Space');
   assert.equal(await stage.getAttribute('data-playing'),'false');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
   assert.deepEqual(errors,[]);
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'skill-motion-review-'+width+'.png'),fullPage:true});
   console.log(width,'18 heroes × 4 phases, 51 enemies, canvas ink, transport, keyboard, no horizontal overflow');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
