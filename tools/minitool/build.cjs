'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const esbuild = require('esbuild');
const acorn = require('acorn');
const assert = require('node:assert/strict');
const project = path.resolve(__dirname,'../..');
const idle = path.join(project,'idle');
const release = path.join(project,'release');
const work = fs.mkdtempSync(path.join(os.tmpdir(),'traveler-'));
const mini = path.join(work,'minitool');
const desktop = path.join(work,'offline');
const read = file => fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const index = read(path.join(idle,'index.html'));
const refs = [...index.matchAll(/(?:src|href)="([^"?]+)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const files = ext => refs.filter(f=>f.endsWith(ext));
const license = read(path.join(project,'PAPERTRAILS-LICENSE.txt'));
const output = (dir,file,data) => {
  fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});
  fs.writeFileSync(path.join(dir,file),data);
};
function replace(source,pattern,value) {
  const result = source.replace(pattern,value);
  assert.notEqual(result,source,'Check game source for '+pattern);
  return result;
}
function player(source) {
  // Workbench-only navigation must never lead to an absent page.
  source = replace(source,/const links=!r(?:&&!EN)?\?.*?;/,"const links='';");
  source = replace(source,/\+\(id==='tinkerer'\?'<p><a .*?<\/p>':''\)/,'');
  return source.replace(/<a href="[^"]+\.html(?:#[^"]*)?".*?<\/a>(?: · |。)?/g,'')
    .replace("['balance.html',L.t('balanceLinkBoard')],",'');
}
function playerI18n(source) {
  return source.replace(/<a href="[^"]+\.html(?:#[^"]*)?".*?<\/a>(?: · |。|\.)?/g,'');
}
function mobileI18n(source) {
  // Translate literal placeholders without requiring String.replaceAll (Chrome 85).
  return replace(playerI18n(source),"s.replaceAll('{'+k+'}',String(v))","s.split('{'+k+'}').join(String(v))")
    .replaceAll('浏览器','小工具').replaceAll('browser','mini-tool');
}
function app(source) {
  source = replace(player(source),/(?:const|let) skillPreview=[\s\S]*?(?=const key=)/,
    'const skillPreview=null,balanceMode=false,autoBalance=false,manualBalance=false,balanceNamespace="";\nconst storyLocal=window.travelerSave,storySession=window.travelerSession;\n');
  source = replace(source,/function startSkillPreview\([^)]*\)[\s\S]*?(?=function field\()/,'');
  source = replace(source,/if\(skillPreview&&previewHero[\s\S]*?(?=b\.step\(\);b.events)/,'');
  source = replace(source,/if\(skillPreview&&\(visual[\s\S]*?(?=if\(endAt===null\|\|visual<endAt)/,'');
  source = replace(source,'if(skillPreview)installSkillPreview();else render();','render();');
  source = replace(source,/window.addEventListener\('storage'[\s\S]*?(?=document.addEventListener\('visibilitychange')/,'');
  // Mobile strips are uniformly downsampled. Accept the original aspect
  // ratio within the rounding error of each resized image dimension; the
  // painter positions cells and weapon anchors using normalized coordinates.
  source = replace(source,/function validHeroSheet\(f,img\)\{[^\n]+\}/,
    'function validHeroSheet(f,img){if(!f||!motionIsReady(img))return false;const w=(f.cellWidth||512)*f.cols,h=320*f.rows,s=img.naturalHeight/h;return s>0&&s<=1&&Math.abs(img.naturalWidth-w*s)<=.5+.5*w/h+1e-6;}');
  source = replace(source,/const qualityKey=[\s\S]*?(?=const stageCancel)/,'const Stage=null,ultGlassKey="paper-dawn/ult-stage-glass"; let ultStageGlass=window.travelerSave.getItem(ultGlassKey)!=="off";\n');
  source = replace(source,/case 'stage-quality':[\s\S]*?(?=case 'ult-glass'|case 'set-lang')/,'');
  source = replace(source,/const segment=Stage\?[\s\S]*?(?=const restartable=|const actions=r\?)/,"const segment='';\n");
  source = replace(source,/Stage\?\.quality==='low'/g,'true');
  source = source.replaceAll('浏览器','小工具');
  source = replace(source,/const bookPreloaded=warmAtlas\([\s\S]*?(?=const keeperQuotes)/,'');
  source = replace(source,/const minDuration=1650,maxWait=3200/,'const minDuration=0,maxWait=3200');
  source = replace(source,/const tFrac=[\s\S]*?(?=applyLoadingProgress\(sec,frac)/,
    'const aFrac=loaded/total,frac=aFrac;\n');
  source = replace(source,'if(im.complete)settle();','if(im.complete && im.onload)settle();');
  return source;
}
function js(code) {
  const result = esbuild.transformSync(code,{target:['es2017','chrome61'],charset:'utf8',
    minifySyntax:true,minifyWhitespace:true,define:{module:'undefined'},legalComments:'none'}).code;
  acorn.parse(result,{ecmaVersion:2017,sourceType:'script'});
  return result;
}
function mobile(source) {
  source = source
    .replace(/(actor\.querySelector\('[^']+'\)|board\.closest\('\.world'\)|st\.book|\b[A-Za-z]+)\??\.getBoundingClientRect\(\)/g,
      (_,node)=>node==='sl'?'sl.getBoundingClientRect()':'travelerRect('+node+')'+(node==='sprite'?'?':''))
    .replace("matchMedia('(max-width:620px) and (orientation:portrait)').matches","!travelerTurned.matches && matchMedia('(max-width:620px) and (orientation:portrait)').matches")
    .replaceAll("window.StageEngine?.quality === 'low'",'true')
    .replace(/(['"])clamp\((\d+px),[\d.]+cqh,\d+px\)\1/g,"(travelerUnits?$&:'$2')")
    .replace("n.style.setProperty('--size','clamp('","n.style.setProperty('--size',!travelerUnits?def.width*scale+'px':'clamp('")
    .replaceAll("+'cqw'","+(travelerUnits?'cqw':'vw')").replaceAll("+'cqh'","+(travelerUnits?'cqh':'vh')")
    .replace("';--hover-lift:6cqh'","(travelerUnits?';--hover-lift:6cqh':';--hover-lift:3vh')")
    .replaceAll('-17cqh','-9vh').replaceAll('-30cqh','-16vh');
  return source;
}
function offline() {
  for(const f of refs) {
    if(f.startsWith('assets/'))continue;
    const data=read(path.join(idle,f));
    output(desktop,f,f==='app.js'?player(data):f==='i18n.js'?playerI18n(data):data);
  }
  output(desktop,'index.html',index);
  fs.cpSync(path.join(idle,'assets'),path.join(desktop,'assets'),{recursive:true,filter:f=>!['review','releases','keys'].includes(path.basename(f))});
  fs.copyFileSync(path.join(idle,'vendor/THREE-LICENSE.txt'),path.join(desktop,'vendor/THREE-LICENSE.txt'));
  output(desktop,'PAPERTRAILS-LICENSE.txt',license);
  output(desktop,'开始游戏.txt','旅者之书：戈多雷的酒馆\n\n请先完整解压，用 Chrome 或 Edge 打开同目录的 index.html。无需安装或联网。\n点击封面火漆，进入酒馆，依次选中三名英雄并加入队伍，点击金色箭头出发。布阵后开始战斗。\n进度保存在同一浏览器中。请保留文件夹位置，不要在压缩包预览窗口中打开。\n\n编辑入口为 index.html。玩法与关卡见 engine.js、enemy-data.js，界面见 app.js 和 style.css，美术在 assets/。\n此包保留原始画质及 WebGL 舞台，不含开发工作台。\n');
}
async function build() {
  fs.mkdirSync(release,{recursive:true});
  console.log('Build directory:',work);
  offline();
  const source = files('.js').filter(f=>!/^vendor\/|^(stage-engine|stage-shaders|balance-core|skill-live-preview|adventure-bed|game-audio|audio-v1-sprite)\.js$/.test(f))
    .map(f=>f==='app.js'?app(read(path.join(idle,f))):f==='i18n.js'?mobileI18n(read(path.join(idle,f))):read(path.join(idle,f))).join('\n;\n')
    .replace(/<a class="paper-full-preview" [^>]+>/,'<span class="paper-full-preview">')
    .replace('</a>','</span>')
    .replace(/\b(?:window|win)\.localStorage\b/g,'window.travelerSave')
    .replace(/\blocalStorage\b/g,'window.travelerSave')
    .replace(/\bsessionStorage\b/g,'window.travelerSession');
  const css=files('.css').filter(f=>!f.includes('preview')).map(f=>read(path.join(idle,f))).join('\n');
  output(mini,'index.html',read(path.join(__dirname,'index.html')));
  output(mini,'boot.js',js(read(path.join(__dirname,'boot.js'))));
  output(mini,'game.js','/*\n'+license+'*/\n'+js(mobile(source)));
  output(mini,'game.css',require('./style.cjs')(css)+'\n'+read(path.join(__dirname,'frame.css')));
  await require('./assets.cjs')(path.join(idle,'assets'),path.join(mini,'assets'));
  const python = process.env.PYTHON || 'python';
  execFileSync(python,['-X','utf8',path.join(__dirname,'package.py'),work,release],{stdio:'inherit'});
}
build().catch(err=>{console.error(err);process.exitCode=1;})
  .finally(()=>fs.rmSync(work,{recursive:true,force:true,maxRetries:3}));
