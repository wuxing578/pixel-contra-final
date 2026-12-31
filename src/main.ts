import {
  BOUNTIES,
  createGemByRarity,
  GEM_DRAW10_COST,
  GEM_DRAW_COST,
  getMetaUpgradeCost,
  getTodayDailyModifier,
  HEROES,
  META_UPGRADES,
  RELICS,
  rollRandomGem,
  STAGES
} from './constants';
import { SoundEngine } from './audio/SoundEngine';
import { CanvasEngine } from './game/CanvasEngine';
import { loadSave, persistSave, recordRunResult } from './storage';
import type { HudSnapshot, UpgradeDef, UpgradeRarity } from './types';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const save = loadSave();
const sound = new SoundEngine();
sound.setBgmEnabled(save.settings.bgm);
sound.setSfxEnabled(save.settings.sfx);

const canvas = $<HTMLCanvasElement>('game-canvas');
const hudEl = $<HTMLDivElement>('hud');
const menuScreen = $<HTMLDivElement>('menu-screen');
const levelupModal = $<HTMLDivElement>('levelup-modal');
const shopModal = $<HTMLDivElement>('shop-modal');
const bountyModal = $<HTMLDivElement>('bounty-modal');
const guideModal = $<HTMLDivElement>('guide-modal');
const rankModal = $<HTMLDivElement>('rank-modal');
const pauseModal = $<HTMLDivElement>('pause-modal');
const gameoverModal = $<HTMLDivElement>('gameover-modal');

let currentUpgradeChoices: UpgradeDef[] = [];

const engine = new CanvasEngine(canvas, sound, save, {
  onHudUpdate: (hud) => renderHud(hud),
  onLevelUpChoices: (choices) => showLevelUpModal(choices),
  onGameOver: (summary) => {
    if (summary.victory) {
      const stage = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
      const prevStars = save.clearedStages[stage.id] || 0;
      if (summary.stars > prevStars) save.clearedStages[stage.id] = summary.stars;

      // Auto-unlock heroes whose stage requirement is met!
      const clearedCount = Object.keys(save.clearedStages).length;
      for (const h of HEROES) {
        if (h.unlockStageIndex <= clearedCount && !save.unlockedHeroes.includes(h.id)) {
          save.unlockedHeroes.push(h.id);
        }
      }
    }

    recordRunResult(
      save,
      summary.score,
      summary.wave,
      summary.kills,
      summary.level,
      summary.creditsEarned
    );
    engine.updateSaveRef(save);
    updateMenuStats();

    const tag = $('go-tag');
    const title = $('go-title');
    const starsEl = $('go-stars');
    const fcEl = $('go-firstclear');

    if (summary.victory) {
      tag.textContent = 'MISSION COMPLETE // 防线守卫成功';
      tag.classList.remove('danger');
      title.textContent = '🏆 关卡胜利！';
      starsEl.textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
      starsEl.style.color = '#ffd43b';
      starsEl.classList.remove('hidden');
      if (summary.firstClearBonus > 0) {
        fcEl.textContent = `🎉 首通解锁下一关！奖励 +💎 ${summary.firstClearBonus}`;
        fcEl.classList.remove('hidden');
      } else {
        fcEl.classList.add('hidden');
      }
    } else {
      tag.textContent = 'WALL BREACHED // 防线失守';
      tag.classList.add('danger');
      title.textContent = '战斗结算';
      starsEl.classList.add('hidden');
      fcEl.classList.add('hidden');
    }

    $('go-score').textContent = summary.score.toLocaleString();
    $('go-wave').textContent = String(summary.wave);
    $('go-kills').textContent = String(summary.kills);
    $('go-credits').textContent = String(summary.creditsEarned);
    $('go-newbest').classList.toggle('hidden', !summary.isNewBest);
    renderDpsStats('go-dps');
    gameoverModal.classList.remove('hidden');
  }
});

function renderDpsStats(containerId: string): void {
  const box = $(containerId);
  const stats = engine.getDamageStats();
  if (stats.length === 0) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const maxDmg = Math.max(1, stats[0].damage);
  box.innerHTML =
    `<div style="font-size:10px;color:#b8c9eb;font-weight:900;margin-bottom:2px;">📊 技能伤害统计 TOP</div>` +
    stats
      .map(
        (s) => `
      <div class="dps-row">
        <div class="dps-head"><span>${s.label}</span><span class="gold">${s.damage.toLocaleString()}</span></div>
        <div class="dps-track"><div class="dps-fill" style="width:${Math.max(4, (s.damage / maxDmg) * 100).toFixed(0)}%"></div></div>
      </div>`
      )
      .join('');
}

function renderHud(hud: HudSnapshot): void {
  const inRun = hud.state !== 'menu';
  hudEl.classList.toggle('hidden', !inRun);
  menuScreen.classList.toggle('hidden', inRun);
  const isPaused = hud.state === 'paused';
  pauseModal.classList.toggle('hidden', !isPaused);
  if (isPaused) renderDpsStats('pause-dps');

  if (!inRun) return;

  $('hud-level').textContent = String(hud.level);
  $('hud-xp-fill').style.width = `${Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100))}%`;
  $('hud-wave').textContent =
    save.selectedMode === 'campaign' ? `${hud.wave}/10` : String(hud.wave);
  $('hud-wave-time').textContent = String(hud.waveTimeLeft);

  const bossBar = $('boss-bar');
  if (hud.boss) {
    bossBar.classList.remove('hidden');
    $('boss-name').textContent = hud.boss.name;
    $('boss-phase').textContent = hud.boss.phase === 2 ? '狂暴' : '尸王';
    $('boss-hp-fill').style.width = `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%`;
  } else {
    bossBar.classList.add('hidden');
  }

  $('hud-score').textContent = hud.score.toLocaleString();
  $('hud-kills').textContent = String(hud.kills);
  $('hud-credits').textContent = String(hud.creditsEarned);

  const comboEl = $('hud-combo');
  if (hud.combo >= 3) {
    comboEl.classList.remove('hidden');
    comboEl.textContent = `x${hud.combo}`;
  } else {
    comboEl.classList.add('hidden');
  }

  $('btn-speed').textContent = `${hud.speedMultiplier}x`;
  $('btn-speed').classList.toggle('active-speed', hud.speedMultiplier > 1);

  const banner = $('banner-toast');
  if (hud.bannerText) {
    banner.textContent = hud.bannerText;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  $('hud-air-fill').style.width = `${hud.airstrikeCharge}%`;
  $('hud-air-pct').textContent = hud.airstrikeCharge >= 100 ? '就绪' : `${hud.airstrikeCharge}%`;
  $('btn-airstrike').classList.toggle('ready', hud.airstrikeCharge >= 100);

  $('hud-shield-fill').style.width = `${Math.round(hud.empShieldRatio * 100)}%`;
  $('hud-shield-pct').textContent = hud.wallInvuln
    ? '生效!'
    : hud.empShieldRatio >= 1
      ? '就绪'
      : `${Math.round(hud.empShieldRatio * 100)}%`;
  $('btn-shield').classList.toggle('ready', hud.empShieldRatio >= 1);

  const synHtml = hud.activeSynergies
    .map(
      (s) =>
        `<div class="synergy-pill" title="羁绊：${s.name}">${s.icon} ${s.name}</div>`
    )
    .join('');
  $('synergy-strip').innerHTML = synHtml;

  const skillHtml = hud.activeSkills
    .map((w) => {
      const cdBar =
        w.cooldownRatio !== undefined
          ? `<div class="chip-cd-track"><div class="chip-cd-fill" style="width:${(w.cooldownRatio * 100).toFixed(0)}%"></div></div>`
          : '';
      return `<div class="weapon-chip icon-chip" title="${w.name} Lv.${w.level}"><em>${w.icon}</em><span>${w.level}</span>${cdBar}</div>`;
    })
    .join('');
  $('weapon-chips').innerHTML = skillHtml;
}

function showLevelUpModal(choices: UpgradeDef[]): void {
  currentUpgradeChoices = choices;
  const grid = $('upgrade-cards');
  grid.innerHTML = '';

  choices.forEach((u, idx) => {
    const nextLv = engine.getUpgradeLevel(u.id) + 1;
    const card = document.createElement('button');
    card.className = `upgrade-card rarity-${u.rarity}`;
    card.innerHTML = `
      <div class="up-top">
        <span class="up-icon">${u.icon}</span>
        <div style="flex:1">
          <div class="up-name">${u.name} <span class="up-lv">Lv.${nextLv}/${u.maxLevel}</span></div>
          <div class="up-desc">${u.desc(nextLv)}</div>
        </div>
        <span class="up-key">${idx + 1}</span>
      </div>
    `;
    card.addEventListener('click', () => pickUpgrade(idx));
    grid.appendChild(card);
  });

  const rerollBtn = $<HTMLButtonElement>('btn-reroll');
  rerollBtn.textContent =
    engine.rerollsLeft > 0 ? `🎲 刷新词条 (剩余 ${engine.rerollsLeft} 次)` : '🎲 本局刷新次数已用完';
  rerollBtn.disabled = engine.rerollsLeft <= 0;

  levelupModal.classList.remove('hidden');
}

function pickUpgrade(index: number): void {
  const u = currentUpgradeChoices[index];
  if (!u || engine.state !== 'levelup') return;
  levelupModal.classList.add('hidden');
  currentUpgradeChoices = [];
  engine.applyUpgrade(u.id);
}

function updateMenuStats(): void {
  $('menu-best-score').textContent = save.bestScore.toLocaleString();
  $('menu-best-wave').textContent = String(save.bestWave);
  $('menu-credits').textContent = save.credits.toLocaleString();

  const bgmBtn = $('toggle-bgm');
  bgmBtn.textContent = `🎵 BGM: ${save.settings.bgm ? '开' : '关'}`;
  bgmBtn.classList.toggle('active', save.settings.bgm);

  const sfxBtn = $('toggle-sfx');
  sfxBtn.textContent = `🔊 音效: ${save.settings.sfx ? '开' : '关'}`;
  sfxBtn.classList.toggle('active', save.settings.sfx);

  const autoAirBtn = $('toggle-autoair');
  const autoAirOn = !!save.settings.autoAirstrike;
  autoAirBtn.textContent = `✈️ 自动轰炸: ${autoAirOn ? '开' : '关'}`;
  autoAirBtn.classList.toggle('active', autoAirOn);

  const autoPickBtn = $('toggle-autopick');
  const autoPickOn = !!save.settings.autoPick;
  autoPickBtn.textContent = `🤖 自动选卡: ${autoPickOn ? '开' : '关'}`;
  autoPickBtn.classList.toggle('active', autoPickOn);

  // Sync in-run pause quick toggles
  const pAir = $('pause-toggle-autoair');
  pAir.textContent = `✈️ 自动轰炸: ${autoAirOn ? '开' : '关'}`;
  pAir.classList.toggle('active', autoAirOn);

  const pPick = $('pause-toggle-autopick');
  pPick.textContent = `🤖 自动选卡: ${autoPickOn ? '开' : '关'}`;
  pPick.classList.toggle('active', autoPickOn);

  const pSfx = $('pause-toggle-sfx');
  pSfx.textContent = `🔊 音效: ${save.settings.sfx ? '开' : '关'}`;
  pSfx.classList.toggle('active', save.settings.sfx);

  // Compute Commander Combat Power & Rank Title!
  const metaSum = Object.values(save.meta).reduce((a, b) => a + b, 0);
  const gemPower = save.equippedGemIds.reduce((sum, id) => {
    const g = save.gems.find((x) => x.uid === id);
    if (!g) return sum;
    const mult =
      g.rarity === 'mythic' ? 500 : g.rarity === 'legendary' ? 280 : g.rarity === 'epic' ? 150 : g.rarity === 'rare' ? 80 : 40;
    return sum + mult;
  }, 0);
  const power = 100 + metaSum * 65 + gemPower + save.bestWave * 25;
  const rankTitle =
    power >= 2500
      ? '防线元帅'
      : power >= 1500
        ? '五星上将'
        : power >= 900
          ? '钢铁上校'
          : power >= 450
            ? '先锋少尉'
            : '防线新兵';
  $('menu-rank-badge').textContent = `🎖️ ${rankTitle} · 战力 ${power.toLocaleString()}`;

  // Claimable bounties notification badge
  const claimable = BOUNTIES.filter((b) => {
    if (save.claimedBounties.includes(b.id)) return false;
    const p = b.check(save);
    return p.cur >= p.target;
  }).length;
  const dot = $('bounty-dot');
  dot.classList.toggle('hidden', claimable === 0);
  dot.textContent = String(claimable);

  // Daily free supply check
  const today = new Date().toISOString().slice(0, 10);
  const dailyBtn = $<HTMLButtonElement>('btn-daily');
  const claimedToday = save.lastDailyDate === today;
  dailyBtn.disabled = claimedToday;
  dailyBtn.textContent = claimedToday ? '✅ 今日补给已领' : '🎁 每日补给 +200💎';
  dailyBtn.style.opacity = claimedToday ? '0.55' : '1';

  renderHeroAndStageSelectors();
}

function renderBounties(): void {
  $('bounty-credits').textContent = save.credits.toLocaleString();
  const list = $('bounty-list');
  list.innerHTML = '';

  for (const b of BOUNTIES) {
    const claimed = save.claimedBounties.includes(b.id);
    const prog = b.check(save);
    const ready = !claimed && prog.cur >= prog.target;
    const pct = Math.min(100, (prog.cur / prog.target) * 100);

    const item = document.createElement('div');
    item.className = 'shop-item';
    item.innerHTML = `
      <div class="shop-item-head">
        <span>🏆 ${b.title}</span>
        <span class="gold">+💎 ${b.reward}</span>
      </div>
      <div class="shop-item-desc">${b.desc}（${Math.min(prog.cur, prog.target)} / ${prog.target}）</div>
      <div class="dps-track" style="margin:2px 0 4px;"><div class="dps-fill" style="width:${pct.toFixed(0)}%"></div></div>
      <button class="shop-buy-btn" ${ready ? '' : 'disabled'}>
        ${claimed ? '✅ 已领取' : ready ? `🎁 领取 💎 ${b.reward}` : '进行中...'}
      </button>
    `;
    item.querySelector('button')!.addEventListener('click', () => {
      if (!ready) return;
      save.credits += b.reward;
      save.claimedBounties.push(b.id);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderBounties();
      updateMenuStats();
    });
    list.appendChild(item);
  }
}

function isStageUnlocked(stageIndex: number): boolean {
  if (stageIndex <= 1) return true;
  const prev = STAGES.find((s) => s.index === stageIndex - 1);
  return prev ? (save.clearedStages[prev.id] || 0) > 0 : false;
}

function isEndlessUnlocked(): boolean {
  return (save.clearedStages.highway || 0) > 0 || save.bestWave >= 10;
}

function renderHeroAndStageSelectors(): void {
  // Mode tabs
  const endlessOpen = isEndlessUnlocked();
  if (!endlessOpen && save.selectedMode === 'endless') save.selectedMode = 'campaign';
  $('mode-campaign').classList.toggle('active', save.selectedMode === 'campaign');
  $('mode-endless').classList.toggle('active', save.selectedMode === 'endless');
  $('mode-daily').classList.toggle('active', save.selectedMode === 'daily');
  $('mode-endless').textContent = endlessOpen ? '♾️ 无尽' : '🔒 无尽';

  const dailyBanner = $('daily-mod-banner');
  if (save.selectedMode === 'daily') {
    const dm = getTodayDailyModifier();
    dailyBanner.textContent = `🔥 今日词缀【${dm.name}】：${dm.desc}`;
    dailyBanner.classList.remove('hidden');
  } else {
    dailyBanner.classList.add('hidden');
  }

  const heroBox = $('hero-selector');
  heroBox.innerHTML = '';
  const activeHero = HEROES.find((h) => h.id === save.selectedHero) || HEROES[0];
  $('hero-passive-hint').textContent = `${activeHero.icon} ${activeHero.passiveDesc}`;

  for (const h of HEROES) {
    const unlocked = save.unlockedHeroes.includes(h.id);
    const btn = document.createElement('button');
    btn.className = `sel-card ${h.id === save.selectedHero ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
    btn.innerHTML = `<span class="sel-icon">${unlocked ? h.icon : '🔒'}</span><span class="sel-name">${h.name}</span><span class="sel-sub">${unlocked ? h.title : `💎${h.unlockCost}解锁`}</span>`;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        if (save.credits >= h.unlockCost) {
          save.credits -= h.unlockCost;
          save.unlockedHeroes.push(h.id);
          save.selectedHero = h.id;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playOverdrive();
          updateMenuStats();
        } else {
          alert(`需要通关第 ${h.unlockStageIndex} 关或消耗 💎 ${h.unlockCost} 解锁【${h.name}】！`);
        }
        return;
      }
      save.selectedHero = h.id;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playPickup(1.1);
      renderHeroAndStageSelectors();
    });
    heroBox.appendChild(btn);
  }

  const stageBox = $('stage-selector');
  stageBox.innerHTML = '';
  const clearedCount = Object.keys(save.clearedStages).length;
  const totalStars = Object.values(save.clearedStages).reduce((a, b) => a + b, 0);
  $('stage-unlock-hint').textContent = `(通关 ${clearedCount}/${STAGES.length} · ★${totalStars}/${STAGES.length * 3})`;

  for (const s of STAGES) {
    const unlocked = isStageUnlocked(s.index);
    const stars = save.clearedStages[s.id] || 0;
    const starStr = stars > 0 ? '★'.repeat(stars) : unlocked ? s.subtitle : `需通第${s.index - 1}关`;
    const btn = document.createElement('button');
    btn.className = `sel-card ${s.id === save.selectedStage ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
    btn.innerHTML = `<span class="sel-icon">${unlocked ? s.icon : '🔒'}</span><span class="sel-name">${s.name}</span><span class="sel-sub" style="color:${stars > 0 ? '#ffd43b' : '#cbd5e1'}">${starStr}</span>`;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        alert(`请先在【闯关模式】中通关上一关解锁【${s.name}】！`);
        return;
      }
      save.selectedStage = s.id;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playPickup(1.0);
      renderHeroAndStageSelectors();
    });
    stageBox.appendChild(btn);
  }
}

function renderShop(): void {
  $('shop-credits').textContent = save.credits.toLocaleString();
  const grid = $('shop-grid');
  grid.innerHTML = '';

  for (const def of META_UPGRADES) {
    const lv = save.meta[def.id] || 0;
    const maxed = lv >= def.maxLevel;
    const cost = getMetaUpgradeCost(def, lv);

    const item = document.createElement('div');
    item.className = 'shop-item';
    item.innerHTML = `
      <div class="shop-item-head">
        <span>${def.icon} ${def.name}</span>
        <span class="gold">Lv.${lv}/${def.maxLevel}</span>
      </div>
      <div class="shop-item-desc">${def.desc}</div>
      <button class="shop-buy-btn" ${maxed || save.credits < cost ? 'disabled' : ''}>
        ${maxed ? '已满级 MAX' : `升级 · 💎 ${cost}`}
      </button>
    `;
    item.querySelector('button')!.addEventListener('click', () => {
      if (maxed || save.credits < cost) return;
      save.credits -= cost;
      save.meta[def.id] = lv + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderShop();
      updateMenuStats();
    });
    grid.appendChild(item);
  }
}

function renderGems(): void {
  $('shop-credits').textContent = save.credits.toLocaleString();
  $<HTMLButtonElement>('btn-draw-gem').disabled = save.credits < GEM_DRAW_COST;
  $<HTMLButtonElement>('btn-draw10-gem').disabled = save.credits < GEM_DRAW10_COST;

  const rarityOrder: Record<UpgradeRarity, number> = {
    mythic: 5,
    legendary: 4,
    epic: 3,
    rare: 2,
    common: 1
  };
  save.gems.sort((a, b) => {
    const eqDiff =
      (save.equippedGemIds.includes(b.uid) ? 1 : 0) -
      (save.equippedGemIds.includes(a.uid) ? 1 : 0);
    if (eqDiff !== 0) return eqDiff;
    return rarityOrder[b.rarity] - rarityOrder[a.rarity];
  });

  const grid = $('gems-grid');
  grid.innerHTML = '';
  for (const g of save.gems) {
    const equipped = save.equippedGemIds.includes(g.uid);
    const card = document.createElement('div');
    card.className = `gem-card rarity-${g.rarity} ${equipped ? 'equipped' : ''}`;
    card.innerHTML = `
      <div class="shop-item-head">
        <span>💎 ${g.name}</span>
        <span class="gold">${equipped ? '已镶嵌' : ''}</span>
      </div>
      <div class="shop-item-desc">${g.desc}</div>
      <button class="shop-buy-btn">${equipped ? '卸下宝石' : '镶嵌核心'}</button>
    `;
    card.querySelector('button')!.addEventListener('click', () => {
      if (equipped) {
        save.equippedGemIds = save.equippedGemIds.filter((id) => id !== g.uid);
      } else {
        if (save.equippedGemIds.length >= 3) save.equippedGemIds.shift();
        save.equippedGemIds.push(g.uid);
      }
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playPickup(1.25);
      renderGems();
    });
    grid.appendChild(card);
  }
}

function renderRank(): void {
  const list = $('rank-list');
  if (save.leaderboard.length === 0) {
    list.innerHTML = `<div style="text-align:center;color:#b8c9eb;padding:24px 0;">暂无守卫记录，快去开启第一局吧！</div>`;
    return;
  }
  const head = `<div class="rank-row head"><span>#</span><span>得分</span><span>波次</span><span>击杀</span><span>日期</span></div>`;
  const rows = save.leaderboard
    .map(
      (e, i) => `
      <div class="rank-row">
        <strong class="${i === 0 ? 'gold' : ''}">#${i + 1}</strong>
        <strong>${e.score.toLocaleString()}</strong>
        <span>第${e.wave}波</span>
        <span>${e.kills}</span>
        <span style="color:#b8c9eb">${e.date}</span>
      </div>`
    )
    .join('');
  list.innerHTML = head + rows;
}

$('mode-campaign').addEventListener('click', () => {
  save.selectedMode = 'campaign';
  persistSave(save);
  engine.updateSaveRef(save);
  renderHeroAndStageSelectors();
});

$('mode-endless').addEventListener('click', () => {
  if (!isEndlessUnlocked()) {
    alert('请先在【闯关模式】通关第 1 关（废弃公路）解锁无尽模式！');
    return;
  }
  save.selectedMode = 'endless';
  persistSave(save);
  engine.updateSaveRef(save);
  renderHeroAndStageSelectors();
});

$('mode-daily').addEventListener('click', () => {
  save.selectedMode = 'daily';
  persistSave(save);
  engine.updateSaveRef(save);
  renderHeroAndStageSelectors();
});

$('btn-shield').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.tryEmpShield();
});

$('btn-play').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.startNewRun();
});
$('btn-shop').addEventListener('click', () => {
  renderShop();
  renderGems();
  shopModal.classList.remove('hidden');
});
$('tab-upgrades').addEventListener('click', () => {
  $('tab-upgrades').classList.add('active');
  $('tab-gems').classList.remove('active');
  $('shop-upgrade-wrap').classList.remove('hidden');
  $('gems-panel').classList.add('hidden');
  renderShop();
});
$('tab-gems').addEventListener('click', () => {
  $('tab-gems').classList.add('active');
  $('tab-upgrades').classList.remove('active');
  $('gems-panel').classList.remove('hidden');
  $('shop-upgrade-wrap').classList.add('hidden');
  renderGems();
});

$('btn-buy-all-meta').addEventListener('click', () => {
  let bought = 0;
  for (let guard = 0; guard < 100; guard++) {
    let bestDef = null;
    let bestCost = Infinity;
    for (const def of META_UPGRADES) {
      const lv = save.meta[def.id] || 0;
      if (lv >= def.maxLevel) continue;
      const cost = getMetaUpgradeCost(def, lv);
      if (cost <= save.credits && cost < bestCost) {
        bestCost = cost;
        bestDef = def;
      }
    }
    if (!bestDef) break;
    save.credits -= bestCost;
    save.meta[bestDef.id] = (save.meta[bestDef.id] || 0) + 1;
    bought++;
  }
  if (bought > 0) {
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderShop();
    updateMenuStats();
  }
});

function renderGuide(): void {
  const synergies = [
    { icon: '🔥', name: '火焰子弹', req: '温压燃烧弹 + 枪械齐射', fx: '主枪子弹升级为烈焰弹，命中附带持续灼烧' },
    { icon: '⚡❄️', name: '超导冰雷', req: '干冰急冻弹 + 电磁雷击', fx: '雷击命中冰冻僵尸触发 +85% 范围冰爆' },
    { icon: '🚛', name: '双重装甲车', req: '装甲车碾压 Lv.3+', fx: '每次召唤双车齐发，Lv.5 觉醒三车钢铁洪流' },
    { icon: '🛰️⚡', name: '天基雷暴', req: '卫星离子炮 + 电磁雷击', fx: '离子光柱轰击时向周围 4 名僵尸扩散紫雷' },
    { icon: '💣🔥', name: '烈焰雷区', req: '集束地雷阵 + 温压燃烧弹', fx: '地雷引爆后原地留下 3 秒灼烧火海' }
  ];
  const zombies = [
    { img: './assets/zombie_walker.png', name: '普通行尸 / 疾跑尸', tip: '成群冲锋，适合用分裂弹、旋风加农和装甲车清场' },
    { img: './assets/zombie_bucket.png', name: '铁桶防爆盾尸', tip: '高血量重甲前排，建议用穿甲弹、高能射线与卫星离子炮击破' },
    { img: './assets/zombie_boomer.png', name: '自爆毒液胖尸', tip: '贴近防线会引爆造成高额伤害，建议干冰冰冻或按住屏幕优先集火' },
    { img: './assets/zombie_spitter.png', name: '紫衣酸液喷射尸', tip: '在中距离停下远程喷酸，优先点杀或用电磁雷击麻痹' },
    { img: './assets/zombie_boss.png', name: '暴君尸王 / 狂暴屠夫', tip: '每 3 波降临，会召唤疾跑尸并蓄力红圈砸墙；镶嵌弑君紫宝石效果极佳' }
  ];

  const unlockedRelicsCount = RELICS.filter((r) => r.isUnlocked(save)).length;
  $('guide-content').innerHTML =
    `<div class="modal-tag" style="margin-top:2px;">🏺 末日神秘遗物 (${unlockedRelicsCount}/${RELICS.length} · 解锁即永久生效)</div>` +
    RELICS.map((r) => {
      const ok = r.isUnlocked(save);
      return `
      <div class="shop-item" style="${ok ? 'border-color:#ffd43b;' : 'opacity:0.65;'}">
        <div class="shop-item-head">
          <span>${ok ? r.icon : '❓'} ${ok ? r.name : '神秘遗物'}</span>
          <span class="gold" style="font-size:11px;">${ok ? '✅ 已激活' : '🔒 未发现'}</span>
        </div>
        <div class="shop-item-desc">${ok ? r.effectDesc : `探索线索：${r.clue}`}</div>
      </div>`;
    }).join('') +
    `<div class="modal-tag" style="margin-top:8px;">⚡ 5 大核心羁绊配方</div>` +
    synergies
      .map(
        (s) => `
      <div class="shop-item">
        <div class="shop-item-head"><span>${s.icon} ${s.name}</span><span class="gold" style="font-size:11px;">${s.req}</span></div>
        <div class="shop-item-desc">${s.fx}</div>
      </div>`
      )
      .join('') +
    `<div class="modal-tag" style="margin-top:8px;">🧟 僵尸军团图鉴</div>` +
    zombies
      .map(
        (z) => `
      <div class="shop-item" style="flex-direction:row;align-items:center;gap:10px;">
        <img src="${z.img}" style="width:46px;height:46px;object-fit:contain;flex-shrink:0;" />
        <div>
          <div style="font-weight:900;font-size:13px;">${z.name}</div>
          <div class="shop-item-desc">${z.tip}</div>
        </div>
      </div>`
      )
      .join('');
}

$('btn-guide').addEventListener('click', () => {
  renderGuide();
  guideModal.classList.remove('hidden');
});
$('btn-guide-close').addEventListener('click', () => guideModal.classList.add('hidden'));
$('btn-draw-gem').addEventListener('click', () => {
  if (save.credits < GEM_DRAW_COST) return;
  save.credits -= GEM_DRAW_COST;
  const gem = rollRandomGem();
  save.gems.unshift(gem);
  if (save.equippedGemIds.length < 3) save.equippedGemIds.push(gem.uid);
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playLevelUp();
  renderGems();
  updateMenuStats();
});

$('btn-draw10-gem').addEventListener('click', () => {
  if (save.credits < GEM_DRAW10_COST) return;
  save.credits -= GEM_DRAW10_COST;
  for (let i = 0; i < 10; i++) {
    const gem = rollRandomGem();
    save.gems.unshift(gem);
    if (save.equippedGemIds.length < 3) save.equippedGemIds.push(gem.uid);
  }
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  renderGems();
  updateMenuStats();
});

$('btn-merge-gems').addEventListener('click', () => {
  const nextRarity: Partial<Record<UpgradeRarity, UpgradeRarity>> = {
    common: 'rare',
    rare: 'epic',
    epic: 'legendary',
    legendary: 'mythic'
  };
  let mergedCount = 0;
  for (const r of ['common', 'rare', 'epic', 'legendary'] as UpgradeRarity[]) {
    const unequipped = save.gems.filter(
      (g) => g.rarity === r && !save.equippedGemIds.includes(g.uid)
    );
    const sets = Math.floor(unequipped.length / 3);
    if (sets > 0 && nextRarity[r]) {
      const removeIds = new Set(unequipped.slice(0, sets * 3).map((g) => g.uid));
      save.gems = save.gems.filter((g) => !removeIds.has(g.uid));
      for (let i = 0; i < sets; i++) {
        save.gems.unshift(createGemByRarity(nextRarity[r]!));
        mergedCount++;
      }
    }
  }
  if (mergedCount > 0) {
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderGems();
  }
});

$('btn-salvage-gems').addEventListener('click', () => {
  let refund = 0;
  save.gems = save.gems.filter((g) => {
    if (save.equippedGemIds.includes(g.uid)) return true;
    if (g.rarity === 'common') {
      refund += 15;
      return false;
    }
    if (g.rarity === 'rare') {
      refund += 30;
      return false;
    }
    return true;
  });
  if (refund > 0) {
    save.credits += refund;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playPickup(1.4);
    renderGems();
    updateMenuStats();
  }
});

$('toggle-autoair').addEventListener('click', () => {
  save.settings.autoAirstrike = !save.settings.autoAirstrike;
  persistSave(save);
  engine.updateSaveRef(save);
  updateMenuStats();
});

$('toggle-autopick').addEventListener('click', () => {
  save.settings.autoPick = !save.settings.autoPick;
  persistSave(save);
  engine.updateSaveRef(save);
  updateMenuStats();
});

$('pause-toggle-autoair').addEventListener('click', () => {
  save.settings.autoAirstrike = !save.settings.autoAirstrike;
  persistSave(save);
  engine.updateSaveRef(save);
  updateMenuStats();
});

$('pause-toggle-autopick').addEventListener('click', () => {
  save.settings.autoPick = !save.settings.autoPick;
  persistSave(save);
  engine.updateSaveRef(save);
  updateMenuStats();
});

$('pause-toggle-sfx').addEventListener('click', () => {
  save.settings.sfx = !save.settings.sfx;
  sound.setSfxEnabled(save.settings.sfx);
  persistSave(save);
  updateMenuStats();
});

$('btn-bounty').addEventListener('click', () => {
  renderBounties();
  bountyModal.classList.remove('hidden');
});
$('btn-bounty-close').addEventListener('click', () => bountyModal.classList.add('hidden'));

$('btn-daily').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (save.lastDailyDate === today) return;
  save.lastDailyDate = today;
  save.credits += 200;
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  updateMenuStats();
});

$('btn-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    void document.documentElement.requestFullscreen?.();
  } else {
    void document.exitFullscreen?.();
  }
});

$('btn-export-save').addEventListener('click', () => {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
  void navigator.clipboard?.writeText(encoded);
  window.prompt('存档码已复制（也可手动全选复制备份）：', encoded);
});

$('btn-import-save').addEventListener('click', () => {
  const raw = window.prompt('请粘贴之前导出的存档码：');
  if (!raw) return;
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(raw.trim()))));
    if (typeof parsed.credits === 'number' && parsed.meta) {
      Object.assign(save, parsed);
      persistSave(save);
      engine.updateSaveRef(save);
      updateMenuStats();
      renderShop();
      renderGems();
      alert('存档导入成功！');
    } else {
      alert('存档格式无效');
    }
  } catch {
    alert('存档码解析失败，请确认粘贴完整');
  }
});
$('btn-shop-close').addEventListener('click', () => shopModal.classList.add('hidden'));
$('btn-rank').addEventListener('click', () => {
  renderRank();
  rankModal.classList.remove('hidden');
});
$('btn-rank-close').addEventListener('click', () => rankModal.classList.add('hidden'));

$('toggle-bgm').addEventListener('click', () => {
  save.settings.bgm = !save.settings.bgm;
  sound.setBgmEnabled(save.settings.bgm);
  persistSave(save);
  updateMenuStats();
});
$('toggle-sfx').addEventListener('click', () => {
  save.settings.sfx = !save.settings.sfx;
  sound.setSfxEnabled(save.settings.sfx);
  persistSave(save);
  updateMenuStats();
});

$('btn-pause').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.togglePause();
});
$('btn-speed').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.toggleSpeed();
});
$('btn-airstrike').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.tryAirstrike();
});
$('btn-reroll').addEventListener('click', () => {
  engine.rerollLevelUp();
});

$('btn-resume').addEventListener('click', () => engine.togglePause());
$('btn-restart').addEventListener('click', () => {
  pauseModal.classList.add('hidden');
  engine.startNewRun();
});
$('btn-quit').addEventListener('click', () => {
  pauseModal.classList.add('hidden');
  engine.returnToMenu();
  updateMenuStats();
});
$('btn-retry').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.startNewRun();
});
$('btn-go-shop').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.returnToMenu();
  renderShop();
  shopModal.classList.remove('hidden');
});
$('btn-go-menu').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.returnToMenu();
  updateMenuStats();
});

window.addEventListener('keydown', (e) => {
  if (engine.state === 'levelup') {
    if (e.key === '1') pickUpgrade(0);
    else if (e.key === '2') pickUpgrade(1);
    else if (e.key === '3') pickUpgrade(2);
    else if (e.key === 'r' || e.key === 'R') engine.rerollLevelUp();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.state === 'playing') engine.togglePause();
});

updateMenuStats();
