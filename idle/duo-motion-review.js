'use strict';
(() => {
 const get = id => document.getElementById(id);
 const ids = ['ember','paladin'], names = ['烬火祭司','圣骑士'];
 const modes = [...document.querySelectorAll('[data-mode]')];
 const actors = [...document.querySelectorAll('.ground .sprite')];
 const strip = get('strip'), seek = get('seek'), play = get('play'), notice = get('notice');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const ms=t=>Math.round(t*1000);
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const joint=(a,b)=>a*b/gcd(a,b);
 let mode, marks, duration, periods, time=0, last=0, raf=0, revision=0, shown=[];
 let playing=!reduced.matches, loaded=false;

 const idleFrame = id => ({
  src:'assets/heroes/' + id + '-motion.webp?e1', cols:PaperGrid.cols, rows:PaperGrid.rows, cell:2, pose:'idle'
 });
 function draw(sprite, frame) {
  const {src, cols, rows, cell} = frame;
  if (sprite.dataset.src !== src) {
   sprite.style.backgroundImage = 'url("' + src + '")';
   sprite.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
   sprite.dataset.src = src;
  }
  if(sprite.dataset.cell===String(cell)&&sprite.dataset.pose===frame.pose)return;
  const x = cols === 1 ? 0 : (cell % cols) * 100 / (cols - 1);
  const y = rows === 1 ? 0 : Math.floor(cell / cols) * 100 / (rows - 1);
  sprite.style.backgroundPosition = x + '% ' + y + '%';
  sprite.dataset.cell = cell;
  sprite.dataset.pose = frame.pose;
 }
 function render() {
  const frames=ids.map(id=>PaperDuo.frame(id,mode,time));
  const cells=frames.map(frame=>frame?.cell??-1);
  const walk=mode==='walk';
  actors.forEach((sprite,i)=>draw(sprite,frames[i]??idleFrame(ids[i])));
  if(cells.some((cell,i)=>shown[i]!==cell)){
   strip.querySelectorAll('button[data-cell]').forEach(b=>{
    const i=walk?Number(b.dataset.role):0;
    b.setAttribute('aria-pressed',String(Number(b.dataset.cell)===cells[i]));
   });
   shown=cells;
  }
  const stamp=(Math.floor(time*100+1e-7)/100).toFixed(2);
  get('current').textContent=stamp;
  seek.value=Math.floor(time*1000+1e-7);
  seek.setAttribute('aria-valuetext',stamp+' 秒，'+(walk
   ?cells.map((cell,i)=>names[i]+'第 '+(cell+1)+' 帧').join('，')
   :cells[0]<0?'待机':'第 '+(cells[0]+1)+' 帧'));
 }
 function tick(now) {
  if(last)time=(time+(now-last)*Number(get('speed').value)/1000)%duration;
  last=now;render();
  raf=requestAnimationFrame(tick);
 }
 function run(on) {
  playing=on;
  const word=on?'暂停':'播放';
  play.title=word+'（空格）';
  play.setAttribute('aria-label',word);
  get('glyph').setAttribute('d',on?'M4 2H8V18H4ZM12 2H16V18H12Z':'M5 2 18 10 5 18Z');
  cancelAnimationFrame(raf);
  last=0;
  if(on&&loaded&&!document.hidden)raf=requestAnimationFrame(tick);
 }
 function inspect(t) {run(false);time=t;render()}
 function step(delta) {
  if(!marks)return;
  const millisecond=time*1000;
  const next=delta>0?marks.find(t=>t>millisecond+1e-5):marks.findLast(t=>t<millisecond-1e-5);
  inspect((next??(delta>0?marks[0]:marks.at(-1)))/1000);
 }
 function makeButton(t,i,role,sources) {
  const button=document.createElement('button'), walk=mode==='walk';
  button.type='button';button.dataset.cell=i;
  if(walk)button.dataset.role=role;
  const caption=document.createElement('strong'), stamp=document.createElement('small');
  const beats=walk?(role===1?['踏地','压盾','贴地过步']:['落脚','承重','过步']):['起手','蓄势','前挥','出手','收势'];
  const label=beats[walk?i%3:i];
  caption.textContent=label;stamp.textContent=t.toFixed(2)+'s';
  button.setAttribute('aria-label',(walk?names[role]+'，':'')+'第 '+(i+1)+' 帧，'+label+'，'+t.toFixed(2)+' 秒');
  button.append(caption);
  (walk?[ids[role]]:ids).forEach(id=>{
   const frame=PaperDuo.frame(id,mode,t), sprite=document.createElement('span');
   sources.add(frame.src);
   sprite.className='sprite';sprite.setAttribute('aria-hidden','true');draw(sprite,frame);
   button.append(sprite);
  });
  button.append(stamp);
  button.onclick=()=>inspect(t);
  return button;
 }
 async function select(kind) {
  const rev=++revision;
  loaded=false;run(playing);
  mode=kind;time=0;shown=[];
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  const walk=mode==='walk', plans=ids.map(id=>PaperDuo.times(id,mode));
  periods=plans.map(times=>ms(times.at(-1)));
  const span=walk?periods.reduce(joint):periods[0];
  duration=span/1000;
  seek.max=span;
  get('total').textContent=duration.toFixed(2);
  get('summary').textContent=walk?'两种步态':'普攻 · '+(plans[0].length-1)+' 帧';
  get('hint').textContent=walk?'各自循环 · 同一播放时钟':'0.30 秒出手 · 0.67 秒收势';
  const sources=new Set(walk?[]:ids.map(id=>idleFrame(id).src));
  const steps=new Set();
  strip.classList.toggle('is-walk',walk);
  strip.replaceChildren();
  if(walk){
   plans.forEach((times,i)=>{
    const [label,panel,belt]=['h3','section','div'].map(tag=>document.createElement(tag));
    const meta=document.createElement('small'), name=document.createElement('strong');
    label.className='cycle-label';panel.className='cycle-row';belt.className='cycle-frames';
    name.textContent=names[i];meta.textContent=(periods[i]/1000).toFixed(2)+' 秒 / 圈';
    label.append(name,meta);panel.append(label,belt);
    belt.style.setProperty('--count',times.length-1);
    times.slice(0,-1).forEach((t,k)=>{
     for(let n=ms(t);n<span;n+=periods[i])steps.add(n);
     belt.append(makeButton(t,k,i,sources));
    });
    strip.append(panel);
   });
  }else{
   strip.style.setProperty('--count',plans[0].length-1);
   plans[0].slice(0,-1).forEach((t,i)=>{steps.add(ms(t));strip.append(makeButton(t,i,0,sources))});
  }
  marks=[...steps].sort((a,b)=>a-b);
  render();notice.hidden=false;notice.textContent='正在展开画页…';
  try {
   await Promise.all([...sources].map(src=>{
    const img=new Image();img.src=src;return img.decode();
   }));
   if(revision!==rev)return;
   loaded=true;notice.hidden=true;run(playing);
  }catch{
   if(revision===rev){run(false);notice.textContent='动作图集未加载，点击上方动作重试。'}
  }
 }
 function fail() {
  notice.hidden=false;notice.textContent='动作预览暂时无法打开，请刷新后重试。';run(false);
 }
 if(typeof PaperDuo==='undefined'||typeof PaperSize==='undefined'||typeof PaperGrid==='undefined')return fail();
 actors.forEach((el,i)=>el.closest('figure').style.setProperty('--scale',PaperSize[ids[i]]));
 modes.forEach(button=>button.onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('mode',button.dataset.mode);
  if(/^https?:$/.test(location.protocol))history.replaceState(null,'',url);
  select(button.dataset.mode).catch(fail);
 });
 get('prev').onclick=()=>step(-1);
 get('next').onclick=()=>step(1);
 play.onclick=()=>run(!playing);
 seek.oninput=()=>inspect(Number(seek.value)/1000);
 document.addEventListener('visibilitychange',()=>run(playing));
 reduced.addEventListener('change',e=>{if(e.matches)run(false)});
 // Pointer selections should not trap Space on a frame. Keep keyboard focus intact.
 document.addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur()});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select'))return;
  if(e.code==='Space'&&!e.target.matches('button,a')){e.preventDefault();run(!playing)}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 });
 select(new URLSearchParams(location.search).get('mode')==='walk'?'walk':'basic').catch(fail);
})();
