'use strict';
// Hand-painted standees share the battle's 512 × 320 paper cells and (256,300) pin.
// No tweening: hold each drawing until the next contact. The fourth frame is the
// original release drawing, so the firebolt and sword impact retain their anchors.
const PaperDuo=(()=>{
 const ids=Object.freeze(['ember','paladin']);
 const plans={
  basic:{times:[0,.08,.15,.30,.67,.80],poses:['ready','lift','windup','strike','recover']},
  walk:{times:[0,.12,.24,.36,.48,.60,.72],poses:['walk-contact','walk-load','walk-pass','walk-contact-back','walk-load-back','walk-pass-back']}
 };
 // The armored gait settles on each plant for longer, then keeps its swing low.
 const guardedWalk={times:[0,.19,.34,.45,.64,.79,.90],poses:['guard-plant','guard-weight','guard-slide','guard-plant-back','guard-weight-back','guard-slide-back']};
 const sheets=new Map();
 for(const id of ids)for(const kind of Object.keys(plans)){
  const guarded=id==='paladin'&&kind==='walk';
  const {times,poses}=guarded?guardedWalk:plans[kind];
  const src='assets/heroes/'+id+'-duo-'+kind+'.webp?v='+(guarded?'duo2':'duo1');
  const frames=poses.map((pose,cell)=>Object.freeze({src,cols:poses.length,rows:1,cell,pose}));
  sheets.set(id+':'+kind,{times:Object.freeze(times),frames});
 }
 function frame(id,kind,seconds){
  const plan=sheets.get(id+':'+kind);
  if(!plan||!Number.isFinite(seconds)||seconds<0)return null;
  const {times,frames}=plan,end=times[frames.length];
  // Absorb floating-point residue from the simulation's 50 ms steps at exact beats.
  const t=kind==='walk'?(seconds+1e-9)%end:seconds+1e-9;
  if(t>=end)return null;
  let cell=0;
  while(t>=times[cell+1])cell++;
  return frames[cell];
 }
 return Object.freeze({ids,has:id=>ids.includes(id),times:(id,kind)=>sheets.get(id+':'+kind)?.times,frame});
})();
if(typeof module!=='undefined')module.exports=PaperDuo;
