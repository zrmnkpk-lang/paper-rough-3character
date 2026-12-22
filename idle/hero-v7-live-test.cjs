const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{let chrome=process.env.CHROME,args=['--no-sandbox','--allow-file-access-from-files','--disable-webgl'];if(process.env.CHROME_PACKAGE){const m=(await import(process.env.CHROME_PACKAGE)).default;chrome=await m.executablePath();args.push(...m.args)}const browser=await chromium.launch({executablePath:chrome,args});
try{const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
await page.goto((process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href)+'?balance=official&skillLab=1&skillPreview=alchemist.skill',{waitUntil:'domcontentloaded',timeout:60000});
await page.locator('#live-preview-hero').waitFor({timeout:45000});console.log('skill lab loaded');
const res=await page.evaluate(()=>{
 const ids=['alchemist','frostmage','hunter','cleric','paladin','nightwatch','bard','ember','gunslinger','stormcaller','druid','blossom','axeman','captain','witchdoctor','warden','swordsman','tinkerer'];let all=[];
 for(const id of ids){for(const slot of ['skill','ult']){
  skillPreview={id,slot,manual:true};r=PaperSkillPreview.create(P,id,slot,1);field(true);cancelAnimationFrame(tick);
  const actor=PaperSkillPreview.arrange(b,id,slot);if(slot==='ult'){actor.rage=100;actor.cd=0}else{actor.skill=0;actor.cd=0}
  const seen=new Set(),events=new Set();for(let k=0;k<100;k++){
   b.step();for(const e of b.events){events.add(e.kind);feedback(e)}
   visual=b.time;paint();sync();
   for(const q of A.querySelector('.battle-ink')?.dataset.inkCues?.split(' ')||[])if(q)seen.add(q);
   if(k===2){actor.skill=200;actor.cd=200;}
  }
  all.push({id,slot,events:[...events],cues:[...seen]});
 }}
 return all;
});
for(const row of res)console.log(row.id,row.slot,row.events.includes(row.slot),row.cues.join(','));
assert.equal(res.length,36);
for(const id of ['warden','swordsman','tinkerer'])for(const row of res.filter(x=>x.id===id))assert(!row.cues.some(q=>q.startsWith('v7:')),id+' must be unchanged');
for(const [id,slot,cue] of [['alchemist','skill','alchemy-salvo-hit'],['frostmage','ult','ice-field'],['hunter','ult','hunter-rain'],['hunter','skill','hunter-pierce'],['paladin','ult','paladin-dome'],['cleric','ult','cleric-regen'],['nightwatch','ult','nightwatch-quake'],['bard','ult','bard-chord'],['stormcaller','skill','v7:wind-line'],['stormcaller','ult','v7:wind-vortex'],['axeman','skill','v7:axe-cleave'],['witchdoctor','ult','v7:witch-burst']])assert(res.find(r=>r.id===id&&r.slot===slot)?.cues.includes(cue),id+' '+slot+' '+cue);
assert.deepEqual(errors,[]);console.log('36 actual game skill/ultimate previews passed');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
