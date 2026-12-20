'use strict';
const assert=require('node:assert/strict'), {chromium}=require('playwright'), {pathToFileURL}=require('node:url'), path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(process.env.SHIELD_LIVE_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official');
 const proof=await page.evaluate(()=>{
  r=P.startSquad('stormcaller',['stormcaller','swordsman','paladin']);
  r.enemySeed=1;
  while(!P.battle(r,{preview:true}).units.some(u=>u.id==='lantern-guard'))r.enemySeed++;
  field(true);cancelAnimationFrame(tick);
  const caster=b.units.find(u=>u.id==='stormcaller'),sword=b.units.find(u=>u.id==='swordsman'),enemy=b.units.find(u=>u.id==='lantern-guard'),ev=[];
  for(const u of b.units){Object.assign(u,{hp:3000,max:3000,cd:200,skill:200,rage:0,reach:20});shown[u.key].hp=3000;}
  // The front guard raises its real shield. The wind mage fights from farther
  // than the swordsman, so the shield-breaking projectile lands second on screen.
  for(const other of b.units.filter(u=>!u.ally&&u!==enemy))Object.assign(other,{x:4.4,y:-4});
  Object.assign(enemy,{x:2.6,y:.5,cd:0,skill:0,power:30});
  Object.assign(caster,{x:2.6,y:5.7,power:140});
  Object.assign(sword,{x:2.6,y:1.3,power:100});
  const run=target=>{while(b.time<target-1e-7){b.step();ev.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();}};
  run(1);
  function meter(){
   const el=document.getElementById('u'+enemy.key);
   return {hp:shown[enemy.key].hp,shield:shown[enemy.key].shield,bar:!el.querySelector('.shield-meter').hidden,life:parseFloat(el.querySelector('.life i').style.width)};
  }
  const initial=meter(),given=ev.find(e=>e.kind==='shield'&&e.v===enemy.key);
  caster.power=given.shieldDelta;caster.cd=0;
  run(1.05);
  sword.cd=0;run(1.1);caster.cd=200;sword.cd=200;
  const attacks=ev.filter(e=>e.kind==='hit'&&e.v===enemy.key),times=scheduled.filter(d=>d.at>1.1).map(d=>d.at);
  const impact=strikes.get('flight:'+attacks[0].cast+':'+caster.key+':'+enemy.key);
  const state={hp:enemy.hp,shield:enemy.shield};
  const between=1.43;
  run(between);const during=meter();
  run(2.6);const after=meter();
  return {initial,during,after,state,hit:attacks.map(e=>[e.u,e.delta,e.shieldDelta]),given:given.shieldDelta,times,impact,width:document.documentElement.scrollWidth};
 });
 assert.deepEqual(errors,[]);
 assert.equal(proof.width,width);
 assert.ok(proof.initial.shield>0&&proof.initial.bar,JSON.stringify(proof));
 assert.equal(proof.state.shield,0,JSON.stringify(proof));
 assert.equal(Math.abs(proof.hit[0]?.[1]),0,JSON.stringify(proof));
 assert.ok(proof.hit[1]?.[1]<0,JSON.stringify(proof));
 assert.ok(proof.impact>1.43,JSON.stringify(proof));
 assert.equal(proof.during.hp,3000,JSON.stringify(proof));
 assert.equal(proof.after.hp,proof.state.hp,JSON.stringify(proof));
 assert.equal(proof.after.shield,0,JSON.stringify(proof));
 assert.equal(proof.after.bar,false,JSON.stringify(proof));
 console.log(width+'px: real Lantern Guard shield; long projectile breaks shield before short melee can display HP damage');
 await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
