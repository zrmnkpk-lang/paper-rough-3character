'use strict';
const A=require('assert/strict'),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1360,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:850},deviceScaleFactor:1}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.DEMON_GAME_URL||pathToFileURL(path.join(__dirname,'index.html')).href)+'?balance=official');
   await page.waitForFunction(()=>typeof field==='function');
   const res=await page.evaluate(async({capture})=>{
    r=P.startSquad('paladin',['paladin','ember','cleric']);r.stage=19;r.enemySeed=4;r.bossChoices=['ch1-boss-3',null,null];field(true);cancelAnimationFrame(tick);
    const boss=b.units.find(u=>u.id==='demon-assassin'),party=b.units.filter(u=>u.ally),enemy=b.units.filter(u=>!u.ally),board=document.querySelector('.board');
    const p=party[2];
    for(const q of b.units){Object.assign(q,{hp:q===p?60000:90000,max:100000,power:20,cd:1000,skill:1000,rage:0,stun:0});if(q!==boss)q.reach=100;Object.assign(shown[q.key],{hp:q.hp,max:q.max});}
    boss.power=70;Object.assign(boss,{x:2.61,y:1.3});
    const put=(q,x,y)=>Object.assign(q,{x,y,walk:false});put(p,2.61,3.5);put(party[0],1.74,3.2);put(party[1],3.48,3.15);
    const material=new Image();material.src='assets/combat-vfx/demon-dart.webp?v=demon1';await material.decode();
    await Promise.all([...board.querySelectorAll('.unit img')].map(i=>i.decode()));
    const release=EM.frame(boss.id,'ult',.62),fittedPin=EM.point(release?.src,release?.cell);
    if(!release||!fittedPin)throw Error('Missing final authored demon release atlas/wrist pin');
    await Promise.all(['basic','skill','ult'].map(k=>enemySheet(EM.frame(boss.id,k,0).src).decode()));
    const events=[],seen=new Set(),frames={},captures={},adds=[],track=[],pinCalls=[];
    const thumb=document.createElement('canvas');thumb.width=150;thumb.height=90;const ctx=thumb.getContext('2d',{willReadFrequently:true});
    const old=PaperBattleInk.add,oldPoint=PaperNormalShot.point;
    PaperNormalShot.point=(el,board,spec)=>{const position=oldPoint(el,board,spec);if(el.dataset.src===release.src)pinCalls.push({cell:Number(el.dataset.cell),position,pin:EM.point(el.dataset.src,Number(el.dataset.cell))});return position;};
    PaperBattleInk.add=(bo,fx)=>{adds.push(fx);return old(bo,fx)};
    function step(n=1){for(let i=0;i<n;i++){
     b.step(.05);events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
     for(const f of adds.filter(f=>f.cue==='demon-dart-flight'&&f.active?.())){
      const d=b.demonDarts.find(d=>f.replace.endsWith(':'+d.cast+':'+d.index));
      if(d){const actual=f.anchor(),raw=xy(d);track.push({token:f.replace,t:b.time,dx:actual[0]-raw[0],dy:actual[1]-raw[1],x:d.x,y:d.y,ex:actual[0],ey:actual[1],live:d.targetKey,point:actual.every(Number.isFinite)});}
     }
     const c=board.querySelector('.battle-ink');if(!c)continue;
     const cues=c.dataset.inkCues.split(' ').filter(k=>k.startsWith('demon-'));cues.forEach(k=>seen.add(k));if(!cues.length)continue;
     ctx.clearRect(0,0,150,90);ctx.drawImage(c,0,0,150,90);let n=0,h=0,d=ctx.getImageData(0,0,150,90).data;
     for(let j=3;j<d.length;j+=4)if(d[j]>32){n++;h=(Math.imul(h,31)+j+d[j])|0;}
     if(n>5)for(const cue of cues){(frames[cue]??=[]).push(h);if(capture&&!captures[cue]&&n>15)captures[cue]=c.toDataURL('image/png');}
    }}
    function cast(kind){boss.cd=0;boss.skill=kind==='skill'?0:999;boss.rage=kind==='ult'?100:0;step();boss.cd=1000;}
    let opener,stackViews=[],silence,trackedFirst=[],canceled,untouched,secondLaunches;
    try{
     step();boss.cd=1000;step(7);const a=events.find(e=>e.kind==='demonAmbush'),hit=events.find(e=>e.kind==='hit'&&e.u===boss.key);
     opener={target:a?.v,expected:p.key,at:a?.at,hit:hit?.v,hitAt:hit?.at,arrival:xy(boss),atFoot:a&&xy(a.dst),enemyCount:enemy.length,partyCount:party.length};
     const badge=()=>board.querySelector('#u'+boss.key+' [data-status=demonStacks]');stackViews.push({stack:boss.demonStacks,shown:badge()?.querySelector('b')?.textContent,first:badge()===board.querySelector('#u'+boss.key+' .unit-statuses>*')});
     step(18);
     // After each real basic, the named badge and counter update exactly.
     for(let j=0;j<10;j++){put(p,boss.x,boss.y+.65);cast('basic');step(18);stackViews.push({stack:boss.demonStacks,shown:badge()?.querySelector('b')?.textContent,first:badge()===board.querySelector('#u'+boss.key+' .unit-statuses>*')});}
     put(p,boss.x,boss.y+.60);cast('skill');step(12);
     const s=events.find(e=>e.kind==='demonSilence'),target=b.units[s?.v];silence={target:s?.v,expected:p.key,until:s?.until,at:s?.at,badge:!!(target&&board.querySelector('#u'+target.key+' [data-status=silenced]')),live:target?.silenced>b.time};
     step(21);
     put(boss,2.61,1.25);put(party[0],1.74,4.0);put(party[1],2.61,4.25);put(p,3.48,4.60);
     party[0].rage=30;party[1].rage=75;p.rage=5;
     const firstStart=events.length;cast('ult');for(let i=0;i<19;i++){step();if(b.demonDarts.length===2)break}
     // Move one of the two locked heroes while its dart is airborne.
     const active=b.demonDarts[0],target1=active&&b.units[active.targetKey];if(target1)put(target1,3.48,4.65);
     step(25);trackedFirst=events.slice(firstStart);
     step(20);
     // Launch again and remove one target before either carrier can hit.
     put(boss,2.61,1.25);put(party[0],1.74,4.0);put(party[1],2.61,4.25);put(p,3.48,4.60);
     const secondStart=events.length;cast('ult');for(let i=0;i<19;i++){step();if(b.demonDarts.length===2)break}
     const doomed=b.demonDarts[0];if(doomed){b.units[doomed.targetKey].hp=0;shown[doomed.targetKey].hp=0;step(22);const later=events.slice(secondStart);canceled=later.find(e=>e.kind==='demonDartEnd'&&e.index===doomed.index)?.reason;untouched=!later.some(e=>e.kind==='demonDartHit'&&e.index===doomed.index);secondLaunches=later.filter(e=>e.kind==='demonDart').length;}
     const c=board.querySelector('.battle-ink');const noStale=!c?.dataset.inkCues.split(' ').includes('demon-dart-flight');
     return {opener,stackViews,silence,seen:[...seen],pixels:Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,new Set(v).size])),
      launches:trackedFirst.filter(e=>e.kind==='demonDart').map(e=>[e.v,e.index,e.cast]),hits:trackedFirst.filter(e=>e.kind==='demonDartHit').map(e=>[e.v,e.index,e.cast,e.rageSnapshot,e.multiplier]),
      flightAdds:adds.filter(f=>f.cue==='demon-dart-flight').map(f=>f.replace),flightOrigins:adds.filter(f=>f.cue==='demon-dart-flight').map(f=>f.from),pinCalls,fittedPin,releaseCell:release.cell,track,canceled,untouched,noStale,secondLaunches,
      impactAdds:adds.filter(f=>f.cue==='demon-dart-impact').length,hitEvents:events.filter(e=>e.kind==='demonDartHit').length,material:[material.naturalWidth,material.naturalHeight],captures};
    }finally{PaperBattleInk.add=old;PaperNormalShot.point=oldPoint}
   },{capture:!!process.env.DEMON_SHOTS});
   A.equal(res.opener.target,res.opener.expected);A.equal(res.opener.hit,res.opener.expected);A.equal(res.opener.at,0);A.ok(Math.abs(res.opener.hitAt-.30)<1e-6);A.deepEqual(res.opener.arrival,res.opener.atFoot);A.equal(res.opener.enemyCount,res.opener.partyCount);
   A.deepEqual(res.stackViews.map(x=>x.stack),[1,2,3,4,5,6,7,8,9,10,10]);A.ok(res.stackViews.every(x=>x.first&&String(x.stack)===x.shown),JSON.stringify(res.stackViews));
   A.ok(res.silence.badge&&res.silence.live);A.equal(res.silence.target,res.silence.expected);A.ok(Math.abs(res.silence.until-res.silence.at-4)<1e-5);
   A.equal(res.launches.length,2);A.deepEqual(res.hits.map(x=>x.slice(0,3)).sort(),res.launches.slice().sort());A.ok(res.hits.every(x=>Math.abs(x[4]-5-.015*x[3])<1e-6));
   A.equal(new Set(res.flightAdds).size,4);
   A.equal(res.pinCalls.length,res.flightOrigins.length);A.ok(res.pinCalls.every((f,i)=>f.cell===res.releaseCell&&JSON.stringify(f.pin)===JSON.stringify(res.fittedPin)&&f.position.every((x,j)=>Math.abs(x-res.flightOrigins[i][j])<1e-8)),'Actual authored dart hand pin not used at release: '+JSON.stringify(res.pinCalls));A.ok(res.track.every(x=>x.point)&&new Set(res.track.map(x=>[x.x,x.y].join(','))).size>=6,JSON.stringify(res.track.slice(0,5)));
   A.equal(res.canceled,'target-dead');A.ok(res.untouched&&res.noStale);A.equal(res.secondLaunches,2);
   A.equal(res.impactAdds,res.hitEvents);A.ok(res.material[0]>300&&res.material[1]>35);
   for(const cue of ['demon-ambush','demon-edge','demon-stack-gain','demon-silence-strike','demon-silence-seal','demon-dart-flight','demon-dart-impact']){A.ok(res.seen.includes(cue),cue);A.ok(res.pixels[cue]>=2,cue+' did not render changing actual pixels');}
   A.deepEqual(errors,[]);
   if(process.env.DEMON_SHOTS){fs.mkdirSync(process.env.DEMON_SHOTS,{recursive:true});for(const [k,v] of Object.entries(res.captures))fs.writeFileSync(path.join(process.env.DEMON_SHOTS,width+'-'+k+'.png'),Buffer.from(v.split(',')[1],'base64'));}
   console.log(width+'px: real opening teleport + lowest-HP attack; 10 stack badge cap; silence 4s; 2 actual homing darts from exact authored .62 wrist pin with rage-on-impact and no dead-target fake hit; caster/targeted effects changed rendered pixels.');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
