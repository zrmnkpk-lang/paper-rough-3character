"use strict";
(() => {
const roster=SkillProduction, $=s=>document.querySelector(s);
const slots={leader:"主战技",passive:"被动",skill:"小技能",ult:"大招"};
const labels={bulwark:"蓝晶实体盾","lantern-quake":"提灯震击","fire-wave":"水平火浪","thorn-vines":"荆棘缠绕","sleep-mist":"沉睡薄雾","holy-heal":"暖金祝祷"};
const statuses={sleep:"沉睡",taunt:"嘲讽",stun:"眩晕",root:"缠绕",disarm:"禁普攻",burn:"灼烧",weakness:"虚弱",vulnerable:"易伤"};
const portrait=id=>"assets/heroes/"+id+"-portrait.webp", pose=id=>"assets/heroes/"+id+"-idle.webp", art=id=>"assets/skill-production/"+id+".webp";
const params=new URLSearchParams(location.search);
let role=roster.find(h=>h.id===params.get("hero"))||roster[0];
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
 if(opts.size)img.style.setProperty("--size",opts.size+"%");return img;
}
const foes=[[57,56],[68,78],[77,59],[87,81],[91,55]];
const friends=[[29,64],[17,79],[37,76]];
function renderStage(s){
 const a=$("#actors"), e=$("#effects"), area=$("#area");
 area.className="area";
 const hostile=s.range?.[0], hostileTargets=hostile==="all"?foes:hostile==="targets"?foes.slice(0,s.range[1]):hostile==="wave"?foes.filter(x=>x[1]<75):foes.slice(0,3);
 const active= (slot==="ult"||slot==="skill")&&s.range?.[0]==="circle"?foes.slice(0,1):hostileTargets;
 a.replaceChildren(actor(role.id,...friends[0],"ally"),actor(role.id==="paladin"?"cleric":"paladin",...friends[1],"ally"),actor("hunter",...friends[2],"ally"),...foes.map(([x,y])=>actor("enemy",x,y,"foe")));
 e.replaceChildren();
 const show=(kind, x,y,o)=>e.append(fx(kind,x,y,o));
 if(["circle","split"].includes(hostile)){area.classList.add("circle");setPos(area,hostile==="split"?foes[0][0]:friends[0][0],hostile==="split"?foes[0][1]:friends[0][1]);area.style.setProperty("--d",(s.range[1]*21)+"%");area.style.setProperty("--h",(s.range[1]*16)+"%");}
 if(hostile==="wave")area.classList.add("wave");
 if(role.id==="paladin"){
  if(["leader","ult"].includes(slot))friends.forEach(([x,y])=>show("bulwark",x+3,y-18,{size:17}));
  else show("bulwark",31,48,{size:18});
 }else if(role.id==="nightwatch"){
  if(slot==="ult")show("lantern-quake",36,67,{size:59});
  else if(slot==="leader")hostileTargets.forEach(([x,y])=>show("lantern-quake",x,y-3,{size:15}));
  else show("bulwark",32,47,{size:17});
 }else if(role.id==="ember"){
  if(slot==="ult")show("fire-wave",80,54,{size:58,cls:"drive"});
  else if(slot==="skill")active.slice(0,3).forEach(([x,y],i)=>show("fire-wave",x,y-19,{src:"assets/projectiles/fire-storybook.webp",cls:"bolt",delay:.16+i*.13}));
  else if(slot==="passive")show("fire-wave",57,42,{size:24});
  else friends.forEach(([x,y])=>show("fire-wave",x,y-15,{size:15}));
 }else if(role.id==="druid"){
  if(slot==="ult")active.slice(0,3).forEach(([x,y])=>show("thorn-vines",x,y-12));
  else show(slot==="passive"?"bulwark":"thorn-vines",friends[2][0],friends[2][1]-17);
 }else if(role.id==="blossom"){
  if(slot==="ult")hostileTargets.forEach(([x,y])=>show("sleep-mist",x,y-5,{size:23}));
  else if(slot==="passive")show("sleep-mist",57,46,{src:"assets/projectiles/petal-storybook.webp",cls:"bolt",delay:.15,size:16});
  else show("sleep-mist",58,52,{size:25});
 }else{
  if(slot==="leader")hostileTargets.forEach(([x,y])=>show("holy-heal",x,y-18,{size:21}));
  else if(slot==="ult")friends.forEach(([x,y])=>show("holy-heal",x,y-10,{size:23}));
  else show("holy-heal",friends[1][0],friends[1][1]-13,{size:31});
 }
 const gameRange=hostile==="circle"?"自身半径 "+s.range[1]:hostile==="wave"?"水平向前 · 总宽 4":hostile==="split"?"主目标附近半径 3 · 最多三发":hostile==="all"?"敌方全场":hostile==="targets"?"全场选敌 · "+s.range[1]+" 名基础":hostile==="team"?"全体存活友军":"各目标独立表现";
 $("#stage-caption").textContent=gameRange;
 play();
}
function play(){const stage=$("#stage");stage.classList.remove("play");void stage.offsetWidth;stage.classList.add("play");}
function renderSheet(s){
 const q=$("#sheet");q.replaceChildren();
 const head=make("p","series",role.name+" · "+slots[slot]);const badge=make("span","pill",slot==="ult"?"效果样片":"技能拆件");head.append(badge);
 q.append(head,make("h2",null,s.title),make("p",null,s.base),make("h3",null,"5 级质变"),make("p",null,s.cap??"待定。这里不展示旧版质变。"),make("h3",null,"素材拆件"));
 const list=make("ol");s.phases.forEach(t=>list.append(make("li",null,t)));q.append(list);
 if(s.icons.length){
  const group=make("div","icons","复用通用状态图标");
  for(const i of s.icons){const img=image("assets/combat-status/polished/icons/"+i+".webp",statuses[i]);img.title=statuses[i];group.append(img);}q.append(group);
 }
 const footer=make("footer"), artAsset=slot==="leader"?"leader":slot;
 footer.append(link("详细设计稿",role.doc),link("角色资产与批注","character-art.html?character="+encodeURIComponent("hero:"+role.id)+"&asset=skill."+artAsset+".overview"),link("打开英雄样片原件",art(role.asset)));q.append(footer);
}
function render(){
 url();const s=role.skills.find(q=>q.id===slot);renderRoster();
 $("#stage-role").textContent=role.name+" · "+role.role;$("#view-title").textContent=s.title;
 $("#skills").replaceChildren(...role.skills.map(t=>{const b=btn("",()=>{slot=t.id;render();},"","aria-pressed",t===s);b.dataset.slot=t.id;b.append(make("small",null,slots[t.id]),make("strong",null,t.title));return b;}));
 renderStage(s);renderSheet(s);
}
$("#samples").replaceChildren(...roster.map(h=>{
 const card=make("article"), f=make("figure"), links=make("nav");f.append(image(art(h.asset),labels[h.asset]+"样片"));links.append(btn(h.name,()=>{slot="ult";select(h);$("#view-title").scrollIntoView({block:"nearest"});}),link("原件",art(h.asset)));card.append(f,links);return card;
}));
$("#replay").onclick=play;
render();
})();
