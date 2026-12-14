// node tools/test-secondary.cjs (Playwright; CHROMIUM_PATH optional).
// Pass a pre-change ashen-vigil.html as argv[2] for side-by-side regressions.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const shipped = fs.readFileSync(path.resolve(__dirname, "../ashen-vigil.html"), "utf8");

function probe() {
  window.ready = () => atlasReady && combatVfxReady && heroAttackAtlasReady;
  window.skills = () => {
    const cast = { storm: castStorm, frost: castFrost, skybolt: castSkybolt, gale: castGale, nova: castNova };
    const mods = { chainReach: 1, chainBurst: 1, frostReach: 1, frostBurst: 1,
      thunderWide: 1, thunderEcho: 1, galeReach: 1, galeWake: 1, meteorRain: 1, meteorWake: 1 };
    const start = (branches = false) => {
      run = makeRun(heroes.warden);
      run.time = 5;
      if (branches) Object.assign(run.passives, mods);
    };
    const enemy = (x, y = 0) => {
      const e = createEnemy("knight", x, y, false, 0);
      e.hp = e.maxHp = 5000;
      buildGrid();
      return e;
    };
    gameConfig.rules.baseCritChance = 0;
    // Capture the real atlas sizes, telegraphs and plasma widths while drawing.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 720;
    const g = canvas.getContext("2d");
    g.translate(320, 360);
    const sizes = {}, rings = [], widths = [];
    const images = new Map(Object.entries(combatVfxSprites).map(([id, sprite]) => [sprite.surface, id]));
    const draw = g.drawImage.bind(g), arc = g.arc.bind(g), stroke = g.stroke.bind(g);
    g.drawImage = (surface, ...args) => {
      if (images.has(surface)) sizes[images.get(surface)] = args.at(-2);
      return draw(surface, ...args);
    };
    g.arc = (...args) => { rings.push(args[2]); return arc(...args); };
    g.stroke = () => { widths.push(g.lineWidth); return stroke(); };
    const rows = [];
    for (const mul of [1,1.35]) for (const branches of [false,true]) for (let lv=1;lv<=5;lv++) {
      for (const [key, fire] of Object.entries(cast)) {
        start(branches);
        gameConfig.weapons[key].areaMul = mul;
        const target = enemy(200);
        for (let i=1;i<9;i++) enemy(200 + 65*i, 32*(i%2));
        fire(lv,1);
        rows.push({
          key, lv, mul, branches, cd:run.cooldowns[key], direct:5000-target.hp,
          attacks: run.attacks.map(a => [a.kind, a.style, a.damage, a.t, a.hit, a.span, a.slow, a.x, a.y]),
          radii: run.attacks.map(a => a.r),
          bolts: run.bolts.map(b => [b.shape,b.damage,b.hits,b.slow,b.vx,b.vy]),
          flight:run.bolts.map(b => [b.r,b.span]),
          chain:run.effects.filter(e=>e.type==="lightning").length,
        });
      }
    }
    for (const key of Object.keys(cast)) gameConfig.weapons[key].areaMul = 1;
    const locks = {}, bounds = {}, visuals = {};
    for (const [key, distance] of Object.entries({storm:746,frost:770,skybolt:910,gale:792,nova:450})) {
      locks[key]=[distance*.4,distance*.75,distance-.1,distance+.1].map(px=>{
        start(); enemy(px); return cast[key](1,1);
      });
    }
    // Isolate one pulse at a time and place the near edge of a card at an
    // exact distance from the centre. No crit, no primary or other damage.
    for (const [name,key,level,idx,r] of [
      ["frost","frost",1,0,216], ["iceBurst","frost",5,1,303.6],
      ["skybolt","skybolt",1,0,86], ["echo","skybolt",1,1,116],
      ["stormRing","storm",5,0,200], ["meteor","nova",1,0,76], ["wake","nova",5,1,117.6],
    ]) {
      start(name==="echo"); enemy(210); cast[key](level,1);
      const a=run.attacks[idx];
      run.attacks=[a]; run.enemies.length=0;
      const victims=[r*.4,r*.75,r-.1,r+.1].map(d=>{
        const e=enemy(0,a.y);
        e.x=a.x+d-combatCardBounds(e).left;
        return e;
      });
      buildGrid();
      a.t=a.hit-.001; updateAttacks(SIM_STEP); updateAttacks(SIM_STEP);
      bounds[name]=victims.map(e=>5000-e.hp);
      rings.length=0;
      if (a.kind==="frost" || a.kind==="skybolt") {
        a.t=a.hit*.5;
        (a.kind==="frost"?drawFrost:drawSkybolt)(g,a);
        visuals[name+"Preview"]=rings[0];
      }
      a.t=a.hit+(a.span-a.hit)*.45;
      rings.length=0;
      if (a.kind==="meteor") drawTarget(g,a,1);
      else if (a.kind==="skybolt") drawSkybolt(g,a);
      else drawShock(g,a);
      if (name==="iceBurst") visuals.iceBurst=rings[0];
      if (name==="skybolt") visuals.pillar=a.y-run.effects.find(f=>f.pillar).points[0].y;
    }
    bounds.gale=[17,33,43.9,44.1].map(d=>{
      start(); enemy(300); castGale(1,1);
      const b=run.bolts[0];
      drawVortex(g,b,1);
      const e=enemy(105,0);
      e.y=b.y-4+d-combatCardBounds(e).top;
      buildGrid();
      for(let n=0;n<40;n++) updateBolts(SIM_STEP);
      return 5000-e.hp;
    });
    start(); run.player.x=-350; const far=enemy(310); castGale(1,1);
    for(let n=0;n<180;n++) updateBolts(SIM_STEP);
    bounds.farGale=5000-far.hp;
    bounds.jump=[100,180,263.9,264.1].map(d=>{
      start();enemy(145);const e=enemy(145+d,-12);castStorm(1,1);return 5000-e.hp;
    });
    start();enemy(200);castStorm(1,1);
    run.effects=run.effects.filter(f=>f.type==="lightning");
    widths.length=0;drawEffects(g,false,1);visuals.line=widths[0];
    start();[200,284,368].forEach(x=>enemy(x));castSkybolt(5,1);
    const closeLocks=run.attacks.length;
    const coverage = typeof skillRangeText==="function" ? [
      codexWeapon("frost",false).textContent, codexWeapon("nova",false).textContent,
      skillRangeText("storm",5,mods),skillRangeText("gale",1,mods),
    ] : [];
    return {rows, locks, bounds, visuals, sizes, closeLocks, coverage};
  };
}
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5, x+" vs "+y);
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const measure = async source=>{
      const page = await browser.newPage({viewport:{width:1200,height:800}});
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      const url="https://game.test/rougework/";
      const body = source.replace("loadPersistentGameConfig().finally(() => {","("+probe.toString()+")();\nloadPersistentGameConfig().finally(() => {");
      await page.route(url,r=>r.fulfill({contentType:"text/html; charset=utf-8",body}));
      await page.goto(url);
      await page.waitForFunction(()=>window.ready?.());
      const data=await page.evaluate(()=>window.skills());
      await page.close();
      assert.deepEqual(errors,[]);return data;
    };
    const {rows,...actual}=await measure(shipped);
    console.log(JSON.stringify(actual));
    for(const flags of Object.values(actual.locks)) assert.deepEqual(flags,[true,true,true,false]);
    for(const [name,damage] of Object.entries(actual.bounds)) {
      if(name==="farGale") assert.equal(damage,24);
      else { assert.ok(damage[0]>0); assert.deepEqual(damage,[damage[0],damage[0],damage[0],0],name); }
    }
    assert.equal(actual.closeLocks,3);
    assert.equal(actual.visuals.frostPreview,216);assert.equal(actual.visuals.skyboltPreview,86);
    assert.equal(actual.visuals.pillar,660); near(actual.visuals.line,25.92);
    assert.match(actual.coverage[0],/冰印半径 216/);
    assert.doesNotMatch(actual.coverage[1],/索敌/);
    assert.match(actual.coverage[2],/跳跃 414/);
    assert.match(actual.coverage[3],/风涡半径 62/);
    for(const v of rows) {
      const i=v.lv-1, m=v.mul, br=v.branches, second=br||v.lv===5;
      const radii={
        frost:([108,120,130,145,165][i]+(br?25:0))*2*m,
        storm:200*m,
        skybolt:([43,50,52,64,72][i]+(br?15:0))*2*m,
        nova:([76,91,95,106,120][i]+(br?15:0))*m,
      };
      if(v.key==="gale") for(const [r,span] of v.flight) {
        near(r,([22,25,28,31,36][i]+(br?9:0))*2*m);near(span,3.06*m);
      }
      if(v.key==="storm") assert.equal(v.radii.length,second?1:0);
      if(v.key==="frost") assert.equal(v.radii.length,second?2:1);
      v.radii.forEach((r,k)=>near(r,radii[v.key]*(v.attacks[k][1]==="solar"?.98:v.attacks[k][1]==="iceBurst"?.92:1)));
    }
    if (process.argv[2]) {
      const old=await measure(fs.readFileSync(process.argv[2],"utf8"));
      rows.forEach((v,i)=>{
        const {radii,flight,...rest}=v;
        const {radii:or,flight:of,...before}=old.rows[i];
        assert.deepEqual(rest,before);
        const factor=v.key==="nova"?1:2;
        radii.forEach((n,k)=>near(n,or[k]*factor));
        flight.forEach((arr,k)=>arr.forEach((n,j)=>near(n,of[k][j]*factor)));
      });
      for(const [key,w] of Object.entries(actual.sizes)) near(w,old.sizes[key]*(key.startsWith("nova")?1:2));
      assert.equal(old.bounds.farGale,0);
      assert.deepEqual(old.bounds.jump,[43,0,0,0]);
      assert.deepEqual(actual.bounds.meteor,old.bounds.meteor);
      assert.deepEqual(actual.bounds.wake,old.bounds.wake);
      near(actual.visuals.line,old.visuals.line*2);
      console.log("PASS: pre-change comparison, all 100 cases, effects, hit geometry, meteor and wake.");
    }
    console.log("PASS: 5 skills × 5 levels × 2 branch modes × 2 F2 multipliers, rendered cues, first hit, inside/expanded/outside.");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
