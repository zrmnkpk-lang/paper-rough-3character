'use strict';
(() => {
 const get = id => document.getElementById(id);
 const list = get('pr-lanes'), fire = get('pr-fire'), hold = get('pr-hold');
 const distanceControl = get('pr-distance'), rate = get('pr-rate'), seek = get('pr-seek');
 const clock = get('pr-clock'), end = get('pr-end'), message = get('pr-message'), foot = get('pr-foot');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const modes = [
  {category:'bullet', label:'子弹', hero:'gunslinger'},
  {category:'arrow', label:'箭矢', hero:'hunter'},
  {category:'orb', label:'魔法弹', hero:'ember'},
  {category:'throw', label:'投掷物', hero:'alchemist'}
 ];
 const numeric = value => Number(value).toFixed(2).replace(/\.?0+$/,'');
 const seconds = value => Number(value).toFixed(3);
 const lanes = [];
 let cast = 1, time = 0, duration = 0, last, playing = false, ready = false, raf = 0, resizeRaf = 0, seedDistance;
 const fail = () => {
  setPlaying(false);
  [fire,hold,seek].forEach(control => control.disabled = true);
  message.textContent = '暂时无法读取实机弹道。请刷新后再试。';
  message.hidden = false;
 };

 if (typeof Paper === 'undefined' || typeof PaperProjectiles === 'undefined'
  || typeof PaperNormalShot === 'undefined' || typeof PaperProjectileSpeed === 'undefined') return fail();
 const definitions = PaperProjectiles, physics = PaperProjectileSpeed, launch = PaperNormalShot;
 const options = ['heroes','enemies'].flatMap(group => Object.entries(definitions[group]).map(([id,anchor]) => {
  const hero = group === 'heroes';
  const name = hero ? Paper.heroes[id]?.title : Paper.enemies.cards[id]?.name;
  const art = definitions.types[anchor.weapon];
  return art && name ? {id,group,key:(hero?'hero:':'enemy:')+id,name,anchor,art,category:physics.category(anchor.weapon)} : null;
 })).filter(Boolean);
 const inspectSample = .100;

 function setPlaying(on) {
  playing = !!on; last = undefined;
  hold.textContent = on ? '暂停' : '播放';
  hold.setAttribute('aria-label',on ? '暂停播放' : '继续播放');
  cancelAnimationFrame(raf);
  if (on && ready && !document.hidden) raf = requestAnimationFrame(tick);
 }
 function addLane(spec) {
  const node = get('pr-lane').content.firstElementChild.cloneNode(true);
  const pick = node.querySelector('.pr-shooter');
  const variants = options.filter(option => option.category === spec.category);
  const preferred = variants.find(option => option.id === spec.hero && option.group === 'heroes') || variants[0];
  if (!preferred) throw Error('Missing projectile type in the game roster');
  const render = {node,pick,spec,selected:preferred,shot:null,board:node.querySelector('.pr-track')};
  for (const group of ['heroes','enemies']) {
   const choices = variants.filter(option => option.group === group);
   if (!choices.length) continue;
   const optgroup = document.createElement('optgroup');
   optgroup.label = group === 'heroes' ? '英雄' : '敌人';
   choices.forEach(option => optgroup.append(new Option(option.name + ' · ' + option.art.label,option.key)));
   pick.append(optgroup);
  }
  node.dataset.category = spec.category;
  node.querySelector('h2').textContent = spec.label;
  pick.value = preferred.key;
  pick.setAttribute('aria-label','选择' + spec.label + '的发射者');
  pick.onchange = () => {
   const selected = variants.find(option => option.key === pick.value);
   if (!selected) return;
   render.selected = selected;
   reset(inspectSample);
  };
  list.append(node);
  return render;
 }

 function pin(mark, board) {
  const {left,top,width,height} = board.getBoundingClientRect(), target = mark.getBoundingClientRect();
  return [(target.left-left) * 100 / width,(target.top-top) * 100 / height];
 }
 function removeShot(lane) {
  if (!lane.shot) return;
  lane.shot.a.cancel(); lane.shot.node.remove();
  lane.shot = null;
 }
 function prepare(geometryOnly = false) {
  const dist = Number(distanceControl.value);
  duration = 0;
  for (const lane of lanes) {
   removeShot(lane);
   const {selected,node,board} = lane, weapon = selected.anchor.weapon;
   const opts = {cast,source:selected.key};
   // A common world distance; normalized screen coordinates only position the same game renderer.
   const from = [0,0], to = [dist,0];
   const {seconds:travel,speed:sampled} = physics.sample(weapon,from,to,opts);
   const base = physics.base(weapon);
   if (!Number.isFinite(travel) || travel <= 0 || !Number.isFinite(sampled)) throw Error('Unavailable travel timing');
   lane.travel = travel; duration = Math.max(duration,travel);
   const variable = node.querySelector('.pr-variable');
   if (!geometryOnly) {
    node.style.setProperty('--pr-ink',selected.art.color);
    node.dataset.source = selected.key;
    node.dataset.weapon = weapon;
    node.dataset.speed = sampled;
    node.dataset.flightSeconds = travel;
    node.querySelector('.pr-medallion img').src = selected.art.src;
    node.querySelector('.pr-base').textContent = numeric(base);
    node.querySelector('.pr-value').textContent = numeric(sampled);
    const range = physics.range?.(weapon) || [base,base];
    variable.hidden = range[0] === range[1];
    variable.setAttribute('title','每发取值范围 ' + range.map(numeric).join('–') + ' 单位/秒');
    node.querySelector('.pr-seconds').textContent = seconds(travel) + ' 秒';
    node.querySelector('.pr-target span').textContent = numeric(dist) + ' 单位';
   }
   const origin = pin(board.querySelector('.pr-origin'),board), hit = pin(board.querySelector('.pr-target'),board);
   // Under reduced-motion use the same flatter art path as combat, but keep the standard
   // flight clock to compare the underlying rates rather than the accessibility shortcut.
   lane.shot = launch.shoot(board,origin,() => hit,selected.anchor,0,travel,reduce.matches);
  }
  const spell = lanes.find(lane => lane.spec.category === 'orb')?.selected;
  const range = spell && physics.range?.(spell.anchor.weapon);
  const spellNote = range && range[0] !== range[1] ? '魔法弹每发 ' + range.map(numeric).join('–') + ' 单位/秒。' : '';
  foot.textContent = spellNote + '使用实机弹体与默认数值，不含出手前摇。' + (reduce.matches ? '当前按减弱动态显示。' : '');
  seedDistance = dist;
  seek.max = Math.ceil(duration * 1000 - 1e-8);
  end.textContent = seconds(duration);
 }
 function paint() {
  let arrived = 0;
  for (const lane of lanes) {
   if (!lane.shot) continue;
   const done = time + 1e-8 >= lane.travel, state = done ? 'arrived' : time > 0 ? 'flying' : 'ready';
   if (done) arrived += 1;
   lane.shot.node.hidden = done;
   if (!done) {
    lane.shot.a.currentTime = Math.min(time,lane.travel)*1000;
    lane.shot.follow();
   }
   if (lane.node.dataset.flight !== state) {
    lane.node.dataset.flight = state;
    lane.node.querySelector('.pr-indicator').textContent = done ? '已到达' : state === 'ready' ? '待发' : '飞行中';
   }
  }
  clock.textContent = seconds(time);
  seek.value = Math.round(time * 1000);
  seek.setAttribute('aria-valuetext',seconds(time) + ' 秒，' + arrived + ' 类弹体已到达');
 }
 function reset(initial) {
  setPlaying(false);
  try {
   prepare();
   time = Math.min(initial,duration);
   paint();
  } catch {fail()}
 }
 function tick(now) {
  if (last !== undefined) time = Math.min(duration,time + (now-last)*Number(rate.value)/1000);
  last = now; paint();
  if (time >= duration) setPlaying(false);
  else raf = requestAnimationFrame(tick);
 }
 function refreshPlaying() {
  if (!ready) return;
  try {
   prepare(seedDistance === Number(distanceControl.value));
   time = Math.min(time,duration);
   paint();
  } catch {fail()}
 }
 try {
  modes.forEach(mode => lanes.push(addLane(mode)));
  prepare();
  time = Math.min(inspectSample,duration);
  paint();
  ready = true;
  [fire,hold,seek].forEach(control => control.disabled = false);
  message.hidden = true;
 } catch {return fail()}
 distanceControl.onchange = () => reset(inspectSample);
 fire.onclick = () => {
  cast++;
  reset(0);
  if (!fire.disabled) setPlaying(true);
 };
 hold.onclick = () => {
  if (playing) return setPlaying(false);
  if (time + 1e-8 >= duration) {time = 0; paint()}
  setPlaying(true);
 };
 seek.oninput = () => {
  setPlaying(false);
  time = Math.min(duration,Number(seek.value)/1000);
  paint();
 };
 reduce.addEventListener('change', () => {setPlaying(false);refreshPlaying()});
 document.addEventListener('visibilitychange', () => setPlaying(playing));
 const observer = new ResizeObserver(() => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(refreshPlaying);
 });
 lanes.forEach(lane => observer.observe(lane.board));
 document.addEventListener('keydown', e => {
  if (!ready || hold.disabled || e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey
   || !(e.target instanceof Element) || e.target.closest('button,a,input,select')) return;
  e.preventDefault(); hold.click();
 });
})();
