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
const statuses={sleep:"沉睡",taunt:"嘲讽",stun:"眩晕",root:"缠绕",disarm:"禁普攻",burn:"灼烧",weakness:"虚弱",vulnerable:"易伤"};
const portrait=id=>"assets/heroes/"+id+"-portrait.webp", pose=id=>"assets/heroes/"+id+"-idle.webp", art=id=>id==="ember-fireball"?"assets/projectiles/fire-storybook.webp":"assets/skill-production/"+id+".webp";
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
 const material=signatures[role.id][slot];
 const single=(x,y,size,cls)=>show(material,x,y,{size,cls});
 const across=(positions,dx,dy,size,cls)=>positions.forEach(([x,y])=>single(x+dx,y+dy,size,cls));
 switch(role.id+"."+slot){
  case "paladin.leader":across(friends,0,-14,18,"rise");break;
  case "paladin.passive":single(33,50,12,"tap");break;
  case "paladin.skill":single(29,46,18,"guard");break;
  case "paladin.ult":across(friends,0,-9,26,"sanctuary");break;
  case "nightwatch.leader":single(29,47,26,"beacon");break;
  case "nightwatch.passive":single(28,50,16,"guard");break;
  case "nightwatch.skill":single(foes[0][0],foes[0][1]-15,21,"tap");break;
  case "nightwatch.ult":single(36,67,59,"quake");break;
  case "ember.leader":across(friends,0,-9,18,"warmth");break;
  case "ember.passive":single(foes[0][0],foes[0][1]-9,13,"smolder");break;
  case "ember.skill":active.slice(0,3).forEach(([x,y],i)=>show(material,x,y-19,{cls:"bolt",delay:.14+i*.1}));break;
  case "ember.ult":single(80,54,58,"drive");break;
  case "druid.leader":across([friends[0],friends[2]],0,-12,19,"rise");break;
  case "druid.passive":single(friends[2][0],friends[2][1]-14,17,"guard");break;
  case "druid.skill":single(friends[2][0],friends[2][1]-6,28,"bramble");break;
  case "druid.ult":across(active.slice(0,3),0,-6,24,"bind");break;
  case "blossom.leader":across(friends,0,-11,22,"ribbon");break;
  case "blossom.passive":single(foes[0][0],foes[0][1]-12,17,"tap");break;
  case "blossom.skill":single(foes[0][0],foes[0][1]-12,23,"fall");break;
  case "blossom.ult":across(hostileTargets,0,-5,23,"sleep");break;
  case "cleric.leader":across(hostileTargets,0,-20,21,"judgment");break;
  case "cleric.passive":single(friends[1][0],friends[1][1]-13,12,"tap");break;
  case "cleric.skill":single(friends[1][0],friends[1][1]-14,29,"rescue");break;
  case "cleric.ult":across(friends,0,-10,23,"blessing");break;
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
 footer.append(link("详细设计稿",role.doc),link("角色资产与批注","character-art.html?character="+encodeURIComponent("hero:"+role.id)+"&asset=skill."+artAsset+".overview"),link("打开本技能特效原件",art(signatures[role.id][slot])));q.append(footer);
}
function render(){
 url();const s=role.skills.find(q=>q.id===slot);renderRoster();
 $("#stage-role").textContent=role.name+" · "+role.role;$("#view-title").textContent=s.title;
 $("#skills").replaceChildren(...role.skills.map(t=>{const b=btn("",()=>{slot=t.id;render();},"","aria-pressed",t===s);b.dataset.slot=t.id;b.append(make("small",null,slots[t.id]),make("strong",null,t.title));return b;}));
 renderStage(s);renderSheet(s);renderSamples();
}
function renderSamples(){
 $("#samples").replaceChildren(...role.skills.map(s=>{
  const asset=signatures[role.id][s.id],card=make("article"),f=make("figure"),links=make("nav");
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
   const n=make("article"),f=make("figure"),asset=signatures[h.id][s.id];
   const pick=btn(slots[s.id]+" · "+s.title,()=>{slot=s.id;select(h);$("#view-title").scrollIntoView({block:"center"});});
   f.append(image(art(asset),s.title+"独立特效"));n.append(f,pick);return n;
  }));group.append(grid);return group;
 }));
}
overview.addEventListener("toggle",()=>{if(overview.open)allSamples();});
document.querySelector('a[href="#all-effects"]').addEventListener("click",()=>{overview.open=true;allSamples();});
if(location.hash==="#all-effects"){overview.open=true;allSamples();}
$("#replay").onclick=play;
render();
})();
