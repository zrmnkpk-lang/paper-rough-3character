'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const CF=require('./combat-feel.js');
const s=CF.makeStunFlash(1,-1),crit=CF.makeHitFlash({delta:-100,action:'ult',critical:true},1,-1,500);
assert(s.until-1>.3);assert.equal(CF.hitReaction(s,1.07).phase,'stun-peak');assert.equal(CF.hitReaction(s,1.15).phase,'stun-fade');assert(CF.hitReaction(s,1.07).rx< -6);assert(Math.abs(CF.hitReaction(s,1.07).rx)>Math.abs(CF.hitReaction(crit,1.03).rx)*2);
assert.equal(CF.hitReaction(s,1.36).rx,0);assert.equal(CF.hitReaction(s,1.07,true).rx,0);
(async()=>{const {chromium}=require('playwright');const pack=require(process.env.CHROME_PACKAGE);const base='https://zrmnkpk-lang.github.io/paper-rough-3character/idle/';
for(const [w,h,rm] of [[1440,900,'no-preference'],[844,390,'no-preference'],[390,844,'reduce']].filter(x=>!process.env.TEST_WIDTH||x[0]===Number(process.env.TEST_WIDTH))){
const browser=await chromium.launch({executablePath:await pack.executablePath(),args:pack.args});try{
const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:rm}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route(base+'**',async route=>{let rel=decodeURIComponent(new URL(route.request().url()).pathname.split('/idle/')[1]||'index.html');const p=path.join(__dirname,rel),old=process.env.STUN_FALLBACK?path.resolve(process.env.STUN_FALLBACK,rel):p;if(fs.existsSync(p)&&fs.statSync(p).isFile())return route.fulfill({path:p});if(fs.existsSync(old)&&fs.statSync(old).isFile())return route.fulfill({path:old});return route.abort()});
await page.goto(base+'index.html?balance=official&skillLab=1&skillPreview=nightwatch.ult',{waitUntil:'domcontentloaded'});
await page.locator('#live-preview-hero').waitFor();
const result=await page.evaluate(()=>{
 cancelAnimationFrame(tick);
 r=P.run('nightwatch');P.join(r,'nightwatch');field(true);cancelAnimationFrame(tick);
 const hero=b.units.find(x=>x.ally),enemy=b.units.find(x=>!x.ally);
 Object.assign(hero,{x:2.6,y:2,skill:99,cd:0,rage:100,hp:1e5,max:1e5});
 Object.assign(enemy,{x:3,y:2,skill:99,cd:99,hp:1e5,max:1e5,taunt:99,forced:hero.key,taunts:null});
 let ev,trace=[];for(let i=0;i<40&&!ev;i++){b.step();for(const e of b.events){trace.push([e.kind,e.u,e.v,e.at]);feedback(e);if(e.kind==='stun'&&e.u===hero.key)ev=e;}}
 if(!ev)throw Error('No real stun event from nightwatch '+JSON.stringify({trace,hero:[hero.id,hero.x,hero.y,hero.rage,hero.hp,hero.stun,hero.until],enemy:[enemy.id,enemy.x,enemy.y,enemy.taunt,enemy.forced,enemy.hp],time:b.time,result:b.result}));
 const task=scheduled.find(x=>x.key?.startsWith('stun-head:'));if(!task)throw Error('No stun head scheduling');
 // Exercise same real event twice before visual application; no duplicate.
 feedback(ev);if(scheduled.filter(x=>x.key?.startsWith('stun-head:')).length!==1)throw Error('duplicated head cue');
 const A=task.at, read=t=>{visual=t;paint();sync();present.forEach(x=>x.follow?.());const target=document.getElementById('u'+enemy.key),head=document.querySelector('.stun-head-pulse[data-actor="'+enemy.key+'"]'),p=target.querySelector('.actor img').getBoundingClientRect(),q=head?.getBoundingClientRect();return {phase:target.dataset.hitFlash||'',head:!!head,headY:q?.top,picTop:p.top,foot:p.bottom,star:head?.querySelector('.stun-star')?.getAttribute('transform'),x:target.style.getPropertyValue('--hit-x'),count:document.querySelectorAll('.stun-head-pulse[data-actor="'+enemy.key+'"]').length,status:enemy.stun>b.time}};
 const first=read(A+.07),next=read(A+.2),tail=read(A+.42),end=read(A+.80);
 // Exercise a real hostile active control spell against a hero as well.
 const realStun=enemy.stun>ev.at;
 r=P.run('nightwatch');P.join(r,'nightwatch');field(true);cancelAnimationFrame(tick);
 const victim=b.units.find(x=>x.ally),caster=b.units.find(x=>!x.ally);
 Object.assign(victim,{x:2.6,y:2,skill:99,cd:99,rage:0,hp:1e5,max:1e5});
 Object.assign(caster,{id:'rootstalker',x:3,y:2,skill:0,cd:0,rage:0,hp:1e5,max:1e5});
 let hostile;for(let i=0;i<40&&!hostile;i++){b.step();for(const e of b.events){feedback(e);if(e.kind==='stun'&&e.u===caster.key)hostile=e;}}
 if(!hostile)throw Error('No actual enemy stun application');
 const ht=scheduled.find(x=>x.key?.startsWith('stun-head:'));
 visual=ht.at+.07;paint();sync();present.forEach(x=>x.follow?.());
 const heroEl=document.getElementById('u'+victim.key),heroHead=!!document.querySelector('.stun-head-pulse[data-actor="'+victim.key+'"]');
 return {first,next,tail,end,heroHead,heroPhase:heroEl.dataset.hitFlash||'',stun:realStun,hostileStun:victim.stun>hostile.at};
});
console.log(w,h,JSON.stringify(result));
assert(result.stun&&result.hostileStun);assert.equal(result.first.phase,'stun-peak');assert.equal(result.first.count,1);assert.equal(result.next.phase,'stun-fade');assert(result.next.head);assert(result.first.headY<result.first.foot-8);assert(result.tail.head);assert.equal(result.tail.phase,'');assert.equal(result.end.head,false);assert(result.heroHead);assert.equal(result.heroPhase,'stun-peak');if(rm==='no-preference')assert.notEqual(result.first.star,result.next.star);else assert.equal(result.first.x,'');assert.deepEqual(errors,[]);
if(process.env.STUN_SCREENSHOT)await page.screenshot({path:path.join(process.env.STUN_SCREENSHOT,'stun-'+w+'.png')});await page.close();}finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
