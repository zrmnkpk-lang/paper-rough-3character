'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files']});try{
for(const ent of ['index.html','en.html'])for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(new URL(ent,process.env.GAME_URL||pathToFileURL(path.join(__dirname,'index.html'))).href);
 const report=await page.evaluate(()=>{
 const defs=[...Object.keys(H).map(id=>({id,ally:true})),...Object.keys(P.enemies.cards).map(id=>({id,ally:false}))];
 const allNames=defs.flatMap(q=>['skill','ult'].map(k=>skillNames(q,k)));
 const shots=[];
 for(const mode of ['hero','boss','enemy','proc','basic']){
  r=P.startSquad('frostmage',['frostmage','hunter','ember']);r.stage=19;r.bossChoices=['ch1-boss-1',null,null];
  for(let seed=1;seed<=128;seed++){r.enemySeed=seed;const units=P.battle(r).units;if(units.some(q=>!q.ally&&!q.big&&(mode==='proc'?P.enemies.cards[q.id].skill.every:true)))break;}
  field(true);cancelAnimationFrame(tick);
  const u=mode==='hero'?b.units[0]:mode==='boss'?b.units.find(q=>q.big):b.units.find(q=>!q.ally&&!q.big&&(mode==='proc'?P.enemies.cards[q.id].skill.every:true));
  if(!u)throw Error('No fixture: '+mode);
  const k=mode==='proc'||mode==='basic'?'basic':mode==='enemy'?'ult':'skill';
  for(const q of b.units){Object.assign(q,{hp:70000,max:70000,power:1,cd:999,rage:0,skill:999,reach:100});}
  Object.assign(u,{cd:0,skill:k==='skill'?0:999,rage:k==='ult'?100:0,hits:mode==='proc'?P.enemies.cards[u.id].skill.every-1:0});
  let seen=new Set(),overlap=false,offscreen=false,trigger=null;
  for(let i=0;i<26;i++){b.step();for(const e of b.events){if(e.u===u.key&&e.kind===k&&!trigger)trigger={k:e.kind,slot:e.triggeredSlot||null};feedback(e);}visual=b.time;paint();sync();for(const p of present)p.follow?.();
   let n=document.querySelector('.cast-name[data-actor="'+u.key+'"]');
   if(n){seen.add(n);const box=n.getBoundingClientRect(),meter=document.querySelector('#u'+u.key+' .life').getBoundingClientRect();overlap||=box.bottom>meter.top+1;offscreen||=box.left<0||box.right>innerWidth+1||box.top<0;}
  }
  shots.push({mode,id:u.id,trigger,overlap,offscreen,count:seen.size,name:[...seen][0]?.textContent,expected:k==='basic'?mode==='basic'?null:skillNames(u,'skill'):skillNames(u,k)});
 }
 return {lang:L.lang(),cnt:allNames.length,missing:allNames.filter(n=>!n||L.lang()==='en'&&/[\u4e00-\u9fff]/.test(n)),shots};
 });
 assert.equal(report.lang,ent==='en.html'?'en':'zh');assert.equal(report.missing.length,0);assert.ok(report.cnt>=142);
 for(const s of report.shots){assert.ok(s.trigger,JSON.stringify(s));assert.equal(s.count,s.mode==='basic'?0:1,JSON.stringify(s));assert.equal(s.name??null,s.expected,JSON.stringify(s));assert.ok(!s.overlap&&!s.offscreen,JSON.stringify(s));}
 assert.deepEqual(errors,[]);console.log(ent,width,JSON.stringify(report));await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
