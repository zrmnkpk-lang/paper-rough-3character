'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--allow-file-access-from-files']});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
   const report=await page.evaluate(()=>{
    const heroes=['blossom','paladin','cleric','druid','bard','alchemist'],results={};
    for(const id of heroes){
     r=P.startSquad(id,[id,'hunter','ember']);r.enemySeed=23;field(true);cancelAnimationFrame(tick);
     const a=b.units[0],team=b.units.filter(q=>q.ally),foes=b.units.filter(q=>!q.ally);
     for(const q of b.units)Object.assign(q,{hp:8000,max:10000,cd:200,skill:200,rage:0,reach:20,nextGuard:200});
     Object.assign(a,{x:2.6,y:4.45,skills:[4,4,4]});
     team.slice(1).forEach((q,i)=>Object.assign(q,{x:i?3.9:1.1,y:i?4.1:4.75}));
     foes.forEach((q,i)=>Object.assign(q,{x:2.65+i*.17,y:[3.26,2.76,1.06][i]}));
     if(id==='blossom')foes[0].sleepImmune=true;
     if(id==='druid')foes[0].rootImmune=true;
     if(id==='paladin')team[1].wounded=30;
     if(id==='cleric'){team[1].hp=team[1].max;team[2].hp=team[2].max;}
     const log=[],props=[],frames={},labels=new Set();
     const add=PaperBattleInk.add,orig={};
     const isolated=document.createElement('canvas');isolated.width=128;isolated.height=128;
     const canvas=isolated.getContext('2d',{willReadFrequently:true}), wanted=/^(blossom-sleep|druid-vines|paladin-(dome|ward-keep|release-group)|cleric-(prayer-thread|regen|release-group)|bard-(chord|note)|alchemy-(bomb|blast))/;
     for(const name of ['grove','support','bard','alchemy']){
      orig[name]=PaperLiveInk[name];
      PaperLiveInk[name]=(g,f)=>{
       if(wanted.test(f.cue)&&((Math.round(b.time*20)%3)===1)){
        // Reuse the actual module in an isolated raster at the exact live phase.
        canvas.clearRect(0,0,128,128);
        canvas.save();
        const delta=(p)=>[64+(p[0]-f.p[0])*.42,89+(p[1]-f.p[1])*.42];
        orig[name](canvas,{...f,body:80,p:[64,89],from:delta(f.from),to:delta(f.to),rX:48,rY:24});
        canvas.restore();
        const pixels=canvas.getImageData(0,0,128,128).data;
        let covered=0,h=2166136261;
        for(let k=3;k<pixels.length;k+=4)if(pixels[k]>30){covered++;h=Math.imul(h^(k+pixels[k]),16777619);}
        if(covered>1)(frames[f.cue]??=new Set()).add(h);
       }
       return orig[name](g,f);
      };
     }
     PaperBattleInk.add=(board,f)=>{
      if(wanted.test(f.cue))props.push({cue:f.cue,t:f.t,end:f.end,key:f.key,p:f.p,from:f.from,to:f.to,bonus:f.bonus,active:f.active});
      return add(board,f);
     };
     function run(limit){
      while(b.time<limit-1e-8){
       b.step();log.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const f of present)f.follow?.();
       for(const node of document.querySelectorAll('.cast-name.ult'))if(Number(node.dataset.actor)===a.key)labels.add(node.textContent.trim());
      }
     }
     run(.1);a.cd=0;a.rage=100;run(.4);a.cd=200;run(id==='cleric'?10.7:7);
     const count=(cue)=>props.filter(f=>f.cue===cue);
     const unique=(kind)=>log.filter(e=>e.kind===kind&&e.u===a.key);
     const ev=unique('ult')[0];
     const start=count(id==='druid'?'druid-vines-release':'blossom-sleep')[0];
     const followsCast=!!start&&xy(ev.src).every((v,i)=>Math.abs(v-start.p[i])<1e-7);
     let expected={};
     if(id==='blossom')expected={followsCast,sleeps:count('blossom-sleep-target').length,pollen:count('blossom-sleep-pollen').length,events:unique('sleep').length};
     if(id==='druid')expected={followsCast,vines:count('druid-vines').length,strains:count('druid-vines-strain').length,hits:unique('hit').filter(e=>e.dot).length};
     if(id==='paladin')expected={dome:count('paladin-dome').length,hold:count('paladin-ward-keep').length,expired:count('paladin-ward-keep').every(f=>!f.active?.())};
     if(id==='cleric')expected={aura:count('cleric-regen').length,ribbon:count('cleric-prayer-thread').length,healing:count('cleric-regen-pulse').length,actual:log.filter(e=>e.u===a.key&&e.action==='ult'&&e.delta>0).length};
     if(id==='bard'){
      expected={beats:count('bard-chord-beat').length,pulses:new Set(unique('bardNote').map(e=>e.at)).size,ends:count('bard-chord-coda').length,norm:count('bard-chord-coda')[0]?.bonus};
      a.rage=100;a.cd=0;run(7.17);a.cd=200;
      // Trigger a real interrupt using the game's own enemy hard-control path.
      const stunner=foes.find(q=>P.enemies.cards[q.id]?.skill.kind==='stun');
      if(stunner){Object.assign(stunner,{cd:0,skill:0,power:1,x:a.x,y:a.y-.3});run(7.75);}
      expected.abort=!!stunner&&count('bard-chord-coda').some(f=>f.bonus===1);
     }
     if(id==='alchemist')expected={release:count('alchemy-bomb').length,blast:count('alchemy-blast').length,contact:count('alchemy-blast-contact').length,
      hits:unique('hit').filter(e=>e.action==='ult'&&!e.dot).length,land:Math.abs(count('alchemy-blast')[0]?.t-unique('alchemyBlast')[0]?.at)<.051};
     results[id]={expected,labels:[...labels],title:skillNames(a,'ult'),skills:unique('ult').length,frames:Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,v.size]))};
     PaperBattleInk.add=add;Object.assign(PaperLiveInk,orig);
    }
    return results;
   });
   const {blossom,paladin,cleric,druid,bard,alchemist}=report;
   assert.deepEqual(blossom.expected,{followsCast:true,sleeps:2,pollen:2,events:2});
   assert(druid.expected.followsCast&&druid.expected.vines===2&&druid.expected.strains===druid.expected.hits&&druid.expected.hits>3,JSON.stringify(druid));
   assert.deepEqual(paladin.expected,{dome:2,hold:2,expired:true});
   assert(cleric.expected.aura===3&&cleric.expected.ribbon===3&&cleric.expected.healing===cleric.expected.actual&&cleric.expected.actual>5,JSON.stringify(cleric));
   assert(bard.expected.beats===bard.expected.pulses&&bard.expected.pulses===7&&bard.expected.ends===1&&bard.expected.norm===0,JSON.stringify(bard));
   assert.deepEqual(alchemist.expected,{release:1,blast:1,contact:2,hits:2,land:true});
   const keys={blossom:['blossom-sleep','blossom-sleep-pollen'],druid:['druid-vines-release','druid-vines-strain'],paladin:['paladin-dome','paladin-ward-keep'],cleric:['cleric-prayer-thread','cleric-regen'],bard:['bard-chord-beat','bard-chord-coda'],alchemist:['alchemy-bomb','alchemy-blast','alchemy-blast-contact']};
   for(const [id,cues] of Object.entries(keys)){
    assert(report[id].skills>=1,JSON.stringify(report[id]));
    assert(report[id].labels.includes(report[id].title),id+' preserved cast prompt: '+JSON.stringify(report[id]));
    for(const cue of cues)assert(report[id].frames[cue]>=(width===1440?2:1),cue+': '+JSON.stringify(report[id]));
   }
   assert.deepEqual(errors,[]);
   console.log(width+'px: six real ultimates; moving native pixels, actual received effects only, exact wards/ticks/one note beat; live game and reduced motion verified.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
