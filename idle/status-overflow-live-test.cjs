'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const base=pathToFileURL(__dirname+'/').href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  const cases=[
   {lead:'bard',first:['bard','paladin','alchemist'],recruit:['frostmage','witchdoctor'],stage:39,seed:1,steps:180,id:'tar-wraith',count:9},
   {lead:'alchemist',first:['alchemist','frostmage','ember'],recruit:['blossom'],stage:19,seed:2,steps:315,id:'bastion',count:9}
  ];
  for(const [width,height,lang] of [[1440,900,'zh'],[390,844,'en']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===390}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const fixture of cases){
    await page.goto(base+(lang==='en'?'en.html':'index.html')+'?balance=official');
    const data=await page.evaluate(f=>{
     r=P.startSquad(f.lead,f.first);for(const id of f.recruit){r.phase='recruit';r.offer=[id];P.join(r,id)}r.stage=f.stage;r.phase='deploy';r.enemySeed=f.seed;r.bossChoices=['ch1-boss-1','ch2-boss-1','ch3-boss-1'];field(true);cancelAnimationFrame(tick);
     for(let i=0;i<f.steps;i++)b.step();
     for(const q of b.units)Object.assign(shown[q.key],{hp:q.hp,shield:q.shield,max:q.max});
     visual=b.time;paint();sync();
     const candidates=b.units.filter(q=>q.id===f.id),who=candidates.sort((a,c)=>document.querySelector('#u'+c.key+' .unit-statuses').statusActive.length-document.querySelector('#u'+a.key+' .unit-statuses').statusActive.length)[0];
     window.fixtureActor=who;const row=document.querySelector('#u'+who.key+' .unit-statuses');
     window.fixtureRow=row;return {key:who.key,count:row.statusActive.length,hidden:row.dataset.hiddenStatuses,shown:row.children.length,rows:row.statusActive.map(s=>s.name)};
    },fixture);
    assert.equal(data.count,fixture.count);assert.equal(data.shown,8);assert.equal(+data.hidden,data.count-7);
    const button=page.locator('#u'+data.key+' .status-more');assert.equal(await button.textContent(),'+'+(data.count-7));
    // The status affordance is interactive in both layouts, not only accessible via hover.
    if(width===390)await button.tap();else{await button.focus();await page.keyboard.press('Enter');}
    const panel=page.locator('#status-inspector');
    assert.equal(await panel.locator('li').count(),data.count);
    assert.deepEqual(await panel.locator('li span').allTextContents(),data.rows);
    await panel.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
    const bounds=await panel.boundingBox();assert(bounds.x>=-1&&bounds.y>=-1&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,'inspector stays in screen '+JSON.stringify({bounds,width,height}));
    const transitions=await page.evaluate(()=>{
     const row=window.fixtureRow,u=window.fixtureActor,panel=document.querySelector('#status-inspector'),close=panel.querySelector('button'),before=row.querySelector('.status-more');
     // Skin only: test an exact 10 -> 8 -> 7 transition independently of combat RNG.
     // Source records are independent and have real, finite, distinct deadlines.
     const active={...u, hp:1000, bishopTainted:false,bishopCorrosionStacks:0,demonStacks:0,heat:0,swordFlurry:null,witchPoisons:[],witchPoisonUntil:0,witchPoisonStacks:0,witchRegen:null,alchemyEffects:{},rum:[],wards:[],burns:[],burnStacks:0,timed:{marked:[]},statusOrigins:{}};
     for(const [k] of liveStatusSpec)active[k]=0;
     for(let i=0;i<10;i++)active.timed.marked.push({sourceId:'axeman',sourceKey:'fixture'+i,artSlot:'skill',strength:.25,until:b.time+(i<2?1:i===2?2:100)});
     const el=document.querySelector('#u'+u.key);syncUnitStatuses(active,el,b.time);const keep=row.querySelector('.status-more')===before;
     syncUnitStatuses(active,el,b.time+.25);const stable=row.querySelector('.status-more')===before,focus=document.activeElement===close;
     syncUnitStatuses(active,el,b.time+1.1);const eight=[row.children.length,!!row.querySelector('.status-more'),panel.querySelectorAll('li').length];
     syncUnitStatuses(active,el,b.time+2.1);const seven=[row.children.length,!!row.querySelector('.status-more'),panel.querySelectorAll('li').length];
     return {keep,stable,focus,eight,seven,panelMounted:panel.isConnected};
    });
    assert(transitions.keep&&transitions.stable&&transitions.focus&&transitions.panelMounted);assert.deepEqual(transitions.eight,[8,false,8]);assert.deepEqual(transitions.seven,[7,false,7]);
    await page.keyboard.press('Escape');assert.equal(await panel.count(),0);
    assert.deepEqual(errors,[]);
    console.log(width+'px p'+(fixture.stage+1)+': '+data.count+' real statuses, seven badges plus count, touch/keyboard detail all sources and stable 10→8→7');
   }
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
