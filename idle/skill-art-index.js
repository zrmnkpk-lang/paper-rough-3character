'use strict';
(()=>{
 const list=document.querySelector('#roles'),filter=document.querySelector('#filter'),count=document.querySelector('#count');
 const cards=Paper.ids.map(id=>{
  const hero=Paper.heroes[id],skills=PaperSkillLibrary.forCharacter('hero:'+id);
  const card=document.createElement('article');card.className='or';card.dataset.hero=id;
  const heading=document.createElement('h2'),title=document.createElement('a'),subtitle=document.createElement('small');
  const path='character-art.html?character='+encodeURIComponent('hero:'+id);
  title.href=path;title.textContent=hero.title;subtitle.textContent=hero.name;
  heading.append(title,subtitle);card.append(heading);
  const row=document.createElement('ul');row.className='st';card.append(row);
  for(const q of skills){
   const li=document.createElement('li'),a=document.createElement('a'),img=document.createElement('img'),label=document.createElement('span'),name=document.createElement('b');
   a.href=path+'#'+q.overviewId.replaceAll('.','-');a.title=q.label+' · '+q.name;
   img.src=PaperRoleArt.url(id,q.slot);img.loading='lazy';img.decoding='async';img.width=65;img.height=65;img.alt='';
   label.textContent=q.label;name.textContent=q.name;
   a.append(img,label,name);li.append(a);row.append(li);
  }
  list.append(card);
  return {card,search:[id,hero.name,hero.role,...skills.map(q=>q.name)].join(' ').toLowerCase()};
 });
 const refresh=()=>{
  const term=filter.value.trim().toLowerCase();let shown=0;
  for(const q of cards){const visible=!term||q.search.includes(term);q.card.hidden=!visible;if(visible)shown++;}
  count.textContent=term?shown+' / '+cards.length+' 名英雄':cards.length+' 名英雄 · '+list.querySelectorAll('.st img').length+' 枚实装技能图标';
 };
 filter.addEventListener('input',refresh);refresh();
})();
