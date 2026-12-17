'use strict';
// CHROME=/path/to/chromium node art-test.cjs
// Test actual DOM selection, image decoding, sprite addressing and true display size.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const manifest=require('./assets/heroes/manifest.json');
const engine=require('./engine.js');
const ids=engine.ids;
assert.equal(manifest.edition,'E');
assert.equal(ids.length,18);
assert.equal(manifest.heroes.tinkerer.width,1.2);
assert.equal(manifest.heroes.witchdoctor.height,.95);
for(const id of ids){
 const m=manifest.heroes[id];
 assert.equal(new Set(Object.values(m.sha256)).size,7,id);
 assert.equal(m.width,id==='tinkerer'?1.2:1);
 assert.equal(m.frames.idle[3],manifest.neutral);
 assert.equal(m.frames.idle[1]+m.frames.idle[3],manifest.pin[1]);
 for(const [x,y,w,h] of Object.values(m.frames))assert.ok(x>0&&y>0&&x+w<manifest.cell[0]&&y+h<manifest.cell[1],id);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:860},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
  await page.locator('.cover-start').click();
  await page.locator('[data-cmd="enter-tavern"]').first().click();
  await page.waitForSelector('.tavern-hero');
  const report=await page.evaluate(async(manifest)=>{
   const problems=[];
   function check(value,message){if(!value)problems.push(message)}
   await Promise.all([...preloaded,...basicPreloaded,...walkPreloaded].map(i=>i.decode()));
   check(basicPreloaded.length===18&&basicPreloaded.every(i=>i.naturalWidth===(i.src.includes('-duo-')?2560:1536)&&i.naturalHeight===320),'all 18 basic atlases');
   check(walkPreloaded.length===2&&walkPreloaded.every(i=>i.naturalWidth===3072&&i.naturalHeight===320),'two walking atlases');
   for(const i of preloaded)check(i.naturalWidth===2048&&i.naturalHeight===640,'wrong sheet '+i.src);
   const figures=[...document.querySelectorAll('.tavern-hero img')];
   check(figures.length===6,'six tavern standees');
   await Promise.all(Paper.ids.map(async id=>{
    const i=new Image;i.src='assets/heroes/'+id+'-portrait.webp';await i.decode();
    check(i.naturalWidth>0&&i.naturalHeight>i.naturalWidth,'paper bookmark '+id);
   }));
   await Promise.all(figures.map(i=>i.decode()));
   for(const id of Paper.ids){
    const hero=manifest.heroes[id];check(PaperSize[id]===hero.height,'scale '+id);
    r=Paper.run(id);
    const q={id,skills:[0,0,0],cell:Paper.cells.find(c=>c.ally&&c.row===3&&c.col===2).id};
    q.hp=Paper.maxHP(r,q);r.party=[q];r.phase='deploy';field(false);
    const staticPic=document.querySelector('#u0 .actor img');await staticPic.decode();
    const staticH=staticPic.getBoundingClientRect().height;
    field(true);cancelAnimationFrame(tick);
    const u=b.units[0],el=document.getElementById('u0'),pic=el.querySelector('img');
    for(const [type,time,slot] of [['basic',0,0],['basic',.25,1],['basic',.50,2],['basic',.799,2],['basic',.8,2],['skill',.22,4],['skill',.6,3],['ult',.2,4],['ult',.8,5],['ult',1.55,6],['ult',1.9,2]]){
     acting.set(0,{type,at:0,dir:1});visual=time;frame(u,el,pic);
     const layer=el.querySelector('.motion-frame'),box=layer.getBoundingClientRect();
     const trial=type==='basic'&&time<.8&&['ember','paladin'].includes(id);
     const expected=trial?(time<.08?0:time<.15?1:time<.30?2:time<.67?3:4):(type==='skill'&&time===.22&&id==='ember'?5:slot);
     check(Number(layer.dataset.cell)===expected,id+' wrong slot '+slot);
     check(Math.abs(box.height*manifest.neutral/manifest.cell[1]-staticH)<1.2,id+' size changed');
     check(Math.abs(box.width/box.height-1.6)<.01,id+' ratio');
     check(getComputedStyle(layer).backgroundSize===(trial?'500% 100%':type==='basic'&&time<.8?'300% 100%':'400% 200%'),id+' grid');
    }
   }
   return problems;
  },manifest);
  assert.deepEqual(report,[]);assert.deepEqual(errors,[]);
  console.log('18 portraits, 18 neutral heights, 18 legacy sheets and 18 basic sheets, 2 walk sheets, 180 pose transitions: OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
