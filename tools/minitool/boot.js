'use strict';
(function () {
  const shell = document.getElementById('opening');
  const status = document.getElementById('status');
  const retry = shell.querySelector('button');
  const root = document.documentElement;
  const xhs = window.xhs;
  const api = xhs && xhs.miniTool;
  const slot = 'traveler.v1';
  let version = 0, warningTimer, layoutRun = 0;
  const turned = matchMedia('(orientation:portrait) and (max-width:560px)');
  // Drawing, offsets and trajectories use game coordinates. Pointer hit testing
  // and the floating drag image stay in physical screen coordinates.
  window.travelerRect = node => {
    if (!node) return null;
    const box = node.getBoundingClientRect();
    if (!turned.matches) return box;
    return {left:box.top,top:innerWidth-box.right,right:box.bottom,bottom:innerWidth-box.left,
      x:box.top,y:innerWidth-box.right,width:box.height,height:box.width};
  };
  window.travelerTurned = turned;
  window.travelerUnits = CSS.supports('width','1cqw') && CSS.supports('width','clamp(1px,2px,3px)');

  function warn(message) {
    const node = document.getElementById('notice');
    node.innerHTML = '<span></span>';
    node.firstChild.textContent = message;
    clearTimeout(warningTimer);
    warningTimer = setTimeout(() => {node.textContent = '';}, 5800);
  }
  function timed(task, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), ms);
      Promise.resolve(task).then(value => {clearTimeout(timer); resolve(value);},
        error => {clearTimeout(timer); reject(error);});
    });
  }
  const supports = (name, min) => version >= min && api && typeof api[name] === 'function';
  async function layout() {
    const run = ++layoutRun;
    if (!supports('getWindowInfo',9490)) return;
    try {
      const info = await timed(api.getWindowInfo(), 850);
      if (run !== layoutRun) return;
      const safe = info.safeArea || {};
      const buttons = info.menuButtons || {};
      const edges = ['back','me','share','capsule'].map(k => buttons[k] && buttons[k].bottom || 0);
      const top = Math.max(safe.top || info.statusBarHeight || 0, ...edges);
      const bottom = safe.bottom ? info.windowHeight - safe.bottom : 0;
      const left = safe.left || 0;
      const right = safe.right ? info.windowWidth - safe.right : 0;
      for (const [key, size] of Object.entries({top,bottom,left,right})) {
        if (Number.isFinite(size)) root.style.setProperty('--frame-' + key, Math.max(0,size) + 'px');
      }
    } catch (err) { /* CSS safe area remains in force. */ }
  }
  function memory(values, persist) {
    function change(key, value) {
      if (value === null) delete values[key];
      else values[key] = value;
      if (persist) persist(values);
    }
    return {
      getItem: key => Object.prototype.hasOwnProperty.call(values,key) ? values[key] : null,
      setItem: change, removeItem: key => change(key,null)
    };
  }
  async function storage() {
    const temporary = message => {
      window.travelerSaveNote = message;
      return memory({});
    };
    if (!supports('getStorage',9460) || !supports('setStorage',9460))
      return temporary('当前环境只保留本次游戏进度，关闭后无法续玩。');
    let data;
    try {
      const response = await timed(api.getStorage({key:slot}), 2200);
      if (response.errMsg && response.errMsg !== 'getStorage:ok') throw new Error();
      data = response.data === null || response.data === '' ? {} : JSON.parse(response.data);
      if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error();
      // The settings UI stores these two values as strings, not JSON.
      // Never let a preference hide a valid campaign or bypass its validation.
      for (const [key,value] of Object.entries(data)) {
        if (typeof value !== 'string') throw new Error();
        if (key === 'paper-dawn/language') {
          if (!['zh','en'].includes(value)) throw new Error();
        } else if (key === 'paper-dawn/ult-stage-glass') {
          if (!['on','off'].includes(value)) throw new Error();
        } else if (!JSON.parse(value)) throw new Error();
      }
    } catch (err) {
      return temporary('读取存档失败。已保护旧进度，本次可试玩，重进后再试。');
    }
    // Commit one snapshot at a time so a delayed draft cannot overwrite a later win.
    let pending, busy = false, stopped = false;
    async function flush() {
      if (busy || stopped) return;
      busy = true;
      try {
        while (pending) {
          const next = pending;
          pending = null;
          const response = await timed(api.setStorage({key:slot,data:next}), 4000);
          if (!response || response.errMsg !== 'setStorage:ok') throw new Error();
        }
      } catch (err) {
        stopped = true;
        window.travelerSaveNote = '保存结果未确认，本次后续进度仅在当前页面保留。';
        warn(window.travelerSaveNote);
      } finally {busy = false;}
    }
    return memory(data, values => {
      pending = JSON.stringify(values);
      Promise.resolve().then(flush);
    });
  }
  function compatible() {
    // Android WebView baseline predates globalThis. The game only has a window realm.
    if (typeof window.globalThis === "undefined") window.globalThis = window;
    if (!Object.hasOwn) Object.hasOwn = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
    if (!Object.fromEntries) Object.fromEntries = entries => {
      const out = {};
      for (const [key,value] of entries) Object.defineProperty(out,key,{value,writable:true,enumerable:true,configurable:true});
      return out;
    };
    const add = (obj,name,fn) => {
      if (!obj[name]) Object.defineProperty(obj,name,{value:fn,configurable:true,writable:true});
    };
    add(Array.prototype,'flatMap',function(fn,self){return [].concat(...this.map(fn,self));});
    add(Array.prototype,'at',function(i){return this[i<0 ? this.length+i : i];});
    add(Array.prototype,'findLastIndex',function(fn){
      for(let i=this.length-1;i>=0;i--) if(fn(this[i],i,this))return i;
      return -1;
    });
    add(Element.prototype,'replaceChildren',function(...nodes){this.textContent='';this.append(...nodes);});
    const test = document.createElement('div');
    test.style.cssText='position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px';
    test.innerHTML='<div></div><div></div>';
    document.body.appendChild(test);
    if (test.scrollHeight !== 1) root.classList.add('no-gap');
    test.remove();
  }
  function load(kind,path) {
    return new Promise((resolve,reject) => {
      const node = document.createElement(kind);
      node.onload = resolve;
      node.onerror = reject;
      if (kind === 'script') node.src = path;
      else {node.rel = 'stylesheet'; node.href = path;}
      document.head.appendChild(node);
    });
  }
  async function prepare() {
    let options = xhs && xhs.launchOptions;
    if (!(options && options.miniToolEnv && options.miniToolEnv.buildVersion) && api && typeof api.getLaunchOptions === 'function') {
      try {options = await timed(api.getLaunchOptions(),1000);} catch (err) {}
    }
    version = Math.floor(Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion || 0)/1000);
    window.travelerSession = memory({});
    const result = await Promise.all([storage(),layout()]);
    window.travelerSave = result[0];
    window.addEventListener('resize', layout);
  }
  async function start() {
    compatible();
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve,0)));
    status.textContent = '正在整理酒馆与冒险记录…';
    await timed(Promise.all([load('link','./game.css'),prepare()]),5500);
    status.textContent = '正在翻开旅者之书…';
    await timed(load('script','./game.js'),8000);
    if (!document.querySelector('#app .book-cover')) throw new Error('cover');
    document.getElementById('app').setAttribute('aria-busy','false');
    shell.remove();
    if (window.travelerSaveNote) warn(window.travelerSaveNote);
  }
  retry.addEventListener('click',() => {retry.disabled = true; window.location.reload();});
  document.addEventListener('error', e => {
    if (e.target.tagName === 'IMG' && !e.target.dataset.fallback)
      warn('部分插图未能载入，可继续游戏或重新打开。');
  },true);
  start().catch(() => {
    status.textContent='书页未能载入，请重新打开。';
    retry.hidden=false;
  });
})();
