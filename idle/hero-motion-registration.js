'use strict';
/*
 * Retarget a painted pose, not gameplay coordinates. p' = foot + scale *
 * (p - foot) + shift; all shifts are expressed before mirroring in nominal
 * 512×320 atlas pixels. The opaque bounds (weapons, cape, hat, effects)
 * are deliberately never used. No resampling; the unchanged atlas can
 * extend outside the neutral body rectangle at any resolution.
 */
const PaperMotionRig=(()=>{
 const width=512,height=320,foot=Object.freeze([256,300]);
 const neutral=Object.freeze([1,0,0]),cache=new Map();
 const fallbackIce=Object.freeze([[1,30,0],[1,27,0],[1,30,0],[1,26,0]]);
 function origin(src){
  if(!src)return null;
  if(cache.has(src))return cache.get(src);
  const name=src.split(/[?#]/,1)[0].split('/').pop();
  let v=/^([a-z]+)-(duo-basic|duo-walk|skill7|ult8)\.webp$/.exec(name);
  let ptr=v?[v[1],({'duo-basic':'basic','duo-walk':'walk',skill7:'skill',ult8:'ult'})[v[2]]]:null;
  if(name==='captain-rum-throw.webp')ptr=['captain','skill',4];
  if(name==='hunter-rain-release.webp')ptr=['hunter','ult',4];
  if(name==='frostmage-ult-channel.webp')ptr=['frostmage','frostFallback'];
  cache.set(src,ptr);return ptr;
 }
 function registration(src,cell=0){
  const k=origin(src);if(!k)return neutral;
  const list=globalThis.PaperMotionRegistrationData?.[k[0]]?.[k[1]]||(k[1]==='frostFallback'?fallbackIce:null);
  return list?.[k[2]??cell]||neutral;
 }
 function point([x,y],[s,dx,dy]=neutral){return [foot[0]+s*(x-foot[0])+dx,foot[1]+s*(y-foot[1])+dy];}
 function apply(el,src,cell=0){
  const [s,dx,dy]=registration(src,cell);
  const token=[s,dx,dy].join(',');if(el.dataset.bodyRig===token)return;
  el.dataset.bodyRig=token;
  el.style.setProperty('--rig-size',s);
  el.style.setProperty('--rig-x',(dx*100/width)+'%');
  el.style.setProperty('--rig-y',(dy*100/height)+'%');
 }
 // Measured using the swordsman's face and neck-to-belt span, NOT the
 // sword/coat silhouette: map a source pixel directly into the idle cell.
 const swordFlash=Object.freeze([
  Object.freeze({scale:.65,pelvisX:283,footY:448,width:640,height:460}),
  Object.freeze({scale:.67,pelvisX:315,footY:448,width:640,height:460})
 ]);
 const swordIdle=Object.freeze({pelvisX:275,footY:300});
 return Object.freeze({width,height,foot,neutral,registration,point,apply,swordFlash,swordIdle});
})();
if(typeof module!=='undefined')module.exports=PaperMotionRig;
