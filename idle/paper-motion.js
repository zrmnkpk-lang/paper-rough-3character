'use strict';
/* Paper VFX are a second layer. No effect pixel participates in actor fitting. */
const PaperMotion=(()=>{
 const colors={warden:'#d994ba',hunter:'#c7e6ac',ember:'#ffac67',paladin:'#ffd790',gunslinger:'#e8b988',axeman:'#fda77d',frostmage:'#a9e9ff',cleric:'#ffe5a6',swordsman:'#dce9ff',druid:'#bae28b',bard:'#dfc6ff',nightwatch:'#e5b18b',captain:'#96dddb',alchemist:'#dfd286',blossom:'#f1b0c8',witchdoctor:'#a6ead5',tinkerer:'#e9bf8f',stormcaller:'#b9d5ed'};
 const ranges=new Set(['hunter','ember','frostmage','cleric','gunslinger','druid','bard','alchemist','blossom','witchdoctor','tinkerer','stormcaller','archer','moth','seer','boss','regent']);
 const travel=(id,action)=>ranges.has(id)&&action&&!(action==='ult'&&['ember','frostmage','cleric','druid','stormcaller'].includes(id))&&!(action==='skill'&&['cleric','druid','frostmage','witchdoctor','stormcaller'].includes(id));
 const times=Paper.castTime, vfxIntensity=2;
 const beats=Object.freeze({
  basic:Object.freeze({windup:.15,release:.30,end:times.basic}),
  skill:Object.freeze({windup:.19,release:.53,settle:.89,end:times.skill}),
  ult:Object.freeze({release:.62,settle:1.36,end:times.ult})
 });
 const duration=kind=>beats[kind]?.end??0;
 const release=kind=>beats[kind]?.release??0;
 const flight=kind=>kind==='ult'?.36:.30;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 function pose(kind,t){
  const plan=beats[kind];
  if(!plan||t>=plan.end-1e-7)return 'idle';
  if(t<plan.release)return kind==='ult'?'charge':kind==='skill'?(t<plan.windup?'skill-ready':'skill-windup'):(t<plan.windup?'ready':'windup');
  if(t>=plan.settle)return kind==='skill'?'skill-settle':'settle';
  return kind==='ult'?'cast':kind==='skill'?'skill-cast':'strike';
 }
 function ultScale(kind,t){
  if(kind!=='ult')return 1;
  const {release,settle}=beats.ult;
  const swell=t<release?smooth((t-(release-.055))/.055):t<settle?1:1-smooth((t-settle)/Math.min(.23,beats.ult.end-settle));
  return 1+.15*swell;
 }
 const s=(d,fill='var(--ink)',ex='')=>'<path d="'+d+'" fill="'+fill+'" '+ex+'/>';
 const line=(d,w=2)=>s(d,'none','stroke="var(--cream)" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"');
 const chips=(xs)=>xs.map(([x,y,n])=>s(`M${x} ${y-n}l${n*.64} ${n}l${-n*.64} ${n}l${-n*.64} ${-n}Z`,'var(--cream)')).join('');
 const ice=()=>'<ellipse cx="60" cy="83" rx="51" ry="9" fill="var(--ink)" opacity=".28"/>'+[
 [11,80,24,32,34,78],[22,81,33,47,45,78],[34,81,47,18,59,79],[48,82,65,7,77,80],[70,83,92,28,96,78],[89,81,108,43,111,75]
 ].map(([a,b,c,d,e,f],i)=>s(`M${a} ${b}L${c} ${d}L${e} ${f}L${(a+e)/2} 87Z`,i%2?'#7ec6e5':'var(--ink)','stroke="var(--cream)" stroke-width="1.2"')+s(`M${c} ${d}L${e} ${f}L${(a+e)/2} 87Z`,'#4d88a7','opacity=".56"')).join('');
 const notes=()=>s('M19 59L44 50 44 30 75 24 75 60 62 67 55 60 68 54V34L51 37V55L35 66 21 68Z')+line('M13 76Q63 89 108 63 M22 81Q62 95 96 77')+chips([[23,35,6],[92,38,5],[95,63,3]]);
 const spiral=()=>s('M7 80Q68 88 96 64Q98 53 75 57Q46 64 54 51Q58 44 91 26Q59 28 37 47Q28 64 57 67Q89 61 85 68Q72 81 7 83Z')+line('M13 90Q80 96 106 73 M31 67Q15 62 33 48 M78 34L103 21')+chips([[42,32,5],[111,52,4],[80,21,5]]);
 const blossom=()=>s('M58 85L59 47Q31 58 19 66Q28 80 57 69Q81 76 103 58Q79 54 61 66Z','#8dc58d')+s('M59 50Q38 52 36 39Q35 29 50 33Q38 15 54 16Q62 16 63 29Q77 16 84 26Q87 34 72 40Q90 44 78 53Q69 59 59 50Z','var(--ink)','stroke="var(--cream)" stroke-width="1.4"')+chips([[59,41,6],[26,45,5],[100,35,5],[92,70,3]]);
 const vial=()=>s('M24 67L57 31 55 26 59 20 77 30 75 37 68 38 55 80 45 86 28 79Z','var(--ink)','stroke="var(--cream)" stroke-width="2"')+line('M33 67L48 73 58 55M65 24L73 29')+chips([[88,60,6],[80,46,4],[102,48,3]]);
 const totem=()=>s('M38 85L47 68 47 34 57 22 74 33 74 69 83 85Z','var(--ink)','opacity=".75" stroke="var(--cream)" stroke-width="2"')+line('M47 37L57 45L74 37 M55 54L60 60 66 54M42 72L60 78 77 72 M30 44L20 58 30 69 M91 44L101 57 91 69')+chips([[30,27,5],[93,29,5]]);
 const gear=()=>s('M20 72L28 51 44 50 51 38 68 38 76 50 91 50 99 72 83 84H37Z','var(--ink)','opacity=".68" stroke="var(--cream)" stroke-width="2"')+line('M46 67L49 57H71L75 67 68 76H53Z M20 72L40 71M80 71L99 72')+chips([[23,38,5],[91,40,5],[61,26,4]]);
 const tide=()=>s('M8 82Q27 88 40 69Q51 50 73 56Q86 60 96 48Q94 68 72 71Q57 71 47 81Q36 92 8 87Z')+line('M19 83Q38 86 48 73Q60 62 78 64 M76 17V68 M65 31H88 M58 58Q61 74 76 74Q91 74 95 58 M51 61L58 56 64 61 M89 61L95 56 102 61',2.4)+chips([[34,59,4],[102,46,5]]);
 const lantern=()=>s('M60 19L78 44 74 74 60 86 46 74 42 44Z','var(--ink)','opacity=".52" stroke="var(--cream)" stroke-width="2"')+line('M60 25V77M49 44H71M49 68H71M32 49L19 41M89 49L101 41M34 67L19 74M87 67L101 74')+chips([[60,53,13]]);
 const guard=()=>s('M60 16L84 28V54 Q82 69 60 84Q38 69 36 54V28Z','var(--ink)','opacity=".36" stroke="var(--cream)" stroke-width="3"')+line('M60 22L78 33V53Q77 65 60 77Q43 65 42 53V33Z M60 39V63 M51 50H69')+chips([[26,56,5],[94,45,5]]);
 const crescent=(paired=false)=>s('M12 78Q56 76 103 22Q92 65 19 86L8 84Z','var(--ink)')+line('M16 80Q62 79 101 25',2)+(paired?s('M37 93Q86 82 105 47Q103 76 51 95Z','var(--cream)','opacity=".64"'):'')+chips([[94,18,5],[79,36,4],[104,57,6]]);
 const roots=()=>s('M10 85L36 77 27 68 43 70 36 52 49 58 55 30 66 50 75 42 76 61 90 55 84 75 109 84 78 87 64 83 46 89Z','var(--ink)','stroke="var(--cream)" stroke-width="1.5"')+line('M33 82L54 74 60 56 68 74 88 82M54 74L45 63M68 74L79 67');
 const flare=()=>s('M14 81L27 61 21 43 42 59 46 31 54 45 68 17 76 42 93 27 87 54 106 50 99 69 114 81 78 88 29 88Z','var(--ink)','stroke="var(--cream)" stroke-width="1.2"')+s('M34 83L51 64 58 73 71 40 78 66 92 58 86 81Z','#fff0ba')+chips([[28,33,6],[79,19,5],[103,38,4]]);
 const light=()=>s('M34 82L54 21 60 12 65 21 86 82 60 92Z','var(--ink)','opacity=".35"')+line('M57 39H63V53H77V59H63V73H57V59H43V53H57Z')+chips([[29,58,6],[92,46,5],[69,24,5],[45,77,3]]);
 const sparks=()=>line('M33 70L41 60 M42 44L52 55 M60 31L61 51 M82 40L70 54 M87 67L73 60 M68 77L64 65',2.6)+chips([[58,57,8],[25,57,4],[89,49,4]]);
 const rip=()=>s('M12 83L34 70 30 79 50 70 46 77 73 58 60 78 105 68 88 80 110 83 78 89 41 87Z','var(--ink)')+line('M16 84L35 78 47 82 63 73 60 83 99 77',2)+chips([[70,47,7],[92,58,4],[40,62,5]]);
 const mark=()=>line('M39 37L49 31M71 31L81 37M39 63L49 69M71 69L81 63M60 36L72 50 60 64 48 50Z')+chips([[60,50,5]]);
 // A thrown wrench silhouette for the tinkerer’s basic only; skills keep their gear effects.
 const wrench=()=>s('M22 44L69 44Q75 32 86 30L100 31L89 40L89 49L101 59L87 60Q76 59 69 51H26L21 56L13 55L11 48L15 41Z','#baad98','stroke="#473831" stroke-width="2"')+line('M24 46H70M13 46L18 46',1.4);
 const trail=(id,k)=>{
  if(id==='cleric'&&k==='basic')return s('M16 48Q54 27 105 50Q60 73 16 53Z','var(--ink)','opacity=".65"')+line('M32 50Q64 36 104 50Q65 65 33 53',2.6)+chips([[76,49,7],[48,39,4],[53,61,4]]);
  if(id==='bard')return notes();
  if(id==='alchemist')return vial();
  if(id==='blossom')return blossom();
  if(id==='witchdoctor')return totem();
  if(id==='tinkerer')return k==='basic'?wrench():gear();
  if(id==='stormcaller')return spiral();
  if(id==='hunter')return line('M9 50H96 M94 44L106 50 94 56M17 50L10 44M24 50L16 56',2.6)+(k==='ult'?line('M28 38H96 M28 62H96',2):'');
  if(id==='gunslinger')return s('M8 53L66 48 109 49 104 53 32 55Z')+line('M48 50H108 M68 44H91 M72 56H96',1.8);
  if(id==='frostmage')return s('M24 51L69 43 94 49 77 55 32 56Z','var(--ink)','stroke="var(--cream)" stroke-width="2"')+line('M55 51H87');
  if(id==='ember')return s('M16 54L53 45 42 41 68 42Q95 31 109 48Q106 70 74 63L45 66 61 58Z','var(--ink)')+s('M68 52L83 44 100 48 94 56 78 58Z','#fff0bd');
  if(id==='druid')return s('M22 55Q53 45 100 45Q83 59 62 58L71 64Q49 64 22 55Z','var(--ink)','stroke="var(--cream)" stroke-width="1.5"');
  return line('M33 50H84 M73 44L91 50 73 56',2)+chips([[78,50,9]]);
 };
 const cut=(id,k)=>{
  if(id==='cleric')return light();
  if(id==='bard')return notes();
  if(id==='alchemist')return k==='basic'?sparks():vial();
  if(id==='blossom')return blossom();
  if(id==='witchdoctor')return k==='basic'?sparks():totem();
  if(id==='tinkerer')return gear();
  if(id==='stormcaller')return spiral();
  if(id==='nightwatch')return k==='basic'?crescent():lantern();
  if(id==='captain')return k==='basic'?crescent():tide();
  if(id==='warden')return crescent(k==='ult'||k==='skill');
  if(id==='swordsman')return crescent(k!=='basic');
  if(id==='paladin')return k==='basic'?crescent():rip();
  if(id==='axeman')return k==='basic'?crescent():rip()+chips([[44,54,6],[78,45,5]]);
  if(id==='ember')return flare();
  if(id==='druid')return roots();
  if(id==='frostmage')return k==='basic'?sparks():ice();
  return sparks();
 };
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function svg(board,kind,id,body,at,size,layer='air'){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('viewBox','0 0 120 100');node.setAttribute('aria-hidden','true');node.setAttribute('class','paper-fx '+layer);
  node.dataset.fx=kind;node.style.cssText='left:'+at[0]+'%;top:'+at[1]+'%;--ink:'+(colors[id]||'#e6aa82')+';--size:'+size;
  const flare=kind==='projectile'?.23:kind==='blade'?.28:.26;
  const echo=reduced()?'':
   '<g opacity="'+(flare*(vfxIntensity-1))+'" transform="translate(60 56) scale(1.18 1.16) translate(-60 -56)">'+body+'</g>';
  node.innerHTML=echo+'<g class="fx-main">'+body+'</g>';
  node.dataset.intensity=String(vfxIntensity);
  board.appendChild(node);return node;
 }
 const streak=()=>s('M2 51L43 45 94 43 109 50 89 57 43 54Z','var(--ink)','opacity=".65"')+
 s('M23 54L72 51 98 50 104 52 81 56Z','var(--cream)','opacity=".9"')+
 line('M7 59L48 57 M26 42L58 43',1.4)+chips([[25,64,2.7],[33,37,3.2]]);
 const tween=(node,frames,dur,at)=>{const a=node.animate(frames,{duration:dur*1000,fill:'both'});a.pause();a.currentTime=0;return {node,a,t:at,end:at+dur}};
 function shoot(board,id,k,p,q,at,seconds=flight(k)){
  if(reduced())return null;
  const deg=Math.atan2((q[1]-p[1])*board.clientHeight,(q[0]-p[0])*board.clientWidth)*180/Math.PI;
  const n=svg(board,'projectile',id,streak()+trail(id,k),p,'clamp(54px,17cqh,130px)');
  return tween(n,[{left:p[0]+'%',top:p[1]+'%',transform:`translate(-78%,-50%) rotate(${deg}deg)`},{left:q[0]+'%',top:q[1]+'%',transform:`translate(-77%,-50%) rotate(${deg}deg)`}],seconds,at);
 }
 function slash(board,id,k,p,q,at){
  const deg=Math.atan2((q[1]-p[1])*board.clientHeight,(q[0]-p[0])*board.clientWidth)*180/Math.PI;
  const start=[p[0]+(q[0]-p[0])*.32,p[1]+(q[1]-p[1])*.32];
  const end=[p[0]+(q[0]-p[0])*.88,p[1]+(q[1]-p[1])*.88];
  const tip=k==='basic'&&id==='warden'?s('M12 88Q72 76 113 8Q106 54 71 78Q39 100 12 88Z','var(--ink)','stroke="#5d3c55" stroke-width="1.2"')+line('M17 89Q75 78 109 18',2.5)+chips([[93,31,4],[110,12,4]]):
   k==='basic'&&id==='paladin'?s('M24 11Q56 39 93 72L86 76Q52 58 24 11Z','var(--ink)','stroke="#846546" stroke-width="1"')+line('M27 14Q56 47 91 72',2.6)+chips([[79,67,4],[97,68,5],[91,76,3]]):null;
  const art=tip??(s('M11 80Q66 68 110 16Q101 60 52 84Q32 94 10 89Z','var(--ink)','stroke="#573d35" stroke-width="1.3"')+
   line('M14 83Q66 78 107 22',2.7)+s('M29 88Q68 82 107 39Q92 80 56 93Z','var(--cream)','opacity=".55"')+chips([[98,24,4],[109,38,5],[70,68,3]]));
  const n=svg(board,'blade',id,art,start,k==='ult'?'clamp(78px,27cqh,170px)':'clamp(58px,19cqh,138px)');
  const angle='translate(-50%,-50%) rotate('+deg+'deg)';
  if(reduced())return tween(n,[{left:end[0]+'%',top:end[1]+'%',transform:angle,opacity:.95},{left:end[0]+'%',top:end[1]+'%',transform:angle,opacity:0}],.27,at);
  return tween(n,[{transform:angle+' scale(.75)',opacity:.45},
   {left:end[0]+'%',top:end[1]+'%',transform:angle+' scale(1.08)',opacity:1,offset:.35},
   {left:end[0]+'%',top:end[1]+'%',transform:angle+' scale(1.14)',opacity:0}],k==='ult'?.41:.33,at);
 }
 const isGround=(id,k,type)=>
  (type==='hit'&&((id==='frostmage'&&k!=='basic')||(id==='axeman'&&k!=='basic')||(id==='druid'&&k==='skill')||
   (id==='ember'&&['ult','pulse'].includes(k))||(id==='stormcaller'&&k!=='basic')||(id==='witchdoctor'&&k==='skill')))||
  (id==='druid'&&['heal','blessing','shield','bloom'].includes(type))||(id==='tinkerer'&&type==='shield');
 function burst(board,id,k,type,p,at){
  const ground=isGround(id,k,type);
  const big=k==='ult'||(id==='frostmage'&&k==='skill');
  const body=type==='hit'?(k==='basic'&&['warden','swordsman','paladin','nightwatch','captain','axeman'].includes(id)?sparks():cut(id,k)):type==='anthem'?(id==='alchemist'?vial():notes()):type==='taunt'?lantern():type==='shield'||type==='ward'||type==='brace'?(id==='druid'?roots():id==='tinkerer'?gear():guard()):
   ['heal','blessing','revive','bloom','gift'].includes(type)?(id==='druid'?roots():id==='bard'?notes():id==='blossom'?blossom():id==='witchdoctor'?totem():id==='alchemist'?vial():light()):type==='mark'?(id==='blossom'?blossom()+mark():mark()):type==='drain'?chips([[38,64,5],[60,49,8],[83,66,5]]):sparks();
  const n=svg(board,type,id,body,p,big?'clamp(70px,26cqh,185px)':'clamp(47px,15cqh,122px)',ground?'ground':'air');
  const base=ground?'translate(-50%,-84%)':'translate(-50%,-50%)';
  const still=reduced(),low=ground?.18:.53;
  n.style.transformOrigin='50% '+(ground?'84%':'50%');
  return tween(n,still?[{transform:base,opacity:.92},{transform:base,opacity:0}]:[
   {transform:base+' scale(.74,'+low+')',opacity:.38},
   {transform:base+' scale(1)',opacity:.95,offset:.26},
   {transform:base+' scale(1.04)',opacity:0}
  ],big?.68:.40,at);
 }
 return {colors,duration,beats,vfxIntensity,release,flight,travel,pose,ultScale,isGround,shoot,slash,burst};
})();
