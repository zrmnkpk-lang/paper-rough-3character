'use strict';
/* Shared status and one-shot art source. The manifest is visual only. */
const PaperCombatStatus=(()=>{
 const path=d=>'<path d="'+d+'"/>';
 const ring=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
 const assets=[
  ['armor-break','碎甲','#eab376','armor','两片分开的甲片与碎屑','胸前两片甲片向外崩开，碎屑短闪。','break',340,
   path('M3 8 9 5l2 5-3 4-5-2zM14 5l6 3v4l-6 4-2-5zM8 17l2 2m5-1 4 2')],
  ['vulnerable','易伤','#f4bd76','armor','裂开的红宝石心','短暂裂光掠过身体；不飞出甲片。','mark',360,
   path('M12 7C7 1 1 6 3 11s6 7 9 10c3-3 7-6 9-10S17 1 12 7Zm0 0-2 5 4 1-3 5')],
  ['stun','眩晕','#ffe5a2','control','主星与围绕的小星','头肩侧掠出一小段星轨，闪一次即止。','orbit',410,
   path('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M5 15l-1 2m15-3 1 2m-10 4h4')],
  ['disarm','缴械','#dcd6ec','control','张开的手与脱手跌落的完整剑','武器一侧的银白斜光向外下坠一次，不做断剑。','drop',360,
   path('M3 8l4-3 3 1 2-2m-7 8 4-4 4 2m1 2-3 3m3-3 6 6v3h-3l-6-6')],
  ['silence','沉默','#d4a8ee','control','被紫色封条封住的闭嘴','紫墨从头肩两侧收拢成短促的横向封印。','signal',400,
   path('M3 11l5-3 4 1 4-1 5 3c-4 6-14 6-18 0Zm2 1h14m-8-2h2v5h-2z')],
  ['haste','急速','#9beccf','speed','双向前尖角','短促的薄荷色向前风纹扫过腰侧。','sweep',310,
   path('m5 6 6 6-6 6m8-12 6 6-6 6M3 12h2')],
  ['poison','中毒','#cfa5f3','damage','有眼窝的骷髅','胸肩旁短暂出现毒雾和几粒圆泡。','puff',410,
   path('M4.7 10a7.3 7.3 0 1 1 14.6 0c0 2-1.2 4-3 4.7V19h-8v-4.3c-2.4-.8-3.6-2.6-3.6-4.7Zm5.4 6.8v2.2m3.8-2.2v2.2')+'<circle cx="9" cy="10.7" r="1.15" fill="currentColor" stroke="none"/><circle cx="15" cy="10.7" r="1.15" fill="currentColor" stroke="none"/>'],
  ['weakness','虚弱','#edabc5','damage','斜剑加下箭头','紫红细刃向下压一次，不画金属飞片。','drop',360,
   path('m5 16 10-10 4-1-1 4L8 19M3 14l7 7m9-8v7m-3-3 3 3 3-3')],
  ['burn','灼烧','#ff9b76','damage','开口分叉的火舌','被施加时身体边缘只暖亮一次，不持续绕火。','ignite',420,
   path('M12 3c1 4 6.7 7.2 6.7 12.2a6.7 6.7 0 1 1-13.4 0c0-3 1.3-5 4-7-.3 2.1 0 3.1 1 3.9C12 10 13 6.8 12 3Zm.2 10c-2 2.3-3.7 4.5-.2 6')],
  ['root','缠绕','#b5d494','control','交叉藤带及两片叶','藤带贴近踝部收拢一次；不画持久藤笼。','bind',450,
   path('M4 20c5-1 8-6 9-10 1-3 3-4 6-5M5 5c5 1 6 7 9 9 2 1 4 2 6 5M11 9c-4 0-6-2-6-4 3-.3 5 1.1 6 4Zm4-1c1-3 3-4 5-3 0 3-2 4-5 3Z')],
  ['freeze','冻结','#addff5','control','六向雪晶','冷色短霜从脚边向内合拢一次。','frost',450,
   path('M12 3v18m-7.8-4.5 15.6-9m0 9-15.6-9m5-2 2.8 2.5 2.8-2.5m-5.6 13 2.8-2.5 2.8 2.5')],
  ['taunt','嘲讽','#ffc790','control','张嘴呵斥，露出牙齿与舌尖','短促的铜金声纹在施加目标肩上亮一次。','signal',340,
   path('M3 9q4-1 9-4 5 3 9 4-2 9-9 10T3 9zm2 1q7 4 14 0m-11 6q4-3 8 0')],
  ['slow','减速','#bdd5eb','speed','收腰的沙漏','两条短弧向下收束，避免与冰爆相混。','drop',390,
   path('M6 4h12M6 20h12M7 4v3l5 5-5 5v3m10-16v3l-5 5 5 5v3m-7-3h4')],
  ['curse','诅咒','#deb0e5','damage','有竖瞳的长眼','暗紫眼印在胸前出现，边缘向内收散。','mark',450,
   path('M3 12Q12 4 21 12Q12 20 3 12Zm9-3v6m0-11v2m0 12v2')],
  ['heal','回血','#b5efb3','gain','实心十字','短玉绿半环托起乳白十字。','rise',420,
   '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z" fill="currentColor" stroke="none"/>'],
  ['rage','回复怒气','#ffd783','gain','竖向上升折角与星点','一笔金环收入身体，两个金色折角短升。','rise',380,
   path('m6 14 6-5 6 5m-12 5 6-5 6 5M12 3v2m-4 0 1 1m7-1-1 1')],
  ['shield','护盾','#a9e9ef','gain','边缘完整的盾牌','完整青蓝盾缘向外铺开一次，不用裂缝。','ward',420,
   path('M12 3 19 6v5c0 4-2.7 7.7-7 10-4.3-2.3-7-6-7-10V6z M12 7v10')]
 ].map(([id,label,color,family,shape,cue,profile,ms,glyph])=>Object.freeze({id,label,color,family,shape,cue,profile,ms,glyph,status:family!=='gain',anchor:profile==='bind'||profile==='frost'?'GROUND_FX':profile==='orbit'||profile==='signal'?'HEAD_EFFECT':'BODY_CENTER'}));
 const byId=new Map(assets.map(x=>[x.id,x]));
 const glyph=(item,transform='')=>'<g '+(transform?'transform="'+transform+'" ':'')+'color="'+item.color+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+item.glyph+'</g>';
 const wrap=(size,label,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="'+label+'">'+body+'</svg>\n';
 function icon(id,plate=true){
  const a=byId.get(id);if(!a)return '';
  return wrap(24,a.label,(plate?'<rect x=".65" y=".65" width="22.7" height="22.7" rx="5" fill="#211e27" stroke="'+a.color+'" stroke-width="1.3" stroke-opacity=".62"/>':'')+glyph(a))
 }
 const arc=(d,color,w,o)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+o+'"/>';
 const twinkle=(x,y,r,c)=>'<path d="M'+(x-r)+' '+y+'l'+(r*.76)+' '+(-r*.24)+' '+(r*.24)+' '+(-r*.76)+' '+(r*.24)+' '+(r*.76)+' '+(r*.76)+' '+(r*.24)+' '+(-r*.76)+' '+(r*.24)+' '+(-r*.24)+' '+(r*.76)+' '+(-r*.24)+' '+(-r*.76)+'z" fill="'+c+'"/>';
 const seed=(x,y,r,c,o)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+o+'"/>';
 const shard=(x,y,rot,c)=>'<path d="M-5 2 4-7l4 3-3 7-8 2z" transform="translate('+x+' '+y+') rotate('+rot+')" fill="'+c+'" opacity=".85"/>';
 function cue(id){
  const a=byId.get(id);if(!a)return '';
  const c=a.color, pale='#fff2cf', cold='#ebfdff';
  const arc1=(d,w,o=.8)=>arc(d,c,w,o);
  const defaultArc=()=>arc1('M29 144c-11 16 14 35 61 37 63 5 125-13 139-36',4)+arc1('M38 153c-1 12 24 19 63 18 52-1 96-12 106-25',1.6,.54);
  let sweep='',bits='',insignia=glyph(a,'translate(107 68) scale(1.75)');
  switch(a.profile){
   case 'rise':
    sweep=defaultArc()+arc('M52 171c38 15 98 4 135-8',pale,1.6,.75);
    bits=twinkle(62,117,7,c)+twinkle(194,104,6,c)+seed(43,151,2,c,.8)+seed(214,144,3,c,.8);break;
   case 'ward':
    sweep=arc1('M44 151c-9-39 10-78 43-98m81 0c35 14 55 54 44 97M61 157c40 27 89 27 134 0',4,.9)+arc('M71 162c36 16 78 16 112 1',cold,1.6,.85);
    bits=twinkle(64,84,6,c)+twinkle(198,116,6,c);break;
   case 'break':
    sweep=arc1('m106 126-27 4-16-13m84 3 23-4 13-15',2,.73);
    bits=[shard(73,104,-22,c),shard(66,147,-48,c),shard(185,115,65,c),shard(195,147,95,c),shard(87,161,29,pale),shard(165,151,10,pale)].join('');break;
   case 'mark':
    sweep=arc1('M90 133q-18-17-14-31m104 9q3 10-13 26m-66 3 13 6m35 0 12-5',2.3,.72);
    bits=twinkle(92,89,5,c)+twinkle(172,139,4,c);break;
   case 'orbit':
    sweep=arc1('M54 119c-11-13 18-24 60-22 45 2 78 19 77 30-3 12-27 14-46 14',2.4,.75);
    bits=twinkle(61,109,10,c)+twinkle(191,119,7,pale)+twinkle(113,144,7,c);break;
   case 'sweep':
    sweep=arc1('M27 153q81-33 174-27m-155 40q78-29 162-24m-31-35 45 17-31 26',3,.9);
    bits=seed(174,117,2.9,c,.7)+seed(74,144,3,c,.7)+seed(106,167,2,c,.76);break;
   case 'puff':
    sweep=arc1('M77 161c-9 5-28 0-31-13s8-22 22-22c-7-13 8-25 21-16m76 40c6 14 22 16 33 7s11-22 0-29',2.3,.78);
    bits=[[57,145,5],[66,115,3],[87,163,4],[188,124,4],[177,158,3],[211,149,2]].map(([x,y,r])=>seed(x,y,r,c,.63)).join('');break;
   case 'drop':
    sweep=arc1('M58 95c8 20 14 47 37 68m99-61c-7 29-18 52-35 66M80 158l15 9 2-18m60 2 1 18 15-13',2.7,.82);
    bits=seed(72,127,2.8,c,.67)+seed(180,133,2.8,c,.67)+seed(93,180,2,c,.7);break;
   case 'ignite':
    sweep=arc1('M51 163q-18-20-1-39-2 19 16 24-5-20 10-31m127 47q16-15 10-36-4 17-22 24 5-20-1-24',3.5,.87)+arc('M77 166q37 14 101-1',pale,1.4,.75);
    bits=seed(56,113,3,c,.9)+seed(196,112,2.8,c,.9)+twinkle(75,104,4,c);break;
   case 'bind':
    sweep=arc1('M45 157q29-21 62-13t103 0M48 137q35-5 74 14t78 8m-58-12q20-17 35-9-11 18-25 15M92 148q-22-18-30-6 9 15 25 12',3,.88);break;
   case 'frost':
    sweep=arc1('m30 153 43 8 32-13 24 14 52-15 42 8m-150 6-9 13m41-26-11-13m87 12 8-15m-60 30 13 12',2.3,.85);
    bits=[shard(48,135,-6,c),shard(82,165,-22,c),shard(177,146,36,c),shard(191,152,85,c)].join('');break;
   case 'signal':
    sweep=arc1('M83 79q-14 16 0 35m-10-42q-22 22-2 49m105-42q14 16 0 35m10-42q22 22 2 49',2.8,.82);
    bits=twinkle(64,102,4,c)+twinkle(193,104,5,c);break;
   default:sweep=defaultArc();
  }
  return wrap(256,a.label+' · 单次提示','<g class="cue-sweep" data-layer="trail">'+sweep+'</g><g class="cue-glint" data-layer="particles">'+bits+'</g><g class="cue-glyph" data-layer="glyph">'+insignia+'</g>');
 }
 return Object.freeze({assets:Object.freeze(assets),get:id=>byId.get(id),icon,cue});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperCombatStatus;
