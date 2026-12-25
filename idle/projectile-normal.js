'use strict';
const PaperNormalShot=(()=>{
 const manifest=PaperProjectiles;
 const assetURL=(def,{fallback=false}={})=>fallback&&def.fallbackSrc?def.fallbackSrc+'?v=flight2':def.src+'?v=storybook2';
 const unavailable=new Set(),spares=new Map();
 function noteMissing(def){
  unavailable.add(def.src);
  if(def.fallbackSrc&&!spares.has(def.src)){
   const img=new Image;spares.set(def.src,img);img.src=assetURL(def,{fallback:true});
  }
 }
 const warmed=Object.values(manifest.types).map(def=>{
  const img=new Image;img.decoding='async';
  img.addEventListener('error',()=>noteMissing(def),{once:true});
  img.src=assetURL(def);return img;
 });
 const source=(u)=>(u.ally?manifest.heroes:manifest.enemies)[u.id];
 // The rect center is the transformed cell center, even with an asymmetric transform origin.
 // Apply the sprite's flip matrix and the parent paper-sway rotation to the offset from center.
 const posePins=new WeakMap();
 function point(el,board,q){
  if(el.classList.contains('motion-frame')||el.classList.contains('enemy-motion-frame')){
   // New complete-body paintings carry an authored pin per pose. Never use
   // the old weapon tip position after swapping an atlas.
   const pinAt=el.classList.contains('enemy-motion-frame')?(typeof PaperEnemyMotion!=='undefined'&&PaperEnemyMotion.point(el.dataset.src,Number(el.dataset.cell))):(typeof PaperDuo!=='undefined'&&PaperDuo.anchorAt(el.dataset.src,Number(el.dataset.cell)));
   if(pinAt)q={...q,...pinAt};
   let pin=posePins.get(el);
   if(!pin){pin=document.createElement('i');pin.setAttribute('aria-hidden','true');pin.style.cssText='position:absolute;display:block;border:0;padding:0;margin:0;width:0;height:0;pointer-events:none;';el.appendChild(pin);posePins.set(el,pin);}
   const x=(q.x*100)+'%',y=(q.y*100)+'%';
   if(pin.style.left!==x)pin.style.left=x;if(pin.style.top!==y)pin.style.top=y;
   const p=pin.getBoundingClientRect(),b=board.getBoundingClientRect();
   if(b.width&&b.height)return [(p.left-b.left)*100/b.width,(p.top-b.top)*100/b.height];
  }
  const box=el.getBoundingClientRect(),plane=board.getBoundingClientRect();
  const css=getComputedStyle(el);
  const w=Number.parseFloat(css.width),h=Number.parseFloat(css.height);
  const m=new DOMMatrixReadOnly(css.transform==='none'?undefined:css.transform);
  const theta=Number.parseFloat(getComputedStyle(el.parentNode).rotate)||0;
  const rad=theta*Math.PI/180,rotX=Math.cos(rad),rotY=Math.sin(rad);
  const p=m.transformPoint({x:(q.x-.5)*w,y:(q.y-.5)*h,w:0});
  return [
   (box.left+box.width/2+rotX*p.x-rotY*p.y-plane.left)*100/plane.width,
   (box.top+box.height/2+rotY*p.x+rotX*p.y-plane.top)*100/plane.height
  ];
 }
 function shoot(board,origin,intercept,anchor,at,duration,still=false){
  const def=manifest.types[anchor.weapon];
  const n=document.createElement('span');
  n.className='paper-fx authored-shot';n.dataset.fx='projectile';n.dataset.weapon=anchor.weapon;n.dataset.shape=def.shape;
  n.style.setProperty('--ink',def.color);
  // Scale each term in the prior responsive clamp, not just the maximum.
  const scale=def.scale??1;
  n.style.setProperty('--size','clamp('+Math.round(def.width*.7)*scale+'px,'+(def.width*.20*scale)+'cqh,'+(def.width*scale)+'px)');
  n.setAttribute('aria-hidden','true');
  const art=document.createElement('img');art.alt='';art.draggable=false;n.appendChild(art);
  const taper=document.createElement('span');taper.className='material-trail';n.appendChild(taper);
  let ax,ay,fallback=false;
  function material(failover){
   fallback=failover;
   ax=fallback?def.fallbackAnchorX:def.anchorX;ay=fallback?def.fallbackAnchorY:def.anchorY;
   n.dataset.material=fallback?'fallback':'raster';
   n.style.setProperty('--projectile-ratio',fallback?'120 / 64':'256 / 128');
   art.style.transformOrigin=(ax*100)+'% '+(ay*100)+'%';
   art.src=assetURL(def,{fallback});
  }
  material(Boolean(def.fallbackSrc&&unavailable.has(def.src)));
  board.appendChild(n);
  const a=n.animate([{opacity:1},{opacity:1}],{duration:duration*1000,easing:'linear',fill:'both'});
  a.pause();a.currentTime=0;
  const follow=()=>{
   const plane=board.getBoundingClientRect(),q=intercept();
   const p=Math.max(0,Math.min(1,(a.currentTime||0)/(duration*1000)));
   const lift=(still?0:def.arc)*Math.min(1,plane.height/500);
   n.style.left=origin[0]+(q[0]-origin[0])*p+'%';
   n.style.top=origin[1]+(q[1]-origin[1])*p-4*lift*p*(1-p)*100/plane.height+'%';
   const dx=(q[0]-origin[0])*plane.width,dy=(q[1]-origin[1])*plane.height-400*lift*(1-2*p);
   n.style.transform='rotate('+Math.atan2(dy,dx)*180/Math.PI+'deg)';
   const toss=!still&&(anchor.weapon==='vial'||anchor.weapon==='tool');
   taper.hidden=still;
   if(anchor.weapon==='shot')n.style.setProperty('--tip-glint',still ? .74 : .52 + .42 * Math.sin(Math.PI * p));
   art.style.transform='translate('+(-ax*100)+'%,'+(-ay*100)+'%)'+(toss?' rotate('+(360*p)+'deg)':'');
  };
  art.addEventListener('error',()=>{
   if(fallback||!def.fallbackSrc)return;
   noteMissing(def);material(true);follow();
  });
  follow();
  return {node:n,a,t:at,end:at+duration,follow};
 }
 return {source,point,shoot,assetURL};
})();
