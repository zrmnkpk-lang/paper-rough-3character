'use strict';
const assert=require('node:assert/strict'), path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,950],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   const issues=[];page.on('pageerror',e=>issues.push(e.message));
   const home=process.env.LIVE_VFX_URL||pathToFileURL(path.join(__dirname,'index.html')).href+'?balance=official';
   await page.goto(home);
   const observed=await page.evaluate(()=>{
    const report={};
    function scene(id){
     r=P.startSquad(id,[id,...['paladin','hunter','druid','ember'].filter(x=>x!==id).slice(0,2)]);
     field(true);cancelAnimationFrame(tick);
     const [_1,_2,_3,...foes]=b.units;
     const [lead,...team]=b.units.filter(u=>u.ally);
     Object.assign(lead,{x:2.6,y:3.4,cd:200,skill:200,skills:[5,5,5]});
     team.forEach((u,i)=>Object.assign(u,{x:2+i*.64,y:3.7,cd:200,skill:200,stun:200}));
     foes.forEach((u,i)=>Object.assign(u,{x:2.45+i*.45,y:1.8+i*.32,hp:9999+i*100,max:10000+i*100,cd:200,skill:200,stun:200}));
     const cues=new Set(),events=[],strong={},peak={};
     function advance(end){
      while(b.time<end-1e-7){
       b.step();events.push(...b.events);b.events.forEach(feedback);visual=b.time;paint();sync();for(const prop of present)prop.follow?.();
       const canvas=document.querySelector('.battle-ink');
       const active=canvas?.dataset.inkCues?.split(' ').filter(Boolean)||[];
       for(const cue of active)cues.add(cue);
       if(active.length&&Math.round(b.time*20)%4===1){
        const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        let n=0;for(let j=3;j<data.length;j+=36)if(data[j]>70)n++;
        for(const cue of active)peak[cue]=Math.max(peak[cue]||0,n);
       }
       if(id==='druid'&&active.includes('druid-thorn-aura')&&!strong.thorn&&b.time>1.15){
        const context=canvas.getContext('2d'),rct=canvas.getBoundingClientRect(),board=document.querySelector('.board').getBoundingClientRect();
        const p=xy(lead),x=(board.left+board.width*p[0]*.01-rct.left)*canvas.width/rct.width,y=(board.top+board.height*p[1]*.01-rct.top)*canvas.height/rct.height;
        const bdy=Math.min(148,Math.max(44,Math.min(.235*board.height,.25*board.width)*(bodySize[lead.id]||1)));
        const sample=context.getImageData(Math.max(0,Math.floor(x-bdy*.51)),Math.max(0,Math.floor(y-bdy*.84)),Math.ceil(bdy*1.02),Math.ceil(bdy*.42)).data;
        let n=0;for(let j=3;j<sample.length;j+=4)if(sample[j]>65)n++;
        strong.thorn=n;
       }
      }
     }
     function cast(typ,sec){
      lead.cd=0;lead.stun=0;lead.skill=typ==='skill'?0:200;lead.rage=typ==='ult'?100:0;
      advance(b.time+sec);
      lead.cd=lead.skill=200;
     }
     return {lead,team,foes,advance,cast,events,cues,strong,peak};
    }
    for(const id of ['druid','warden','paladin','nightwatch','cleric','blossom','hunter','gunslinger','ember']){
     const s=scene(id),{lead,foes,team,advance,cast,events,cues,strong,peak}=s;
     team[0].hp-=200;lead.hp-=150;
     advance(.15);
     cast('skill',1.55);
     const canvas=document.querySelector('.battle-ink');
     const persistent=canvas?.dataset.inkCues;
     advance(2.15);
     cast('ult',2.75);
     if(id==='cleric'){advance(30.9);}
     if(id==='druid'){advance(5.9);}
     if(id==='gunslinger'){for(let n=0;n<4;n++)cast('basic',1.35);}
     report[id]={cues:[...cues],peak,strong,persistent,kinds:events.filter(e=>e.u===lead.key).map(e=>e.kind),hp:foes.map(q=>q.hp)};
    }
    report.width=document.documentElement.scrollWidth;return report;
   });
   const expected={
    druid:['druid-thorn-aura','druid-vines','druid-heal','druid-shield'],
    warden:['warden-stealth','warden-step','warden-execution'],
    paladin:['paladin-ward','paladin-dome','paladin-mend'],
    nightwatch:['nightwatch-opening','nightwatch-mark','nightwatch-quake','nightwatch-quake-hit','nightwatch-shield'],
    cleric:['cleric-skill','cleric-regen','cleric-verdict'],
    blossom:['blossom-weak','blossom-sleep','blossom-sleep-target'],
    hunter:['hunter-haste','hunter-rain','hunter-pierce','hunter-impact'],
    gunslinger:['gunslinger-silver','gunslinger-sniper','gunslinger-impact','gunslinger-overheat'],
    ember:['ember-orb-cast','ember-orb','ember-orb-hit','ember-burn']
   };
   for(const [id,wanted] of Object.entries(expected))for(const cue of wanted){
    assert.ok(observed[id].cues.includes(cue),id+': missing '+cue+'; '+JSON.stringify(observed[id]));
    assert.ok(observed[id].peak[cue]>0,id+': empty '+cue+'; '+JSON.stringify(observed[id]));
   }
   assert.ok(observed.druid.strong.thorn>50,'thorns visible above mid-body '+JSON.stringify(observed.druid));
   assert.ok(observed.druid.persistent.includes('druid-thorn-aura'));
   assert.ok(observed.warden.kinds.includes('teleport')&&observed.warden.kinds.includes('hit'));
   assert.ok(observed.ember.kinds.includes('firewave'));
   assert.equal(observed.width,width);assert.deepEqual(issues,[]);
   await page.close();console.log(width+'px, nine heroes: engine casts, painted pixels, visible shoulder thorns and real Assassin hits verified.');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
