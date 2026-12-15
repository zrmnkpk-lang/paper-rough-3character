'use strict';
const panel=document.getElementById('portrait-review');
panel.innerHTML=Paper.ids.map(id=>{
 const h=Paper.heroes[id],color=PaperPortrait.palette[id][0],battle=PaperPortrait.battle(id);
 const face=(glass)=>'<div class="slot '+(glass?'glass-up':'')+'" data-hero="'+id+'" style="--card-flip:'+(glass?180:0)+'deg">'+battle+'</div>';
 const fig=(label,body)=>'<figure>'+body+'<figcaption>'+label+'</figcaption></figure>';
 return '<article><h2>'+h.title+'</h2><span class="swatch" style="--swatch:'+color+'">'+color+'</span><div class="scene review-frames">'+
 fig('全身无框',PaperPortrait.fullBody(id,h.title))+fig('小头像',PaperPortrait.miniature(id,'avatar'))+fig('胸像书签',PaperPortrait.miniature(id))+fig('普通战斗卡',face(false))+fig('玻璃战斗卡',face(true))+'</div></article>';
}).join('');
