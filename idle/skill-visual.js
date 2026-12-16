'use strict';
/* Self-contained visual review plates. Does not drive game timing or combat. */
const PaperSkillVisual=(()=>{
 const palettes={
  blade:['#ceb28d','#b56251','#552e3a','#fff2cb'],arrow:['#a1b086','#c19767','#365d58','#fbefc7'],
  shot:['#b2a38f','#eaa963','#874a3e','#f9ead6'],fire:['#f2a26b','#d0524a','#4d2840','#fff0c4'],
  ice:['#a3d8e6','#708aca','#2f436d','#e8ffff'],wind:['#a9d7c8','#7cbabb','#34586c','#ebf7dc'],
  thorn:['#b7bf78','#6f9b61','#3b5448','#efe4b2'],note:['#d6a3be','#a170a4','#644267','#fff0dd'],
  spirit:['#bd9ad5','#895fb0','#432e60','#efdef2'],light:['#eac783','#b58b49','#634b53','#fff9d6'],
  vial:['#b5d4a7','#8279b4','#385f63','#e8f2c8'],gear:['#c7ab7d','#aa7558','#5d4852','#f3e8c6'],
  spore:['#bfa583','#99765c','#4f414c','#f2dbb9'],petal:['#df9eb4','#ae698e','#4f509e','#ffe5ce'],
  ward:['#c7be81','#85b1bd','#3a5c68','#fff0bd'],heal:['#afca9d','#a9bc78','#355d4c','#f5f0bf'],
  control:['#b6a9cb','#7a74af','#484273','#f0dff1'],impact:['#c6ae91','#a86550','#46343e','#f5e6c6'],
  bolt:['#adc8c7','#967c68','#3f404e','#efe7d2'],root:['#afa775','#7e975e','#433948','#ead7b3'],
  music:['#d6adc9','#b182ae','#513c65','#ffe9df'],shadow:['#bc9cce','#795798','#3e294f','#f2d8f7'],
  tool:['#d0b98d','#ae7757','#544349','#f2dfb7'],totem:['#a4c9bd','#6e9f9a','#3c4e54','#e6e6b6'],
  storm:['#a3c1dd','#8276b1','#343e64','#f4e5fb'],quake:['#c9b090','#a66b51','#45343f','#f1d6bd'],mark:['#c68ea9','#9d638b','#513452','#ffe0d6']
 };
 const nameMap={slash:'blade',cleave:'blade',cut:'blade',bow:'arrow',bolt:'arrow',bullet:'shot',projectile:'arrow',glyph:'light',fireball:'fire',frost:'ice',icicle:'ice',windblade:'wind',soulfire:'spirit',void:'spirit',shadow:'spirit',curse:'spirit',lightning:'light',roots:'thorn',root:'thorn',nature:'thorn',vial:'vial',potion:'vial',bomb:'vial',tool:'gear',wrench:'gear',buff:'ward',shield:'ward',guard:'ward',barrier:'ward',flower:'petal',song:'note',heal:'heal',regeneration:'heal',stun:'control',area:'impact',earth:'impact',burst:'impact'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const hash=x=>{let h=2166136261;for(const c of String(x)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
 const key=s=>String(s??'').toLowerCase().replace(/[ -]+/g,'-');
 const valid=c=>/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(c);
 const phaseNo=Object.freeze({prepare:0,windup:0,起势:0,release:1,释放:1,resolve:2,settle:2,收束:2});
 const phases=['起势','释放','收束'];
 function normalize(v={},n=0){
  const k=key(v.shape?.motif??v.motif?.id??v.motif?.type??v.motif??v.visualForm??v.form);
  let m=palettes[k]?k:nameMap[k];
  if(!m){
   const t=k+' '+key(v.visual)+' '+String(v.name??'');
   const hints=[[/shield|ward|guard|护|壁垒|盾/,'ward'],[/heal|疗|复生|回响/,'heal'],[/stun|bind|困|锁|撕扯/,'control'],[/斧|斩|砍|撕|刃|sword|melee/,'blade'],[/箭|弓|弩|shot/,'arrow'],[/冰|霜|雪/,'ice'],[/火|炎|焰|烬/,'fire'],[/风|飓/,'wind'],[/花|瓣/,'petal'],[/根|藤|荆/,'thorn'],[/曲|咏|歌|lute/,'note'],[/药|瓶|炼金/,'vial'],[/铜|铆|扳手/,'gear'],[/日|光|圣/,'light'],[/影|幽|暗|夜/,'spirit']];
   m=hints.find(([r])=>r.test(t))?.[1]??'impact';
  }
  const supplied=Array.isArray(v.colors)?v.colors:v.colors?[v.colors.primary,v.colors.secondary,v.colors.shadow,v.colors.highlight]:[];
  const c=palettes[m].map((d,i)=>valid(supplied[i])?supplied[i]:d);
  return {m,c,h:hash([v.seed??'',v.id??'',v.name??'',v.slot??'',m].join('|')),v,n};
 }
 const path=(d,f='var(--main)',extra='')=>'<path d="'+d+'" fill="'+f+'" '+extra+'/>';
 const stroke=(d,c='var(--edge)',w=2,op=1)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" opacity="'+op+'" stroke-linecap="round" stroke-linejoin="round"');
 const ellipse=(x,y,rx,ry,f='var(--main)',extra='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" '+extra+'/>';
 const group=(trans,body,extra='')=>'<g transform="'+trans+'" '+extra+'>'+body+'</g>';
 const rot=(a,b)=>group('rotate('+a+')',b);
 const at=(x,y,s,b,extra='')=>group('translate('+x+' '+y+') scale('+s+')',b,extra);
 const rim='stroke="var(--edge)" stroke-width="1.2" stroke-linejoin="round"';
 const solid=(d,ctx)=>path(d,'url(#'+ctx.p+'main)',rim);
 const minor=(d,ctx)=>path(d,'url(#'+ctx.p+'minor)',rim);
 const rock=(ctx)=>solid('M-69 32-47 11-26 17-3-11 13 7 35-7 69 28 44 41 9 45-12 39-37 46Z',ctx)+stroke('M-57 30-23 25-3-7 9 16 31 14 54 30','var(--edge)',1.4,.65);
 const vial=(ctx)=>group('rotate(-27)',solid('M-20-58h38v12l-9 8v19q38 18 39 53-3 20-19 25h-60q-21-5-19-29 5-31 40-49v-19l-10-8Z',ctx)+minor('M-42 16q34-13 80 2 10 17 3 29-7 9-20 11h-45q-21-4-20-21Z',ctx)+path('M-19-61h38v18h-38z','var(--shade)',rim)+stroke('M-34 39q-6-19 14-33M-7-32v16','var(--edge)',2,.55));
 const shield=(ctx)=>solid('M0-64 47-42 44 7Q38 43 0 68-38 43-44 7l-3-49Z',ctx)+minor('M0-52 37-35 34 9Q27 40 0 55-27 40-34 9l-3-44Z',ctx)+stroke('M0-51v101M-28-15H28M-13 10 0-6 13 10 0 25Z','var(--edge)',2,.85);
 const flare=(ctx)=>solid('M-63 9-75-10l31 7-4-32 20 14 12-35 20 16 13-26 18 31 36 16 10 23-18 24-50 17-36-14-34-9Z',ctx)+minor('M-52 9-62-5l30 18 6-25 14 13L8-38l9 27 34 2 14 17-17 18-35 7-26-9-26-3Z',ctx)+path('M-30 12q18 3 36-23L19 1l29 8-28 13-17 3Z','var(--edge)');
 const arrow=(ctx,shot=false)=>shot?solid('M-56-10h89Q50-9 66 0 50 9 33 10h-89Z',ctx)+stroke('M-46-6H32Q46-6 55-3','var(--edge)',2,.7)+path('M-57-11h12v22h-12Z','var(--shade)',rim):solid('M-75-4h110l-8-13 26 5 25 12-25 12-26 5 8-13H-75Z',ctx)+minor('M-42-4-66-16h-13l10 16-10 16h13l25-12Z',ctx)+stroke('M-64-2h99m5 0 30 2','var(--edge)',1.5,.9);
 const ice=(ctx)=>solid('M-65 11-43-18-12-17 14-52 60-28 78 3 55 28 20 24-11 42-40 24Z',ctx)+path('M-12-17 14-52 60-28 26-26Z','var(--edge)','opacity=".88"')+minor('M-65 11-12-17 26-27 20 24-11 42Z',ctx)+stroke('M-61 10-12-9 24-26 76 3M24-26 20 24','var(--edge)',1.6,.85);
 const petal=(ctx)=>solid('M-18 6Q-69 6-59-28-53-48-17-31-16-63 14-61 34-51 32-25 56-49 67-22 76 7 37 13 57 30 40 44 22 57 4 26-17 48-42 37-59 25-18 6Z',ctx)+minor('M-3 17Q-43 43-70 51-48 27-49 13-34 22-3 12Z',ctx)+ellipse(5,-5,12,10,'var(--edge)',rim)+stroke('M-40-20Q-12-16 0-6M18-47Q10-31 6-17M45-19Q27-12 21-7','var(--edge)',1.6,.75);
 const spirit=(ctx)=>solid('M-57 24Q-36 6-44-21-34-41-20-38L3-59q25 4 35 26 19 1 22 28-2 20-27 31 11 8 31 4-16 21-42 15-22 16-57-5l-27 5Z',ctx)+minor('M-28 20Q-34-22-8-34 19-42 31-18 45 3 25 21l-17-5-15 12Z',ctx)+path('M-21-6l16 2-7 8Zm30 2 15-2-8 10Z','var(--edge)')+stroke('M-20 31q16 13 35 2','var(--edge)',1.2,.6);
 const note=(ctx)=>solid('M-59 31Q-60 10-32 6l12 1 2-54 61-14v82q-4 21-32 27-16 1-22-10-5-18 23-28l15-2v-45l-33 8v57q-5 21-37 23-12-1-16-10Z',ctx)+stroke('M-12-42 36-53m-83 81q3-12 23-15m26 15q5-10 19-13','var(--edge)',2,.7);
 const wind=(ctx)=>solid('M-78 18Q-29 42 41 2 55-8 36-15 14-13-7-4-44 4-47-13-41-44 32-41 71-36 78-9 77 13 48 31-21 67-79 29Z',ctx)+stroke('M-71 27Q-7 53 62 5M-37-19Q9-47 53-28','var(--edge)',2,.78);
 const thorn=(ctx)=>solid('M-77 17Q-41 9-20-6l-14-23 29 13 16-42 16 30 39-14-13 26 26 13-36 11-4 33-17-23-37 26-4-25q-31 21-58 10Z',ctx)+minor('M-65 23Q-8-11 71-5 14 1-22 19l-19 14Z',ctx)+stroke('M-67 24Q-16-1 64-6','var(--edge)',1.5,.85);
 const gear=(ctx)=>{
  const t=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,r=[57,57,47,47,47,47][i%6];return (i?'L':'M')+(Math.cos(a)*r).toFixed(2)+' '+(Math.sin(a)*r).toFixed(2)}).join('')+'Z';
  return solid(t,ctx)+ellipse(0,0,36,36,'var(--shade)',rim)+ellipse(0,0,24,24,'none','stroke="var(--edge)" stroke-width="1.5"')+minor('M-22 4l16-7 13-30 22-5-11 14 2 8 8 6 13-8-5 18-23 5-26 21Z',ctx);
 };
 const spore=(ctx)=>solid('M-51 5q-8-18 8-31 14-20 42-13 25-14 45 7 30 5 28 29 0 18-19 25-9 27-37 19-20 11-36-1-24 2-31-18-11-4-10-17Z',ctx)+minor('M-53 8Q-44-29-15-24 16-44 41-22 63-18 67 2 13 12-53 8Z',ctx)+[-26,-1,21,40].map((x,i)=>ellipse(x,[4,-15,8,-8][i],5,4,'var(--edge)','opacity=".65"')).join('');
 const sigil=(ctx,k)=> {
  const outer=k==='control'?'M-62-8-35-38-4-19 38-49 59-21 35 2 65 25 42 49 5 25-33 46-65 20Z':k==='heal'?'M-57-22-24-30-12-60 16-57 24-28 58-22 58 22 28 25 16 58-17 58-24 29-57 24Z':'M0-69 19-27 60-36 37 0 59 38 19 27 0 69-20 27-59 38-37 0-60-36-20-27Z';
  return solid(outer,ctx)+ellipse(0,0,34,34,'var(--shade)',rim)+minor(k==='heal'?'M-7-25H7v18h18V7H7v18H-7V7h-18V-7h18Z':k==='control'?'M0-28 22 0 0 28-22 0Z':'M-7-27H7v18h19V4H7v23H-7V4h-19V-9h19Z',ctx);
 };
 const blade=(ctx)=>solid('M-75 47Q-22 25 18 3 57-19 75-63 83-29 61 7 30 47-47 64Z',ctx)+minor('M-65 48Q16 18 73-53 63-10 16 22-31 57-65 48Z',ctx)+stroke('M-58 50Q39 20 75-55','var(--edge)',2.7,.91);
 const bolt=c=>solid('M-71-7h96l-11-15 34 7 29 15-29 15-34 7L25 7h-96Z',c)+minor('M-28-5-64-20h-12l11 20-11 20h13l35-16Z',c)+path('M36-13 57-7 70-1 42 1Z','var(--edge)')+stroke('M-55-3h68','var(--edge)',1.8,.7);
 const root=c=>solid('M-68 46-49 23-24 24-34 0-9 11-1-42 17-23 17-6 50-26 42-5 29 11 58 7 74 22 53 29 29 27 35 47-47 51Z',c)+minor('M-57 45-33 34-15 28 1 4 4-37 10 2 33-12 15 22 40 29 23 36Z',c)+stroke('M-50 42-19 31 4 9 7-29M1 17l-15-4m29 8 15 4','var(--edge)',1.5,.69);
 const totem=c=>solid('M-52 42l14-23-2-62 18-14L0-51l23-7 16 16-4 62 15 23-25 15h-52Z',c)+minor('M-30-44 0-23 29-42 25-7 1 9-25-9Z',c)+path('M-24-23-7-16-16-7Zm33 7 17-7-9 16ZM-6 19H7l-6 16Z','var(--edge)')+stroke('M-36 40q37 22 70 0m-68-8q31 18 66 0','var(--edge)',2,.53);
 const storm=c=>solid('M-65 15-35-3l-4-22 36-32 17 17 26-5 29 25-9 21 21 19-23 20-44-9-16 17-24-19-29 7Z',c)+minor('M-36 1Q-28-30 8-38l-19 26 37-9-15 22 31-4-32 27 3-18-27 11 8-22Z',c)+path('M16-37-16 2 6-1-1 28 26-4 22-13 17-13 33-33Z','var(--edge)')+stroke('M-68 23q54 24 128-10','var(--edge)',1.8,.52);
 const quake=c=>rock(c)+at(-43,-2,.39,rot(37,rock(c)))+at(31,-12,.42,rot(42,rock(c)))+stroke('M-81 47-51 48-34 59-14 49 0 62 18 54 32 59 62 44 81 47','var(--edge)',2,.74);
 const mark=c=>rot(45,solid('M-46-46H46V46H-46Z',c))+ellipse(0,0,37,37,'var(--shade)',rim)+stroke('M-22-8V-22H-8 M8-22H22V-8 M22 8V22H8 M-8 22H-22V8 M0-14 14 0 0 14-14 0Z','var(--edge)',2,.80)+ellipse(0,0,4,4,'var(--edge)');
 const music=c=>at(27,-15,.75,note(c))+at(-36,19,.58,rot(-15,note(c)))+stroke('M-74 40Q1 68 80 15M-64 50Q20 72 68 31','var(--main)',2,.61);
 const shadow=c=>rot(-14,solid('M-18-58Q-56-45-54-1-59 18-83 33-39 33-14 21-13 48 22 58 52 45 48 27 66 17 77 0 76-15-7-18Z',c))+minor('M-29-27Q-8-37 21-18L42 1Q20 29-5 24-17 16-22 2Z',c)+path('M-13-4 3-2-5 6ZM10-1 29 2 18 8Z','var(--edge)');
 const tool=c=>rot(-24,solid('M-67-9h82q15-24 42-22l16 5-21 14 3 15 18 8-13 14q-24 11-45-9H-66l-12-11 9-13Z',c)+stroke('M-63-6h77q13-21 37-23','var(--edge)',2,.78)+ellipse(-65,3,4,4,'var(--shade)',rim));
 const shapes={blade,arrow,bolt,shot:c=>arrow(c,true),fire:flare,ice,wind,thorn,root,note,music,spirit,shadow,light:c=>sigil(c,'light'),vial,gear,tool,spore,petal,ward:shield,heal:c=>sigil(c,'heal'),control:c=>sigil(c,'control'),impact:rock,quake,mark,totem,storm};
 const limit=(n,a,b,d)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):d;
 const shapeSpec=ctx=>ctx.v.shape??{};
 const heroShape=ctx=>rot(limit(shapeSpec(ctx).angle,-45,45,(ctx.h%13)-6),shapes[ctx.m](ctx));

 const ring=(r,k='var(--edge)',op=.48)=>ellipse(0,0,r,r*.43,'none','stroke="'+k+'" stroke-width="1.5" opacity="'+op+'"');
 const chip=(x,y,a,b,c)=>at(x,y,a,rot(b,path('M-5 2 0-8 4 1 0 7Z',c)));
 function random(h,i){const n=Math.imul(h^(0x9e3779b9*(i+1)),0x27d4eb2d)>>>0;return ((n^(n>>>16))>>>0)/4294967296}
 function defs(ctx,icon){
  const p=ctx.p;
  return '<defs><linearGradient id="'+p+'main" x1=".22" x2=".75" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="var(--edge)"/><stop offset=".13" stop-color="var(--main)"/><stop offset=".62" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--shade)"/></linearGradient>'
    +'<linearGradient id="'+p+'minor" x1=".1" x2=".63" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="var(--main)"/><stop offset=".55" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--shade)"/></linearGradient>'
    +'<radialGradient id="'+p+'field" cx=".52" cy=".7" r=".70"><stop stop-color="var(--shade)"/><stop offset="1" stop-color="#17151c"/></radialGradient>'
    +'<radialGradient id="'+p+'glow"><stop stop-color="var(--main)" stop-opacity=".33"/><stop offset=".45" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>'
    +'<filter id="'+p+'depth" x="-35%" y="-40%" width="175%" height="200%"><feDropShadow dx="1.8" dy="5" stdDeviation="'+(icon?2.5:3.3)+'" flood-color="#09080e" flood-opacity=".83"/></filter></defs>';
 }
 const surround=(ctx,s,x,y,i)=>at(x,y,s,heroShape(ctx),'filter="url(#'+ctx.p+'depth)" '+(i??''));
 function icon(v){
  const ctx=normalize(v);ctx.p='i'+ctx.h.toString(16);
  const {c,h,p}=ctx;const tilt=(h%7)-3;
  const crest=at(96,97,.89*limit(shapeSpec(ctx).scale,.65,1.27,1),heroShape(ctx),'filter="url(#'+p+'depth)"');
  const scratches=Array.from({length:12},(_,i)=>chip(26+random(h,i)*138,22+random(h,i+30)*146,.26+random(h,i+52)*.36,i*27,'var(--main)')).join('');
  const inner='<rect x="2" y="2" width="188" height="188" rx="28" fill="url(#'+p+'field)" stroke="var(--shade)" stroke-width="3"/>'
   +'<rect x="9" y="9" width="174" height="174" rx="22" fill="none" stroke="var(--accent)" stroke-opacity=".66"/>'
   +ellipse(96,95,87,78,'url(#'+p+'glow)')+at(96,97,1,rot(45,'<rect x="-48" y="-48" width="96" height="96" rx="6" fill="none" stroke="var(--accent)" opacity=".45"/>'))+group('translate(0 0)',scratches,'opacity=".53"')+crest
   +stroke('M17 47V26l9-9h21m98 0h21l9 9v21m0 98v21l-9 9h-21m-98 0H26l-9-9v-21','var(--edge)',1,.64);
  return svg(ctx,192,192,inner,true);
 }
 const poly=(a,b,y,op)=>path('M0 '+y+' '+a+' '+(y-79)+' '+(b+24)+' '+(y-53)+' '+(b+105)+' '+(y-94)+' '+(b+226)+' '+(y-64)+' 960 '+(y-27)+'V540H0Z','#06080f','opacity="'+op+'"');
 function frame(v,phase=0){
  const n=typeof phase==='string'?(phaseNo[phase]??0):Math.max(0,Math.min(2,Math.trunc(phase)||0));
  const ctx=normalize(v,n);ctx.p='s'+ctx.h.toString(16)+n;const {h,m,p}=ctx;
  const slot=key(v.slot),passive=slot==='passive',ult=slot==='ult'||slot==='ultimate',skill=slot==='skill';
  const ranged=['arrow','bolt','shot','thorn','wind','fire','ice','vial','note','music','spore','gear','tool','petal'].includes(m);
  const ward=['ward','heal','control','light','mark','totem'].includes(m);
  const pos=passive?[[477,314],[482,300],[483,322]][n]:ult?[[479,320],[486,252],[481,329]][n]:skill?[[366,309],[529,281],[574,333]][n]:ranged?[[247,291],[505,257],[704,303]][n]:m==='blade'?[[282,316],[474,252],[667,322]][n]:[[477,330],[487,259],[520,330]][n];
  const size=(passive?[.98,1.36,.92]:ult?[1.38,2.47,1.28]:skill?[1.24,2.15,1.22]:[1.25,2.38,1.30])[n]*(['impact','quake'].includes(m)?1.26:1)*limit(shapeSpec(ctx).scale,.65,1.35,1);
  const x=pos[0]+(h%19)-9+limit(shapeSpec(ctx).x,-130,130,0),y=pos[1]+(h%13)-6+limit(shapeSpec(ctx).y,-85,85,0);
  const track=path('M122 387Q309 407 484 367T831 373','none','stroke="var(--accent)" stroke-width="1.5" opacity=".18" stroke-dasharray="4 12"');
  let phaseArt='';
  if(passive){
   const a=[115,178,144][n],b=[71,111,96][n];
   phaseArt=ellipse(x,y+26,a*1.52,110,'url(#'+p+'glow)')
    +at(x,y+71,1,ring(a,'var(--accent)',.65)+ring(b,'var(--edge)',.58)+ring(a+14,'var(--main)',.23))
    +stroke('M'+(x-a)+' '+(y+70)+'Q '+(x-a*.55)+' '+(y-40)+' '+(x+a*.40)+' '+(y-12),'var(--accent)',1.3,.45)
    +surround(ctx,size,x,y,n===2?'opacity=".63"':'opacity=".92"');
   if(n===1)phaseArt+=at(x-a*.70,y+31,.24,heroShape(ctx),'opacity=".54"')+at(x+a*.70,y+28,.24,heroShape(ctx),'opacity=".54"');
  }else if(ult){
   const castWing=n===1?294:n===0?153:231;
   phaseArt=ellipse(x,y+46,castWing+112,n===1?226:132,'url(#'+p+'glow)')
    +at(x,y+115,1,ring(castWing,'var(--accent)',.60)+ring(castWing*.82,'var(--edge)',.47)+ring(castWing*1.14,'var(--main)',.24));
   const count=n===1?5:n===0?3:5;
   for(let i=0;i<count;i++){
    const u=(i-(count-1)*.5)/((count-1)*.5),xx=x+u*castWing,yy=y+Math.abs(u)*52;
    const k=(n===1?1.41:n===0?.51:.51)*(1-.26*Math.abs(u));
    if(n===1&&m==='fire'){
     const tower=group('scale(.76 1.70)',flare(ctx));
     phaseArt+=at(xx,yy-19,k,tower,'filter="url(#'+p+'depth)" opacity="'+(.91-.15*Math.abs(u))+'"');
    }else if(n===1&&['arrow','bolt'].includes(m)){
     phaseArt+=at(xx,yy-22+Math.sin(i)*47,k,rot(68-i*6,shapes[m](ctx)),'filter="url(#'+p+'depth)"');
     phaseArt+=stroke('M'+(xx-44)+' '+(yy-133)+'L'+(xx+21)+' '+(yy+13),'var(--main)',1.6,.49);
    }else{
     phaseArt+=at(xx,yy+(n===2?52:0),k,rot((i-2)*12,heroShape(ctx)),'opacity="'+(n===1?.71:n===0?.45:.47)+'"');
    }
   }
   if(n===1&&!['fire','arrow','bolt'].includes(m))phaseArt+=surround(ctx,size*.90,x,y,'opacity=".97"');
   if(n===0)phaseArt+=surround(ctx,size*.78,x,y,'opacity=".90"');
   if(n===2)phaseArt+=surround(ctx,size*.71,x,y+37,'opacity=".66"');
  }else if(n===0){
   phaseArt=at(x,y+70,1,ring(142)+ring(117,'var(--accent)',.58)+ring(88,'var(--edge)',.34))
    +ellipse(x,y+33,184,138,'url(#'+p+'glow)')
    +[0,1,2,3].map((k)=>{const f=(h%23)/39;return stroke('M'+(x-138+k*21)+' '+(y+63)+' Q '+(x+22-25*k)+' '+(y+16-34*f)+' '+(x+93-k*24)+' '+(y-74-k*11),'var(--edge)',1.7,.18+k*.07)}).join('')
    +surround(ctx,size,x,y,'opacity=".96"');
  }else if(n===1){
   const twist=(h%11)-5;
   phaseArt=ellipse(x,y,268,176,'url(#'+p+'glow)')+at(x,y+93,1,ring(222,'var(--accent)',.53)+ring(177,'var(--main)',.31));
   if(skill){
    phaseArt+=at(x,y+72,1.02,ring(148,'var(--main)',.62)+ring(99,'var(--edge)',.70))
     +surround(ctx,.70,x-102,y+55,'opacity=".49"')
     +surround(ctx,.54,x+123,y+47,'opacity=".55"')
     +stroke('M'+(x-133)+' '+(y+105)+'Q '+x+' '+(y+34)+' '+(x+149)+' '+(y+90),'var(--edge)',2,.44);
   }else if(ranged){
    phaseArt+=path('M129 338Q328 223 '+(x+184)+' '+(y-10)+' Q '+(x-94)+' '+(y-4)+' 120 356Z','var(--accent)','opacity=".25"')
     +stroke('M112 342Q359 218 '+(x+167)+' '+(y-6),'var(--main)',2,.54);
    phaseArt+=surround(ctx,.66,x-198,y+38,'opacity=".36"')+surround(ctx,.83,x+163,y-2,'opacity=".40"');
   }else if(ward){
    phaseArt+=at(x,y,2.05,ring(103,'var(--edge)',.48)+ring(90,'var(--main)',.62)+rot(90,ring(113,'var(--accent)',.59)));
   }else if(m==='blade'){
    phaseArt+=at(x-95,y+58,1.55,rot(-13,blade(ctx)),'opacity=".36"')+stroke('M144 365Q481 362 756 175','var(--edge)',2.2,.42);
   }else{
    phaseArt+=at(x-131,y+118,1.03,rock(ctx),'opacity=".70"')+at(x+139,y+102,.77,rot(12,rock(ctx)),'opacity=".64"');
   }
   phaseArt+=at(x,y,size,rot(twist,heroShape(ctx)),'filter="url(#'+p+'depth)"');
  }else{
   phaseArt=ellipse(x,y+43,230,110,'url(#'+p+'glow)')+at(x,y+75,1,ring(198,'var(--accent)',.52)+ring(148,'var(--main)',.64)+ring(95,'var(--edge)',.61))
    +surround(ctx,size,x,y,'opacity=".79"')
    +[0,1,2,3].map(k=>at(x-103+k*65,y+61-k*10,.26+k*.04,rot(k*29,m==='impact'?rock(ctx):shapes[m](ctx)),'opacity=".44"')).join('');
  }
  const scatter=Array.from({length:(passive?[6,13,7]:ult?[14,26,20]:[11,22,15])[n]},(_,i)=>{
   const a=random(h,i+n*23)*Math.PI*2,d=(n===1?74:38)+random(h,i+80)*(n===1?225:135);
   const xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.63;
   return chip(xx.toFixed(1),yy.toFixed(1),(.28+random(h,i+49)*(n===1?1.13:.77)).toFixed(2),i*37, i%4?'var(--main)':'var(--edge)');
  }).join('');
  const moon=ellipse(x+19,y-100,289,223,'url(#'+p+'glow)');
  const bg='<rect width="960" height="540" fill="url(#'+p+'field)"/>'+moon+poly(175,355,319,.52)+poly(120,404,378,.34)
   +'<path d="M0 431q178-39 366-10t594-20v139H0Z" fill="#17121c" opacity=".58"/>'+track
   +'<rect x="12" y="12" width="936" height="516" rx="9" fill="none" stroke="var(--accent)" opacity=".50"/>'
   +stroke('M26 77V39l13-13h43m796 0h43l13 13v38m0 386v38l-13 13h-43m-796 0H39l-13-13v-38','var(--main)',1,.68);
  const markers='<g opacity=".75">'+[0,1,2].map((i)=>ellipse(446+i*34,503,4+(n===i?1.5:0),4+(n===i?1.5:0),n===i?'var(--edge)':'var(--accent)')).join('')+'</g>';
  return svg(ctx,960,540,bg+phaseArt+group('translate(0 0)',scatter,'opacity=".68"')+markers,false);
 }
 function svg(ctx,w,h,inner,icon){
  const {c,v,n}=ctx;
  const name=[v.name??'技能',icon?'效果图标':phases[n]].join(' · ');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" style="--main:'+c[0]+';--accent:'+c[1]+';--shade:'+c[2]+';--edge:'+c[3]+'"><title>'+esc(name)+'</title>'+defs(ctx,icon)+inner+'</svg>';
 }
 return Object.freeze({icon,frame,motifs:Object.freeze(Object.keys(shapes)),phases:Object.freeze(phases)});
})();
if(typeof module!=='undefined')module.exports=PaperSkillVisual;
