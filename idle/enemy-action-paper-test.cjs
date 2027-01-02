'use strict';
// Exercise actual atlas cropping, active frames, facing and the special channel through the development entry.
const {chromium}=require('playwright'),{PNG}=require('pngjs'),A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const entry=process.env.ENEMY_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href;
const brightened=(old,now)=>{let n=0;const a=PNG.sync.read(old),b=PNG.sync.read(now);A.equal(a.width,b.width);A.equal(a.height,b.height);
 for(let i=0;i<a.data.length;i+=4){if(b.data[i]-a.data[i]>35&&b.data[i+1]-a.data[i+1]>35&&b.data[i+2]-a.data[i+2]>30)n++}return n};
(async()=>{const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{for(const width of (process.env.PAPER_WIDTH?[+process.env.PAPER_WIDTH]:[1360,390])){
  const p=await br.newPage({viewport:{width,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(entry);await p.waitForFunction(()=>typeof enemyBeat==='function');
  const stats=await p.evaluate(async()=>{
   r=P.startSquad('paladin',['paladin','cleric','ember']);r.stage=39;r.enemySeed=37;r.bossChoices=['ch1-boss-1','ch2-boss-1',null];field(true);cancelAnimationFrame(tick);
   const a=b.units.find(u=>u.id==='boss'),el=document.getElementById('u'+a.key),pic=el.querySelector('.actor img');
   el.setAttribute('data-paper-test','');if(!getComputedStyle(pic).filter.includes('enemy-paper-cut'))throw Error('neutral paper missing');
   if([...document.querySelectorAll('.unit.friend .actor>img')].some(i=>getComputedStyle(i).filter.includes('enemy-paper-cut')))throw Error('hero stock changed');
   let frames=0,clips=0;for(const id of EM.ids){a.id=id;const card=P.enemies.cards[id];el.dataset.hero=id;el.dataset.size=P.enemies.bodyClass(card);el.dataset.tier=card.tier;
    for(const k of ['basic','skill','ult']){const times=EM.times(id,k);await enemySheet(EM.frame(id,k,0).src).decode();clips++;
     for(let i=0;i<times.length-1;i++){acting.set(a.key,{type:k,enemyVariant:k,at:0,dir:i%2?1:-1});enemyBeat(a,el,times[i]+.0001);const sprite=el.querySelector('.enemy-motion-frame:not([hidden])');
      if(!sprite||sprite.dataset.cell!==String(i)||!pic.classList.contains('enemy-motion-hidden')||!getComputedStyle(sprite).filter.includes('enemy-paper-cut'))throw Error([id,k,i]);frames++}
     enemyBeat(a,el,times.at(-1)+.001);if(pic.classList.contains('enemy-motion-hidden'))throw Error('idle transition '+id);
    }}
   a.id='boss';el.dataset.hero='boss';el.dataset.size='boss';el.dataset.tier='boss';a.bishopMoon={start:0};const channel=EM.channel('boss','ult');await enemySheet(channel.frames[0].src).decode();
   const cells=new Set();for(let n=0;n<20;n++){enemyBeat(a,el,n*.16);const s=el.querySelector('.enemy-motion-frame:not([hidden])');if(!getComputedStyle(s).filter.includes('enemy-paper-cut'))throw Error('channel rim');cells.add(s.dataset.cell)}a.bishopMoon=null;
   window.pickPaperFrame=async(id,mode)=>{const card=P.enemies.cards[id];a.id=id;el.dataset.hero=id;el.dataset.size=P.enemies.bodyClass(card);el.dataset.tier=card.tier;el.dataset.enemyArt=card.art;pic.src=P.enemies.sprite(card);await pic.decode();
    acting.set(a.key,{type:mode,enemyVariant:mode,at:0,dir:-1});enemyBeat(a,el,mode==='basic'?.3:mode==='skill'?.53:.62);};
   return {clips,frames,channel:cells.size};
  });A.deepEqual(stats,{clips:159,frames:1060,channel:4});
  const sp=p.locator('[data-paper-test] .enemy-motion-frame');
  await p.addStyleTag({content:'*,*::before,*::after{animation-play-state:paused!important;transition:none!important} .board :not([data-paper-test], [data-paper-test] *),[data-paper-test] > :not(.actor){visibility:hidden!important}'});
  const pixels=[];for(const [id,k] of [['moth','basic'],['root-pikeman','skill'],['boss','ult']]){
   await p.evaluate(([id,k])=>pickPaperFrame(id,k),[id,k]);await sp.evaluate(s=>s.style.filter='drop-shadow(1px 3px 1px #23160f6b)');
   const old=await p.screenshot();await sp.evaluate(s=>s.style.removeProperty('filter'));const now=await p.screenshot();const count=brightened(old,now);pixels.push([id,count]);
   if(process.env.PAPER_SHOTS){const fs=require('fs');fs.mkdirSync(process.env.PAPER_SHOTS,{recursive:true});for(const [label,im] of [['before',old],['after',now]])fs.writeFileSync(path.join(process.env.PAPER_SHOTS,width+'-'+id+'-'+label+'.png'),im)}
   A.ok(count>9,'no neutral paper pixels: '+width+' '+id+' '+count+' '+JSON.stringify(await sp.boundingBox()));
  }
  await p.goto(new URL('workbench.html#motion-enemy',entry).href);const fr=await (await p.locator('#board-frame').elementHandle()).contentFrame();await fr.locator('.panel canvas').first().waitFor();
  A.equal(await fr.locator('#enemy-paper-cut').count(),1);A.ok(await fr.locator('.panel canvas').evaluateAll(cs=>cs.every(c=>getComputedStyle(c).filter.includes('enemy-paper-cut'))));
  await fr.locator('#guide').click();A.ok(await fr.locator('.contact-guide').first().isHidden());A.deepEqual(errors,[]);
  console.log(width,stats,'visible lighter edge pixels:',pixels);await p.close();
 }}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
