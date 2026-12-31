'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
try{for(const [width,height] of [[1376,860],[390,844]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 const issues=[];page.on('pageerror',e=>issues.push(e.message));await page.goto(process.env.ENEMY_ULT_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
 const ids=await page.evaluate(()=>Object.keys(P.enemies.cards));assert.equal(ids.length,53);
 // The Gate Captain has a multi-leg motion timeline, encounter-wide targeting, and a separate
 // real-battle visual test (bastion-visual-live-test.cjs); it is not a single-release payload.
 const ordinary=ids.filter(id=>!['bastion','swamp-witch','demon-assassin','boss'].includes(id));assert.equal(ordinary.length,49);const families=new Set();
 for(const [id,block] of [...ordinary.map(id=>[id,false]),['regent',true],['lantern-guard',true],['vestal',true]]){
  const result=await page.evaluate(async({id,block,save})=>{
   const spec=P.enemies.cards[id],guard=P.enemies.cards.knight;
   const roll=P.enemies.draw;P.enemies.draw=()=>[spec,guard,P.enemies.cards.lancer];
   r=P.startSquad('cleric',['cleric','hunter','ember']);
   try{field(true)}finally{P.enemies.draw=roll}
   cancelAnimationFrame(tick);
   const caster=b.units.find(u=>!u.ally),foes=b.units.filter(u=>!u.ally),heroes=b.units.filter(u=>u.ally);
   b.units.forEach(u=>{Object.assign(u,{x:1.6+(u.key%3)*.54,y:u.ally?3.4:1.2,hp:9000,max:10000,cd:500,skill:500,rage:0});Object.assign(shown[u.key],{hp:9000,max:10000});});
   heroes[2].hp=6000;shown[heroes[2].key].hp=6000;
   if(block){heroes.forEach(u=>{u.immune=100;u.stunImmune=true});foes.forEach(u=>{u.wounded=100});}
   caster.cd=0;caster.rage=100;caster.reach=12;
   const seen=[],events=[],adds=[];const old=PaperBattleInk.add;
   PaperBattleInk.add=(board,f)=>{if(f.cue?.startsWith('foe-ult-'))adds.push([f.cue,f.key,f.t]);return old(board,f)};
   let cast,windInk=0,payoffInk=0,answer,control=false,bestShotAt=0;
   try{
    const board=document.querySelector('.board');
    for(let i=0;i<32;i++){
     b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
     const c=board.querySelector('.battle-ink');
     const active=(c?.dataset.inkCues||'').split(' ').filter(k=>k.startsWith('foe-ult-'));
     if(!cast)cast=events.find(e=>e.u===caster.key&&e.kind==='ult');
     if(!active.length)continue;
     seen.push(...active);
     if(i%3===1){
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;
      for(let j=3;j<d.length;j+=32)if(d[j]>=40)n++;
      if(active.some(x=>x.endsWith('-wind')))windInk=Math.max(windInk,n);
      else if(n>payoffInk){payoffInk=n;bestShotAt=b.time;}
     }
    }
    if(save){await Promise.allSettled([...board.querySelectorAll('img')].filter(im=>im.getAttribute('src')).map(im=>im.decode()));}
    const evt=events.filter(e=>cast&&e.u===caster.key&&e.cast===cast.cast);
    const payload=evt.filter(e=>['hit','heal','shield','anthem','vitals'].includes(e.kind)).filter(e=>e.kind==='anthem'||e.delta||e.shieldDelta);
    const contacts=adds.filter(x=>!x[0].endsWith('-wind'));
    const expected=payload.map(e=>e.cast*641+e.v*7);
    answer={family:window.PaperEnemyUltimateInk.family(spec),hasCast:!!cast,seen:[...new Set(seen)],windInk,payoffInk,keys:contacts.map(x=>x[1]).sort((a,b)=>a-b),expected:expected.sort((a,b)=>a-b),width:document.documentElement.scrollWidth,bestShotAt};
   }finally{PaperBattleInk.add=old}
   return answer;
  },{id,block,save:Boolean(process.env.ENEMY_ULT_SHOTS)&&['boss','regent','bastion'].includes(id)});
  assert.ok(result.hasCast&&result.family&&result.windInk>0,id+' wind: '+JSON.stringify(result));families.add(result.family);
  assert.deepEqual(result.keys,result.expected,id+' should display exactly the recipients credited by the engine');
  if(block)assert.equal(result.keys.length,0,id+' blocked grant/immune hit');
  else assert.ok(result.payoffInk>0&&result.keys.length>0,id+' actual payoff: '+JSON.stringify(result));
  assert.equal(result.width,width);
  if(!block&&process.env.ENEMY_ULT_SHOTS&&['boss','regent','bastion'].includes(id)){
   // Start the same real skill a second time, then freeze its combat clock inside the payoff.
   await page.evaluate(at=>{
    const u=b.units.find(v=>!v.ally);u.rage=100;u.cd=0;
    const end=b.time+at;while(b.time<end-.001){b.step();b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.()}
   },result.bestShotAt);
   const dir=process.env.ENEMY_ULT_SHOTS;fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,id+'-'+width+'.png')});
  }
 }
 assert.deepEqual(issues,[]);console.log(width+'px: '+ordinary.length+' single-release enemy ultimates; '+families.size+' signatures; real recipient identity, shield/heal denial, immune non-hit and nonempty rendered cues verified.');await page.close();
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
