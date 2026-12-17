'use strict';
(() => {
 const get = id => document.getElementById(id);
 const ids = ['ember', 'paladin'], modes = [...document.querySelectorAll('[data-mode]')];
 const actors = [...document.querySelectorAll('.ground .sprite')];
 const strip = get('strip'), seek = get('seek'), play = get('play'), notice = get('notice');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let mode, starts, duration, time = 0, last = 0, shown = -1, raf = 0, revision = 0;
 let playing = !reduced.matches, loaded = false;

 // At the exact attack endpoint the game returns to slot 2 of its standard motion atlas.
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
  const x = cols === 1 ? 0 : (cell % cols) * 100 / (cols - 1);
  const y = rows === 1 ? 0 : Math.floor(cell / cols) * 100 / (rows - 1);
  sprite.style.backgroundPosition = x + '% ' + y + '%';
  sprite.dataset.cell = cell;
  sprite.dataset.pose = frame.pose;
 }

 function render() {
  const first = PaperDuo.frame(ids[0], mode, time);
  const active = first?.cell ?? starts.length;
  if (active !== shown) {
   actors.forEach((sprite, i) => {
    const frame = i === 0 ? first : PaperDuo.frame(ids[i], mode, time);
    draw(sprite, frame ?? idleFrame(ids[i]));
   });
   for (const [i, button] of [...strip.children].entries()) {
    button.setAttribute('aria-pressed', String(i === active));
   }
   get('hint').textContent = mode === 'walk' ? '左右交替 · ' + duration.toFixed(2) + ' 秒循环'
    : first ? starts[3].toFixed(2) + ' 秒出手 · 原地完成动作' : duration.toFixed(2) + ' 秒 · 回到待机';
   shown = active;
  }
  const stamp = (Math.floor(time * 100 + 1e-7) / 100).toFixed(2);
  get('current').textContent = stamp;
  seek.value = Math.floor(time * 1000 + 1e-7);
  seek.setAttribute('aria-valuetext', stamp + ' 秒，' + (first ? '第 ' + (active + 1) + ' 帧' : '待机'));
 }

 function tick(now) {
  if (last) time = (time + (now - last) * Number(get('speed').value) / 1000) % duration;
  last = now;
  render();
  raf = requestAnimationFrame(tick);
 }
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
 function inspect(t) { run(false); time = t; render(); }
 function step(delta) {
  const next = shown === starts.length && delta > 0 ? 0 : (shown + delta + starts.length) % starts.length;
  inspect(starts[next]);
 }

 async function select(kind) {
  const rev = ++revision;
  loaded = false;
  run(playing);
  mode = kind; time = 0; shown = -1;
  modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  const times = PaperDuo.times(ids[0], mode);
  duration = times.at(-1);
  starts = times.slice(0, -1);
  seek.max = Math.round(duration * 1000);
  get('total').textContent = duration.toFixed(2);
  const basic = mode === 'basic', beats = ['起手','蓄势','前挥','出手','收势'];
  get('summary').textContent = (basic ? '普攻' : '走路') + ' · ' + starts.length + ' 帧';
  const sources = new Set(basic ? ids.map(id => idleFrame(id).src) : []);
  strip.style.setProperty('--count', starts.length);
  strip.replaceChildren();
  starts.forEach((t, i) => {
   const button = document.createElement('button');
   button.type = 'button';
   const caption = document.createElement('strong'), stamp = document.createElement('small');
   caption.textContent = basic ? beats[i] : String(i + 1).padStart(2,'0');
   stamp.textContent = t.toFixed(2) + 's';
   button.setAttribute('aria-label', '第 ' + (i + 1) + ' 帧，' + (basic ? beats[i] + '，' : '') + t.toFixed(2) + ' 秒');
   button.append(caption);
   ids.forEach(id => {
    const frame = PaperDuo.frame(id, mode, t);
    sources.add(frame.src);
    const sprite = document.createElement('span');
    sprite.className = 'sprite';
    sprite.setAttribute('aria-hidden', 'true');
    draw(sprite, frame);
    button.append(sprite);
   });
   button.append(stamp);
   button.onclick = () => inspect(t);
   strip.append(button);
  });
  render();
  notice.hidden = false;
  notice.textContent = '正在展开画页…';
  try {
   await Promise.all([...sources].map(src => {
    const img = new Image(); img.src = src; return img.decode();
   }));
   if (revision !== rev) return;
   loaded = true;
   notice.hidden = true;
   run(playing);
  } catch {
   if (revision === rev) {
    run(false);
    notice.textContent = '动作图集未加载，点击上方动作重试。';
   }
  }
 }
 function fail() {
  notice.hidden = false;
  notice.textContent = '动作预览暂时无法打开，请刷新后重试。';
  run(false);
 }
 if (typeof PaperDuo === 'undefined' || typeof PaperSize === 'undefined' || typeof PaperGrid === 'undefined') return fail();
 actors.forEach((el, i) => el.closest('figure').style.setProperty('--scale', PaperSize[ids[i]]));
 modes.forEach(button => button.onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set('mode', button.dataset.mode);
  if (/^https?:$/.test(location.protocol)) history.replaceState(null, '', url);
  select(button.dataset.mode).catch(fail);
 });
 get('prev').onclick = () => step(-1);
 get('next').onclick = () => step(1);
 play.onclick = () => run(!playing);
 seek.oninput = () => inspect(Number(seek.value) / 1000);
 document.addEventListener('visibilitychange', () => run(playing));
 reduced.addEventListener('change', e => { if (e.matches) run(false); });
 // Pointer selections should not trap Space on a frame. Keep keyboard focus intact.
 document.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });
 document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, select')) return;
  if (e.code === 'Space' && !e.target.matches('button, a')) {
   e.preventDefault(); run(!playing);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
   e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1);
  }
 });
 select(new URLSearchParams(location.search).get('mode') === 'walk' ? 'walk' : 'basic').catch(fail);
})();
