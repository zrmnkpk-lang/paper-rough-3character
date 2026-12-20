'use strict';
/* Rebuild or check the published hero reference and exact, versioned asset catalog. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), P=require('../idle/engine.js');
const assets=path.join(root,'idle/assets');
const esc=s=>String(s).replaceAll('|','\\|').replace(/\r?\n/g,' ');
let refs='# 英雄与强化 · 18 位现役角色\n\n';
refs+='本页由 [idle/engine.js](../idle/engine.js) 的面板基础值和游戏内技能文案生成；实现细节与实际结算以引擎为准。修改后运行 `node tools/sync-inventory.cjs --heroes-only`。只选中主将的主将技生效，三条专属强化各自独立。\n\n';
refs+='| ID | 英雄 | 定位 | 基础生命 | 攻击 | 配置间隔（秒） | 射程（战场单位） |\n| --- | --- | --- | ---: | ---: | ---: | ---: |\n';
for(const h of Object.values(P.heroes))refs+='| '+[h.id,h.title,h.role,h.hp,h.power,h.delay,h.reach].map(esc).join(' | ')+' |\n';
refs+='\n配置间隔尚未乘全局系数 '+P.attackIntervalScale+'，不等于动画时长，也不包含主将、强化或控制的影响。\n';
for(const h of Object.values(P.heroes)){
 refs+='\n## '+h.title+' · '+h.name+'（'+h.id+'）\n\n';
 refs+='- 主将：'+h.leader+'\n- 普攻：'+h.basic+'（本体单目标）\n';
 for(const [i,[name]] of h.moves.entries()){
  const info=P.heroBudget.describe(h.id,i,0),end=P.heroBudget.describe(h.id,i,P.skillCap);
  refs+='- '+P.tracks[i]+'「'+name+'」：'+info.mechanic+' Lv.'+P.skillCap+'：'+end.mechanic+'\n';
 }
}
const refPath=path.join(root,'docs','英雄与强化.md');
if(process.argv.includes('--heroes-only')){
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(refPath,'utf8'),refs,'hero reference is out of date');
 else fs.writeFileSync(refPath,refs);
 process.exit(0);
}
const groups=new Map();
const add=(name,files)=>{
 assert(!groups.has(name));
 groups.set(name,[...new Set(files)]);
};
const per=(prefix,suffix)=>P.ids.map(id=>prefix+id+suffix);
add('主流程背景',['book0.webp','book1.webp','desk-bg.webp','book-cover-front.webp','book-open-shell.webp','spread-forest-art.webp','popup-pine-left.webp','popup-pine-right.webp','tavern-building.webp','spread-tavern-floor.webp','popup-tavern-walls.webp','spread-tavern-room.webp','popup-tavern-bar.webp','tavern-keeper.webp','loading-book-spread.webp']);
add('现役三章底图及远景',['vista-woods.webp','vista-city-nocturne.webp','vista-throne-ruins.webp','vista-throne-highkeep.webp']);
add('宽屏角落修补',['scenery/city-clear.webp','scenery/palace-clear.webp']);
add('独立透明前景贴片',['scenery/city-left.webp','scenery/city-right.webp','scenery/palace-left.webp','scenery/palace-right.webp']);
add('选主将书签头像',per('heroes/','-portrait.webp'));
add('角色待机纸偶',per('heroes/','-idle.webp'));
const duo=require('../idle/duo-motion.js');
add('普攻三帧对照原稿（不在实战加载）',per('heroes/','-basic.webp'));
for(const [kind,label] of [['basic','18 位英雄普攻五帧图集'],['walk','18 位英雄行走与悬飞六帧图集']]){
 add(label,duo.ids.map(id=>duo.frame(id,kind,0).src.slice(7).split('?')[0]));
}
add('通用动作图集',per('heroes/','-motion.webp'));
add('纸偶清单与锚点',['heroes/manifest.json','heroes/motion-anchors.js']);
add('常态战斗卡',per('battle-portraits/','-normal.webp'));
add('大招玻璃态战斗卡',per('battle-portraits/','-ultimate.webp'));
add('大招图出错时的备用图',per('glass/ult-','.webp'));
add('头像、书签、普通及玻璃战斗边框',['frames/portrait-avatar.svg','frames/portrait-bookmark.svg','battle-gilt-frame.svg','frames/battle-glass-frame.svg']);
add('奖励卡底与通用技能框',['interface-ui/reward-common.png','interface-ui/reward-uncommon.png','interface-ui/reward-rare.png','frames/skill-ring-standard.svg']);
add('奖励选取构图参考（仅规范页）',['review/reward-reference.png']);
add('战报皮革底板、金属按钮和胜利印章',['report/panel.webp','report/return.webp','report/victory.webp']);
add('界面点缀',['lantern.webp','moth.webp','sunpillar.webp','interface-ui/continue-key.webp']);
const shotMaterials=Object.values(require('../idle/projectile-manifest.js').types);
add('童话绘本普攻投射物（主用 WebP）',shotMaterials.map(q=>q.src.slice(7)));
add('上一版写实投射物（仅供对照）',shotMaterials.map(q=>q.previousSrc.slice(7)));
add('普攻投射物旧稿（仅错误时回退）',shotMaterials.map(q=>q.fallbackSrc.slice(7)));
add('敌人立绘',Object.values(P.enemies.cards).map(q=>P.enemies.sprite(q).slice(7).split('?')[0]).sort());
const expected=[...groups.values()].flat();
assert.equal(new Set(expected).size,expected.length,'duplicate asset registration');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.relative(assets,path.join(dir,e.name)).split(path.sep).join('/')]);
assert.deepEqual(walk(assets).sort(),expected.slice().sort(),'missing or uncatalogued runtime assets');
const css=fs.readFileSync(path.join(root,'idle/style.css'),'utf8'),html=fs.readFileSync(path.join(root,'idle/index.html'),'utf8');
for(const [,f] of (css+'\n'+html).matchAll(/assets\/([\w/.-]+\.(?:webp|svg|js))/gi))assert(expected.includes(f),'broken static asset link: '+f);

const size=f=>fs.statSync(path.join(assets,f)).size;
const kib=n=>(n/1024).toFixed(1);
let catalog='# 现役资产清单\n\n';
catalog+='当前 `idle/assets/` 共 **'+expected.length+' 个文件（'+(expected.reduce((sum,f)=>sum+size(f),0)/1048576).toFixed(2)+' MiB）**，由 [同步脚本](../tools/sync-inventory.cjs) 逐文件校验。源 PNG、评估图和未纳入清单的历史变体不被发布；见 [旧稿归档索引](旧稿归档索引.md)。素材基线见 [角色规范](角色美术规范.md) 与 [场景卡牌规范](场景与卡牌美术规范.md)。\n\n';
catalog+='## 用途索引\n\n| 分组 | 文件数 | 体积（KiB） |\n| --- | ---: | ---: |\n';
for(const [label,files] of groups)catalog+='| '+label+' | '+files.length+' | '+kib(files.reduce((sum,f)=>sum+size(f),0))+' |\n';
catalog+='\n- 小头像与胸像书签用同一透明待机剪纸与独立纯色底，共用角色配色表；详见 [角色立绘与边框验收](角色立绘与边框验收.md)。\n- 背景与透明贴片分开。第三章底图保留前部门廊；巨型城堡通过渐变叠加，只出现在上方。角落修补与左右贴片也分别维护。\n- 36 张战斗正背图不含共用金框；当前为 324×540 WebP，显示窗口为半身。大招图片异常时才使用 `glass/ult-*.webp`；常态图片异常时回退到选角头像。\n- E 版待机、普攻对照 1536×320、现行普攻 2560×320、行走与悬飞 3072×320、通用 2048×640、锚点与清单一起验收。更换素材时检查缓存版本，回看角色原稿底边与透明留白。\n- 纸艺来源许可保留在 [PAPERTRAILS-LICENSE.txt](../PAPERTRAILS-LICENSE.txt)。旧动作版独立单文件内嵌素材，不在此统计。\n';
for(const [label,files] of groups){
 catalog+='\n## '+label+'\n\n| 文件 | KiB |\n| --- | ---: |\n';
 for(const f of files)catalog+='| ['+f+'](../idle/assets/'+f+') | '+kib(size(f))+' |\n';
}
for(const [file,out] of [['英雄与强化.md',refs],['资产清单.md',catalog]]){
 const p=path.join(root,'docs',file);
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(p,'utf8'),out,file+' out of date: run node tools/sync-inventory.cjs');
 else fs.writeFileSync(p,out);
}
const colors=require('../idle/portrait-ui').palette;
assert.deepEqual(Object.keys(colors).sort(),P.ids.slice().sort(),'missing or stale paper portrait palette rows');
const palette=p=>['<!-- palette:start -->','| 角色 | 色值 |','| --- | --- |',...P.ids.map(id=>'| '+P.heroes[id].title+' | `'+p[id][0]+'` |'),'<!-- palette:end -->'].join('\n');
const review=path.join(root,'docs','角色立绘与边框验收.md'),prior=fs.readFileSync(review,'utf8');
const marker=/<!-- palette:start -->[\s\S]*?<!-- palette:end -->/;
assert(marker.test(prior),'cannot find portrait palette table');
const next=prior.replace(marker,palette(colors));
if(process.argv.includes('--check'))assert.equal(prior,next,'portrait palette documentation out of date');else if(prior!==next)fs.writeFileSync(review,next);
console.log(P.ids.length+' heroes, '+expected.length+' runtime asset files verified');
