'use strict';
/* Presentation-only 2D combat feel: hit flash, directional recoil, anticipation/lunge squash-stretch, and release smear frames.
   Driven strictly by the battle simulation clock so pause, playback speed, and replays stay deterministic. */
const PaperCombatFeel=(()=>{
 const HEAVY=new Set(['axeman','paladin','nightwatch']);
 const AGILE=new Set(['warden','swordsman','captain']);
 const RANGED=new Set(['hunter','gunslinger','tinkerer']);

 const PROFILES=Object.freeze({
  heavy:      {back:-3.6,fwd:6.2,backLean:-4.2,fwdLean:4.8,backSx:1.035,backSy:0.955,fwdSx:1.065,fwdSy:0.955,smearDur:.105,melee:true, arc:1.12},
  agile:      {back:-3.0,fwd:6.8,backLean:-3.6,fwdLean:5.4,backSx:1.025,backSy:0.965,fwdSx:1.075,fwdSy:0.950,smearDur:.090,melee:true, arc:1.02},
  ranged:     {back:-2.0,fwd:2.4,backLean:-2.2,fwdLean:-2.0,backSx:1.018,backSy:0.980,fwdSx:0.970,fwdSy:1.028,smearDur:.082,melee:false,arc:0.80},
  caster:     {back:-2.0,fwd:2.8,backLean:-2.5,fwdLean:2.8,backSx:1.020,backSy:0.975,fwdSx:0.972,fwdSy:1.032,smearDur:.090,melee:false,arc:0.86},
  enemyMelee: {back:-3.2,fwd:5.8,backLean:-4.0,fwdLean:4.8,backSx:1.030,backSy:0.960,fwdSx:1.065,fwdSy:0.955,smearDur:.095,melee:true, arc:1.00},
  enemyRanged:{back:-2.0,fwd:2.3,backLean:-2.2,fwdLean:-1.8,backSx:1.018,backSy:0.980,fwdSx:0.975,fwdSy:1.024,smearDur:.080,melee:false,arc:0.78},
  boss:       {back:-4.0,fwd:6.8,backLean:-4.2,fwdLean:5.0,backSx:1.035,backSy:0.955,fwdSx:1.070,fwdSy:0.950,smearDur:.115,melee:true, arc:1.25}
 });

 const clamp01=x=>x<=0?0:x>=1?1:x;
 const easeOut=x=>{const u=1-clamp01(x);return 1-u*u*u};
 const easeIn=x=>{const u=clamp01(x);return u*u};
 const smooth=x=>{const u=clamp01(x);return u*u*(3-2*u)};

 function profileFor(unit,enemyCard){
  if(!unit)return PROFILES.caster;
  if(unit.ally){
   if(HEAVY.has(unit.id))return PROFILES.heavy;
   if(AGILE.has(unit.id))return PROFILES.agile;
   if(RANGED.has(unit.id))return PROFILES.ranged;
   return PROFILES.caster;
  }
  if(unit.big||enemyCard?.tier==='boss')return PROFILES.boss;
  return enemyCard?.far||unit.reach>=2?PROFILES.enemyRanged:PROFILES.enemyMelee;
 }

 const NEUTRAL=Object.freeze({tx:0,ty:0,lean:0,sx:1,sy:1,smear:0,smearSkew:0});

 // Continuous 2D weight curve:
 //   1) Anticipation coil (0 -> release): pull back, crouch/squash, build tension.
 //   2) Explosive release snap + 2D smear (release -> release + smearDur): whip forward + stretch.
 //   3) Damped follow-through settle (release + smearDur -> end): elastic return instead of dead hold.
 function attackKinetic(kind,age,beats,profile,still=false){
  if(still||!beats||!profile||!Number.isFinite(age)||age<0||age>=beats.end)return NEUTRAL;
  const rel=beats.release||.30,end=beats.end||.80;
  const isUlt=kind==='ult',isSkill=kind==='skill';
  const amp=isUlt?1.18:isSkill?1.12:1;
  // Preserve exact ultScale vertical box height (1.15) measured by motion-test during ult cast.
  const keepY=isUlt;
  const snapDur=isUlt?.068:isSkill?.062:.052;
  const holdDur=isUlt?.075:isSkill?.068:.058;
  const smearDur=profile.smearDur*(isUlt?1.2:isSkill?1.1:1);

  if(age<rel){
   // Anticipation ramps up gently then holds high tension just before release.
   const p=clamp01(age/rel);
   const coil=p<.72?easeIn(p/.72):1-.06*Math.sin(((p-.72)/.28)*Math.PI);
   return {
    tx:profile.back*coil*amp,
    ty:0,
    lean:keepY?0:profile.backLean*coil*amp,
    sx:1+(profile.backSx-1)*coil*(isUlt?.6:amp),
    sy:keepY?1:1+(profile.backSy-1)*coil*amp,
    smear:0,
    smearSkew:0
   };
  }
  const post=age-rel;
  const smear=post<smearDur?Math.pow(1-post/smearDur,1.35):0;
  if(post<snapDur){
   // Razor-fast whip from coiled anticipation straight through into strike apex.
   const u=easeOut(post/snapDur);
   return {
    tx:(profile.back+(profile.fwd-profile.back)*u)*amp,
    ty:0,
    lean:keepY?0:(profile.backLean+(profile.fwdLean-profile.backLean)*u)*amp,
    sx:1+((profile.backSx-1)+(profile.fwdSx-profile.backSx)*u)*(isUlt?.5:amp),
    sy:keepY?1:1+((profile.backSy-1)+(profile.fwdSy-profile.backSy)*u)*amp,
    smear,
    smearSkew:(profile.melee?-10:-5)*(1-post/smearDur)
   };
  }
  const settleAge=post-snapDur;
  const settleSpan=Math.max(.14,end-rel-snapDur);
  // Brief peak hold then springy damped recovery (no 370ms frozen strike!).
  if(settleAge<holdDur){
   const h=smooth(settleAge/holdDur);
   const decay=1-.18*h;
   return {
    tx:profile.fwd*decay*amp,
    ty:0,
    lean:keepY?0:profile.fwdLean*decay*amp,
    sx:1+(profile.fwdSx-1)*decay*(isUlt?.4:amp),
    sy:keepY?1:1+(profile.fwdSy-1)*decay*amp,
    smear,
    smearSkew:(profile.melee?-12:-6)*smear
   };
  }
  const rec=clamp01((settleAge-holdDur)/Math.max(.08,settleSpan-holdDur));
  // Subtle damped recoil bounce back to neutral guard pose.
  const wave=Math.cos(rec*Math.PI*1.15)*(1-rec)*(1-rec);
  const tail=.82*wave;
  return {
   tx:profile.fwd*tail*amp,
   ty:0,
   lean:keepY?0:profile.fwdLean*tail*amp,
   sx:1+(profile.fwdSx-1)*Math.max(0,tail)*(isUlt?.25:amp),
   sy:keepY?1:1+(profile.fwdSy-1)*Math.max(0,tail)*amp,
   smear,
   smearSkew:0
  };
 }

 // Hit flash + directional recoil specification.
 function makeHitFlash(e,arrival,dir,targetMaxHp){
  const hpDmg=e.delta<0?-e.delta:0;
  const shDmg=e.shieldDelta<0?-e.shieldDelta:0;
  if(hpDmg<=0&&shDmg<=0)return null;
  if(e.dot&&hpDmg>0){
   return {at:arrival,until:arrival+.072,peakUntil:arrival+.036,kind:'dot',dir:0,heavy:false};
  }
  const shieldOnly=hpDmg<=0&&shDmg>0;
  const ratio=targetMaxHp>0?(hpDmg+shDmg)/targetMaxHp:0;
  const heavy=Boolean(e.critical||e.action==='ult'||ratio>=.13);
  const dur=shieldOnly?(heavy?.100:.082):(heavy?.122:.094);
  const peak=shieldOnly?(heavy?.044:.036):(heavy?.054:.042);
  const recoilDur=shieldOnly?.085:(heavy?.130:.105);
  return {
   at:arrival,
   until:arrival+Math.max(dur,recoilDur),
   flashUntil:arrival+dur,
   peakUntil:arrival+peak,
   recoilUntil:arrival+recoilDur,
   kind:shieldOnly?'shield':'hp',
   dir:dir||1,
   heavy
  };
 }

 // A control hit is a distinct visual event, even when the spell deals no HP damage.
 function makeStunFlash(at,dir){return {at,until:at+.34,flashUntil:at+.22,peakUntil:at+.10,recoilUntil:at+.34,kind:'stun',dir:dir||1,heavy:true};}
 const NO_HIT=Object.freeze({phase:'',rx:0,ry:0,rlean:0,rsx:1,rsy:1});

 function hitReaction(flash,sample,still=false){
  if(!flash||sample<flash.at-1e-6||sample>=flash.until)return NO_HIT;
  const age=Math.max(0,sample-flash.at);
  let phase='';
  if(flash.kind==='dot'){
   if(sample<flash.until)phase='dot';
   return {phase,rx:0,ry:0,rlean:0,rsx:1,rsy:1};
  }
  if(sample<flash.flashUntil){
   const isPeak=sample<flash.peakUntil;
   phase=flash.kind==='stun'?(isPeak?'stun-peak':'stun-fade'):flash.kind==='shield'?(isPeak?'shield-peak':'shield-fade'):(isPeak?(flash.heavy?'hp-heavy':'hp-peak'):'hp-fade');
  }
  if(still||sample>=flash.recoilUntil)return {phase,rx:0,ry:0,rlean:0,rsx:1,rsy:1};
  const rp=clamp01(age/Math.max(.01,flash.recoilUntil-flash.at));
  // Fast snap-back away from impact, then crisp damped return.
  const kick=rp<.22?easeOut(rp/.22):Math.pow(1-(rp-.22)/.78,1.8);
  const mag=flash.kind==='stun'?7.4:flash.kind==='shield'?1.2:(flash.heavy?3.2:2.0);
  const tiltMag=flash.kind==='stun'?5.2:flash.kind==='shield'?0.9:(flash.heavy?2.4:1.4);
  const squash=flash.kind==='stun'?.055:flash.kind==='shield'?0:(flash.heavy?.032:.018);
  return {
   phase,
   rx:flash.dir*mag*kick,
   ry:flash.kind==='stun'?-1.2*kick:0,
   rlean:flash.dir*tiltMag*kick,
   rsx:1+squash*kick,
   rsy:1-squash*kick
  };
 }

 // Inject crisp SVG solid-silhouette hit-flash filters (preserving exact paper alpha!).
 function installFilters(){
  if(typeof document==='undefined'||document.getElementById('paper-combat-feel-defs'))return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.id='paper-combat-feel-defs';
  svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;pointer-events:none';
  svg.innerHTML='<defs>'+
   // Subtle warm-paper hit flash: preserves character linework underneath a clear bright wash.
   '<filter id="paper-hit-flash" color-interpolation-filters="sRGB">'+
    '<feColorMatrix type="matrix" values="0.54 0 0 0 0.44  0 0.52 0 0 0.42  0 0 0.50 0 0.39  0 0 0 1 0" result="white"/>'+
    '<feDropShadow dx="0" dy="0" stdDeviation="1.3" flood-color="#fff4d6" flood-opacity="0.48"/>'+
   '</filter>'+
   // Heavy / Critical hit flash: punchier ivory wash while still preserving silhouette detail.
   '<filter id="paper-hit-heavy" color-interpolation-filters="sRGB">'+
    '<feColorMatrix type="matrix" values="0.38 0 0 0 0.58  0 0.36 0 0 0.54  0 0 0.34 0 0.49  0 0 0 1 0" result="white"/>'+
    '<feDropShadow dx="0" dy="0" stdDeviation="2.0" flood-color="#ffdfa6" flood-opacity="0.62"/>'+
   '</filter>'+
   // A hard stun has a brighter, longer ivory/gold shock than even a crit.
   '<filter id="paper-stun-flash" color-interpolation-filters="sRGB">'+
    '<feColorMatrix type="matrix" values="0.25 0 0 0 0.72  0 0.22 0 0 0.66  0 0 0.22 0 0.48  0 0 0 1 0"/>'+
    '<feDropShadow dx="0" dy="0" stdDeviation="2.3" flood-color="#ffe5a9" flood-opacity="0.90"/>'+
   '</filter>'+
   // Shield-absorbed hit flash: restrained icy-cyan tint preserving armor details.
   '<filter id="paper-shield-flash" color-interpolation-filters="sRGB">'+
    '<feColorMatrix type="matrix" values="0.52 0 0 0 0.28  0 0.52 0 0 0.42  0 0 0.50 0 0.50  0 0 0 1 0" result="ice"/>'+
    '<feDropShadow dx="0" dy="0" stdDeviation="1.5" flood-color="#9ee9ff" flood-opacity="0.56"/>'+
   '</filter>'+
  '</defs>';
  document.body.prepend(svg);
 }

 // A short physical orbit of gold stars, not a second permanent status icon.
 // The only clock is the existing manually-seeked battle presentation clock.
 function stunHead(board,unit,at,still=false){
  const entity=document.getElementById('u'+unit.key),body=entity?.querySelector('.actor'),pic=body?.querySelector('img');
  if(!body||!pic)return null;
  const node=document.createElement('span');node.className='stun-head-pulse';node.dataset.actor=String(unit.key);
  node.dataset.fx='stun-head-pulse';node.setAttribute('aria-hidden','true');
  const uid='stun-'+unit.key+'-'+Math.round(at*1000),star='M0,-10 L2.7,-3 L9,-5 L5,1 L8,7 L1,5 L-4,10 L-4,3 L-10,0 L-3,-3 Z';
  node.innerHTML='<svg viewBox="-70 -32 140 64" xmlns="http://www.w3.org/2000/svg"><defs>'+
    '<radialGradient id="'+uid+'-glow"><stop offset="0" stop-color="#fff8d5" stop-opacity=".85"/><stop offset=".45" stop-color="#ffcc69" stop-opacity=".45"/><stop offset="1" stop-color="#d89d32" stop-opacity="0"/></radialGradient>'+
    '<linearGradient id="'+uid+'-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffce4"/><stop offset=".35" stop-color="#ffe598"/><stop offset=".7" stop-color="#bf7c2a"/><stop offset="1" stop-color="#fff6c3"/></linearGradient></defs>'+
    '<ellipse class="stun-halo" rx="44" ry="19" fill="url(#'+uid+'-glow)"/>'+
    '<path class="stun-arc rear" d="M-48 3 Q-23 -22 27 -14 Q45 -10 53 1" fill="none" stroke="#c98b39" stroke-width="2.6" stroke-linecap="round"/>'+
    '<path class="stun-arc front" d="M-54 1 Q-20 27 39 12 Q52 9 59 0" fill="none" stroke="#ffe4a1" stroke-width="2.2" stroke-linecap="round"/>'+
    [0,1,2].map((_,i)=>'<g class="stun-star" data-n="'+i+'"><circle r="13" fill="url(#'+uid+'-glow)"/><path d="'+star+'" fill="url(#'+uid+'-metal)" stroke="#fff4c2" stroke-width="1.1" stroke-linejoin="round"/><path d="M0 -8 L1 -1 L6 0 L1 1 L0 6 L-1 1 L-6 0 L-1 -1Z" fill="#fffde9" opacity=".85"/></g>').join('')+
    Array.from({length:8},(_,i)=>'<circle class="stun-spark" data-n="'+i+'" r="'+(i%3===0?1.8:1.1)+'" fill="'+(i%2?'#e8a749':'#fff3cd')+'"/>').join('')+'</svg>';
  board.appendChild(node);const d=.78;
  const a=node.animate([{opacity:.15,offset:0},{opacity:1,offset:.09},{opacity:1,offset:.62},{opacity:0,offset:1}],{duration:d*1000,fill:'both'});a.pause();a.currentTime=0;
  const stars=[...node.querySelectorAll('.stun-star')],sparks=[...node.querySelectorAll('.stun-spark')],halo=node.querySelector('.stun-halo');
  const follow=()=>{
   const p=pic.getBoundingClientRect(),box=board.getBoundingClientRect(),life=entity.querySelector('.life')?.getBoundingClientRect();
   const h=Math.max(32,p.height),w=Math.max(52,Math.min(150,h*.83)),cx=p.left+p.width/2-box.left;
   // The target's visual head, not its feet or the status icon row.
   const headY=Math.max(p.top+Math.min(12,h*.09),life?life.bottom+17:p.top)-box.top;
   node.style.width=w+'px';node.style.left=cx+'px';node.style.top=headY+'px';
   const phase=clamp01(Number(a.currentTime||0)/(d*1000)),angle=still?0:phase*Math.PI*3.5;
   halo.setAttribute('opacity',String((1-phase)*.62));
   stars.forEach((st,i)=>{const th=angle+i*Math.PI*2/3,x=Math.cos(th)*43,y=Math.sin(th)*13-1,depth=.80+.21*(Math.sin(th)+1)/2;
    st.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+((still?0:angle*47+i*13)%360).toFixed(1)+') scale('+depth.toFixed(2)+')');
    st.setAttribute('opacity',String(.78+.22*(Math.sin(th)+1)/2));});
   sparks.forEach((sp,i)=>{const th=i*Math.PI/4+.25,rad=still?24:17+phase*40;sp.setAttribute('cx',(Math.cos(th)*rad).toFixed(2));sp.setAttribute('cy',(Math.sin(th)*rad*.55).toFixed(2));sp.setAttribute('opacity',String((1-phase)**2));});
   if(unit.hp<=0)node.style.visibility='hidden';
  };
  follow();return {node,a,t:at,end:at+d,follow};
 }
 // Draw crisp 2D animation smear arcs on the live battle canvas (PaperLiveInk).
 function drawSmear(ctx,fx){
  if(fx.cue!=='attack-smear')return false;
  if(fx.still)return true;
  const p=fx.phase,b=fx.body,dir=fx.dir||1;
  // Snappy 2D smear envelope: hits peak immediately on frame 1, shears cleanly out.
  const alpha=Math.pow(1-p,1.45)*(fx.bonus>=2?1:.88);
  if(alpha<=.02)return true;
  const ink=fx.potion||'#f6d89c';
  const melee=Boolean(fx.worldWidth); // passed as 1 for melee, 0 for ranged/caster
  const scale=(fx.worldLength||1)*(fx.bonus>=2?1.22:fx.bonus===1?1.12:1);
  const [x,y]=fx.p;
  ctx.translate(x,y-b*.44);
  ctx.scale(dir,1);

  if(melee){
   // Classic 2D dry-brush slash smear crescent + speed streaks anchored to weapon swing!
   const r=b*.54*scale;
   const sweepStart=-1.35+p*.42;
   const sweepEnd=0.72+p*.35;
   ctx.save();
   // Outer colored ink smear body
   ctx.globalAlpha=alpha*.48;
   ctx.fillStyle=ink;
   ctx.beginPath();
   ctx.arc(b*.06,0,r,sweepStart,sweepEnd,false);
   ctx.arc(-b*.08,b*.05,r*.60,sweepEnd,sweepStart,true);
   ctx.closePath();
   ctx.fill();

   // Razor-sharp cream leading edge (classic 2D animation smear highlight!)
   ctx.globalAlpha=alpha*.80;
   ctx.strokeStyle='#fff7df';
   ctx.lineWidth=Math.max(2.2,b*.048*scale*(1-p*.5));
   ctx.lineCap='round';
   ctx.beginPath();
   ctx.arc(b*.06,0,r*.94,sweepStart+.18,sweepEnd-.04,false);
   ctx.stroke();

   // Inner speed-arc dry-brush line
   ctx.globalAlpha=alpha*.58;
   ctx.strokeStyle='#fff2ca';
   ctx.lineWidth=Math.max(1.2,b*.022*scale*(1-p*.4));
   ctx.beginPath();
   ctx.arc(b*.02,b*.02,r*.74,sweepStart+.36,sweepEnd-.16,false);
   ctx.stroke();

   // 2 quick kinetic whip streaks trailing behind the apex
   ctx.globalAlpha=alpha*.72;
   ctx.strokeStyle='#fff6dc';
   ctx.lineWidth=Math.max(1.1,b*.018);
   for(let i=0;i<2;i++){
    const sy=(i===0?-0.22:0.16)*b*scale;
    const len=(0.34+i*.12)*b*scale*(1-p*.35);
    const sx=b*(.18+p*.18);
    ctx.beginPath();
    ctx.moveTo(sx-len,sy);
    ctx.lineTo(sx,sy+(i===0?.05:-.04)*b);
    ctx.stroke();
   }
   ctx.restore();
  }else{
   // Snappy ranged/caster directional release burst + kinetic motion lines!
   const r=b*.36*scale;
   ctx.save();
   ctx.globalAlpha=alpha*.82;
   ctx.strokeStyle='#fff6de';
   ctx.lineWidth=Math.max(1.6,b*.030*(1-p*.45));
   ctx.lineCap='round';
   for(let i=-1;i<=1;i++){
    const ang=i*.36;
    const d0=b*(.14+p*.12),d1=d0+r*(.72-Math.abs(i)*.14)*(1-p*.25);
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang)*d0,Math.sin(ang)*d0);
    ctx.lineTo(Math.cos(ang)*d1,Math.sin(ang)*d1);
    ctx.stroke();
   }
   // Soft crescent snap flare in hero's ink tint
   ctx.globalAlpha=alpha*.55;
   ctx.strokeStyle=ink;
   ctx.lineWidth=Math.max(2.4,b*.052*(1-p*.5));
   ctx.beginPath();
   ctx.arc(b*.14,0,r*.55,-.65,.65,false);
   ctx.stroke();
   ctx.restore();
  }
  return true;
 }

 if(typeof window!=='undefined'){
  window.PaperLiveInk=window.PaperLiveInk||{};
  window.PaperLiveInk.combatSmear=drawSmear;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installFilters,{once:true});
  else installFilters();
 }

 return Object.freeze({PROFILES,profileFor,attackKinetic,makeHitFlash,makeStunFlash,stunHead,hitReaction,installFilters,drawSmear});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperCombatFeel;
