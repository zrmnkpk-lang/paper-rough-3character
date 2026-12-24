'use strict';
(() => {
 const get = id => document.getElementById(id);
 const modes = [...document.querySelectorAll('[data-mode]')];
 const figures = [...document.querySelectorAll('#stage figure')];
 const actors = figures.map(figure => figure.querySelector('.sprite'));
 const stage = get('stage'), strip = get('strip'), seek = get('seek'), play = get('play'), notice = get('notice');
 const current = get('current'), hint = get('hint'), speed = get('speed');
 const pickHero = get('hero'), pickCompare = get('compare');
 const transport = [get('prev'), play, get('next'), seek];
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const ms = seconds => Math.round(seconds * 1000);
 const stamp = t => (Math.floor(t / 10 + 1e-7) / 100).toFixed(2);
 const eps = 1e-5, videoSpan = 2400, idleDwell = 150;
 const basicLabels = ['起手','蓄力','前摇','出手','随势','收势'];
 const walkLabels = ['落脚','承重','过步','落脚','承重','过步'];
 const moveLabels = {walk:'步行',hover:'悬飞'};
 let left, right, mode, plans = [], phaseButtons = [], shown = [];
 let time = 0, origin = 0, span = 800, last = 0, raf = 0, revision = 0;
 let playing = !reduced.matches, loaded = false, split = false, defaultHint = '';
 let lead = 0, actionSpan = 800;
 const transition = get('transition');

 function run(on) {
  playing = on;
  const word = on ? '暂停' : '播放';
  play.title = word + '（空格）';
  play.setAttribute('aria-label', word);
  get('glyph').setAttribute('d', on ? 'M4 2H8V18H4ZM12 2H16V18H12Z' : 'M5 2 18 10 5 18Z');
  cancelAnimationFrame(raf);
  last = 0;
  if (on && loaded && !document.hidden) raf = requestAnimationFrame(tick);
 }
 function fail() {
  loaded = false;
  transport.forEach(el => el.disabled = true);
  notice.hidden = false;
  notice.textContent = '动作预览暂时无法打开，请刷新后重试。';
  run(false);
 }
 if (typeof Paper === 'undefined' || typeof PaperDuo === 'undefined'
   || typeof PaperSize === 'undefined' || typeof PaperGrid === 'undefined') return fail();

 const H = Paper.heroes, roster = Paper.ids.filter(id => PaperDuo.has(id));
 if (roster.length < 2) return fail();
 const valid = id => roster.includes(id);
 function alternate(id) {return roster.find(p => p === 'paladin' && p !== id) || roster.find(p => p !== id)}
 const urlParams = new URLSearchParams(location.search);
 left = valid(urlParams.get('hero')) ? urlParams.get('hero') : valid('ember') ? 'ember' : roster[0];
 const requested = urlParams.get('compare');
 right = requested === 'none' ? '' : valid(requested) && requested !== left ? requested : alternate(left);

 function populate(select, canSolo) {
  if (canSolo) select.add(new Option('不对照',''));
  for (const [label, near] of [['近战',true],['远程',false]]) {
   const group = document.createElement('optgroup');
   group.label = label;
   roster.filter(id => (H[id].reach < 2) === near).forEach(id => group.append(new Option(H[id].title,id)));
   if (group.children.length) select.append(group);
  }
  select.disabled = false;
 }
 populate(pickHero, false);
 populate(pickCompare, true);
 get('roster-count').textContent = roster.length + ' 位英雄';
 const guide=get('rig-guide');
 const refs=figures.map(f=>{
  const ref=document.createElement('span');ref.className='sprite rig-reference';ref.setAttribute('aria-hidden','true');
  f.querySelector('.ground').append(ref);return ref;
 });
 guide.onchange=()=>stage.classList.toggle('show-rig',guide.checked);
 const original=get('rig-original');original.onchange=()=>document.body.classList.toggle('use-original-body',original.checked);

 function idleFrame(id) {
  return {src:'assets/heroes/' + id + '-motion.webp?e1',cols:PaperGrid.cols,rows:PaperGrid.rows,cell:2,pose:'idle'};
 }
 function draw(sprite, frame) {
  const {src, cols, rows, cell, pose} = frame;
  PaperMotionRig.apply(sprite,src,cell);
  if (sprite.dataset.src === src && sprite.dataset.cell === String(cell) && sprite.dataset.pose === pose) return;
  if (sprite.dataset.src !== src) {
   sprite.style.backgroundImage = 'url("' + src + '")';
   sprite.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
   sprite.dataset.src = src;
  }
  const x = cols === 1 ? 0 : (cell % cols) * 100 / (cols - 1);
  const y = rows === 1 ? 0 : Math.floor(cell / cols) * 100 / (rows - 1);
  sprite.style.backgroundPosition = x + '% ' + y + '%';
  sprite.dataset.cell = cell;
  sprite.dataset.pose = pose;
 }
 function render() {
  const actionTime = time - lead;
  const frames = plans.map(({id}) => PaperDuo.frame(id,mode,actionTime / 1000));
  const cells = frames.map(frame => frame?.cell ?? -1);
  for (const [i, frame] of frames.entries()){draw(actors[i],frame??idleFrame(plans[i].id));draw(refs[i],idleFrame(plans[i].id));}
  const phases = cells.map(cell=>cell >= 0 ? cell : actionTime < 0 ? -2 : -1);
  if (phases.some((cell,i) => shown[i] !== cell)) {
   for (const {button,i,cell} of phaseButtons) button.setAttribute('aria-pressed', String(phases[i] === cell));
   hint.textContent = mode !== 'walk' && cells.every(cell => cell < 0) ? (actionTime < 0 ? '起手前 · 待机' : '收势后 · 待机') : defaultHint;
   shown = phases;
  }
  const local = Math.max(0,Math.min(span,time - origin));
  const reading = stamp(mode==='walk'?local:Math.max(0,Math.min(actionSpan,local-lead)));
  if (current.textContent !== reading) current.textContent = reading;
  seek.value = Math.floor(local + eps);
  seek.setAttribute('aria-valuetext',reading + ' 秒，' + (mode!=='walk'&&actionTime<0?'起手前，':'') + cells.map((cell,i) =>
   plans[i].title + (cell < 0 ? '待机' : '第 ' + (cell+1) + ' 帧')).join('，'));
 }

 function tick(now) {
  if (last) {
   time += (now - last) * Number(speed.value);
   // Independent gait cycles keep their phase when the short display window rolls.
   if (mode === 'walk' && plans.length > 1) origin = Math.floor(time / span) * span;
   else time %= span;
  }
  last = now;
  render();
  raf = requestAnimationFrame(tick);
 }
 function inspect(at, windowStart = 0) {
  run(false);
  time = at; origin = windowStart;
  render();
 }
 function nearestInCycle(plan, anchor, delta) {
  const cycle = Math.floor((anchor + eps) / plan.period);
  const local = anchor - cycle * plan.period;
  const found = delta > 0
   ? plan.points.find(p => p > local + eps)
   : plan.points.findLast(p => p < local - eps);
  if (found !== undefined) return cycle * plan.period + found;
  return delta > 0 ? (cycle + 1) * plan.period : (cycle - 1) * plan.period + plan.points.at(-1);
 }
 function step(delta) {
  if (!loaded) return;
  const continuous = mode === 'walk' && plans.length > 1;
  let at, base = origin;
  if (continuous) {
   at = (delta > 0 ? Math.min : Math.max)(...plans.map(p => nearestInCycle(p,time,delta)));
   if (at < 0) at = Math.max(...plans.map(p => nearestInCycle(p,span,-1)));
   if (at < base || at > base + span) base = Math.floor(at / span) * span;
  } else {
   const positions = plans.flatMap(p => p.points.map(t=>t+lead));
   if (mode !== 'walk') {positions.push(...plans.map(p=>p.period+lead));if(lead)positions.push(0);}
   const marks = [...new Set(positions)].sort((a,b) => a-b);
   at = (delta > 0 ? marks.find(p => p > time + eps) : marks.findLast(p => p < time - eps))
    ?? (delta > 0 ? marks[0] : marks.at(-1));
  }
  inspect(at,base);
 }

 function makeButton(t, cell, comparePlan, sources) {
  const button = document.createElement('button');
  const caption = document.createElement('strong'), timecode = document.createElement('small');
  const plan = plans[comparePlan];
  const idle = cell < 0;
  const label = idle ? (cell===-2?'起手前待机':'收势后待机') : plan.labels[cell] || String(cell+1).padStart(2,'0');
  const viewTime = idle && cell===-2 ? 0 : t+lead;
  button.type = 'button'; button.dataset.role = comparePlan; button.dataset.cell = cell;
  caption.textContent = label; timecode.textContent = idle&&cell===-2?'−0.15s':stamp(t) + 's';
  const name = split || plans.length === 1 ? plan.title + '，' : '';
  button.setAttribute('aria-label',name + (idle?'':'第 ' + (cell+1) + ' 帧，') + label + '，' + stamp(t) + ' 秒');
  button.append(caption);
  for (const option of split ? [plan] : plans) {
   const frame = idle ? idleFrame(option.id) : PaperDuo.frame(option.id,mode,t / 1000);
   if (!frame) continue;
   const sprite = document.createElement('span');
   sources.add(frame.src);
   sprite.className = 'sprite'; sprite.setAttribute('aria-hidden','true');
   draw(sprite,frame);
   button.append(sprite);
  }
  button.append(timecode);
  button.onclick = () => inspect(viewTime);
  phaseButtons.push({button,i:comparePlan,cell});
  return button;
 }
 function appendPlan(parent,plan,i,sources){
  parent.style.setProperty('--count',plan.points.length+(lead?2:0));
  if(lead) parent.append(makeButton(0,-2,i,sources));
  plan.points.forEach((t,cell)=>parent.append(makeButton(t,cell,i,sources)));
  if(lead) parent.append(makeButton(plan.period,-1,i,sources));
 }
 function renderRows(sources) {
  strip.classList.toggle('is-separate',split);
  strip.replaceChildren();
  phaseButtons = [];
  if (!split) {
   appendPlan(strip,plans[0],0,sources);
   return;
  }
  plans.forEach((plan,i) => {
   const row = document.createElement('section'), label = document.createElement('h3');
   const frames = document.createElement('div'), title = document.createElement('strong'), meta = document.createElement('small');
   row.className = 'cycle-row'; label.className = 'cycle-label'; frames.className = 'cycle-frames';
   title.textContent = plan.title;
   meta.textContent = stamp(plan.period) + (mode === 'walk' ? ' 秒 / 圈' : ' 秒');
   label.append(title,meta);
   if (mode === 'walk') {
    const description = PaperDuo.description?.(plan.id);
    if (description) {
     const detail = document.createElement('span');
     detail.className = 'cycle-note'; detail.textContent = description;
     label.append(detail);
    }
   }
   row.append(label,frames);
   appendPlan(frames,plan,i,sources);
   strip.append(row);
  });
 }
 function updateUrl() {
  if (!/^https?:$/.test(location.protocol)) return;
  const url = new URL(location.href);
  url.searchParams.set('mode',mode);
  url.searchParams.set('hero',left);
  url.searchParams.set('compare',right || 'none');
  history.replaceState(null,'',url);
 }
 async function select(kind, syncUrl = true) {
  const rev = ++revision;
  loaded = false; run(playing); transport.forEach(el => el.disabled = true);
  mode = kind; strip.dataset.kind=mode; time = 0; origin = 0; shown = [];
  notice.hidden = false; notice.textContent = '正在展开画页…';
  pickHero.value = left; pickCompare.value = right;
  modes.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
  if (syncUrl) updateUrl();

  const walk = mode === 'walk';
  plans = [left,right].filter(Boolean).map(id => {
   const times = PaperDuo.times(id,mode).map(ms), period = times.pop();
   const travel = PaperDuo.travel?.(id) ?? (id === 'blossom' ? 'hover' : 'walk');
   const labels = walk ? (PaperDuo.phaseLabels?.(id,'walk') ?? (id === 'paladin'
    ? ['踏地','压盾','贴地过步','踏地','压盾','贴地过步']
    : walkLabels)) : (PaperDuo.phaseLabels?.(id,mode) ?? basicLabels);
   return {id, title:H[id].title, period, points:times, travel, labels};
  });
  for (const [i, figure] of figures.entries()) {
   const plan = plans[i]; figure.hidden = !plan;
   if (!plan) continue;
   figure.dataset.travel = plan.travel;
   figure.style.setProperty('--scale',PaperSize[plan.id] || 1);
   const caption = figure.querySelector('figcaption');
   caption.textContent = plan.title;
   if (plan.travel === 'hover' && walk) {
    const badge = document.createElement('small');
    badge.className = 'hover-mark'; badge.textContent = moveLabels.hover;
    caption.append(badge);
   }
  }
  const combined = plans.length > 1;
  stage.classList.toggle('is-solo',!combined);
  split = walk || (combined && [...plans[0].points,plans[0].period].join() !== [...plans[1].points,plans[1].period].join());
  actionSpan = walk && combined ? Math.max(videoSpan, ...plans.map(p => p.period)) : Math.max(...plans.map(p => p.period));
  transition.disabled = walk;
  lead = !walk && transition.checked ? idleDwell : 0;
  span = actionSpan + lead*2;
  strip.dataset.transition=lead?'on':'off';
  seek.max = span;
  seek.setAttribute('aria-label',walk && combined ? '查看当前播放时间窗' : lead ? '查看动作衔接时间线（含前后待机）' : '查看动作时间');
  get('total').textContent = stamp(actionSpan);
  get('summary').textContent = walk
   ? (combined ? '移动对照' : moveLabels[plans[0].travel] + ' · ' + plans[0].points.length + ' 帧')
   : ({basic:'普攻',skill:'小技能',ult:'终结技'}[mode]||'动作') + ' · ' + plans[0].points.length + ' 帧';
  defaultHint = walk ? (combined ? '各自循环 · ' + stamp(span) + ' 秒观察窗' : stamp(span) + ' 秒循环')
   : mode==='basic' ? stamp(plans[0].points[3]) + ' 秒出手 · ' + (plans[0].points.length===6?stamp(plans[0].points[4])+' 秒随势 · ':'') + stamp(plans[0].points.at(-1)) + ' 秒收势' : (mode==='ult'&&['frostmage','bard','axeman','swordsman'].includes(left)?'专属分镜；实战保留真实引导、旋转或闪斩时序':'按角色真实出手节奏播放 · '+stamp(actionSpan)+' 秒');
  if(lead)defaultHint+=' · 前后各0.15秒待机（仅预览）';

  const sources = new Set(walk ? [] : plans.map(p => idleFrame(p.id).src));
  renderRows(sources);
  render();
  try {
   await Promise.all([...sources].map(src => {
    const img = new Image(); img.src = src; return img.decode();
   }));
   if (revision !== rev) return;
   loaded = true; transport.forEach(el => el.disabled = false);
   notice.hidden = true; run(playing);
  } catch {
   if (revision === rev) {
    run(false); notice.textContent = '动作图集未加载，点击上方动作重试。';
   }
  }
 }
 transition.onchange = () => select(mode).catch(fail);
 pickHero.onchange = () => {
  if (pickHero.value === right) right = left;
  left = pickHero.value;
  select(mode).catch(fail);
 };
 pickCompare.onchange = () => {
  if (pickCompare.value === left) left = right || alternate(left);
  right = pickCompare.value;
  select(mode).catch(fail);
 };
 modes.forEach(button => button.onclick = () => select(button.dataset.mode).catch(fail));
 get('prev').onclick = () => step(-1);
 get('next').onclick = () => step(1);
 play.onclick = () => run(!playing);
 seek.oninput = () => inspect(origin + Number(seek.value),origin);
 document.addEventListener('visibilitychange', () => run(playing));
 reduced.addEventListener('change', e => {if (e.matches) run(false)});
 // Pointer selections should not trap Space on a frame. Keep keyboard focus intact.
 document.addEventListener('click', e => {if (e.detail) e.target.closest('button')?.blur()});
 document.addEventListener('keydown', e => {
  if (!loaded || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select')) return;
  if (e.code === 'Space' && !e.target.matches('button,a')) {
   e.preventDefault(); run(!playing);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
   e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1);
  }
 });
 select(['walk','basic','skill','ult'].includes(urlParams.get('mode'))?urlParams.get('mode'):'basic',false).catch(fail);
})();
