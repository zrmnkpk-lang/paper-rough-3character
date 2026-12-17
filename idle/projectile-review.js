'use strict';
(() => {
 const get = id => document.getElementById(id);
 const list = get('pr-lanes'), fire = get('pr-fire'), hold = get('pr-hold');
 const distanceControl = get('pr-distance'), rate = get('pr-rate'), seek = get('pr-seek');
 const clock = get('pr-clock'), end = get('pr-end'), message = get('pr-message'), foot = get('pr-foot');
 const finish = get('pr-finish');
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
 const gallery = get('pm-grid'), dialog = get('pm-dialog'), pair = get('pm-pair');
 const typeTitles = Object.fromEntries(modes.map(mode=>[mode.category,mode.label]));
 let focusCard = null;

 function materialSource(def,legacy=false) {
  return launch.assetURL?.(def,{fallback:legacy}) ?? (legacy ? (def.fallbackSrc || def.src) : def.src);
 }
 function setMaterial(image,def,legacy=false,notify=()=>{}) {
  const url = materialSource(def,legacy);
  const backup = !legacy && def.fallbackSrc ? materialSource(def,true) : '';
  image.onerror = () => {
   if (!backup || image.getAttribute('src') === backup) return;
   image.src = backup;
   notify();
  };
  image.src = url;
 }
 function openMaterial(key,def,button) {
  const category = typeTitles[physics.category(key)] || '普攻弹体';
  get('pm-detail-kind').textContent = category + ' · 材质放大';
  get('pm-detail-title').textContent = def.label;
  focusCard = button;
  pair.replaceChildren();
  const hasOld = !!def.fallbackSrc && def.src !== def.fallbackSrc;
  function plate(legacy) {
   const frame = document.createElement('figure'), view = document.createElement('div');
   const image = document.createElement('img'), caption = document.createElement('figcaption'), notice = document.createElement('small');
   frame.className = 'pm-plate'; view.className = 'pm-plate-image';
   frame.style.setProperty('--pm-tint',def.color);
   image.alt = def.label + (legacy ? '的旧版绘图' : '的当前材质');
   image.draggable = false;
   caption.textContent = legacy ? '旧稿' : hasOld ? '新版材质' : '当前材质';
   notice.textContent = legacy ? '旧版 SVG 原图' : hasOld ? '当前游戏使用' : '当前游戏稿，暂无单独的旧稿';
   frame.dataset.material = legacy ? 'legacy' : 'current';
   setMaterial(image,def,legacy,() => {caption.firstChild.textContent = '旧稿回退'; notice.textContent = '新版未载入，显示旧版源图'});
   view.append(image); caption.append(notice); frame.append(view,caption); pair.append(frame);
  }
  if (hasOld) plate(true);
  plate(false);
  dialog.showModal();
 }
 function setupGallery() {
  const order = modes.map(mode=>mode.category);
  const entries = Object.entries(definitions.types).sort(([a],[b]) => order.indexOf(physics.category(a))-order.indexOf(physics.category(b)));
  for (const [key,def] of entries) {
   const card = document.createElement('button'), view = document.createElement('span'), row = document.createElement('span');
   const image = document.createElement('img'), name = document.createElement('span'), more = document.createElement('small');
   card.type = 'button'; card.className = 'pm-card'; card.dataset.weapon = key;
   card.style.setProperty('--pm-tint',def.color);
   card.setAttribute('aria-haspopup','dialog');
   card.setAttribute('aria-label','放大查看' + def.label + '的材质');
   view.className = 'pm-view'; row.className = 'pm-label';
   image.alt = ''; image.loading = 'lazy'; image.draggable = false;
   name.textContent = def.label;
   more.textContent = '放大'; more.className = 'pm-more'; more.setAttribute('aria-hidden','true');
   setMaterial(image,def,false,() => {more.textContent='旧稿';card.dataset.artFallback='true'});
   view.append(image); row.append(name,more); card.append(view,row); gallery.append(card);
   card.onclick = () => openMaterial(key,def,card);
  }
  dialog.addEventListener('click',e=>{
   if (e.target!==dialog) return;
   const box = dialog.getBoundingClientRect();
   if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dialog.close();
  });
  dialog.addEventListener('close',() => {
   if (focusCard) focusCard.focus({preventScroll:true});
   focusCard = null;
  });
 }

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
    setMaterial(node.querySelector('.pr-medallion img'),selected.art);
    node.dataset.artScale = selected.art.scale ?? 1;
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
  const scales = definitions.types;
  const nonBulletScales = new Set(Object.entries(scales).filter(([key])=>key!=='shot').map(([,def])=>def.scale??1));
  const scaleNote = (scales.shot?.scale??1) === 1 && nonBulletScales.size === 1
   ? '试射按实战比例：子弹尺寸不变，其余为初始版的 ' + Math.round(100*[...nonBulletScales][0]) + '%。'
   : '试射使用当前实战比例。';
  foot.textContent = scaleNote + spellNote + '飞行时间按默认数值，不含出手前摇。' + (reduce.matches ? '当前按减弱动态显示。' : '');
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
  setupGallery();
  prepare();
  time = Math.min(inspectSample,duration);
  paint();
  ready = true;
  [fire,hold,seek].forEach(control => control.disabled = false);
  message.hidden = true;
 } catch {return fail()}
 finish.onchange = () => {
  // Do not restart or re-sample the shots when comparing the same frame.
  lanes.forEach(({board}) => {board.dataset.projectileFinish = finish.value});
 };
 finish.onchange();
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
