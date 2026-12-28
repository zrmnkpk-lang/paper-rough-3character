'use strict';

// Keep the original cascade, including the order of mobile overrides.
function baselineMath(value) {
  let result = value;
  for (;;) {
    const found = /\b(clamp|min|max)\(/.exec(result);
    if (!found) return result;
    let depth = 0, from = found.index + found[0].length, i = from;
    const args = [];
    for (; i < result.length; i++) {
      if (result[i] === '(') depth++;
      if ((result[i] === ',' || result[i] === ')') && depth === 0) {
        args.push(result.slice(from, i).trim());
        if (result[i] === ')') break;
        from = i + 1;
      }
      if (result[i] === ')') depth--;
    }
    let choice = args[0];
    if (found[1] === 'clamp' && !/px$/.test(choice)) choice = args[1];
    if (choice === '24px' && args[1].includes('--unit-reference-height')) choice = 'var(--unit-reference-height)';
    if (choice.includes('--portrait-h') && args[1].includes('--card-gap')) choice = args[1];
    if (choice.includes('--unit-reference-compact')) choice = 'calc(' + choice + ')';
    if (/^\d+px$/.test(choice) && /v[wht]/.test(args[1]) && found[1] === 'min') choice = args[1];
    result = result.slice(0,found.index) + choice + result.slice(i+1);
  }
}

function expand(selector) {
  const m = /:(?:is|where)\(([^()]+)\)/.exec(selector);
  if (!m) return selector;
  return m[1].split(',').map(s => expand(selector.replace(m[0],s))).join(',');
}

// Evaluate size breakpoints against the playfield, including portrait-only hosts.
function viewport(query) {
  if (!/width|height|aspect-ratio|orientation/.test(query)) return '@media '+query+'{';
  const swap = {width:'height',height:'width',landscape:'portrait',portrait:'landscape',
    'min-aspect-ratio':'max-aspect-ratio','max-aspect-ratio':'min-aspect-ratio'};
  const flipped = query.replace(/width|height|landscape|portrait|(?:min|max)-aspect-ratio/g,k=>swap[k]);
  return '@media (orientation:landscape) and '+query+', (min-width:561px) and '+query+
    ', (max-width:560px) and (orientation:portrait) and '+flipped+'{';
}

module.exports = function style(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\(aspect-ratio > 1\/1\)/g,'(min-aspect-ratio:10001/10000)')
    .replace(/@media\s*([^{]+)\{/g,(_,q)=>viewport(q.trim()))
    .replace(/\b(?:place-items):center/g,'align-items:center;justify-items:center')
    .replace(/env\(safe-area-inset-\w+(?:,\s*0px)?\)/g,'0px')
    .replace(/(-?\d*\.?\d+)[ds]?v([hw])\b/g,'calc($1 * var(--v$2))')
    .replace(/(^|[;{\s])inset:\s*([^;}]+)/g,(_,sep,value)=>{
      const [t,r=t,b=t,l=r]=value.trim().split(/\s+/);
      return sep+'top:'+t+';right:'+r+';bottom:'+b+';left:'+l;
    })
    .replace(/(margin|padding)-inline:\s*([^;}]+)/g,'$1-left:$2;$1-right:$2')
    .replace(/(margin|padding|border)-block:\s*([^;}]+)/g,'$1-top:$2;$1-bottom:$2')
    .replace(/([;{]\s*)(gap|row-gap|column-gap):\s*([^;}]+)/g,'$1grid-$2:$3;$2:$3')
    .replace(/overflow:clip/g,'overflow:hidden;overflow:clip')
    .replace(/reward-(common|uncommon|rare)(-en)?\.png/g,'reward-$1$2.webp');
  return css.replace(/([^{}]+)\{([^{}]+)\}/g, (rule, selector, body) => {
    if (selector.includes('stage-webgl')) return '';
    const names = selector.split(/,(?![^()]*\))/).map(expand).join(',');
    const basic = baselineMath(body).replace(/cq([wh])\b/g,'v$1');
    if (basic === body || /^\s*(?:from|to|[\d.]+%)/.test(names)) return names+'{'+body+'}';
    return names+'{'+basic+'}@supports (width:clamp(1px,2px,3px)) and (width:1cqw){'+names+'{'+body+'}}';
  });
};
