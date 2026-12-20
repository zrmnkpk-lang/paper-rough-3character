'use strict';
// An original miniature for gut-strung lute, bowed open strings and an occasional
// struck psaltery harmonic. Render once at a modest rate: one looping source,
// no scene timers, network requests, microphone, voice or third-party samples.
const PaperAdventureBed=(()=>{
 const SR=22050, tick=.32, bars=16, N=Math.round(SR*tick*12*bars), tau=Math.PI*2;
 const lut=Float32Array.from({length:8192},(_,i)=>Math.sin(tau*i/8192));
 const sin=cycle=>lut[Math.floor(cycle*8192)&8191];
 const frequency=m=>440*Math.pow(2,(m-69)/12);
 function noise(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1;};}
 const chords=[[50,57,65],[48,55,64],[43,55,62],[50,57,65],
  [46,53,62],[48,55,64],[43,50,59],[45,52,64],
  [50,57,65],[53,60,65],[48,55,64],[43,50,59],
  [46,53,62],[48,55,64],[45,52,64],[50,57,62]];
 // The rising fourth is answered a phrase later, then resolves quietly to D.
 // Each number is a written note, not an endlessly randomized arpeggiator.
 const phrases=[
  [[2,69],[5,72],[8.4,74]],[[1,76],[5.5,72]],[[2,71],[6,69]],[[1,65],[4,67],[7,69]],
  [[2,65],[7.5,69]],[[1,67],[5,64],[9,62]],[[3,62],[6.5,67]],[],
  [[1.5,69],[4.5,72],[7.3,74]],[[1,77],[4.8,76],[8,72]],[[1.4,67],[6,64]],[[2.5,67],[7,71]],
  [[1,74],[5,69]],[[2,67],[8,64]],[[1.5,69],[5,64]],[[2,62]]];
 const patterns=[[[0,0],[4,1],[7.5,2]],[[0,0],[3,2],[8,1]],[[0,0],[5.8,1]],[[0,0],[3,1],[8,2]]];
 function render(){
  const left=new Float32Array(N),right=new Float32Array(N),cache=new Map(),rnd=noise(17063);
  function string(note,kind){
   const key=note+kind;if(cache.has(key))return cache.get(key);
   const bowed=kind==='bow',silver=kind==='silver',lead=kind==='lead';
   const seconds=bowed?5.75:silver?3.2:2.9,L=Math.round(seconds*SR),out=new Float32Array(L);
   const f=frequency(note),r=noise(2917+note);let prev=0;
   // Upper partials lose energy first; the two courses of the lute are tuned
   // slightly apart. A quiet wooden-body thump is confined to the pick onset.
   const levels=bowed?[1,.32,.21,.09]:silver?[1,.24,.13,.10]:[1,.59,.25,.17,.11,.05];
   for(let h=0;h<levels.length;h++){
    const partial=silver?[1,2.008,3.017,4.23][h]:h+1;
    const step=f*partial/SR;const damp=Math.exp(-(bowed?.22:silver?1.5+h*.65:(lead?1.64:1.9)+h*1.35)/SR);
    let amp=levels[h],p=h*.13,q=p;
    for(let j=0;j<L;j++){out[j]+=amp*(.75*sin(p)+.25*sin(q));p+=step;q+=step*(bowed?1.0014:1.0022);amp*=damp;}
   }
   for(let j=0;j<L;j++){const t=j/SR;
    let env=bowed?Math.min(1,t/.88,(seconds-t)/1.3):Math.min(1,t/(silver?.012:.006),(seconds-t)/.08);
    if(bowed)env*=.91+.09*sin(.41*t);
    if(!bowed&&t<.06){const n=r();out[j]+=(n-prev)*.09*Math.pow(1-t/.06,3)+.14*sin(108*t)*(1-t/.06);prev=n;}
    out[j]*=env;
   }
   cache.set(key,out);return out;
  }
  function play(at,note,kind,level,pan){
   const x=string(note,kind),p=Math.round(at*SR),l=Math.sqrt((1-pan)/2)*level,r=Math.sqrt((1+pan)/2)*level;
   for(let j=0;j<x.length;j++){const i=(p+j)%N;left[i]+=x[j]*l;right[i]+=x[j]*r;}
  }
  for(let bar=0;bar<bars;bar++){
   const base=bar*12*tick,chord=chords[bar];
   for(const [t,k] of patterns[bar%4])play(base+(t+.055)*tick,chord[k],'lute',(k?.059:.074)*(1+rnd()*.075),-.29+.09*k);
   for(const [t,n] of phrases[bar])play(base+t*tick,n,'lead',.076*(1+rnd()*.12),.26+rnd()*.12);
   if(bar%2===0)play(base+.08,chord[0]-12,'bow',.035,-.04);
   if([3,9,15].includes(bar))play(base+tick*9.4,[81,84,81][[3,9,15].indexOf(bar)],'silver',.016,.55);
  }
  // Soft cross-room reflections from dry buffers; wrap the tails into the
  // opening instead of going silent at a loop boundary.
  const dl=left.slice(),dr=right.slice();
  for(const [secs,g] of [[.043,.13],[.087,.10],[.159,.063],[.239,.041],[.373,.026],[.547,.016]]){
   const delay=Math.round(secs*SR);let k=N-delay;
   for(let i=0;i<N;i++){left[i]+=dr[k]*g;right[i]+=dl[k]*g;if(++k===N)k=0;}
  }
  // Air through a shutter: low, unpitched and never shaped by a vocal tract.
  // Match the noise state around the seam with a short circular crossfade.
  function texture(len,seed){
   const overlap=4096,out=new Float32Array(len+overlap),r=noise(seed);
   let low=0,high=0;
   for(let j=0;j<out.length;j++){
    const a=r();low+=.022*(a-low);high+=.13*(a-high);
    const phase=(j%len)/len;
    out[j]=(low*.12+(high-low)*.013)*(.65+.19*sin(phase*2)+.10*sin(phase*5+.2));
   }
   for(let j=0;j<overlap;j++){const u=j/overlap;out[j]=out[j+len]*(1-u)+out[j]*u;}
   return out.subarray(0,len);
  }
  const wind=texture(Math.round(N/4),6209);
  for(let i=0;i<N;i++){left[i]+=wind[i%wind.length];right[i]+=.86*wind[(i+241)%wind.length];}
  return {left,right};
 }
 // Synthesize outside the main thread on the first real sound interaction.
 // Reusing previews never repeats synthesis or retains a second stereo buffer.
 const scriptURL=typeof document!=='undefined'?document.currentScript?.src:null;
 let pending=null;const buffers=new WeakMap();
 function prepare(){
  if(!pending)pending=new Promise(resolve=>{
   let worker;
   const fallback=()=>{worker?.terminate();setTimeout(()=>resolve(render()),0);};
   try{
    if(!scriptURL||typeof Worker==='undefined')return fallback();
    worker=new Worker(scriptURL);
    worker.onmessage=e=>{worker.terminate();resolve(e.data);};
    worker.onerror=fallback;worker.postMessage('render');
   }catch{fallback();}
  }).finally(()=>{pending=null;});
  return pending;
 }
 function buffer(ctx){
  if(!buffers.has(ctx))buffers.set(ctx,prepare().then(({left,right})=>{
   const buf=ctx.createBuffer(2,left.length,SR);
   buf.getChannelData(0).set(left);buf.getChannelData(1).set(right);return buf;
  }));
  return buffers.get(ctx);
 }
 function mount(ctx,destination){
  const room=ctx.createGain(),warm=ctx.createGain(),wall=ctx.createBiquadFilter(),reflection=ctx.createDelay(.1);
  room.gain.value=0;warm.gain.value=0;wall.type='lowpass';wall.frequency.value=540;wall.Q.value=.34;reflection.delayTime.value=.047;
  room.connect(destination);wall.connect(reflection);reflection.connect(warm);warm.connect(room);
  let src=null,ended=false;
  const disconnect=()=>{src?.disconnect();room.disconnect();warm.disconnect();wall.disconnect();reflection.disconnect();};
  buffer(ctx).then(buf=>{
   if(ended||ctx.state==='closed')return;
   src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
   src.connect(room);src.connect(wall);src.onended=disconnect;src.start();
  });
  return {set(id){
   if(ended)return;
   // Same performance throughout. The tavern is just a timber-room reflection:
   // no fireplace snaps, glasses, clock ticks, whispers or incidental voices.
   room.gain.setTargetAtTime(id==='battle'?0:1,ctx.currentTime,id==='battle'?.14:.28);
   warm.gain.setTargetAtTime(id==='tavern'?.21:0,ctx.currentTime,.42);
  },stop(){
   if(ended)return;ended=true;
   room.gain.setTargetAtTime(0,ctx.currentTime,.032);
   if(src)src.stop(ctx.currentTime+.18);else disconnect();
  }};
 }
 return {render,mount,sampleRate:SR};
})();
if(typeof module!=='undefined')module.exports=PaperAdventureBed;
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=e=>{if(e.data!=='render')return;const p=PaperAdventureBed.render();self.postMessage(p,[p.left.buffer,p.right.buffer]);};
}
