'use strict';
const PaperNormalShot=(()=>{
 const manifest=PaperProjectiles;
 const imageURL=def=>def.src+'?v=flight2';
 const warmed=Object.values(manifest.types).map(art=>{const img=new Image;img.src=imageURL(art);return img});
 const source=(u)=> (u.ally?manifest.heroes:manifest.enemies)[u.id];
 // The rect center is the transformed cell center, even with an asymmetric transform origin.
 // Apply the sprite's flip matrix and the parent paper-sway rotation to the offset from center.
 function point(el,board,q){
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
  n.className='paper-fx authored-shot';n.dataset.fx='projectile';n.dataset.weapon=anchor.weapon;
  n.style.setProperty('--ink',def.color);
  n.style.setProperty('--size','clamp('+Math.round(def.width*.7)+'px,'+(def.width*.20)+'cqh,'+def.width+'px)');
  n.setAttribute('aria-hidden','true');
  const art=document.createElement('img');art.src=imageURL(def);art.alt='';art.draggable=false;
  art.style.transformOrigin=(def.anchorX*100)+'% '+(def.anchorY*100)+'%';n.appendChild(art);
  const taper=document.createElement('span');taper.className='material-trail';n.appendChild(taper);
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
   art.style.transform='translate('+(-def.anchorX*100)+'%,'+(-def.anchorY*100)+'%)'+(toss?' rotate('+(360*p)+'deg)':'');
  };
  follow();
  return {node:n,a,t:at,end:at+duration,follow};
 }
 return {source,point,shoot};
})();
