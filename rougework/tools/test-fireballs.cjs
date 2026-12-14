// Run with Node + Playwright from rougework/tools. CHROMIUM_PATH optionally
// selects a local executable. No test hook is written into the shipped HTML.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const source = fs.readFileSync(path.resolve(__dirname, "../ashen-vigil.html"), "utf8");
const url = "https://game.test/rougework/";

function probe() {
  window.testFireballs = () => {
    const dt = SIM_STEP;
    const reset = (id = "ember") => {
      selectedHero = heroes[id]; startGame(); run.time = 10; run.phaseIndex = 0;
      gameConfig.rules.baseCritChance = 0;
      gameConfig.weapons.halo.extraCount = 0;
    };
    const spawn = (x, y = 0, hp = 300, entry = 0) => {
      const e = createEnemy("knight", x, y, false, entry);
      e.hp = e.maxHp = hp; buildGrid(); return e;
    };
    const play = (frames, autocast = false) => {
      const impacts = [], seen = new Set();
      for (let i = 0; i < frames; i++) {
        run.time += dt; buildGrid();
        if (autocast) fireWeapons(dt); else updateFireballs(dt);
        updateAttacks(dt); advanceEffects(dt);
        for (const a of run.attacks) if (a.fireball && !seen.has(a)) {
          seen.add(a); impacts.push([a.x, a.y, a.r]);
        }
        if (i % 7 === 0 && run.hero.id === "ember" && run.haloFireballs.length) paintArena();
      }
      return impacts;
    };
    reset();
    const defaults = currentFireballStats();
    const cards = Object.keys(run.hero.upgrades);
    const legacy = mergeSavedConfig(FACTORY_CONFIG, {
      heroes: { hunter: { hp: 146 } },
      weapons: { halo: { damageMul: 1.25, cooldownMul: 2, fireball: { spawnInterval: 1.5, angularSpeed: 8, hitRadius: 19, blastRadius: 72 } } },
    });
    const migrated = [legacy.heroes.hunter.hp, legacy.weapons.halo.damageMul, legacy.weapons.halo.cooldownMul,
      legacy.weapons.halo.fireball.spawnInterval, legacy.weapons.halo.fireball.hitRadius, legacy.weapons.halo.fireball.blastRadius];
    const chains = [];
    for (let rank = 0; rank <= 5; rank++) {
      reset();
      run.heroMods.flameBounce = rank;
      const targets = Array.from({ length: 7 }, (_, i) => spawn(170 + i * 209));
      castFireball(targets[0]);
      const ball = run.haloFireballs[0];
      const bursts = play(185);
      chains.push([rank, bursts.length, [...ball.hits], targets.map(e => 300 - e.hp), run.haloFireballs.length]);
    }
    reset();
    run.heroMods.flameBounce = 5;
    const first = spawn(200), second = spawn(245);
    castFireball(first);
    const both = run.haloFireballs[0];
    const overlap = play(40);
    const overlapDamage = [first.hp, second.hp, [...both.hits], overlap.length];
    reset();
    run.heroMods.flameBounce = 5;
    const lone = spawn(200);
    castFireball(lone);
    const solo = [play(90).length, lone.hp, run.haloFireballs.length];
    reset();
    const victim = spawn(220);
    gameConfig.weapons.halo.extraCount = 2;
    castFireball(victim);
    const simultaneous = [play(31).length, victim.hp, run.numbers.map(n => n.value)];
    reset();
    const start = spawn(200), other = spawn(235, 0, 10), survivor = spawn(380);
    run.heroMods.flameBounce = 1;
    castFireball(start);
    const chain = run.haloFireballs[0];
    const retarget = [play(80).length, [...chain.hits], other.hp, survivor.hp];
    reset();
    const a = spawn(212), b = spawn(274), outside = spawn(278);
    const c = spawn(400, 0, 300, 1);
    castFireball(a);
    const shot = run.haloFireballs[0], origin = [shot.x, shot.y];
    run.player.dashX = 1; run.player.dashY = 0; blinkHero(run.player);
    const detached = shot.x === origin[0] && shot.y === origin[1] && run.player.x > 10;
    const bursts = play(40);
    const boundary = [a.hp, b.hp, outside.hp, c.hp, bursts[0][0] === combatCardBounds(a).left, bursts[0][2]];
    castFireball(a); nextStage();
    const cleared = !run.haloFireballs.length;
    reset(); run.heroMods.flameScale = 5;
    const fa = spawn(212), fb = spawn(300);
    castFireball(fa);
    const enlarged = [run.haloFireballs[0].hitRadius, play(40)[0][2], fa.hp, fb.hp];
    reset();
    const none = [play(60, true).length, run.haloFireballs.length, run.player.pendingAttack];
    const cadence = [0, 5].map(rank => {
      reset(); run.heroMods.flameTempo = rank; spawn(360, 0, 10000);
      let last = run.haloNextAt; const times = [];
      for (let frame = 0; frame < 150; frame++) {
        run.time += dt; fireWeapons(dt); updateAttacks(dt); advanceEffects(dt);
        if (run.haloNextAt !== last) { last = run.haloNextAt; times.push(frame); }
      }
      return times[1] - times[0];
    });
    reset();
    const far = spawn(390), near = spawn(180);
    castFireball(far);
    const fast = run.haloFireballs[0]; fast.speed = 60000;
    const swept = [play(1).length, [...fast.hits], near.hp, far.hp];
    const volleyFrames = (lv, burst = false) => {
      reset("hunter");
      run.build.spark = lv; run.hunterBurst = burst ? 1 : 0;
      spawn(320, 0, 10000);
      const frames = [];
      for (let frame = 1; frame <= 180; frame++) {
        run.time += dt; fireWeapons(dt);
        if (run.bolts.length) { frames.push(frame); run.bolts.length = 0; }
      }
      return frames;
    };
    const volleys = [volleyFrames(1), volleyFrames(4), volleyFrames(1, true)];
    reset("hunter");
    run.heroMods.starSplit = 2; run.heroMods.starPierce = 2;
    castSpark(1, 1, 0);
    const volley = [run.bolts.length, run.bolts[0].hits, run.bolts[0].damage];
    reset("warden");
    const guard = spawn(80);
    run.heroMods.moonBack = 1;
    castCrescent(1, 1, 0, 1);
    const blade = run.attacks.map(a => a.damage);
    updateAttacks(dt);
    blade.push(300 - guard.hp);
    const oldBalance = { weapons: { crescent: { damages: [15,42,49,63,83] }, spark: { cooldownMul: 2 } } };
    const once = mergeSavedConfig(FACTORY_CONFIG, oldBalance);
    const twice = mergeSavedConfig(FACTORY_CONFIG, once);
    const customized = mergeSavedConfig(FACTORY_CONFIG, { weapons: { crescent: { damages: [24,42,49,63,83] }, spark: { cooldownMul: .75 } } });
    const balance = [once.weapons.crescent.damages[0], twice.weapons.crescent.damages[0], twice.weapons.spark.cooldownMul,
      customized.weapons.crescent.damages[0], customized.weapons.spark.cooldownMul];
    const descriptions = [weapons.spark.desc[0], weapons.crescent.desc[0]];
    const otherHeroes = ["warden", "hunter"].map(hero => {
      reset(hero); const e = spawn(83); for (let i = 0; i < 38; i++) {
        run.time += dt; fireWeapons(dt); updateAttacks(dt); updateBolts(dt); advanceEffects(dt);
      }
      paintArena();
      return [hero, e.hp < 300, run.haloFireballs.length];
    });
    reset();
    const choice = [];
    for (const key of cards) {
      for (let i = 0; i < 300; i++) {
        const match = drawChoices().find(c => c.key === key);
        if (match) { choice.push(match); break; }
      }
    }
    offerCards(choice); paintArena();
    const cardText = [...document.querySelectorAll("#choices .choice")].map(c => c.innerText);
    return { defaults, cards, migrated, chains, overlapDamage, solo, simultaneous, retarget, detached, boundary, cleared,
      enlarged, none, cadence, swept, volleys, volley, blade, balance, descriptions, otherHeroes, cardText };
  };
  window.checkChoice = () => {
    const stats = currentFireballStats();
    return [run.heroMods.flameBounce, stats.bounces];
  };
  window.readyForTest = () => atlasReady && heroWalkAtlasReady && heroAttackAtlasReady;
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true });
  try {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("pageerror", e => { errors.push(String(e)); console.error(e); });
    page.setDefaultTimeout(12000);
    const serve = async body => {
      await page.unrouteAll();
      await page.route(url, route => route.fulfill({ contentType: "text/html; charset=utf-8", body }));
      await page.goto(url);
    };
    // Uninstrumented entry, equivalent to Pages' index.html copy.
    await serve(source);
    await page.locator("#coverSealBtn").click();
    await page.locator("#bookNextBtn").waitFor({state:"visible"});
    await page.keyboard.press("3");
    await page.waitForFunction(() => !document.querySelector("#confirmHero").disabled);
    assert.match(await page.locator("#traitSummary").innerText(), /发射火球/);
    await page.locator("#confirmHero").click();
    await page.locator("#game[data-hero=ember][data-mode=playing]").waitFor();
    await page.waitForTimeout(2600);
    await page.locator("#loadout button[aria-label*=温烛火球]").click();
    const details = await page.locator("#battleDetailsBody").innerText();
    assert.match(details, /当前间隔 1\.25 秒/);
    assert.match(details, /爆炸半径 64/);
    assert.match(details, /额外弹射 0 次/);
    console.log("Entry OK:", details);
    await serve(source.replace("loadPersistentGameConfig().finally(() => {", "(" + probe.toString() + ")();\nloadPersistentGameConfig().finally(() => {"));
    await page.waitForFunction(() => window.readyForTest?.());
    const result = await page.evaluate(() => window.testFireballs());
    console.log(JSON.stringify(result));
    assert.deepEqual(result.defaults, { interval: 1.25, radius: 64, bounces: 0, damage: 30, count: 1 });
    assert.deepEqual(result.cards, ["flameTempo", "flameScale", "flameBounce"]);
    assert.deepEqual(result.migrated, [146,1.25,1.25,1,19,72]);
    for (const [rank, bursts, ids, damage, left] of result.chains) {
      assert.equal(bursts, rank + 1);
      assert.deepEqual(ids, Array.from({length:rank+1}, (_,i)=>i+1));
      assert.deepEqual(damage, Array.from({length:7}, (_,i) => i <= rank ? 30 : 0));
      assert.equal(left, 0);
    }
    assert.deepEqual(result.overlapDamage, [240,240,[1,2],2]);
    assert.deepEqual(result.solo, [1,270,0]);
    assert.deepEqual(result.simultaneous, [3,210,["90 · 3击"]]);
    assert.deepEqual(result.retarget, [2,[1,3],0,270]);
    assert.ok(result.detached && result.cleared);
    assert.deepEqual(result.boundary,[270,270,300,300,true,64]);
    assert.deepEqual(result.enlarged,[20,112,270,270]);
    assert.deepEqual(result.none,[0,0,null]);
    assert.deepEqual(result.cadence,[75,38]);
    assert.deepEqual(result.swept,[1,[2],270,300]);
    assert.deepEqual(result.volleys[0], [9, 84, 159]);
    assert.equal(result.volleys[0][1] - result.volleys[0][0], result.cadence[0]);
    assert.ok(result.volleys[1][1] - result.volleys[1][0] < result.cadence[0]);
    assert.ok(result.volleys[2][0] < result.volleys[0][0]);
    assert.deepEqual(result.volley, [5,3,30]);
    assert.deepEqual(result.blade, [30, 15, 30]);
    assert.deepEqual(result.balance, [18.75,18.75,1,30,.75]);
    assert.match(result.descriptions[0], /齐射 3 支星矢，基础间隔 1\.25 秒/);
    assert.match(result.descriptions[1], /基础伤害 30/);
    assert.deepEqual(result.otherHeroes,[["warden",true,0],["hunter",true,0]]);
    assert.match(result.cardText[2],/额外弹射 0 → 1 次/);
    await page.locator("#choices .choice").nth(2).click();
    await page.waitForFunction(() => window.checkChoice()[0] === 1);
    assert.deepEqual(await page.evaluate(() => window.checkChoice()),[1,1]);
    assert.deepEqual(errors,[]);
    console.log("PASS: Pages-style local entry, card interaction, 0-5 rebounds, overlap, first intersection, targeting, cadence, blink, phase change, legacy F2 profile and other heroes.");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
