'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'character-art.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const [width,id,cue] of [[1440,'captain','captain-ship'],[390,'frostmage','ice-field']]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   const base=url+'?character=hero%3A'+id;
   await page.goto(base);
   await page.evaluate(()=>localStorage.setItem('paper-dawn/party-v1','keep-existing-save'));
   assert.equal(await page.locator('iframe').count(),0);
   const ult=page.locator('#skill-ult-overview'),button=ult.getByRole('button',{name:'实战预览'});
   await button.click();const iframe=ult.frameLocator('iframe');
   await iframe.locator('.scene.battle').waitFor();
   const active=await iframe.locator('#app').evaluate(async(el,cue)=>{
    const deadline=performance.now()+6000;
    while(performance.now()<deadline){
     if(el.querySelector('[data-ink-cues~="'+cue+'"]'))return true;
     await new Promise(r=>setTimeout(r,30));
    }
    return false;
   },cue);
   assert(active,id+' real battle cue');
   if(process.env.PREVIEW_PROOF)await ult.screenshot({path:'/tmp/reference-preview-'+id+'.png'});
   assert.equal(await page.evaluate(()=>localStorage.getItem('paper-dawn/party-v1')),'keep-existing-save');
   assert.equal(await page.locator('iframe').count(),1);
   await page.locator('#skill-skill-overview').getByRole('button',{name:'实战预览'}).click();
   assert.equal(await page.locator('iframe').count(),1);
   assert.equal(await ult.locator('iframe').count(),0);
   assert.deepEqual(errors,[]);
   console.log(width+'px '+cue+' plays from the skill card without touching the save');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
