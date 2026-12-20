// GAME_URL=http://127.0.0.1:8000/idle/ CHROME=/path/to/chromium node idle/adventure-bed-test.cjs
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const story=require('./adventure-bed.js'),s=story.render(),sr=story.sampleRate;
for(const channel of [s.left,s.right]){
 assert.equal(channel.length,Math.round(61.44*sr));
 let peak=0,sum=0,mindB=0,maxdB=-100;
 for(let i=0;i<channel.length;i+=sr){let sq=0,n=Math.min(sr,channel.length-i);
  for(let k=i;k<i+n;k++){sq+=channel[k]**2;peak=Math.max(peak,Math.abs(channel[k]));}
  const dB=10*Math.log10(sq/n);mindB=Math.min(mindB,dB);maxdB=Math.max(maxdB,dB);sum+=sq;
 }
 const rms=10*Math.log10(sum/channel.length);
 assert.ok(peak<.29&&rms>-38&&rms<-26&&mindB>-51&&maxdB<-19);
 const steps=[];for(let j=1;j<channel.length;j+=17)steps.push(Math.abs(channel[j]-channel[j-1]));steps.sort((a,b)=>a-b);
 assert.ok(Math.abs(channel[0]-channel.at(-1))<steps[Math.floor(.95*steps.length)]);
}
const url=process.env.GAME_URL||'http://127.0.0.1:8000/idle/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
try{
 for(const [width,height,lang] of [[1280,800,'index.html'],[390,844,'en.html']]){
  const touch=width<500,context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const page=await context.newPage(),fetches=[],errors=[];
  await page.addInitScript(()=>{
   window.audioQA={loops:[],meter:null};
   const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop)audioQA.loops.push(this.buffer.duration);return start.apply(this,args);
   };
   AudioNode.prototype.connect=function(...args){
    if(args[0] instanceof AudioDestinationNode){
     audioQA.meter=this.context.createAnalyser();audioQA.meter.fftSize=2048;connect.call(this,audioQA.meter);
    }
    return connect.apply(this,args);
   };
   audioQA.rms=()=>{if(!audioQA.meter)return 0;const a=new Float32Array(2048);audioQA.meter.getFloatTimeDomainData(a);
    return Math.sqrt(a.reduce((v,x)=>v+x*x,0)/a.length);};
  });
  page.on('request',req=>{if(/assets\/audio-v1\//.test(req.url()))fetches.push(req.url().split('/').at(-1))});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(new URL(lang,url).href);
  const cmd=s=>page.locator('[data-cmd="'+s+'"]').first()[touch?'tap':'click']();
  assert.deepEqual(await page.evaluate(()=>audioQA.loops),[]);
  await cmd('settings');
  await page.waitForFunction(()=>audioQA.loops.length===1&&audioQA.rms()>.001);
  await page.locator('[data-sound-mute]').check();await page.waitForTimeout(1100);
  assert.ok(await page.evaluate(()=>audioQA.rms()<.0001&&JSON.parse(localStorage.getItem('paper-dawn/audio-v1')).muted));
  await page.locator('[data-sound-mute]').uncheck();await page.waitForFunction(()=>audioQA.rms()>.001);
  await cmd('close');await cmd('open-book');await cmd('enter-tavern');
  await page.waitForSelector('.tavern-hero');await page.waitForTimeout(550);
  assert.deepEqual(await page.evaluate(()=>audioQA.loops),[61.44]);
  assert.ok(!fetches.some(f=>['desk.mp3','forest.mp3','tavern.mp3','battle.mp3'].includes(f)));
  const offers=await page.locator('.tavern-hero').evaluateAll(els=>els.map(e=>e.dataset.hero));
  for(const id of offers.slice(0,3)){await cmd('focus:'+id);await cmd('toggle-pick:'+id);}
  await cmd('depart');await page.waitForSelector('[data-cmd="fight"]',{timeout:20000});
  assert.deepEqual(await page.evaluate(()=>audioQA.loops),[61.44]);assert.ok(!fetches.includes('battle.mp3'));
  await cmd('fight');await page.waitForFunction(()=>audioQA.loops.length>=2);
  assert.equal(fetches.filter(x=>x==='battle.mp3').length,1);
  assert.deepEqual(errors,[]);console.log(lang,width,'one uninterrupted loop through tavern and deploy; mute, combat transition OK',fetches);
  await context.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
