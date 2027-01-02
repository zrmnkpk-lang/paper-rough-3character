"use strict";
(() => {
const roster=SkillProduction, $=s=>document.querySelector(s);
const slots={leader:"主战技",passive:"被动",skill:"小技能",ult:"大招"};
// Every signature owns a primary asset. Status icons are a different namespace.
const signatures=Object.freeze({
 paladin:{leader:"paladin-leader",passive:"paladin-passive",skill:"bulwark",ult:"paladin-ult"},
 nightwatch:{leader:"nightwatch-leader",passive:"nightwatch-passive",skill:"nightwatch-skill",ult:"lantern-quake"},
 ember:{leader:"ember-warmth",passive:"ember-smolder",skill:"ember-fireball",ult:"fire-wave"},
 druid:{leader:"druid-leader",passive:"druid-passive",skill:"druid-skill",ult:"thorn-vines"},
 blossom:{leader:"blossom-leader",passive:"blossom-passive",skill:"blossom-skill",ult:"sleep-mist"},
 cleric:{leader:"cleric-leader",passive:"cleric-passive",skill:"cleric-skill",ult:"holy-heal"}
});
const quiet=new Set(["paladin.leader","paladin.passive","nightwatch.passive","ember.leader","druid.leader","blossom.leader"]);
const customFrames=Object.freeze({
 "cleric.leader":["cleric-verdict-1","cleric-verdict-2","cleric-verdict-3"],
 "druid.skill":["druid-thorn-aura-1","druid-thorn-aura-2","druid-thorn-aura-3"]
});
const statuses={sleep:"沉睡",taunt:"嘲讽",stun:"眩晕",root:"缠绕",disarm:"禁普攻",burn:"灼烧",weakness:"虚弱",vulnerable:"易伤"};
const portrait=id=>"assets/heroes/"+id+"-portrait.webp", pose=id=>"assets/heroes/"+id+"-idle.webp", art=id=>id==="ember-fireball"?"assets/projectiles/fire-storybook.webp":id==="blossom-shot"?"assets/projectiles/petal-storybook.webp":"assets/skill-production/"+id+".webp";
const params=new URLSearchParams(location.search);
let role=roster.find(h=>h.id===params.get("hero"))||roster[0];
let sequenceTimers=[],phaseText=[],waveFrame=0;
let slot=Object.hasOwn(slots,params.get("skill")||"")?params.get("skill"):"ult";
const make=(tag, className, txt)=>{const n=document.createElement(tag);if(className)n.className=className;if(txt)n.textContent=txt;return n;};
const image=(src,alt,className)=>{const n=make("img",className);n.src=src;n.alt=alt;return n;};
const btn=(txt,fn,className,aria,active)=>{const b=make("button",className,txt);b.type="button";b.onclick=fn;if(aria)b.setAttribute(aria,String(active));return b;};
const link=(txt,href)=>{const a=make("a",null,txt);a.href=href;return a;};
function url(){const u=new URL(location.href);u.searchParams.set("hero",role.id);u.searchParams.set("skill",slot);history.replaceState(null,"",u.href);}
function select(h){role=h;render();}
function renderRoster(){
 $("#heroes").replaceChildren(...roster.map(h=>{
  const b=btn("",()=>select(h),"hero","aria-current",h===role);b.dataset.hero=h.id;
  const t=make("span");t.append(make("strong",null,h.name),make("small",null,h.role));b.append(image(portrait(h.id),"",null),t);return b;
 }));
}
function setPos(el,x,y){el.style.setProperty("--x",x+"%");el.style.setProperty("--y",y+"%");return el;}
function actor(id,x,y,className){return setPos(image(id==="enemy"?"assets/knight.webp":pose(id),"","actor "+className),x,y);}
function fx(kind,x,y,opts={}){
 const img=setPos(image(opts.src||art(kind),"","fx "+(opts.cls||"")),x,y);
 img.dataset.asset=kind;if(opts.delay)img.style.setProperty("--delay",opts.delay+"s");
 if(opts.size)img.style.setProperty("--size",opts.size+"%");if(opts.phase)img.dataset.phase=opts.phase;return img;
}
const foes=[[57,56],[68,78],[77,59],[87,81],[91,55]];
const friends=[[29,64],[17,79],[37,76]];
function renderStage(s){
 const a=$("#actors"), e=$("#effects"), area=$("#area"), stage=$("#stage");
 area.className="area";
 const key=role.id+"."+slot, passiveOnly=quiet.has(key), hostile=s.range?.[0];
 const targets=hostile==="all"?foes:hostile==="targets"?foes.slice(0,s.range[1]):hostile==="moving-disk"?foes.filter(x=>x[1]<75):foes.slice(0,3);
 const active=(slot==="ult"||slot==="skill")&&hostile==="circle"?foes.slice(0,1):targets;
 const emberWave=key==="ember.ult",casting=(role.id==="nightwatch"&&!passiveOnly||emberWave)?" gesture":"";
 a.replaceChildren(...(emberWave?[actor(role.id,22,70,"ally"+casting),actor("enemy",66,54,"foe"),actor("enemy",76,80,"foe")]:[actor(role.id,...friends[0],"ally"+casting),actor(role.id==="paladin"?"cleric":"paladin",...friends[1],"ally"),actor("hunter",...friends[2],"ally"),...foes.map(([x,y])=>actor("enemy",x,y,"foe"))]));
 e.replaceChildren();
 const material=signatures[role.id][slot];
 const show=(kind,x,y,phase,size,cls)=>e.append(fx(kind,x,y,{phase,size,cls}));
 const same=(phase,x,y,size,cls)=>show(material,x,y,phase,size,cls);
 const group=(kind,positions,phase,dy,size,cls)=>positions.forEach(([x,y])=>show(kind,x,y+dy,phase,size,cls));
 const three=(x,y,size)=>{same(1,x,y,size*.57,"charge");same(2,x,y,size,"pulse");same(3,x,y,size*.76,"afterglow");};
 const mark=(id,x,y)=>{const n=setPos(image("assets/combat-status/polished/icons/"+id+".webp",statuses[id],"scene-state"),x,y);n.dataset.phase=3;e.append(n);};
 phaseText=["起势","生效","收束"];
 if(!passiveOnly&&["circle","split"].includes(hostile)){
  area.classList.add("circle");setPos(area,hostile==="split"?foes[0][0]:friends[0][0],hostile==="split"?foes[0][1]:friends[0][1]);area.style.setProperty("--d",(s.range[1]*21)+"%");area.style.setProperty("--h",(s.range[1]*16)+"%");
 }
 if(hostile==="moving-disk")area.classList.add("wave");
 if(!passiveOnly)switch(key){
  case "paladin.skill":three(29,46,18);break;
  case "paladin.ult":
   ["护盾成形","群体展开","护盾驻留"].forEach((t,i)=>{phaseText[i]=t;group(material,friends,i+1,-9,[17,26,23][i],["charge","pulse","quiet-layer"][i]);});break;
  case "nightwatch.leader":
   phaseText=["提灯号令","敌方受嘲讽","嘲讽状态保留"];same(1,29,46,24);group("nightwatch-opening-mark",foes,2,-13,13);
   foes.forEach(([x,y])=>mark("taunt",x,y-32));break;
  case "nightwatch.skill":
   phaseText=["守夜人喝止","目标被嘲讽","自身护盾与目标状态"];same(1,31,47,20);
   show("nightwatch-challenge-mark",foes[0][0],foes[0][1]-15,2,21);show("nightwatch-passive",29,49,3,14);mark("taunt",foes[0][0],foes[0][1]-32);break;
  case "nightwatch.ult":
   phaseText=["提灯蓄力","落地震击","敌人脚边受震"];
   show("nightwatch-leader",29,49,1,13);same(2,36,67,59);group("nightwatch-quake-hit",active,3,1,21);break;
  case "ember.passive":
   phaseText=["受术目标","贴身炭烟","灼烧持续"];same(2,57,47,11);same(3,57,44,13,"quiet-layer");mark("burn",57,26);break;
  case "ember.skill":
   phaseText=["前方聚火","三颗独立弹道","分别命中"];same(1,35,48,17,"charge");
   active.slice(0,3).forEach(([x,y])=>show(material,x,y-19,2,17,"bolt"));
   group("ember-smolder",active.slice(0,3),3,-9,11);break;
  case "ember.ult":
   phaseText=["杖尖聚火 · 火种贴地成弧","火舌后倾 · 焰锋横推","命中后继续推进 · 火尾扫出画面"];const wave=make("canvas","ember-preview-canvas");wave.setAttribute("aria-hidden","true");e.append(wave);break;
  case "druid.passive":three(friends[2][0],friends[2][1]-14,17);break;
  case "druid.skill":
   phaseText=["藤条贴地长出","脚边环绕持续","近战命中时反刺"];
   customFrames[key].forEach((f,i)=>show(f,friends[2][0],friends[2][1]-2,i+1,34,"thorn-aura"));break;
  case "druid.ult":
   phaseText=["荆棘萌发","藤蔓缠住敌人","缠绕持续"];
   [14,26,23].forEach((size,i)=>group(material,active.slice(0,3),i+1,i===0?2:-9,size,i===0?"charge":"bind"));break;
  case "blossom.passive":
   phaseText=["普攻起手","花针命中","仅显示易伤"];
   show("blossom-shot",45,44,2,17,"bolt");mark("vulnerable",57,25);break;
  case "blossom.skill":three(foes[0][0],foes[0][1]-12,23);mark("weakness",foes[0][0],foes[0][1]-32);break;
  case "blossom.ult":
   phaseText=["薄雾扩散","敌方入眠","睡眠图标与余雾"];
   [13,23,19].forEach((size,i)=>group(material,targets,i+1,-5,size,i===2?"quiet-layer":"sleep"));targets.forEach(([x,y])=>mark("sleep",x,y-33));break;
  case "cleric.leader":
   phaseText=["头顶凝成圣光剑","圣剑垂直坠落","落地碎光"];
   customFrames[key].forEach((f,i)=>group(f,targets,i+1,[-31,-16,2][i],[19,23,23][i],"verdict"));break;
  case "cleric.passive":
   phaseText=["完成普攻","队友身上小幅补血","提示收束"];same(2,friends[1][0],friends[1][1]-16,7,"body-heal");break;
  case "cleric.skill":
   phaseText=["锁定低血量队友","单次急救光柱","余光结束"];same(1,friends[1][0],friends[1][1]-16,9,"charge");
   same(2,friends[1][0],friends[1][1]-14,30,"rescue");same(3,friends[1][0],friends[1][1]-12,18,"afterglow");break;
  case "cleric.ult":
   phaseText=["全队获得慢疗","淡金粒子持续回升","持续层收束"];
   [14,23,16].forEach((size,i)=>group(material,friends,i+1,-6,size,"slow-heal"));break;
 }
 const range=hostile==="circle"?"自身半径 "+s.range[1]:hostile==="moving-disk"?"随龙身移动 · 半径 "+s.range[1]:hostile==="split"?"主目标附近半径 3 · 最多三发":hostile==="all"?"敌方全场":hostile==="targets"?"全场选敌 · "+s.range[1]+" 名基础":hostile==="team"?"全体存活友军":"各目标独立表现";
 $("#stage-caption").textContent=passiveOnly?"纯数值效果 · 只保留技能图标":range;
 $("#frames").hidden=passiveOnly;
 $("#replay").hidden=passiveOnly;
 $("#stage").classList.toggle("silent-skill",passiveOnly);
 play();
}
function stop(){for(const timer of sequenceTimers)clearTimeout(timer);sequenceTimers=[];cancelAnimationFrame(waveFrame);}
const previewWaveGeometry=stage=>PaperEmberWave.outsideWave({src:[24,65],dst:[85,65],width:61,seconds:.75},stage.clientWidth,stage.clientHeight);
function drawWavePreview(t){
 const canvas=$(".ember-preview-canvas");if(!canvas)return;
 const stage=$("#stage"),opts={src:[24,65],dst:[85,65],width:61,seconds:.75},still=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const extended=previewWaveGeometry(stage);
 if(t<.32){PaperEmberWave.draw(canvas,stage,"charge",{...opts,src:[22,71],anchor:[18,31],width:32,seconds:.32,still},t);return;}
 PaperEmberWave.draw(canvas,stage,"wave",{...extended,still},t-.32);
 canvas.dataset.front=String(extended.src[0]+(extended.dst[0]-extended.src[0])*Math.min(1,(t-.32)/extended.seconds));
 for(const [x,y,start] of [[66,54,.86],[76,80,.99]])if(t>=start&&t<start+.57)PaperEmberWave.draw(canvas,stage,"impact",{...opts,src:[x,y],width:24,seconds:.57,clear:false,still},t-start);
}
function frameTo(n,sample=true){
 $("#stage").dataset.frame=String(n);
 $("#frame-label").textContent=$("#frames").hidden?"":phaseText[n-1];
 for(const button of $("#frames").querySelectorAll("button"))button.setAttribute("aria-pressed",String(+button.dataset.frame===n));
 if(sample)drawWavePreview([.20,.75,1.04][n-1]);
}
function play(){
 stop();frameTo(1);
 if($("#frames").hidden)return;
 if($(".ember-preview-canvas")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
  const start=performance.now();let last=0;
  const step=now=>{
   const duration=.32+previewWaveGeometry($("#stage")).seconds+.47;
   const t=Math.min(duration,(now-start)/1000),phase=t<.32?1:t<.99?2:3;
   if(phase!==last){frameTo(phase,false);last=phase;}
   drawWavePreview(t);
   if(t<duration)waveFrame=requestAnimationFrame(step);
  };
  waveFrame=requestAnimationFrame(step);return;
 }
 sequenceTimers=[setTimeout(()=>frameTo(2),333),setTimeout(()=>frameTo(3),667)];
}
function renderSheet(s){
 const q=$("#sheet");q.replaceChildren();
 const key=role.id+"."+slot, silent=quiet.has(key);
 const head=make("p","series",role.name+" · "+slots[slot]);const badge=make("span","pill",silent?"仅技能图标":key==="ember.ult"?"连续战场特效":"三帧分镜");head.append(badge);
 const gameSlot=slot==="passive"?"basic":slot;
 const current=slot!=="leader"&&typeof HeroCombatBudget!=="undefined"&&HeroCombatBudget.describe(role.id,gameSlot,1);
 const max=current&&HeroCombatBudget.describe(role.id,gameSlot,5);
 q.append(head,make("h2",null,s.title),make("p",null,current?.mechanic||s.base),make("h3",null,"5 级质变"),make("p",null,max?.capstone||s.cap||"待定。这里不展示旧版质变。"),make("h3",null,"素材拆件"));
 if(silent){q.append(image(art(signatures[role.id][slot]),s.title+"技能图标","quiet-icon"),make("p",null,"常驻数值生效，不播放战斗提示或额外动画。"));}
 else{const list=make("ol");phaseText.forEach(t=>list.append(make("li",null,t)));q.append(list);}
 if(s.icons.length){
  const group=make("div","icons","复用通用状态图标");
  for(const i of s.icons){const img=image("assets/combat-status/polished/icons/"+i+".webp",statuses[i]);img.title=statuses[i];group.append(img);}q.append(group);
 }
 const footer=make("footer"), artAsset=slot==="leader"?"leader":slot;
 footer.append(link("详细设计稿",role.doc),link("角色资产与批注","character-art.html?character="+encodeURIComponent("hero:"+role.id)+"&asset=skill."+artAsset+".overview"),link(silent?"打开技能图标":key==="ember.ult"?"在游戏中查看":"打开本技能特效原件",key==="ember.ult"?"./?balance=official":art(customFrames[key]?.[1]||signatures[role.id][slot])));q.append(footer);
}
function render(){
 url();const s=role.skills.find(q=>q.id===slot);renderRoster();
 $("#stage-role").textContent=role.name+" · "+role.role;$("#view-title").textContent=s.title;
 $("#skills").replaceChildren(...role.skills.map(t=>{const b=btn("",()=>{slot=t.id;render();},"","aria-pressed",t===s);b.dataset.slot=t.id;b.append(make("small",null,slots[t.id]),make("strong",null,t.title));return b;}));
 renderStage(s);renderSheet(s);renderSamples();
}
function renderSamples(){
 $("#samples").replaceChildren(...role.skills.map(s=>{
  const asset=customFrames[role.id+"."+s.id]?.[1]||signatures[role.id][s.id],card=make("article"),f=make("figure"),links=make("nav");
  f.append(image(art(asset),s.title+"特效原件"));links.append(btn(s.title,()=>{slot=s.id;render();$("#view-title").scrollIntoView({block:"nearest"});}),link("原件",art(asset)));
  card.append(f,links);return card;
 }));
}
const overview=$("#all-effects");
function allSamples(){
 const root=$("#all-samples");if(root.childElementCount)return;
 root.replaceChildren(...roster.map(h=>{
  const group=make("section","effect-overview-row");group.append(make("h3",null,h.name));
  const grid=make("div","samples");
  grid.append(...h.skills.map(s=>{
   const n=make("article"),f=make("figure"),asset=customFrames[h.id+"."+s.id]?.[1]||signatures[h.id][s.id];
   const pick=btn(slots[s.id]+" · "+s.title,()=>{slot=s.id;select(h);$("#view-title").scrollIntoView({block:"center"});});
   f.append(image(art(asset),s.title+"独立特效"));n.append(f,pick);return n;
  }));group.append(grid);return group;
 }));
}
overview.addEventListener("toggle",()=>{if(overview.open)allSamples();});
document.querySelector('a[href="#all-effects"]').addEventListener("click",()=>{overview.open=true;allSamples();});
if(location.hash==="#all-effects"){overview.open=true;allSamples();}
$("#replay").onclick=play;
$("#frames").onclick=e=>{const btn=e.target.closest("button[data-frame]");if(!btn)return;stop();frameTo(+btn.dataset.frame);};
render();
})();
