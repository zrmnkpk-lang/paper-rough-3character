'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const P=require('./engine'),{pathToFileURL}=require('node:url'),path=require('node:path');
const expected={human:1,beast:2/3,flying:.8,large:1.25,boss:1.5};
const location=pathToFileURL(path.join(__dirname,'index.html')).href;
(async()=>{
  const E=P.enemies;
  const families=Object.fromEntries(Object.keys(expected).map(k=>[k,Object.values(E.cards).filter(q=>E.bodyClass(q)===k).map(q=>q.id)]));
  assert.equal(Object.values(families).flat().length,53);
  assert.deepEqual(families.boss.slice().sort(),['bastion','boss','demon-assassin','regent','swamp-witch']);
  assert.deepEqual(families.large,['alpha-hound','chain-mastiff','crown-knight','velvet-hound']);
  for(const [id,kind] of Object.entries({'ashen-guard':'human','tomb-spear':'human','hound':'beast','crypt-hound':'beast','rootstalker':'beast','moth':'flying','wraith':'flying','throne-wraith':'flying'}))
    assert.equal(E.bodyClass(E.cards[id]),kind);
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
  try{
    for(const [width,height] of [[1440,900],[390,844],[320,700],[820,440]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.goto(location);
      const result=await page.evaluate(async()=>{
        r=Paper.run('paladin');for(const id of ['paladin','blossom','hunter']){r.phase='recruit';r.offer=[id];Paper.join(r,id)}
        r.stage=59;render();
        const board=document.querySelector('.board'), scene=document.querySelector('.scene'), edge=scene.getBoundingClientRect();
        const still=id=>document.querySelector('.friend[data-hero="'+id+'"] .actor img');
        const sizeOf=i=>{const p=i.getBoundingClientRect();return p.height*Math.min(1,p.width/p.height*i.naturalHeight/i.naturalWidth)};
        await Promise.all(['paladin','blossom'].map(id=>still(id).decode()));
        const hero=sizeOf(still('paladin')), fairy=sizeOf(still('blossom'));
        const shell=document.querySelector('.unit.foe').cloneNode(true);board.append(shell);
        const img=shell.querySelector('img'),out=[];
        for(const q of Object.values(Paper.enemies.cards)){
          const kind=Paper.enemies.bodyClass(q);shell.dataset.size=kind;
          shell.classList.toggle('giant',kind==='boss');
          img.src=Paper.enemies.sprite(q);await img.decode();
          for(const col of [8,32,34]){
            const spot=Paper.pos(col);shell.style.cssText=unitLoc(spot);
            const b=img.getBoundingClientRect(),unit=shell.getBoundingClientRect();
            const g=board.getBoundingClientRect(),[x,y]=xy(spot);
            out.push({id:q.id,kind,h:sizeOf(img),xLeft:b.left-edge.left,xRight:edge.right-b.right,
             base:b.bottom-(g.top+g.height*y/100),pin:(unit.left+unit.width*.5)-(g.left+g.width*x/100)});
          }
        }
        return {out,hero,fairy};
      });
      for(const x of result.out){
        assert.ok(Math.abs(x.h-(x.kind==='flying'?result.fairy:result.hero*expected[x.kind]))<1,JSON.stringify({x,width,hero:result.hero,fairy:result.fairy}));
        assert.ok(x.xLeft>=2&&x.xRight>=2,JSON.stringify({x,width}));
        assert.ok(Math.abs(x.pin)<1&&Math.abs(x.base)<1,JSON.stringify({x,width}));
      }
      console.log(width,height,'all 53 meet class height and stay in the viewport; foot anchors unchanged');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
