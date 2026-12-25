'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const {chromium}=require('playwright'),pack=process.env.CHROME_PACKAGE?require(process.env.CHROME_PACKAGE):null;
const browser=await chromium.launch({executablePath:pack?await pack.executablePath():process.env.CHROME,args:pack?pack.args:['--no-sandbox']});try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const base=process.env.GAME_URL||'https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
 await p.route(base+'**',async r=>{const f=path.join(__dirname,decodeURIComponent(new URL(r.request().url()).pathname.split('/idle/')[1]||'index.html'));if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.abort()});
 await p.goto(base+'index.html?balance=official&skillLab=1',{waitUntil:'domcontentloaded'});await p.locator('#live-preview-hero').waitFor();
 const results=await p.evaluate(async()=>{
 const out=[];
 for(const id of ['frostmage','bard','axeman'])for(const interrupt of [false,true]){
  r=P.run(id);P.join(r,id);field(true);cancelAnimationFrame(tick);await Promise.all(warmParty([id]).map(x=>x.decode()));
  const a=b.units.find(x=>x.ally&&x.id===id),e=b.units.find(x=>!x.ally);
  Object.assign(a,{x:2.6,y:2,hp:1e5,max:1e5,cd:0,skill:99,rage:100});
  Object.assign(e,{x:3.1,y:2,hp:1e6,max:1e6,cd:99,skill:99,rage:0,stun:99});
  const active=()=>Boolean(a.iceChannel||a.bardChord||a.axeSpin);let start=null,end=null,cells=[],recovered=false,cut=false,act=null,realEvents=[];
  for(let i=0;i<155;i++){
   b.step();for(const q of b.events){feedback(q);if(q.u===a.key){realEvents.push(q.kind);if(q.kind==='ult')act=q.at}}
   if(act!==null)a.cd=99;
   if(active()&&start===null)start=b.time;
   if(interrupt&&!cut&&start!==null&&b.time>=start+.65){a.stun=b.time+.65;cut=true;}
   visual=b.time;paint();sync();present.forEach(z=>z.follow?.());
   const layer=document.querySelector('#u'+a.key+' .motion-frame');
   if(active())cells.push(Number(layer.dataset.cell));
   if(start!==null&&!active()&&end===null)end=b.time;
   if(end!==null&&(/\/redraw(?:-abc)?\//.test(layer.dataset.src||''))&&layer.dataset.cell==='7')recovered=true;
   if(end!==null&&b.time>end+.36)break;
  }
  if(start===null||end===null)throw Error('missing real channel '+id+' '+JSON.stringify(realEvents));
  out.push({id,interrupt,elapsed:end-start,distinct:[...new Set(cells)],recovered,cut,events:realEvents});
 }
 for(const id of ['hound','spore-moth']){
  r=P.run('paladin');P.join(r,'paladin');field(true);cancelAnimationFrame(tick);
  const a=b.units.find(x=>!x.ally),v=b.units.find(x=>x.ally),card=P.enemies.cards[id],host=document.getElementById('u'+a.key);const pic=host.querySelector('img');
  Object.assign(a,{id,reach:card.reach,x:3,y:2,hp:1e5,max:1e5,cd:0,skill:99,rage:0,hits:card.skill.every-2});
  Object.assign(v,{x:2.6,y:2,hp:1e5,max:1e5,cd:99,skill:99,rage:0});
  host.dataset.hero=id;host.dataset.size=P.enemies.bodyClass(card);host.dataset.enemyArt=card.art;pic.src=P.enemies.sprite(card);
  await Promise.all(['basic','skill','ult'].map(k=>enemySheet(PaperEnemyMotion.frame(id,k,0).src).decode()));
  let basics=[],skills=0,lastAt=-1;
  for(let i=0;i<65;i++){
   b.step();for(const e of b.events){feedback(e);if(e.u===a.key&&e.kind==='skill')skills++;if(e.u===a.key&&e.kind==='basic'){const seq=acting.get(a.key);basics.push({variant:seq?.enemyVariant,lock:a.until-e.at});lastAt=e.at;}}
   if(lastAt>=0&&b.time>=lastAt+.81&&basics.length<2)a.cd=0;
   visual=b.time;paint();sync();if(basics.length===2&&b.time>=lastAt+.31){const l=host.querySelector('.enemy-motion-frame');basics[1].src=l?.dataset.src;basics[1].cell=l?.dataset.cell;break;}
  }
  out.push({id,basics,skills});
 }
 return out;
 });
 console.log(JSON.stringify(results));
 for(const x of results){if(x.basics){assert.deepEqual(x.basics.map(v=>v.variant),['basic','skill']);assert(x.basics.every(v=>Math.abs(v.lock-.8)<.0001));assert.equal(x.skills,0);assert(x.basics[1].src.includes('-skill.webp'));}
 else{assert(x.distinct.length>=3,x.id+' channel not varied');if(x.interrupt){assert(x.cut);assert(x.elapsed<1.1)}else{assert(x.elapsed>=(x.id==='frostmage'?4.8:1.8));assert(x.recovered,x.id+' missing final settle');}}}
 assert.deepEqual(errors,[]);console.log('Real loop, interruption, settle, and actual passive trigger variants verified.');
 await p.close();
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
