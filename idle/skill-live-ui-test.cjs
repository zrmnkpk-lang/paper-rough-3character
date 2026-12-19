'use strict';
// NODE_PATH=/path/to/node_modules CHROME=/path/to/chromium node skill-live-ui-test.cjs
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const Wave=require('./ember-wave.js');
const path=require('node:path');
const {chromium}=require('playwright');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml'};
const host=http.createServer((req,res)=>{
 const f=path.resolve(__dirname,'.'+new URL(req.url,'http://localhost').pathname);
 if(!f.startsWith(__dirname+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
for(const [from,to,dir] of [[12,86,1],[88,14,-1]]){
 const run=Wave.outsideWave({src:[from,45],dst:[to,45],width:40,seconds:.75},1440,900);
 assert.ok(dir===1?run.dst[0]>100:run.dst[0]<0);
 assert.ok(Math.abs((run.dst[0]-from)/run.seconds-(to-from)/.75)<1e-8);
 for(const w of [0,.5,1])assert.ok(dir*Wave.backwardTilt(dir,w,-1)<-.3);
}
(async()=>{
 await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const viewport of [{width:1440,height:950},{width:390,height:844}]){
   const page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+host.address().port+'/index.html?balance=official');
   const row=await page.evaluate(()=>{
    r=P.startSquad('ember',['ember','druid','blossom']);
    field(true);cancelAnimationFrame(tick);
    const [a,...others]=b.units, foes=others.filter(u=>!u.ally),q=foes[0],v=foes[1];
    const src={x:1.74,y:5},dst={x:1.74,y:0};
    const now=(at)=>{visual=at;paint();sync();for(const effect of present)effect.follow?.()};
    feedback({kind:'firewave',u:a.key,v:q.key,action:'ult',at:0,src,dst,width:4,travel:.64,delayed:true});
    now(.28);
    const front=document.querySelector('[data-ember-fx=wave]'),board=front.parentElement;
    const pixels=front.getContext('2d').getImageData(0,0,front.width,front.height).data;
    let flame=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>135&&pixels[i+3]>65)flame++;
    const brect=document.querySelector('.board').getBoundingClientRect(),wrect=board.getBoundingClientRect();
    const toWorld=x=>(brect.left-wrect.left+x*brect.width/100)/wrect.width*100;
    const movement=+front.dataset.front,screenLeft=toWorld(xy(src)[0]),screenRight=toWorld(xy(dst)[0]),exitTime=+front.dataset.exitTime;
    now(.64);
    const battleEdge=+front.dataset.front;
    now(exitTime-.02);
    const exited=+front.dataset.front>100,sceneWide=wrect.width===innerWidth;
    now(exitTime+.52);
    const cleaned=!front.isConnected;
    now(.66);
    const hit={u:a.key,v:q.key,action:'ult',kind:'hit',at:.70,src:a,dst:q,amount:6,delta:-6,delayed:true,projectileResolved:true};
    feedback(hit);feedback({...hit,v:v.key,dst:v,dot:true});
    now(.72);
    const impact=[...board.querySelectorAll('[data-ember-fx=impact]')].length;
    const rim=document.querySelector('#u'+q.key).classList.contains('ember-rim');
    Object.assign(q,{burnStacks:2,weakness:7,sleep:5});
    Object.assign(v,{taunt:3,stun:1});
    now(.67);
    const status=q=>document.querySelector('#u'+q.key+' .unit-statuses');
    const first=status(q);
    const second=status(v);
    const badges=[...first.children].map(n=>n.dataset.status);
    const short=second.children.length;
    const unique=[...first.children].every(n=>n.getBoundingClientRect().width>0);
    feedback({kind:'fireball',u:a.key,v:q.key,action:'skill',delayed:true,at:1,src,dst:q,travel:.31});
    feedback({kind:'fireball',u:a.key,v:v.key,action:'skill',delayed:true,at:1,src,dst:v,travel:.31});
    now(1.09);
    const missiles=document.querySelectorAll('[data-spell=fireball]').length;
    Object.assign(q,{burnStacks:0,weakness:0,sleep:0});
    now(1.10);

    feedback({kind:'burn',u:a.key,v:q.key,action:'basic',delayed:true,at:1.15,src,dst:q});
    now(1.22);
    const emberSignatures=[...board.querySelectorAll('.live-skill-art')].map(i=>i.dataset.skillFx).sort();
    r=P.startSquad('cleric',['cleric','paladin','nightwatch']);field(true);cancelAnimationFrame(tick);
    const cleric=b.units.find(u=>u.id==='cleric'),target=b.units.find(u=>!u.ally);
    const prep={kind:'hit',u:cleric.key,v:target.key,action:'leader',at:30,amount:50,delta:-50,src:cleric,dst:target};
    const before=shown[target.key].hp;
    feedback(prep);
    const states=[];
    for(const t of [30.11,30.44,30.71]){
     now(t);const sword=document.querySelector('.live-skill-cleric-verdict');
     states.push([+sword.dataset.fxFrame,sword.style.top,shown[target.key].hp]);
    }
    const stunnedTarget=b.units.filter(u=>!u.ally)[1],guard=b.units.find(u=>u.id==='nightwatch');
    const act={u:guard.key,v:guard.key,action:'leader',at:32,src:guard,dst:guard};
    feedback({...act,kind:'leader'});
    feedback({...act,kind:'taunt',v:stunnedTarget.key,dst:stunnedTarget});
    now(32.28);
    const taunt=[...document.querySelectorAll('[data-skill-fx^=nightwatch]')].map(x=>x.dataset.skillFx).sort();
    return {flame,impact,rim,movement,battleEdge,exitTime,exited,sceneWide,cleaned,screenLeft,screenRight,badges,short,unique,missiles,emberSignatures,states,before,taunt,cleared:first.children.length,width:document.documentElement.scrollWidth};
   });
   assert.ok(row.flame>200);assert.equal(row.impact,1);assert.equal(row.rim,true);
   // The CSS inline position is the start anchor; Web Animations drives the actual front.
   assert.ok(row.screenLeft<row.movement&&row.movement<row.screenRight);
   assert.ok(Math.abs(row.battleEdge-row.screenRight)<1);assert.ok(row.exitTime>.64&&row.exited&&row.sceneWide&&row.cleaned);
   assert.deepEqual(row.badges,['sleep','weakness','burn']);assert.equal(row.short,2);assert.equal(row.unique,true);
   assert.equal(row.missiles,2);assert.equal(row.cleared,0);assert.deepEqual(row.emberSignatures,['ember-smolder']);assert.deepEqual(row.states.map(s=>s[0]),[1,2,3]);assert.deepEqual(row.states.map(s=>s[2]),[row.before,row.before,row.before-50]);assert.ok(+row.states[0][1].slice(0,-1)<+row.states[1][1].slice(0,-1));assert.deepEqual(row.taunt,['nightwatch-leader','nightwatch-opening-mark']);assert.equal(row.width,viewport.width);assert.deepEqual(errors,[]);
   await page.close();
   console.log('skill delivery, status row, and fire wave UI',viewport.width,'PASS');
  }
 }finally{await browser.close();host.close()}
})().catch(e=>{host.close();console.error(e);process.exitCode=1});
