/* Give every enemy the same cool-gray cut-card stock without changing its art or hitbox. */
(() => {
 const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
 defs.setAttribute('width','0');
 defs.setAttribute('height','0');
 defs.setAttribute('aria-hidden','true');
 defs.style.cssText='position:absolute;pointer-events:none';
 defs.innerHTML='<defs><filter id="enemy-paper-cut" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">'+
  '<feMorphology in="SourceAlpha" operator="dilate" radius="1.25" result="cutMask"/>'+
  '<feFlood flood-color="#aaa8a2"/><feComposite in2="cutMask" operator="in" result="paper"/>'+
  '<feOffset in="cutMask" dx="0" dy="1.1" result="bevelMask"/>'+
  '<feFlood flood-color="#787873"/><feComposite in2="bevelMask" operator="in" result="bevel"/>'+
  '<feMerge><feMergeNode in="bevel"/><feMergeNode in="paper"/><feMergeNode in="SourceGraphic"/></feMerge>'+
  '</filter></defs>';
 document.body.prepend(defs);
})();
