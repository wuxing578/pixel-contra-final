import {
  BATTLE_PASS_TIERS,
  BOSS_ROSTER_16,
  BOUNTIES,
  CHAPTERS,
  clampGemValue,
  createGemByRarity,
  createGemByStatAndRarity,
  DAILY_QUEST_DEFS,
  DIFFICULTIES,
  DRONE_MAX_LEVEL,
  DRONES,
  formatGemDesc,
  GACHA_PITY_MAX,
  GEAR_ENCHANT_COST,
  GEAR_MAX_LEVEL,
  GEAR_SLOTS,
  GEM_DRAW10_COST,
  GEM_DRAW_COST,
  getDroneUpgradeCost,
  getEquippedPetSkin,
  getEquippedSkinForHero,
  getFiveTierMeta,
  getGearRarity,
  getGearSetTier,
  getGearUpgradeCost,
  getMetaUpgradeCost,
  getPetGearUpgradeCost,
  getPetUpgradeCost,
  getSkillMasteryCost,
  getStageClearKey,
  getStageEnemyIntel,
  getTodayDailyModifier,
  HEROES,
  HERO_POSTERS,
  HERO_SKINS,
  LOGIN_REWARDS_28D,
  LOGIN_REWARDS_7D,
  META_UPGRADES,
  PET_ENCHANT_COST,
  PET_GEAR_MAX_LEVEL,
  PET_GEAR_SLOTS,
  PET_MAX_LEVEL,
  PET_SKINS,
  PET_TALENTS,
  PETS,
  RELICS,
  rollGearEnchant,
  rollRandomGem,
  SKILL_MASTERY_LIST,
  SKILL_MASTERY_MAX,
  STAGES,
  TALENTS,
  WEAPONS
} from './constants';
import { SoundEngine } from './audio/SoundEngine';
import { CanvasEngine } from './game/CanvasEngine';
import {
  onPlatformLifecycle,
  showRewardedVideoAd,
  stopDouyinBattleRecord
} from './platform';
import {
  addCommanderXp,
  COMMANDER_MAX_LEVEL,
  getActiveAccount,
  getCommanderXpNeeded,
  listAccounts,
  loadSave,
  loginLocalAccount,
  persistSave,
  recordRunResult,
  registerLocalAccount,
  sanitizeSave,
  setActiveAccount,
  updateAccountNickname
} from './storage';
import type { DifficultyId, GemItem, GemStatType, HudSnapshot, UpgradeDef, UpgradeRarity } from './types';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const save = loadSave();
const sound = new SoundEngine();
sound.setBgmEnabled(save.settings.bgm);
sound.setSfxEnabled(save.settings.sfx);

const canvas = $<HTMLCanvasElement>('game-canvas');
const hudEl = $<HTMLDivElement>('hud');
const menuScreen = $<HTMLDivElement>('menu-screen');
const levelupModal = $<HTMLDivElement>('levelup-modal');
const smeltModal = $<HTMLDivElement>('smelt-modal');
const gachaModal = $<HTMLDivElement>('gacha-modal');
const settingsModal = $<HTMLDivElement>('settings-modal');
const accountModal = $<HTMLDivElement>('account-modal');
const rankModal = $<HTMLDivElement>('rank-modal');
const pauseModal = $<HTMLDivElement>('pause-modal');
const reviveModal = $<HTMLDivElement>('revive-modal');
const gameoverModal = $<HTMLDivElement>('gameover-modal');

let currentUpgradeChoices: UpgradeDef[] = [];
let activeTab: 'hero' | 'battle' | 'gems' | 'base' | 'rewards' = 'battle';
let activeChapter = 1;
let activeBaseSubtab: 'gear' | 'mastery' | 'talents' | 'tech' = 'gear';
let activeGemSubtab: 'bag' | 'market' | 'packs' = 'bag';
let activeRewardSubtab: 'dailyq' | 'pass' | 'bounty' | 'guide' = 'dailyq';
let gemFilter: 'all' | 'mythic' | 'legendary' | 'epic' | 'rare' | 'common' = 'all';
let selectedGemUid: string | null = null;
let activeWardrobeTab: 'heroes' | 'pets' | 'drones' = 'heroes';
let activePetSubPanel: 'codex' | 'gear' | 'talents' = 'codex';
let heroCodexPage = 0;
let petCodexPage = 0;
let droneCodexPage = 0;
let previewHeroId: string | null = null;
let previewSkinId: string | null = null;
let previewBackView = false;
let previewPetId: string | null = null;
let previewPetSkinId: string | null = null;
let previewDroneId: string | null = null;
let previewWeaponId: string | null = null;

function createCoverflowCarousel<T>(opts: {
  items: T[];
  activeIndex: number;
  onSelect: (index: number) => void;
  renderSlot: (item: T, isCenter: boolean) => string;
}): HTMLElement {
  const { items, activeIndex, onSelect, renderSlot } = opts;
  const len = items.length;
  const prevIdx = (activeIndex - 1 + len) % len;
  const nextIdx = (activeIndex + 1) % len;
  const wrap = document.createElement('div');
  wrap.className = 'carousel-wrap';

  const leftArr = document.createElement('button');
  leftArr.className = 'carousel-arrow';
  leftArr.textContent = '◀';
  leftArr.addEventListener('click', () => {
    sound.unlock();
    sound.playPickup(1.05);
    onSelect(prevIdx);
  });

  const rightArr = document.createElement('button');
  rightArr.className = 'carousel-arrow';
  rightArr.textContent = '▶';
  rightArr.addEventListener('click', () => {
    sound.unlock();
    sound.playPickup(1.15);
    onSelect(nextIdx);
  });

  const track = document.createElement('div');
  track.className = 'carousel-track';
  const indices = [prevIdx, activeIndex, nextIdx];
  indices.forEach((idx, pos) => {
    const isCenter = pos === 1;
    const btn = document.createElement('button');
    btn.className = `carousel-slot ${isCenter ? 'center' : ''}`;
    btn.innerHTML = renderSlot(items[idx], isCenter);
    btn.addEventListener('click', () => {
      if (isCenter) return;
      sound.unlock();
      sound.playPickup(1.1);
      onSelect(idx);
    });
    track.appendChild(btn);
  });

  wrap.appendChild(leftArr);
  wrap.appendChild(track);
  wrap.appendChild(rightArr);

  // Horizontal touch swipe support for mobile!
  let touchStartX = 0;
  wrap.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0]?.clientX || 0;
  }, { passive: true });
  wrap.addEventListener('touchend', (e) => {
    const endX = e.changedTouches[0]?.clientX || 0;
    const dx = endX - touchStartX;
    if (Math.abs(dx) > 36) {
      sound.unlock();
      sound.playPickup(dx > 0 ? 1.05 : 1.15);
      onSelect(dx > 0 ? prevIdx : nextIdx);
    }
  }, { passive: true });
  return wrap;
}

function attachStageSwipe(el: HTMLElement, onPrev: () => void, onNext: () => void): void {
  let sx = 0;
  el.addEventListener('touchstart', (e) => { sx = e.touches[0]?.clientX || 0; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.clientX || 0) - sx;
    if (Math.abs(dx) > 36) {
      sound.unlock();
      sound.playPickup(dx > 0 ? 1.05 : 1.15);
      if (dx > 0) onPrev();
      else onNext();
    }
  }, { passive: true });
}
const HERO_DEFAULT_FILTERS: Record<string, string> = {
  vanguard: 'none',
  pyro: 'hue-rotate(155deg) saturate(1.9) brightness(1.06)',
  frost: 'hue-rotate(190deg) saturate(1.5) brightness(1.14)',
  void: 'hue-rotate(255deg) saturate(2.0) brightness(1.08)'
};
const smeltSelection: Record<'common' | 'rare' | 'epic' | 'legendary' | 'mythic', boolean> = {
  common: true,
  rare: true,
  epic: false,
  legendary: false,
  mythic: false
};
let selectedSmeltStat: GemStatType = 'gunDmg';
let toastTimer: number | null = null;
const preBuffs = { fullAir: false, dmgBoost: false, wallBoost: false };
const PREBUFF_COST = 150;
let lastRunReward = { gold: 0, credits: 0, doubled: false };

function showToast(msg: string, warn = false): void {
  const el = $('app-toast');
  el.textContent = msg;
  el.classList.toggle('warn', warn);
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.add('hidden');
    toastTimer = null;
  }, 2200);
}

let inputModalCallback: ((val: string) => void) | null = null;
function openInputModal(opts: {
  tag?: string;
  title: string;
  desc?: string;
  placeholder?: string;
  initialValue?: string;
  confirmText?: string;
  readOnly?: boolean;
  onConfirm?: (val: string) => void;
}): void {
  const modal = $('input-modal');
  const field = $<HTMLInputElement>('input-modal-field');
  $('input-modal-tag').textContent = opts.tag || '指挥官终端';
  $('input-modal-title').textContent = opts.title;
  $('input-modal-desc').textContent = opts.desc || '';
  field.placeholder = opts.placeholder || '';
  field.value = opts.initialValue || '';
  field.readOnly = !!opts.readOnly;
  $('btn-input-confirm').textContent = opts.confirmText || '确认';
  inputModalCallback = opts.onConfirm || null;
  modal.classList.remove('hidden');
  window.setTimeout(() => {
    field.focus();
    if (opts.readOnly || opts.initialValue) field.select();
  }, 30);
}

function closeInputModal(): void {
  $('input-modal').classList.add('hidden');
  inputModalCallback = null;
}

let adActionBusy = false;
let runStarting = false;

let confirmModalCallback: (() => void) | null = null;
function openConfirmModal(opts: {
  tag?: string;
  title: string;
  desc: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
}): void {
  const modal = $('confirm-modal');
  const tagEl = $('confirm-modal-tag');
  tagEl.textContent = opts.tag || (opts.danger ? '高危操作确认' : '消费确认');
  tagEl.classList.toggle('danger', !!opts.danger);
  $('confirm-modal-title').textContent = opts.title;
  $('confirm-modal-desc').textContent = opts.desc;
  $('btn-confirm-cancel').textContent = opts.cancelText || '取消';
  const okBtn = $('btn-confirm-ok');
  okBtn.textContent = opts.confirmText || '确认';
  okBtn.className = opts.danger ? 'btn-primary crimson-btn' : 'btn-primary';
  confirmModalCallback = opts.onConfirm;
  modal.classList.remove('hidden');
}

function closeConfirmModal(): void {
  $('confirm-modal').classList.add('hidden');
  confirmModalCallback = null;
}

$('btn-confirm-cancel').addEventListener('click', () => closeConfirmModal());
$('btn-confirm-ok').addEventListener('click', () => {
  const cb = confirmModalCallback;
  closeConfirmModal();
  if (cb) cb();
});

const GEM_STAT_META: Record<GemStatType, { icon: string; short: string; fmt: (v: number) => string }> = {
  gunDmg: { icon: '🔥', short: '全伤', fmt: (v) => `+${v}%` },
  critRate: { icon: '🎯', short: '暴击', fmt: (v) => `+${v}%` },
  cooldown: { icon: '⏱️', short: '冷却', fmt: (v) => `-${v}%` },
  bossDmg: { icon: '👑', short: '首领', fmt: (v) => `+${v}%` },
  wallKillHeal: { icon: '💚', short: '生机', fmt: (v) => `+${v}` },
  wallArmor: { icon: '🛡️', short: '减伤', fmt: (v) => `+${v}%` },
  startPierce: { icon: '🔩', short: '穿透', fmt: (v) => `+${v}` },
  armorBreak: { icon: '💥', short: '破甲', fmt: (v) => `+${v}%` },
  trueSight: { icon: '👁️', short: '弱点', fmt: (v) => `+${v}%` }
};

// Crisp painted-sprite & bespoke sci-fi SVG skill icon renderer (replaces cartoon Android emojis!)
const UPGRADE_SPRITE_ICON: Record<string, string> = {
  skill_thermobaric: './assets/vfx_rocket_thermo.webp',
  skill_cryo: './assets/vfx_cryo_burst.webp',
  skill_lightning: './assets/vfx_lightning_ring.webp',
  skill_truck: './assets/truck.webp',
  skill_tornado: './assets/vfx_tornado.webp',
  skill_mines: './assets/mine.webp',
  skill_sawblade: './assets/sawblade.webp',
  skill_blackhole: './assets/vfx_blackhole.webp',
  skill_meteor: './assets/vfx_meteor.webp',
  skill_chainblade: './assets/vfx_blade_wave.webp'
};

const UPGRADE_SVG_ICON: Record<string, string> = {
  gun_volley: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M5 18l4-11 2 2-3 9H5zm6 0V5h2v13h-2zm6 0l-3-9 2-2 4 11h-3z" fill="#fbbf24" stroke="#78350f" stroke-width="0.8"/><circle cx="12" cy="4.5" r="2" fill="#fef08a"/></svg>`,
  gun_split: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M12 20v-7m0 0L6 6m6 7l6-7M12 13V4" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/><path d="M4.5 9L6 5.5 9.5 7M14.5 7L18 5.5 19.5 9M10 6l2-3 2 3" fill="none" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  gun_pierce: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M4 20L19 5m-6 0h6v6" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 11l4 4" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/><circle cx="11.5" cy="12.5" r="5" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 2"/></svg>`,
  gun_rapid: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M6 19l6-14h3l-3 7h5l-8 10 1.5-6H6z" fill="#facc15" stroke="#b45309" stroke-width="0.9"/><path d="M4 11h4M16 14h4" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  skill_beam: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><line x1="12" y1="2" x2="12" y2="22" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" opacity="0.55"/><line x1="12" y1="2" x2="12" y2="22" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="5" fill="none" stroke="#7dd3fc" stroke-width="1.6"/></svg>`,
  skill_orbital: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><circle cx="12" cy="12" r="8" fill="none" stroke="#38bdf8" stroke-width="1.8"/><circle cx="12" cy="12" r="3.5" fill="#fde047"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/></svg>`,
  wall_repair: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M12 3l7 3v5c0 4.8-3 8.5-7 10-4-1.5-7-5.2-7-10V6l7-3z" fill="#065f46" stroke="#34d399" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="#bbf7d0" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  wall_tesla: `<svg viewBox="0 0 24 24" class="skill-svg-icon"><path d="M12 3l7 3v5c0 4.8-3 8.5-7 10-4-1.5-7-5.2-7-10V6l7-3z" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.8"/><path d="M13 7l-3.5 5h3l-1.5 5 4.5-6h-3L13 7z" fill="#fde047"/></svg>`
};

function renderUpgradeIconHtml(id: string, fallbackIcon: string): string {
  const sp = UPGRADE_SPRITE_ICON[id];
  if (sp) return `<img src="${sp}" alt="" class="skill-sprite-icon" />`;
  const svg = UPGRADE_SVG_ICON[id];
  if (svg) return svg;
  return `<em>${fallbackIcon}</em>`;
}

const engine = new CanvasEngine(canvas, sound, save, {
  onHudUpdate: (hud) => renderHud(hud),
  onLevelUpChoices: (choices) => showLevelUpModal(choices),
  onReviveOffer: () => {
    pauseModal.classList.add('hidden');
    reviveModal.classList.remove('hidden');
  },
  onGameOver: (summary) => {
    stopDouyinBattleRecord();
    reviveModal.classList.add('hidden');
    save.onboardingDone = true;
    const stage = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
    if (summary.bossRushDamage !== undefined) {
      if (summary.bossRushDamage > (save.bestBossDamage || 0)) {
        save.bestBossDamage = summary.bossRushDamage;
      }
    } else if (summary.victory && save.selectedMode === 'campaign') {
      const clearKey = getStageClearKey(stage.id, save.selectedDifficulty);
      const prevStars = save.clearedStages[clearKey] || 0;
      if (summary.stars > prevStars) save.clearedStages[clearKey] = summary.stars;
    }

    const plunderMult = 1 + (save.talents?.t_plunder || 0) * 0.05;
    const goldEarned = Math.round(summary.goldEarned * plunderMult);
    const finalDiaEarned = Math.round(summary.creditsEarned);

    const curStageObj = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
    const passXpGained = Math.round(
      (summary.wave * 14 + Math.min(summary.kills, 1200) * 0.08) * (1 + Math.max(0, curStageObj.index - 1) * 0.04)
    );
    recordRunResult(
      save,
      summary.score,
      summary.wave,
      summary.kills,
      summary.level,
      finalDiaEarned,
      goldEarned,
      curStageObj.index,
      save.selectedMode === 'campaign' ? save.selectedDifficulty : 'normal'
    );
    engine.updateSaveRef(save);
    refreshAllLobbyViews();

    const tag = $('go-tag');
    const title = $('go-title');
    const starsEl = $('go-stars');
    const fcEl = $('go-firstclear');

    if (summary.bossRushDamage !== undefined) {
      const dmg = summary.bossRushDamage;
      const grade =
        dmg >= 500000 ? 'SSS' : dmg >= 250000 ? 'SS' : dmg >= 120000 ? 'S' : dmg >= 60000 ? 'A' : dmg >= 25000 ? 'B' : 'C';
      tag.textContent = `60秒尸王讨伐评级：${grade}`;
      tag.classList.remove('danger');
      title.textContent = `👹 总伤害 ${dmg.toLocaleString()} (${grade})`;
      starsEl.textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
      starsEl.style.color = '#ffd43b';
      starsEl.classList.remove('hidden');
      fcEl.classList.add('hidden');
    } else if (summary.victory) {
      tag.textContent = '防线守卫成功';
      tag.classList.remove('danger');
      title.textContent = '🏆 关卡胜利！';
      starsEl.textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
      starsEl.style.color = '#ffd43b';
      starsEl.classList.remove('hidden');
      if (summary.firstClearBonus > 0) {
        fcEl.textContent = `🎉 首通 +💎${summary.firstClearBonus}`;
        fcEl.classList.remove('hidden');
      } else {
        fcEl.classList.add('hidden');
      }
    } else {
      tag.textContent = '防线失守';
      tag.classList.add('danger');
      title.textContent = '战斗结算';
      starsEl.classList.add('hidden');
      fcEl.classList.add('hidden');
    }

    $('go-score').textContent = summary.score.toLocaleString();
    $('go-wave').textContent = String(summary.wave);
    $('go-gold').textContent = goldEarned.toLocaleString();
    $('go-credits').textContent = summary.creditsEarned.toLocaleString();
    const todayStr = new Date().toISOString().slice(0, 10);
    const dblCap = getDailyDoubleCap();
    if (save.doubleClaimDate !== todayStr) {
      save.doubleClaimDate = todayStr;
      save.doubleClaimLeft = dblCap;
      persistSave(save);
    }
    lastRunReward = { gold: goldEarned, credits: summary.creditsEarned, doubled: false };
    const dblBtn = $<HTMLButtonElement>('btn-double-loot');
    const canDouble = save.doubleClaimLeft > 0 && (goldEarned > 0 || summary.creditsEarned > 0);
    dblBtn.disabled = !canDouble;
    dblBtn.textContent =
      save.doubleClaimLeft > 0
        ? `⚡ 双倍战利品 (${save.doubleClaimLeft}/${dblCap})`
        : '✅ 今日双倍已用完';
    dblBtn.style.opacity = canDouble ? '1' : '0.5';
    const topSkill = engine.getDamageStats()[0];
    const runSyns = engine.getActiveSynergies();
    const synHtml =
      runSyns.length > 0
        ? `<div style="margin-top:6px;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;">${runSyns
            .map(
              (s) =>
                `<span style="padding:2px 8px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:10px;font-weight:900;">${s.icon} ${s.name}</span>`
            )
            .join('')}</div>`
        : '';
    $('go-passxp-bar').innerHTML = (topSkill
      ? `🏅 本局 MVP：<strong>${topSkill.label}</strong> · 🎖️ 战令 <strong>+${passXpGained} XP</strong>`
      : `🎖️ 本局战令经验 <strong>+${passXpGained} XP</strong>`) + synHtml;
    $('go-newbest').classList.toggle('hidden', !summary.isNewBest);
    renderDpsStats('go-dps');
    gameoverModal.classList.remove('hidden');
  }
});

function switchTab(tab: 'hero' | 'battle' | 'gems' | 'base' | 'rewards'): void {
  activeTab = tab;
  (['hero', 'battle', 'gems', 'base', 'rewards'] as const).forEach((t) => {
    $(`view-${t}`).classList.toggle('hidden', t !== tab);
    $(`nav-${t}`).classList.toggle('active', t === tab);
  });
  const scrollArea = document.querySelector('.app-content');
  if (scrollArea) scrollArea.scrollTop = 0;
  if (tab === 'hero') renderWardrobe();
  else if (tab === 'gems') renderGems();
  else if (tab === 'base') renderShop();
  else if (tab === 'rewards') renderRewards();
  else renderBattleView();
}

function getPatrolAccumulated(): { mins: number; gold: number; diamonds: number } {
  const mins = Math.min(24 * 60, Math.max(0, Math.floor((Date.now() - save.lastPatrolTime) / 60000)));
  const stageFactor = 1 + Object.keys(save.clearedStages).length * 0.25;
  return {
    mins,
    gold: Math.round(mins * 26 * stageFactor),
    diamonds: 0
  };
}

function renderDpsStats(containerId: string): void {
  const box = $(containerId);
  const stats = engine.getDamageStats();
  if (stats.length === 0) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const maxDmg = Math.max(1, stats[0].damage);
  const totalDmg = Math.max(1, stats.reduce((sum, s) => sum + s.damage, 0));
  const fmtDmg = (n: number) =>
    n >= 1e12
      ? `${(n / 1e12).toFixed(2)}T`
      : n >= 1e9
        ? `${(n / 1e9).toFixed(2)}B`
        : n >= 1e6
          ? `${(n / 1e6).toFixed(2)}M`
          : n >= 1e4
            ? `${(n / 1e3).toFixed(1)}k`
            : n.toLocaleString();
  box.innerHTML =
    `<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#b8c9eb;font-weight:900;margin-bottom:4px;"><span>📊 技能伤害统计 TOP</span><span class="gold">总伤 ${fmtDmg(totalDmg)}</span></div>` +
    stats
      .map((s) => {
        const pct = Math.max(1, Math.round((s.damage / totalDmg) * 100));
        return `
      <div class="dps-row">
        <div class="dps-head"><span>${s.label}</span><span class="gold">${fmtDmg(s.damage)} <small style="opacity:0.75;color:#cbd5e1;">(${pct}%)</small></span></div>
        <div class="dps-track"><div class="dps-fill" style="width:${Math.max(4, (s.damage / maxDmg) * 100).toFixed(0)}%"></div></div>
      </div>`;
      })
      .join('');
}

function renderHud(hud: HudSnapshot): void {
  const inRun = hud.state !== 'menu';
  hudEl.classList.toggle('hidden', !inRun);
  menuScreen.classList.toggle('hidden', inRun);
  const isPaused = hud.state === 'paused' && reviveModal.classList.contains('hidden');
  pauseModal.classList.toggle('hidden', !isPaused);
  if (isPaused) {
    renderDpsStats('pause-dps');
    renderPauseSynergyCodex();
  }

  if (!inRun) return;

  $('hud-level').textContent = String(hud.level);
  $('hud-xp-fill').style.width = `${Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100))}%`;
  $('hud-wave').textContent =
    save.selectedMode === 'campaign' ? `${hud.wave}/20` : String(hud.wave);
  $('hud-wave-time').textContent = String(hud.waveTimeLeft);

  const bossBar = $('boss-bar');
  if (hud.boss) {
    bossBar.classList.remove('hidden');
    $('boss-name').textContent = hud.boss.name;
    const traitStr = hud.boss.traits && hud.boss.traits.length > 0 ? ` · ${hud.boss.traits.slice(0, 2).join(' ')}` : '';
    $('boss-phase').textContent = `${hud.boss.phase === 2 ? '狂暴' : '尸王'}${traitStr}`;
    $('boss-hp-fill').style.width = `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%`;
  } else {
    bossBar.classList.add('hidden');
  }

  const fmtCompact = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(n));
  $('hud-score').textContent = hud.score.toLocaleString();
  $('hud-kills').textContent = fmtCompact(hud.kills);
  $('hud-credits').textContent = fmtCompact(hud.goldEarned);

  // Keep top-right clean (only 1x & Pause buttons); 100-combo FEVER still triggers in background!
  $('hud-combo').classList.add('hidden');

  $('btn-speed').textContent = `${hud.speedMultiplier}x`;
  $('btn-speed').classList.toggle('active-speed', hud.speedMultiplier > 1);

  const banner = $('banner-toast');
  if (hud.bannerText) {
    banner.textContent = hud.bannerText;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  const cmdLvHud = save.commanderLevel || 1;
  const airBtn = $('btn-airstrike');
  airBtn.classList.toggle('hidden', cmdLvHud < 5);
  $('hud-air-fill').style.width = `${hud.airstrikeCharge}%`;
  const airReadyNow = hud.airstrikeCharge >= 100 && hud.airstrikeCdLeft <= 0;
  $('hud-air-pct').textContent =
    hud.airstrikeCdLeft > 0
      ? `${hud.airstrikeCdLeft}s`
      : hud.airstrikeCharge >= 100
        ? hud.airstrikeFreeLeft > 0
          ? '免费'
          : `💰${hud.airstrikeCost}`
        : `${hud.airstrikeCharge}%`;
  airBtn.classList.toggle('ready', airReadyNow);

  const shieldBtn = $('btn-shield');
  shieldBtn.classList.toggle('hidden', cmdLvHud < 3);
  $('hud-shield-fill').style.width = `${Math.round(hud.empShieldRatio * 100)}%`;
  $('hud-shield-pct').textContent = hud.wallInvuln
    ? '生效!'
    : hud.empShieldRatio >= 1
      ? '就绪'
      : `${Math.round(hud.empShieldRatio * 100)}%`;
  shieldBtn.classList.toggle('ready', hud.empShieldRatio >= 1);

  $('synergy-strip').innerHTML = hud.activeSynergies
    .map((s) => `<div class="synergy-pill" title="已激活羁绊：${s.name}">${s.icon} ${s.name}</div>`)
    .join('');

  $('weapon-chips').innerHTML = hud.activeSkills
    .map((w) => {
      const cdBar =
        w.cooldownRatio !== undefined
          ? `<div class="chip-cd-track"><div class="chip-cd-fill" style="width:${(w.cooldownRatio * 100).toFixed(0)}%"></div></div>`
          : '';
      return `<div class="weapon-chip icon-chip" title="${w.name} Lv.${w.level}">${renderUpgradeIconHtml(w.id, w.icon)}<span>${w.level}</span>${cdBar}</div>`;
    })
    .join('');
}

const SYNERGY_RECIPES: [string, string, string, string][] = [
  ['skill_thermobaric', 'gun_volley', '🔥 火焰子弹', '温压弹 + 枪械齐射'],
  ['skill_cryo', 'skill_lightning', '⚡❄️ 超导冰雷', '干冰弹 + 电磁雷击'],
  ['skill_orbital', 'skill_lightning', '🛰️⚡ 天基雷暴', '卫星离子炮 + 电磁雷击'],
  ['skill_mines', 'skill_thermobaric', '💣🔥 烈焰雷区', '集束地雷 + 温压弹'],
  ['skill_tornado', 'skill_thermobaric', '🌪️🔥 烈焰风暴', '旋风加农 + 温压弹'],
  ['skill_beam', 'skill_cryo', '☄️❄️ 极寒射线', '高能射线 + 干冰弹'],
  ['skill_sawblade', 'skill_thermobaric', '🌀🔥 烈焰电锯', '回旋锯刃 + 温压弹'],
  ['skill_blackhole', 'skill_lightning', '🌌⚡ 虚空雷暴', '黑洞奇点 + 电磁雷击'],
  ['skill_meteor', 'skill_blackhole', '☄️🌌 灭世陨星', '天火陨石 + 黑洞奇点'],
  ['skill_chainblade', 'skill_cryo', '⚡❄️ 极光瞬刃', '链式光刃 + 干冰弹'],
  ['skill_beam', 'skill_orbital', '☄️🛰️ 歼星轨道炮', '高能射线 + 卫星离子炮'],
  ['skill_truck', 'skill_mines', '🚛💣 爆破战车', '装甲车 + 集束地雷']
];

function getSynergyHintForCard(upgradeId: string): string | null {
  for (const [a, b, label] of SYNERGY_RECIPES) {
    if (upgradeId === a && engine.getUpgradeLevel(b) > 0 && engine.getUpgradeLevel(a) === 0) return label;
    if (upgradeId === b && engine.getUpgradeLevel(a) > 0 && engine.getUpgradeLevel(b) === 0) return label;
  }
  return null;
}

function renderPauseSynergyCodex(): void {
  const box = document.getElementById('pause-synergies');
  if (!box) return;
  const items = SYNERGY_RECIPES.map(([a, b, label, formula]) => {
    const hasA = engine.getUpgradeLevel(a) > 0;
    const hasB = engine.getUpgradeLevel(b) > 0;
    const rank = hasA && hasB ? 2 : hasA || hasB ? 1 : 0;
    return { label, formula, rank };
  }).sort((x, y) => y.rank - x.rank);
  const activeCount = items.filter((i) => i.rank === 2).length;
  const shown = items.slice(0, 6);
  box.innerHTML = `
    <div style="font-size:10px;font-weight:900;color:#bae6fd;margin-bottom:5px;display:flex;justify-content:space-between;">
      <span>⚡ 元素融合速查（已激活 ${activeCount}/12）</span>
      <span style="opacity:0.7;">金=已激活 · 蓝=差1技</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
      ${shown
        .map((it) => {
          const st =
            it.rank === 2
              ? 'background:rgba(250,204,21,0.18);border-color:rgba(250,204,21,0.65);color:#fef08a;'
              : it.rank === 1
                ? 'background:rgba(56,189,248,0.14);border-color:rgba(56,189,248,0.5);color:#e0f2fe;'
                : 'background:rgba(15,23,42,0.55);border-color:rgba(148,163,184,0.2);color:#94a3b8;';
          return `<div style="padding:4px 6px;border-radius:7px;border:1px solid;font-size:10px;line-height:1.25;${st}"><div style="font-weight:900;">${it.label}</div><div style="font-size:9px;opacity:0.85;">${it.formula}</div></div>`;
        })
        .join('')}
    </div>
  `;
}

let levelUpOpenedAt = 0;
function showLevelUpModal(choices: UpgradeDef[]): void {
  levelUpOpenedAt = performance.now();
  currentUpgradeChoices = choices;
  const slotInfo = engine.getActiveSkillSlotInfo();
  $('levelup-slot-badge').textContent = `核心大招槽 ${slotInfo.cur}/${slotInfo.max}`;
  const grid = $('upgrade-cards');
  grid.innerHTML = '';

  choices.forEach((u, idx) => {
    const nextLv = engine.getUpgradeLevel(u.id) + 1;
    const isAwaken = u.category === 'skill' && nextLv >= u.maxLevel;
    const synHint = getSynergyHintForCard(u.id);
    const card = document.createElement('button');
    card.className = `upgrade-card rarity-${isAwaken ? 'mythic' : u.rarity}`;
    card.innerHTML = `
      <div class="up-top">
        <span class="up-icon">${renderUpgradeIconHtml(u.id, u.icon)}</span>
        <div style="flex:1">
          <div class="up-name">${u.name} <span class="up-lv">Lv.${nextLv}/${u.maxLevel}</span></div>
          <div class="up-desc">${u.desc(nextLv)}</div>
          ${isAwaken ? `<div class="synergy-card-badge">🌟 满级超武觉醒</div>` : ''}
          ${synHint ? `<div class="synergy-card-badge">⚡ 可激活羁绊【${synHint}】</div>` : ''}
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
  if (performance.now() - levelUpOpenedAt < 300) return;
  const u = currentUpgradeChoices[index];
  if (!u || engine.state !== 'levelup') return;
  levelupModal.classList.add('hidden');
  currentUpgradeChoices = [];
  engine.applyUpgrade(u.id);
}

function updateTopBarAndDots(): void {
  const fmtCompact = (n: number): string => {
    if (n >= 100000000) return `${(n / 100000000).toFixed(2).replace(/\.00$/, '')}亿`;
    if (n >= 100000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`;
    return n.toLocaleString();
  };
  $('top-gold').textContent = fmtCompact(save.gold);
  $('top-diamonds').textContent = fmtCompact(save.credits);
  $('menu-best-score').textContent = save.bestScore.toLocaleString();
  $('menu-best-wave').textContent = String(save.bestWave);

  const metaSum = Object.values(save.meta).reduce((a, b) => a + b, 0);
  const gearSum = Object.values(save.gear).reduce((a, b) => a + b, 0);
  const enchantPower =
    Object.values(save.gearEnchants || {}).reduce(
      (s, e) => s + (e ? (e.rarity === 'legendary' ? 220 : e.rarity === 'epic' ? 130 : 70) : 0),
      0
    ) +
    Object.values(save.petGearEnchants || {}).reduce(
      (s, e) => s + (e ? (e.rarity === 'legendary' ? 220 : e.rarity === 'epic' ? 130 : 70) : 0),
      0
    );
  const masterySum = Object.values(save.skillMastery || {}).reduce((a, b) => a + b, 0);
  const talentSum = Object.values(save.talents || {}).reduce((a, b) => a + b, 0);
  const petGearSum = Object.values(save.petGear || {}).reduce((a, b) => a + Math.max(0, b - 1), 0);
  const petTalentSum = Object.values(save.petTalents || {}).reduce((a, b) => a + b, 0);
  const paidSkinsCount = (save.unlockedSkins || []).filter((id) => id !== 'default' && !id.endsWith('_default')).length;
  const skinPower = paidSkinsCount * 320 + (save.unlockedPetSkins?.length || 0) * 240;
  const petPower =
    (save.equippedPet !== 'none' ? (save.petLevels?.[save.equippedPet] || 1) * 60 : 0) +
    Math.max(0, (save.unlockedPets?.length || 1) - 1) * 200 +
    petGearSum * 40 +
    petTalentSum * 75;
  const dronePower =
    (save.equippedDrone !== 'none' ? (save.droneLevels?.[save.equippedDrone] || 1) * 55 : 0) +
    Math.max(0, (save.unlockedDrones?.length || 1) - 1) * 220;
  const weaponCodexPower =
    Math.max(0, (save.unlockedWeapons?.length || 1) - 1) * 280 +
    (save.defeatedBosses?.length || 0) * 140 +
    ((save.commanderLevel || 1) - 1) * 85;
  const setBonusPower = getGearSetTier(save.gear) * 320;
  const gemPower = save.equippedGemIds.reduce((sum, id) => {
    const g = save.gems.find((x) => x.uid === id);
    if (!g) return sum;
    const mult =
      g.rarity === 'mythic' ? 500 : g.rarity === 'legendary' ? 280 : g.rarity === 'epic' ? 150 : g.rarity === 'rare' ? 80 : 40;
    return sum + mult + (g.stars || 0) * 180;
  }, 0);
  const power =
    100 +
    metaSum * 65 +
    gearSum * 35 +
    talentSum * 80 +
    enchantPower +
    masterySum * 45 +
    skinPower +
    petPower +
    dronePower +
    weaponCodexPower +
    setBonusPower +
    gemPower +
    save.bestWave * 25;
  const rankTitle =
    power >= 300000
      ? '创世至尊'
      : power >= 160000
        ? '永恒神王'
        : power >= 90000
          ? '虚空帝皇'
          : power >= 50000
            ? '星际督军'
            : power >= 28000
              ? '末日主宰'
              : power >= 15000
                ? '苍穹战神'
                : power >= 8000
                  ? '传奇统帅'
                  : power >= 4500
                    ? '防线元帅'
                    : power >= 2200
                      ? '五星上将'
                      : power >= 1000
                        ? '钢铁上校'
                        : power >= 450
                          ? '先锋少尉'
                          : '防线新兵';
  const cmdLv = save.commanderLevel || 1;
  const cmdNeed = getCommanderXpNeeded(cmdLv);
  const acc = getActiveAccount();
  const rankBadge = $('menu-rank-badge');
  rankBadge.textContent = `Lv.${cmdLv} ${acc.nickname} · ⚔️${fmtCompact(power)}`;
  rankBadge.title =
    cmdLv >= COMMANDER_MAX_LEVEL
      ? `UID:${acc.uid} · ${rankTitle} · 总战力 ${power.toLocaleString()} · 已满级 Lv.${COMMANDER_MAX_LEVEL}（点击管理账号）`
      : `UID:${acc.uid} · ${rankTitle} · 总战力 ${power.toLocaleString()} · 经验 ${save.commanderXp || 0}/${cmdNeed}（点击管理账号）`;

  // Toggles sync
  const autoAirOn = !!save.settings.autoAirstrike;
  const autoPickOn = !!save.settings.autoPick;
  $('toggle-bgm').textContent = `🎵音乐${save.settings.bgm ? '开' : '关'}`;
  $('toggle-bgm').classList.toggle('active', save.settings.bgm);
  $('toggle-sfx').textContent = `🔊音效${save.settings.sfx ? '开' : '关'}`;
  $('toggle-sfx').classList.toggle('active', save.settings.sfx);
  const buffAirEl = document.getElementById('buff-air');
  if (buffAirEl) buffAirEl.classList.toggle('hidden', (save.commanderLevel || 1) < 5);
  $('toggle-autoair').textContent = (save.commanderLevel || 1) < 5 ? '🔒轰炸5级' : `✈️轰炸${autoAirOn ? '开' : '关'}`;
  $('toggle-autoair').classList.toggle('active', autoAirOn);
  $('toggle-autopick').textContent = `🤖选卡${autoPickOn ? '开' : '关'}`;
  $('toggle-autopick').classList.toggle('active', autoPickOn);

  $('pause-toggle-autoair').textContent = (save.commanderLevel || 1) < 5 ? '🔒轰炸5级' : `✈️轰炸${autoAirOn ? '开' : '关'}`;
  $('pause-toggle-autoair').classList.toggle('active', autoAirOn);
  $('pause-toggle-autopick').textContent = `🤖选卡${autoPickOn ? '开' : '关'}`;
  $('pause-toggle-autopick').classList.toggle('active', autoPickOn);
  $('pause-toggle-sfx').textContent = `🔊音效${save.settings.sfx ? '开' : '关'}`;
  $('pause-toggle-sfx').classList.toggle('active', save.settings.sfx);
  $('pause-toggle-bgm').textContent = `🎵音乐${save.settings.bgm ? '开' : '关'}`;
  $('pause-toggle-bgm').classList.toggle('active', save.settings.bgm);

  // Red dots
  const patrol = getPatrolAccumulated();
  $('dot-battle').classList.toggle('hidden', patrol.mins < 5);

  const canMerge = (['common', 'rare', 'epic', 'legendary'] as UpgradeRarity[]).some(
    (r) =>
      save.gems.filter(
        (g) => g.rarity === r && !save.equippedGemIds.includes(g.uid) && !save.lockedGemIds.includes(g.uid)
      ).length >= 3
  );
  const smeltReady = (save.smeltCharge || 0) >= 100;
  const todayCheck = new Date().toISOString().slice(0, 10);
  const freeDrawReady = save.freeGemDrawDate !== todayCheck;
  const mcClaimReady = isMonthlyCardActive() && save.monthlyCardLastClaim !== todayCheck;
  $('dot-gems').classList.toggle(
    'hidden',
    save.credits < GEM_DRAW_COST && !canMerge && !smeltReady && !mcClaimReady && !freeDrawReady
  );

  const canAffordMeta = META_UPGRADES.some((def) => {
    const lv = save.meta[def.id] || 0;
    return lv < def.maxLevel && save.gold >= getMetaUpgradeCost(def, lv);
  });
  const canAffordGear = GEAR_SLOTS.some((g) => {
    const lv = save.gear[g.id] || 1;
    const cap = Math.min(GEAR_MAX_LEVEL, save.commanderLevel || 1);
    return lv < cap && save.gold >= getGearUpgradeCost(lv);
  });
  const canAffordMastery = SKILL_MASTERY_LIST.some((sk) => {
    const lv = save.skillMastery[sk.id] || 0;
    return lv < SKILL_MASTERY_MAX && save.gold >= getSkillMasteryCost(lv);
  });
  $('dot-base').classList.toggle('hidden', !canAffordMeta && !canAffordGear && !canAffordMastery);

  const today = new Date().toISOString().slice(0, 10);
  const dailyReady = save.lastDailyDate !== today;
  const dailyQReady = DAILY_QUEST_DEFS.some(
    (q) => !save.dailyQuests.claimed.includes(q.id) && (save.dailyQuests[q.field] || 0) >= q.target
  );
  const bountyReady = BOUNTIES.some((b) => !save.claimedBounties.includes(b.id) && b.check(save).cur >= b.check(save).target);
  const passReady = BATTLE_PASS_TIERS.some((t) => save.passXp >= t.xpRequired && !save.claimedPassTiers.includes(t.tier));
  $('dot-rewards').classList.toggle('hidden', !dailyReady && !dailyQReady && !bountyReady && !passReady);
}

function isStageUnlocked(stageIndex: number, diff: DifficultyId = save.selectedDifficulty): boolean {
  if (diff === 'hard' && !(save.clearedStages.highway > 0)) return false;
  if (diff === 'nightmare' && !(save.clearedStages.highway_hard > 0)) return false;
  if (stageIndex <= 1) return true;
  const cur = STAGES.find((s) => s.index === stageIndex);
  if (cur && (save.clearedStages[getStageClearKey(cur.id, diff)] || 0) > 0) return true;
  const prev = STAGES.find((s) => s.index === stageIndex - 1);
  return prev ? (save.clearedStages[getStageClearKey(prev.id, diff)] || 0) > 0 : false;
}

function ensureValidSelectedStage(diff: DifficultyId = save.selectedDifficulty, syncChapter = false): void {
  const cur = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
  if (isStageUnlocked(cur.index, diff)) return;
  let fallback = STAGES[0];
  for (const st of STAGES) {
    if (isStageUnlocked(st.index, diff)) fallback = st;
  }
  save.selectedStage = fallback.id;
  if (syncChapter) activeChapter = Math.ceil(fallback.index / 8);
  persistSave(save);
  engine.updateSaveRef(save);
}

function getTotalStars(): number {
  return Object.values(save.clearedStages).reduce((a, b) => a + b, 0);
}

function getSpentTalentPoints(): number {
  return Object.values(save.talents || {}).reduce((a, b) => a + b, 0);
}

function isEndlessUnlocked(): boolean {
  return (save.clearedStages.highway || 0) > 0 || save.bestWave >= 10;
}

interface MainQuestDef {
  id: string;
  step: number;
  title: string;
  desc: string;
  dia: number;
  gold: number;
  goTab?: 'base' | 'gems' | 'hero';
  check: () => { cur: number; target: number };
}

const MAIN_QUESTS: MainQuestDef[] = [
  { id: 'mq_01', step: 1, title: '首战守卫', desc: '通关第 1 关【废弃公路】', dia: 40, gold: 800, check: () => ({ cur: (save.clearedStages.highway || 0) > 0 ? 1 : 0, target: 1 }) },
  { id: 'mq_02', step: 2, title: '护盾觉醒', desc: '指挥官达到 Lv.3 解锁 EMP 护盾', dia: 50, gold: 1000, check: () => ({ cur: save.commanderLevel || 1, target: 3 }) },
  { id: 'mq_03', step: 3, title: '军备初锻', desc: '强化任意装备至 Lv.3', dia: 50, gold: 1200, goTab: 'base', check: () => ({ cur: Math.max(...Object.values(save.gear)), target: 3 }) },
  { id: 'mq_04', step: 4, title: '战宠出击', desc: '指挥官达到 Lv.5 解锁战宠与轰炸', dia: 60, gold: 1500, check: () => ({ cur: save.commanderLevel || 1, target: 5 }) },
  { id: 'mq_05', step: 5, title: '星核探索', desc: '拥有至少 3 颗核心宝石', dia: 80, gold: 2000, goTab: 'gems', check: () => ({ cur: save.gems.length, target: 3 }) },
  { id: 'mq_06', step: 6, title: '空中支援', desc: '指挥官达到 Lv.8 解锁战术无人机', dia: 80, gold: 2500, check: () => ({ cur: save.commanderLevel || 1, target: 8 }) },
  { id: 'mq_07', step: 7, title: '精工共鸣', desc: '全身 6 件装备均达到 Lv.10', dia: 120, gold: 3500, goTab: 'base', check: () => ({ cur: Math.min(...Object.values(save.gear)), target: 10 }) },
  { id: 'mq_08', step: 8, title: '收复废土', desc: '通关第 1 章全部 8 关', dia: 150, gold: 4500, check: () => ({ cur: STAGES.slice(0, 8).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_09', step: 9, title: '深入禁区', desc: '通关第 2 章全部 8 关', dia: 220, gold: 7000, check: () => ({ cur: STAGES.slice(8, 16).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_10', step: 10, title: '苍穹大师', desc: '全身 6 件装备均达到 Lv.30', dia: 280, gold: 12000, goTab: 'base', check: () => ({ cur: Math.min(...Object.values(save.gear)), target: 30 }) },
  { id: 'mq_11', step: 11, title: '星海远征', desc: '通关第 3 章全部 8 关', dia: 320, gold: 16000, check: () => ({ cur: STAGES.slice(16, 24).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_12', step: 12, title: '虚空破壁', desc: '通关第 4 章全部 8 关', dia: 380, gold: 22000, check: () => ({ cur: STAGES.slice(24, 32).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_13', step: 13, title: '天网终结', desc: '通关第 5 章全部 8 关', dia: 450, gold: 28000, check: () => ({ cur: STAGES.slice(32, 40).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_14', step: 14, title: '创世星穹', desc: '通关第 6 章全部 8 关', dia: 520, gold: 36000, check: () => ({ cur: STAGES.slice(40, 48).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) },
  { id: 'mq_15', step: 15, title: '银翼传说', desc: '指挥官达到满级 Lv.50', dia: 600, gold: 45000, check: () => ({ cur: save.commanderLevel || 1, target: 50 }) },
  { id: 'mq_16', step: 16, title: '多元统御', desc: '通关第 8 章终局全部 8 关', dia: 880, gold: 80000, check: () => ({ cur: STAGES.slice(56, 64).filter((s) => (save.clearedStages[s.id] || 0) > 0).length, target: 8 }) }
];

function renderMainQuestBar(): void {
  const btn = document.getElementById('btn-main-quest') as HTMLButtonElement | null;
  if (!btn) return;
  const active = MAIN_QUESTS.find((q) => !save.claimedBounties.includes(q.id));
  if (!active) {
    btn.classList.add('hidden');
    return;
  }
  btn.classList.remove('hidden');
  const prog = active.check();
  const ready = prog.cur >= prog.target;
  $('mq-title').textContent = `主线 ${active.step}/${MAIN_QUESTS.length} · ${active.title}`;
  $('mq-sub').textContent = `${active.desc}(${Math.min(prog.cur, prog.target)}/${prog.target}) · 💎${active.dia} 💰${active.gold}`;
  const cta = $('mq-cta');
  cta.textContent = ready ? '🎁 领取' : active.goTab ? '前往' : '去战斗';
  btn.style.borderColor = ready ? '#ffd43b' : 'rgba(56,189,248,0.5)';
  btn.style.boxShadow = ready ? '0 0 14px rgba(255,212,59,0.45)' : 'none';
  btn.onclick = () => {
    if (ready) {
      if (save.claimedBounties.includes(active.id)) return;
      save.claimedBounties.push(active.id);
      save.credits += active.dia;
      save.gold += active.gold;
      const cmdUp = addCommanderXp(save, 100);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      showToast(
        cmdUp.leveledUp > 0
          ? `📜 主线达成 + 指挥官升至 Lv.${save.commanderLevel}！💎+${active.dia + cmdUp.bonusDia} · 💰+${(active.gold + cmdUp.bonusGold).toLocaleString()}`
          : `📜 主线【${active.title}】达成！获得 💎${active.dia} · 💰${active.gold.toLocaleString()} · 经验+100`
      );
      renderMainQuestBar();
      updateTopBarAndDots();
    } else if (active.goTab) {
      switchTab(active.goTab);
    } else {
      showToast(`⚔️ 点击下方「开始守卫防线」完成主线：${active.desc}`);
    }
  };
}

function renderBattleView(): void {
  renderMainQuestBar();
  const endlessOpen = isEndlessUnlocked();
  const bossRushOpen = (save.commanderLevel || 1) >= 5;
  if (!endlessOpen && save.selectedMode === 'endless') save.selectedMode = 'campaign';
  if (!bossRushOpen && save.selectedMode === 'bossrush') save.selectedMode = 'campaign';
  $('mode-campaign').classList.toggle('active', save.selectedMode === 'campaign');
  $('mode-endless').classList.toggle('active', save.selectedMode === 'endless');
  $('mode-daily').classList.toggle('active', save.selectedMode === 'daily');
  $('mode-bossrush').classList.toggle('active', save.selectedMode === 'bossrush');
  $('mode-endless').textContent = endlessOpen ? '♾️ 无尽' : '🔒 无尽';
  $('mode-bossrush').textContent = bossRushOpen ? '👹 讨伐' : '🔒 Lv.5讨伐';

  const dailyBanner = $('daily-mod-banner');
  if (save.selectedMode === 'daily') {
    const dm = getTodayDailyModifier();
    dailyBanner.textContent = `🔥 今日词缀【${dm.name}】：${dm.desc}`;
    dailyBanner.classList.remove('hidden');
  } else if (save.selectedMode === 'bossrush') {
    dailyBanner.textContent = `👹 60秒世界巨兽冲伤 · 历史最高：${(save.bestBossDamage || 0).toLocaleString()} 伤害`;
    dailyBanner.classList.remove('hidden');
  } else {
    dailyBanner.classList.add('hidden');
  }

  // Difficulty pills
  const diffStrip = $('diff-strip');
  diffStrip.classList.toggle('hidden', save.selectedMode !== 'campaign');
  (['normal', 'hard', 'nightmare'] as DifficultyId[]).forEach((d) => {
    $(`diff-${d}`).classList.toggle('active', save.selectedDifficulty === d);
  });

  const activeHero = HEROES.find((h) => h.id === save.selectedHero) || HEROES[0];
  const activeSkin = getEquippedSkinForHero(activeHero.id, save.equippedSkinsByHero);
  const activePet = PETS.find((p) => p.id === save.equippedPet) || PETS[0];
  const activeWep = WEAPONS.find((w) => w.id === save.equippedWeapon) || WEAPONS[0];
  $('home-hero-name').textContent = `${activeHero.icon} ${activeHero.name}`;
  $('home-hero-sub').textContent = `${activeSkin.name} · ${activeWep.icon}${activeWep.name} · 🐾${activePet.name}`;
  $('hero-passive-hint').textContent = `${activeHero.icon} ${formatCompactHeroPassive(activeHero.passiveDesc)}`;
  const isDefaultSkin = activeSkin.id.endsWith('_default');
  const auraColor = !isDefaultSkin ? activeSkin.haloColor : `#${activeHero.ringColor.toString(16).padStart(6, '0')}`;
  const portraitAura = $('hero-portrait-aura');
  portraitAura.style.borderColor = auraColor;
  portraitAura.style.boxShadow = `0 0 18px ${auraColor}66`;
  portraitAura.style.overflow = 'hidden';
  const portraitTierBg =
    activeSkin.cost === 0
      ? './assets/bg_tier_default.webp'
      : activeSkin.tier === 'classic'
        ? './assets/bg_tier_classic.webp'
        : activeSkin.tier === 'epic'
          ? './assets/bg_tier_epic.webp'
          : activeSkin.tier === 'legendary'
            ? './assets/bg_tier_leg.webp'
            : './assets/bg_tier_mythic.webp';
  portraitAura.style.background = activeSkin.fullPoster
    ? '#0b1020'
    : `radial-gradient(circle at 50% 42%, ${auraColor}44 0%, rgba(11,16,32,0.45) 75%), url('${portraitTierBg}') center / cover no-repeat`;
  const portraitImg = document.getElementById('hero-portrait-img') as HTMLImageElement | null;
  if (portraitImg) {
    portraitImg.src = `./${activeSkin.sprite || activeHero.sprite}`;
    portraitImg.style.filter = activeSkin.cssFilter && activeSkin.cssFilter !== 'none'
      ? `${activeSkin.cssFilter} drop-shadow(0 3px 6px rgba(0,0,0,0.75))`
      : 'drop-shadow(0 3px 6px rgba(0,0,0,0.75))';
    if (activeSkin.fullPoster) {
      portraitImg.style.width = '100%';
      portraitImg.style.height = '100%';
      portraitImg.style.objectFit = 'cover';
      portraitImg.style.objectPosition = 'center 28%';
      portraitImg.style.transform = 'none';
      portraitImg.style.animation = 'none';
    } else {
      // Bust/upper-body zoom framing so 768x1024 & 512x512 hero skins look crisp, full & centered like AAA avatars!
      portraitImg.style.width = '100%';
      portraitImg.style.height = '100%';
      portraitImg.style.objectFit = 'cover';
      portraitImg.style.objectPosition = 'center 14%';
      portraitImg.style.transform = 'scale(1.16)';
      portraitImg.style.animation = 'none';
    }
  }
  const heroStageCard = document.querySelector('.hero-stage-card') as HTMLElement | null;
  if (heroStageCard) {
    const posterUrl = HERO_POSTERS[activeHero.id] || HERO_POSTERS.vanguard;
    heroStageCard.style.background = `linear-gradient(180deg, rgba(11, 18, 38, 0.72), rgba(15, 23, 46, 0.88)), url('./${posterUrl}') center 28% / cover no-repeat`;
  }
  const activePetSkin = getEquippedPetSkin(activePet.id, save.equippedPetSkins);
  const petBadge = $('home-pet-badge');
  petBadge.style.display = (save.commanderLevel || 1) >= 5 ? 'flex' : 'none';
  const petSpriteSrc = activePetSkin?.sprite || activePet.sprite;
  const isPetPoster = !!activePetSkin?.fullPoster;
  petBadge.style.padding = isPetPoster ? '0' : '2px';
  petBadge.innerHTML = petSpriteSrc
    ? `<img src="./${petSpriteSrc}" alt="${activePetSkin?.name || activePet.name}" style="width:100%;height:100%;object-fit:${isPetPoster ? 'cover' : 'contain'};object-position:${isPetPoster ? 'center 45%' : 'center'};border-radius:50%;" />`
    : activePet.icon;
  petBadge.style.borderColor = activePetSkin?.ringColor || activePet.color;

  const stageBox = $('stage-selector');
  stageBox.className = 'route-map-wrap';
  stageBox.innerHTML = '';
  const diff = save.selectedMode === 'campaign' ? save.selectedDifficulty : 'normal';
  if (save.selectedMode === 'campaign') ensureValidSelectedStage(diff);
  const totalStars = getTotalStars();
  const chObj = CHAPTERS[activeChapter - 1] || CHAPTERS[0];
  $('chapter-title').textContent = chObj.name;
  $('stage-unlock-hint').textContent = `★${totalStars} · ${DIFFICULTIES[diff].name}`;

  // 3-Star Stage Quick Sweep button
  const todayStr = new Date().toISOString().slice(0, 10);
  const sweepCap = getDailySweepCap();
  if (save.sweepDate !== todayStr) {
    save.sweepDate = todayStr;
    save.sweepLeft = sweepCap;
  }
  const curStageStars = save.clearedStages[getStageClearKey(save.selectedStage, diff)] || 0;
  const sweepBtn = $<HTMLButtonElement>('btn-sweep-stage');
  if (save.selectedMode === 'campaign' && curStageStars >= 3) {
    sweepBtn.classList.remove('hidden');
    sweepBtn.disabled = save.sweepLeft <= 0;
    sweepBtn.textContent = save.sweepLeft > 0 ? `⚡扫荡(${save.sweepLeft})` : '已扫完';
  } else {
    sweepBtn.classList.add('hidden');
  }
  const chapterStages = STAGES.slice((activeChapter - 1) * 8, activeChapter * 8);

  // S-Curve coordinates (4 top L->R, curve down right, 4 bottom R->L)
  const coords: [number, number][] = [
    [13, 28],
    [38, 28],
    [62, 28],
    [87, 28],
    [87, 74],
    [62, 74],
    [38, 74],
    [13, 74]
  ];

  // Build glowing SVG route lines connecting chapter's 8 stages
  const svgParts: string[] = [];
  for (let i = 0; i < chapterStages.length - 1; i++) {
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + 1];
    const curCleared = (save.clearedStages[getStageClearKey(chapterStages[i].id, diff)] || 0) > 0;
    const curUnlocked = isStageUnlocked(chapterStages[i].index, diff);
    const nextUnlocked = isStageUnlocked(chapterStages[i + 1].index, diff);
    const lit = curCleared && curUnlocked && nextUnlocked;
    const stroke = lit ? '#ffd43b' : 'rgba(148,163,184,0.32)';
    const dash = lit ? '' : 'stroke-dasharray="5 5"';
    const w = lit ? '3.2' : '2.2';
    const sx1 = x1 * 4;
    const sy1 = (y1 / 100) * 156;
    const sx2 = x2 * 4;
    const sy2 = (y2 / 100) * 156;
    if (i === 3) {
      svgParts.push(
        `<path d="M ${sx1} ${sy1} C ${sx1 + 42} ${sy1 + 12}, ${sx2 + 42} ${sy2 - 12}, ${sx2} ${sy2}" fill="none" stroke="${stroke}" stroke-width="${w}" ${dash} stroke-linecap="round"/>`
      );
    } else {
      svgParts.push(
        `<line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${stroke}" stroke-width="${w}" ${dash} stroke-linecap="round"/>`
      );
    }
  }
  stageBox.innerHTML = `<svg class="route-map-svg" viewBox="0 0 400 156" preserveAspectRatio="none">${svgParts.join('')}</svg>`;

  chapterStages.forEach((s, idx) => {
    const unlocked = isStageUnlocked(s.index, diff);
    const stars = save.clearedStages[getStageClearKey(s.id, diff)] || 0;
    const [px, py] = coords[idx] || [50, 50];
    const btn = document.createElement('button');
    btn.className = `map-node ${s.id === save.selectedStage ? 'active' : ''} ${stars > 0 ? 'cleared' : ''} ${unlocked ? '' : 'locked'}`;
    btn.style.left = `${px}%`;
    btn.style.top = `${py}%`;
    btn.innerHTML = `
      <span class="map-pin">${unlocked ? s.icon : '🔒'}</span>
      <span class="map-label">${s.name}</span>
      <span class="map-stars">${stars > 0 ? '★'.repeat(stars) : unlocked ? s.subtitle : ''}</span>
    `;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        showToast(`请先通关上一关或先通关普通/困难第 1 关解锁！`, true);
        return;
      }
      save.selectedStage = s.id;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playPickup(1.0);
      renderBattleView();
    });
    stageBox.appendChild(btn);
  });

  // Compact Stage Enemy Intel Bar (inspired by 《向僵尸开炮》 pre-battle tactical brief!)
  const intelBar = document.getElementById('stage-intel-bar');
  if (intelBar) {
    if (save.selectedMode === 'campaign') {
      const selStageObj = STAGES.find((st) => st.id === save.selectedStage) || STAGES[0];
      const intel = getStageEnemyIntel(selStageObj.index);
      intelBar.innerHTML = `<span class="stage-intel-badge">${intel.badge}</span><span class="stage-intel-text">${intel.summary} · ${intel.tip}</span>`;
    } else if (save.selectedMode === 'endless') {
      intelBar.innerHTML = `<span class="stage-intel-badge">♾️ 全20怪混编</span><span class="stage-intel-text">全图鉴空地精英齐聚 · 考验极限融合流</span>`;
    } else if (save.selectedMode === 'daily') {
      const mod = getTodayDailyModifier();
      intelBar.innerHTML = `<span class="stage-intel-badge">📅 ${mod.name}</span><span class="stage-intel-text">${mod.desc}</span>`;
    } else {
      intelBar.innerHTML = `<span class="stage-intel-badge">👹 60秒讨伐</span><span class="stage-intel-text">全力输出世界巨兽 · 按总伤害赢取钻石</span>`;
    }
  }

  // First-time 3-step onboarding banner
  // Patrol Idle Loot
  const p = getPatrolAccumulated();
  $('patrol-time').textContent = p.mins >= 60 ? `${Math.floor(p.mins / 60)}时${p.mins % 60}分` : `${p.mins}分钟`;
  $('patrol-preview').textContent = `💰 +${p.gold.toLocaleString()}（纯金币补给）`;
  $('patrol-cta').textContent = p.gold > 0 ? '立即领取' : '巡逻中';
}

function renderGear(): void {
  // 4-Weapon Tactical Armory: Big Weapon Showcase + Center-Focus Coverflow Carousel!
  const armory = $('weapon-armory');
  armory.className = '';
  armory.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
  armory.innerHTML = '';
  const curCmdLv = save.commanderLevel || 1;
  if (!previewWeaponId || !WEAPONS.some((x) => x.id === previewWeaponId)) previewWeaponId = save.equippedWeapon;
  const wIdx = Math.max(0, WEAPONS.findIndex((x) => x.id === previewWeaponId));
  const w = WEAPONS[wIdx];
  const owned = save.unlockedWeapons.includes(w.id);
  const eq = save.equippedWeapon === w.id;
  const lvLocked = !owned && curCmdLv < w.unlockCmdLv;
  const canBuy = !lvLocked && (w.costDiamonds > 0 ? save.credits >= w.costDiamonds : save.gold >= w.costGold);
  const priceLabel = lvLocked
    ? `🔒 需指挥官Lv.${w.unlockCmdLv}`
    : w.costDiamonds > 0
      ? `解锁 💎${w.costDiamonds}`
      : `解锁 💰${w.costGold.toLocaleString()}`;

  const rangeBadge =
    w.id === 'shotgun'
      ? '📏 短距贴脸'
      : w.id === 'gatling'
        ? '📏 中距压制'
        : w.id === 'sniper'
          ? '📏 全屏超远'
          : '📏 中远均衡';
  const statPills = `<div style="display:flex;gap:3px;flex-wrap:nowrap;margin:2px 0;overflow:hidden;">
    <span style="padding:1px 5px;border-radius:999px;font-size:9px;font-weight:800;white-space:nowrap;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.45);color:#bae6fd;">${rangeBadge}</span>
    <span style="padding:1px 5px;border-radius:999px;font-size:9px;font-weight:800;white-space:nowrap;background:rgba(251,146,60,0.16);border:1px solid rgba(251,146,60,0.45);color:#fed7aa;">⚡${w.fireRateMult.toFixed(2)}x</span>
    <span style="padding:1px 5px;border-radius:999px;font-size:9px;font-weight:800;white-space:nowrap;background:rgba(192,132,252,0.16);border:1px solid rgba(192,132,252,0.45);color:#e9d5ff;">💥${w.pellets}发·穿+${w.pierceBonus}</span>
  </div>`;

  const prevW = WEAPONS[(wIdx - 1 + WEAPONS.length) % WEAPONS.length];
  const nextW = WEAPONS[(wIdx + 1) % WEAPONS.length];
  const wStage = document.createElement('div');
  wStage.className = 'wardrobe-stage';
  wStage.style.padding = '8px 9px';
  wStage.style.gap = '6px';
  wStage.style.background = `radial-gradient(circle at 26% 54%, ${eq ? 'rgba(255,212,59,0.26)' : 'rgba(56,189,248,0.28)'} 0%, rgba(15,23,48,0.9) 54%, rgba(8,13,28,0.98) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px)`;
  wStage.style.borderColor = eq ? '#ffd43b' : '#38bdf8';
  wStage.innerHTML = `
    <div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:6px;white-space:nowrap;">
      <span style="font-size:13px;font-weight:900;min-width:0;overflow:hidden;text-overflow:ellipsis;">${w.icon} ${w.name} <span class="muted-xs">(${wIdx + 1}/${WEAPONS.length} · 无损继承)</span></span>
      <span class="gold" style="font-size:10.5px;font-weight:900;flex-shrink:0;">${w.tag}</span>
    </div>
    <div style="width:100%;display:flex;align-items:center;gap:8px;">
      <div style="position:relative;width:138px;height:90px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
        <button id="btn-wep-prev" class="stage-arrow-btn left" style="width:24px;height:24px;font-size:11px;left:0;" title="${prevW.name}">◀</button>
        <img src="./assets/wep_${w.id}.webp" alt="${w.name}" style="width:104px;height:84px;object-fit:contain;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.8));z-index:2;" />
        <button id="btn-wep-next" class="stage-arrow-btn right" style="width:24px;height:24px;font-size:11px;right:0;" title="${nextW.name}">▶</button>
      </div>
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
        ${statPills}
        <div class="muted-xs" style="color:#e2e8f0;line-height:1.32;font-size:10px;">${w.desc}</div>
        <button id="btn-stage-wep-eq" class="btn-mini ${eq ? 'ghost-tool' : owned ? 'sky-tool' : 'gold-btn'}" style="width:100%;padding:5px 6px;font-size:11px;" ${eq || (!owned && !canBuy) ? 'disabled' : ''}>
          ${eq ? '✅ 当前已装备' : owned ? '🔫 切换装备该武器' : priceLabel}
        </button>
      </div>
    </div>
  `;
  const goPrevW = () => { previewWeaponId = prevW.id; renderGear(); };
  const goNextW = () => { previewWeaponId = nextW.id; renderGear(); };
  wStage.querySelector('#btn-wep-prev')!.addEventListener('click', () => { sound.unlock(); sound.playPickup(1.05); goPrevW(); });
  wStage.querySelector('#btn-wep-next')!.addEventListener('click', () => { sound.unlock(); sound.playPickup(1.15); goNextW(); });
  attachStageSwipe(wStage, goPrevW, goNextW);
  wStage.querySelector('#btn-stage-wep-eq')!.addEventListener('click', () => {
    if (eq || lvLocked) return;
    const applyEquip = () => {
      const alreadyOwned = save.unlockedWeapons.includes(w.id);
      if (!alreadyOwned) {
        const affordNow = w.costDiamonds > 0 ? save.credits >= w.costDiamonds : save.gold >= w.costGold;
        if (!affordNow) return;
        if (w.costDiamonds > 0) save.credits -= w.costDiamonds;
        else save.gold -= w.costGold;
        save.unlockedWeapons.push(w.id);
        showToast(`🔫 解锁并装备新主武器：${w.name}（永久全伤 +4%）`);
      }
      save.equippedWeapon = w.id;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderShop();
      refreshAllLobbyViews();
    };
    if (!owned && w.costDiamonds >= 500) {
      if (!canBuy) return;
      openConfirmModal({
        tag: '军械库解锁',
        title: `🔫 确认解锁【${w.name}】？`,
        desc: `将消耗 💎${w.costDiamonds.toLocaleString()} 解锁主武器并立即装备（全武器无损继承锻造等级，图鉴永久全伤 +4%）。`,
        confirmText: `确认解锁 💎${w.costDiamonds}`,
        onConfirm: applyEquip
      });
      return;
    }
    applyEquip();
  });
  armory.appendChild(wStage);

  const tier = getGearSetTier(save.gear);
  const banner = $('gear-set-banner');
  if (tier === 5) banner.textContent = '👑创世共鸣:全伤+130%·暴+30%·墙+1500';
  else if (tier === 4) banner.textContent = '👑典藏共鸣:全伤+90%·暴+22%·墙+1000';
  else if (tier === 3) banner.textContent = '❤️神话共鸣:全伤+60%·暴+15%·墙+650';
  else if (tier === 2) banner.textContent = '🧡传说共鸣:全伤+35%·暴+8%·墙+350';
  else if (tier === 1) banner.textContent = '💜史诗共鸣:全伤+15%·墙+150';
  else banner.textContent = '全6部位Lv.10激活史诗共鸣(+15%伤)';

  const activeWep = WEAPONS.find((w) => w.id === save.equippedWeapon) || WEAPONS[0];
  const cmdCap = Math.min(GEAR_MAX_LEVEL, save.commanderLevel || 1);
  const grid = $('gear-grid');
  grid.innerHTML = '';
  for (const g of GEAR_SLOTS) {
    const lv = save.gear[g.id] || 1;
    const maxed = lv >= GEAR_MAX_LEVEL;
    const cappedByCmd = !maxed && lv >= cmdCap;
    const cost = getGearUpgradeCost(lv);
    const tierMeta = getFiveTierMeta(lv, GEAR_MAX_LEVEL);
    const ench = save.gearEnchants?.[g.id];
    const slotIcon = g.id === 'weapon' ? activeWep.icon : g.icon;
    const baseName = g.id === 'weapon' ? activeWep.name : g.name;
    const slotName = baseName;
    const enchBadge = ench
      ? `<div class="muted-xs" style="color:${ench.rarity === 'legendary' ? '#ffd43b' : ench.rarity === 'epic' ? '#e879f9' : '#7dd3fc'};font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✨${ench.icon}${ench.name} ${ench.desc}</div>`
      : `<div class="muted-xs" style="opacity:0.6;white-space:nowrap;">未附魔</div>`;
    const card = document.createElement('div');
    card.className = `tech-card ${tierMeta.rarityClass}`;
    card.innerHTML = `
      <div>
        <div class="tech-head">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">${slotIcon} ${slotName}</span>
          <span class="gold" style="font-size:10px;flex-shrink:0;">${tierMeta.tierLabel} Lv.${lv}/${cmdCap}</span>
        </div>
        <div class="dps-track" style="margin:3px 0;"><div class="dps-fill" style="width:${((lv / GEAR_MAX_LEVEL) * 100).toFixed(0)}%"></div></div>
        <div class="tech-desc" style="min-height:14px;color:#e2e8f0;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${g.statLabel(lv)}</div>
        ${enchBadge}
      </div>
      <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:4px;">
        <button class="shop-buy-btn btn-forge-one" style="padding:5px 2px;font-size:9.5px;margin:0;white-space:nowrap;" ${maxed || cappedByCmd || save.gold < cost ? 'disabled' : ''}>
          ${maxed ? 'MAX' : cappedByCmd ? `需Lv.${lv + 1}` : `锻💰${cost.toLocaleString()}`}
        </button>
        <button class="btn-mini sky-tool btn-ench-one" style="padding:5px 2px;font-size:9.5px;white-space:nowrap;" ${save.gold < GEAR_ENCHANT_COST ? 'disabled' : ''}>
          附魔💰${GEAR_ENCHANT_COST}
        </button>
      </div>
    `;
    card.querySelector('.btn-forge-one')!.addEventListener('click', () => {
      if (maxed || cappedByCmd || save.gold < cost) return;
      save.gold -= cost;
      save.gear[g.id] = lv + 1;
      save.dailyQuests.upgrades = (save.dailyQuests.upgrades || 0) + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderShop();
      updateTopBarAndDots();
    });
    card.querySelector('.btn-ench-one')!.addEventListener('click', () => {
      if (save.gold < GEAR_ENCHANT_COST) return;
      save.gold -= GEAR_ENCHANT_COST;
      const rolled = rollGearEnchant();
      save.gearEnchants[g.id] = rolled;
      save.dailyQuests.upgrades = (save.dailyQuests.upgrades || 0) + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderShop();
      updateTopBarAndDots();
      showToast(`✨ ${baseName}附魔：${rolled.icon}${rolled.name}（${rolled.desc}）`);
    });
    grid.appendChild(card);
  }
}

function renderMastery(): void {
  const grid = $('mastery-grid');
  grid.innerHTML = '';
  for (const sk of SKILL_MASTERY_LIST) {
    const lv = save.skillMastery[sk.id] || 0;
    const maxed = lv >= SKILL_MASTERY_MAX;
    const cost = getSkillMasteryCost(lv);
    const tm = getFiveTierMeta(lv, SKILL_MASTERY_MAX);
    const card = document.createElement('div');
    card.className = `tech-card ${tm.rarityClass}`;
    card.innerHTML = `
      <div>
        <div class="tech-head">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${sk.icon} ${sk.name}</span>
          <span class="gold" style="font-size:9px;">${lv > 0 ? `${tm.tierLabel} ` : ''}Lv.${lv}/${SKILL_MASTERY_MAX}</span>
        </div>
        <div class="dps-track" style="margin:3px 0;"><div class="dps-fill" style="width:${((lv / SKILL_MASTERY_MAX) * 100).toFixed(0)}%"></div></div>
        <div class="tech-desc" style="min-height:14px;color:#e2e8f0;font-weight:800;font-size:10px;">伤害 +${lv * 10}%</div>
      </div>
      <button class="shop-buy-btn" style="padding:5px 4px;font-size:10px;margin:0;" ${maxed || save.gold < cost ? 'disabled' : ''}>
        ${maxed ? '已满级' : `💰${cost.toLocaleString()}`}
      </button>
    `;
    card.querySelector('button')!.addEventListener('click', () => {
      if (maxed || save.gold < cost) return;
      save.gold -= cost;
      save.skillMastery[sk.id] = lv + 1;
      save.dailyQuests.upgrades = (save.dailyQuests.upgrades || 0) + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderShop();
      updateTopBarAndDots();
    });
    grid.appendChild(card);
  }
}

function renderTalents(): void {
  const left = Math.max(0, getTotalStars() - getSpentTalentPoints());
  $('talent-pts-left').textContent = String(left);
  const grid = $('talents-grid');
  grid.innerHTML = '';
  for (const t of TALENTS) {
    const lv = save.talents[t.id] || 0;
    const maxed = lv >= t.maxLevel;
    const tm = getFiveTierMeta(lv, t.maxLevel);
    const card = document.createElement('div');
    card.className = `tech-card ${tm.rarityClass}`;
    card.innerHTML = `
      <div>
        <div class="tech-head">
          <span>${t.icon} ${t.name}</span>
          <span class="gold" style="font-size:10px;">${lv > 0 ? `${tm.tierLabel} ` : ''}Lv.${lv}/${t.maxLevel}</span>
        </div>
        <div class="dps-track" style="margin:4px 0;"><div class="dps-fill" style="width:${((lv / t.maxLevel) * 100).toFixed(0)}%"></div></div>
        <div class="tech-desc" style="min-height:24px;color:#e2e8f0;">${t.desc(Math.max(1, lv))}</div>
      </div>
      <button class="shop-buy-btn" style="padding:5px 8px;font-size:11px;" ${maxed || left <= 0 ? 'disabled' : ''}>
        ${maxed ? '已满级 MAX' : '消耗 1 天赋点升级'}
      </button>
    `;
    card.querySelector('button')!.addEventListener('click', () => {
      if (maxed || left <= 0) return;
      save.talents[t.id] = lv + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderShop();
      updateTopBarAndDots();
    });
    grid.appendChild(card);
  }
}

function renderShop(): void {
  $('subtab-gear').classList.toggle('active', activeBaseSubtab === 'gear');
  $('subtab-mastery').classList.toggle('active', activeBaseSubtab === 'mastery');
  $('subtab-talents').classList.toggle('active', activeBaseSubtab === 'talents');
  $('subtab-tech').classList.toggle('active', activeBaseSubtab === 'tech');
  $('panel-gear').classList.toggle('hidden', activeBaseSubtab !== 'gear');
  $('panel-mastery').classList.toggle('hidden', activeBaseSubtab !== 'mastery');
  $('panel-talents').classList.toggle('hidden', activeBaseSubtab !== 'talents');
  $('panel-tech').classList.toggle('hidden', activeBaseSubtab !== 'tech');

  if (activeBaseSubtab === 'gear') {
    renderGear();
    return;
  }
  if (activeBaseSubtab === 'mastery') {
    renderMastery();
    return;
  }
  if (activeBaseSubtab === 'talents') {
    renderTalents();
    return;
  }

  const grid = $('shop-grid');
  grid.innerHTML = '';
  const allMetaMax = META_UPGRADES.every((d) => (save.meta[d.id] || 0) >= d.maxLevel);
  const buyAllBtn = $<HTMLButtonElement>('btn-buy-all-meta');
  buyAllBtn.disabled = allMetaMax;
  buyAllBtn.textContent = allMetaMax ? '✅ 已全部满级' : '⚡ 一键最划算升级';

  for (const def of META_UPGRADES) {
    const lv = save.meta[def.id] || 0;
    const maxed = lv >= def.maxLevel;
    const cost = getMetaUpgradeCost(def, lv);
    const tm = getFiveTierMeta(lv, def.maxLevel);

    const item = document.createElement('div');
    item.className = `tech-card ${tm.rarityClass}`;
    item.innerHTML = `
      <div>
        <div class="tech-head">
          <span>${def.icon} ${def.name}</span>
          <span class="gold" style="font-size:10px;">${lv > 0 ? `${tm.tierLabel} ` : ''}Lv.${lv}/${def.maxLevel}</span>
        </div>
        <div class="dps-track" style="margin:4px 0;"><div class="dps-fill" style="width:${((lv / def.maxLevel) * 100).toFixed(0)}%"></div></div>
        <div class="tech-desc">${def.desc}</div>
      </div>
      <button class="shop-buy-btn" style="padding:6px 8px;font-size:12px;" ${maxed || save.gold < cost ? 'disabled' : ''}>
        ${maxed ? '已满级 MAX' : `升级 · 💰 ${cost.toLocaleString()}`}
      </button>
    `;
    item.querySelector('button')!.addEventListener('click', () => {
      if (maxed || save.gold < cost) return;
      save.gold -= cost;
      save.meta[def.id] = lv + 1;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderShop();
      updateTopBarAndDots();
    });
    grid.appendChild(item);
  }
}

const MAX_EQUIPPED_GEMS = 6;
const MAX_SAME_STAT_GEMS = 2;

function getEquippedStatCount(stat: GemStatType, excludeUid?: string): number {
  let cnt = 0;
  for (const id of save.equippedGemIds) {
    if (excludeUid && id === excludeUid) continue;
    const g = save.gems.find((x) => x.uid === id);
    if (g && g.stat === stat) cnt++;
  }
  return cnt;
}

function drawGemWithPity(): GemItem {
  save.gachaPity = (save.gachaPity || 0) + 1;
  let gem: GemItem;
  if (save.gachaPity >= GACHA_PITY_MAX) {
    save.gachaPity = 0;
    gem = createGemByRarity('mythic');
  } else {
    gem = rollRandomGem();
    if (gem.rarity === 'mythic') save.gachaPity = 0;
  }
  save.gems.unshift(gem);
  if (save.equippedGemIds.length < MAX_EQUIPPED_GEMS && getEquippedStatCount(gem.stat) < MAX_SAME_STAT_GEMS) {
    save.equippedGemIds.push(gem.uid);
  }
  return gem;
}

function renderGemCrystalSvg(stat: GemStatType): string {
  const palette: Record<GemStatType, [string, string, string]> = {
    gunDmg: ['#ff4d6d', '#c9184a', '#ffccd5'],
    critRate: ['#ffd43b', '#f59e0b', '#fef9c3'],
    cooldown: ['#38bdf8', '#0284c7', '#e0f2fe'],
    bossDmg: ['#c084fc', '#7e22ce', '#f3e8ff'],
    wallKillHeal: ['#4ade80', '#16a34a', '#dcfce7'],
    wallArmor: ['#22d3ee', '#0e7490', '#cffafe'],
    startPierce: ['#f472b6', '#be185d', '#fce7f3'],
    armorBreak: ['#fb923c', '#c2410c', '#ffedd5'],
    trueSight: ['#fde047', '#a16207', '#fef9c3']
  };
  const [c1, c2, hi] = palette[stat] || palette.gunDmg;
  return `<svg class="gem-crystal-svg" viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,2 28,11 23,29 9,29 4,11" fill="${c2}" stroke="${hi}" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="16,2 28,11 16,15 4,11" fill="${c1}"/>
    <polygon points="16,2 21,11 16,15 11,11" fill="${hi}" opacity="0.85"/>
    <polygon points="16,15 28,11 23,29" fill="${c1}" opacity="0.65"/>
  </svg>`;
}

function showGachaModal(pulled: GemItem[]): void {
  const hasMythic = pulled.some((g) => g.rarity === 'mythic');
  const hasLeg = pulled.some((g) => g.rarity === 'legendary');
  $('gacha-modal-title').textContent = hasMythic
    ? '👑 典藏星核降临！！'
    : hasLeg
      ? '❤️ 神话宝石出货！！'
      : '✨ 补给箱开启！';
  const grid = $('gacha-result-grid');
  grid.style.gridTemplateColumns = pulled.length === 1 ? '1fr' : 'repeat(5, 1fr)';
  grid.innerHTML = pulled
    .map((g) => {
      const m = GEM_STAT_META[g.stat];
      return `
      <div class="gem-tile rarity-${g.rarity}" style="min-height:68px;">
        <span class="gem-tile-icon">${renderGemCrystalSvg(g.stat)}</span>
        <span class="gem-tile-val">${m.fmt(g.value)}</span>
        <span class="gem-tile-name">${m.short}</span>
      </div>`;
    })
    .join('');
  gachaModal.classList.remove('hidden');
}

const MARKET_OFFERS = [
  { id: 'mk_gold', icon: '💰', name: '军备金币箱', desc: '立即获得 5,500 金币', badge: '5折', currency: 'dia' as const, cost: 180, grant: () => { save.gold += 5500; } },
  { id: 'mk_fire', icon: '🔥', name: '熔炼炉火罐', desc: '熔炼炉充能 +35 炉火', badge: '7折', currency: 'gold' as const, cost: 2400, grant: () => { save.smeltCharge = (save.smeltCharge || 0) + 35; } },
  { id: 'mk_pass', icon: '🎖️', name: '战令加速包', desc: '赛季战令经验 +600 XP', badge: '7折', currency: 'dia' as const, cost: 240, grant: () => { save.passXp += 600; } },
  { id: 'mk_epic', icon: '🧡', name: '黑市·传说核心', desc: '随机直购 1 颗传说宝石', badge: '5折', currency: 'gold' as const, cost: 3600, grant: () => { const g = createGemByRarity('epic'); save.gems.unshift(g); showGachaModal([g]); } },
  { id: 'mk_leg', icon: '❤️', name: '黑市·神话核心', desc: '随机直购 1 颗神话宝石', badge: '7折', currency: 'dia' as const, cost: 680, grant: () => { const g = createGemByRarity('legendary'); save.gems.unshift(g); showGachaModal([g]); } },
  { id: 'mk_mythic', icon: '👑', name: '黑市特供·典藏', desc: '限量直购 1 颗典藏星核', badge: '限量', currency: 'dia' as const, cost: 1980, grant: () => { const g = createGemByRarity('mythic'); save.gems.unshift(g); showGachaModal([g]); } }
];

function renderMarket(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (save.marketDate !== today) {
    save.marketDate = today;
    save.marketBought = [];
    persistSave(save);
  }
  const grid = $('market-grid');
  grid.innerHTML = '';
  for (const item of MARKET_OFFERS) {
    const sold = save.marketBought.includes(item.id);
    const canAfford = item.currency === 'dia' ? save.credits >= item.cost : save.gold >= item.cost;
    const card = document.createElement('div');
    card.className = `tech-card ${item.id === 'mk_mythic' ? 'rarity-collector' : item.id === 'mk_leg' ? 'rarity-mythic' : item.id === 'mk_epic' ? 'rarity-legendary' : ''}`;
    card.style.position = 'relative';
    card.innerHTML = `
      <span class="sale-badge">${item.badge}</span>
      <div>
        <div class="tech-head" style="padding-right:28px;"><span>${item.icon} ${item.name}</span></div>
        <div class="tech-desc" style="min-height:20px;color:#e2e8f0;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.desc}</div>
      </div>
      <button class="shop-buy-btn" style="padding:6px 8px;font-size:11px;" ${sold || !canAfford ? 'disabled' : ''}>
        ${sold ? '✅ 已售罄' : `购买 · ${item.currency === 'dia' ? '💎' : '💰'}${item.cost.toLocaleString()}`}
      </button>
    `;
    card.querySelector('button')!.addEventListener('click', () => {
      if (sold || !canAfford) return;
      const doBuy = () => {
        if (save.marketBought.includes(item.id)) return;
        const affordNow = item.currency === 'dia' ? save.credits >= item.cost : save.gold >= item.cost;
        if (!affordNow) return;
        if (item.currency === 'dia') save.credits -= item.cost;
        else save.gold -= item.cost;
        save.marketBought.push(item.id);
        item.grant();
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderMarket();
        updateTopBarAndDots();
        showToast(`🛒 购买成功：${item.name}！`);
      };
      if (item.currency === 'dia' && item.cost >= 500) {
        openConfirmModal({
          tag: '每日黑市确认',
          title: `🛒 确认购买【${item.name}】？`,
          desc: `将消耗 💎${item.cost.toLocaleString()} 购买：${item.desc}。`,
          confirmText: `确认购买 💎${item.cost}`,
          onConfirm: doBuy
        });
        return;
      }
      doBuy();
    });
    grid.appendChild(card);
  }
}

const COMMANDER_PACKS = [
  {
    id: 'pk_starter_free',
    icon: '🎁',
    name: '指挥官启航免费礼',
    desc: '💰2,000 + 💎100 + 🧡传说宝石×1',
    badge: '免费1次',
    costDia: 0,
    grant: () => {
      save.gold += 2000;
      save.credits += 100;
      const g = createGemByRarity('epic');
      save.gems.unshift(g);
      showGachaModal([g]);
    }
  },
  {
    id: 'pk_gold_surge',
    icon: '💰',
    name: '战备金币暴击箱',
    desc: '💰15,000 + 🔥60炉火（速升锻造）',
    badge: '超值特惠',
    costDia: 480,
    grant: () => {
      save.gold += 15000;
      save.smeltCharge = (save.smeltCharge || 0) + 60;
    }
  },
  {
    id: 'pk_mythic_vip',
    icon: '👑',
    name: '典藏星核尊享礼盒',
    desc: '👑典藏×2 + 💰10,000 + 🎖️1000XP',
    badge: '限购1次',
    costDia: 2680,
    grant: () => {
      save.gold += 10000;
      save.passXp += 1000;
      const g1 = createGemByRarity('mythic');
      const g2 = createGemByRarity('mythic');
      save.gems.unshift(g1, g2);
      showGachaModal([g1, g2]);
    }
  },
  {
    id: 'pk_growth_fund',
    icon: '🌟',
    name: '防线星级成长基金',
    desc: '总星≥15★ 领💎680 + 💰10,000',
    badge: '成长返利',
    costDia: 0,
    reqStars: 15,
    grant: () => {
      save.credits += 680;
      save.gold += 10000;
    }
  }
];

function isMonthlyCardActive(): boolean {
  return !!(save.monthlyCardExpiry && save.monthlyCardExpiry > Date.now());
}

function getMonthlyCardDaysLeft(): number {
  return isMonthlyCardActive() ? Math.max(1, Math.ceil((save.monthlyCardExpiry! - Date.now()) / 86400000)) : 0;
}

function canUseSpeedBoost(): boolean {
  return isMonthlyCardActive() || getTotalStars() >= 5 || (save.commanderLevel || 1) >= 10;
}

function canUseAutoPick(): boolean {
  return isMonthlyCardActive() || (save.commanderLevel || 1) >= 15;
}

function getDailySweepCap(): number {
  return isMonthlyCardActive() ? 10 : 5;
}

function getDailyDoubleCap(): number {
  return isMonthlyCardActive() ? 5 : 3;
}

function renderPacks(): void {
  const list = $('packs-grid');
  list.innerHTML = '';

  // Commercial Commander Monthly Card Privilege Banner
  const active = isMonthlyCardActive();
  const daysLeft = getMonthlyCardDaysLeft();
  const todayStr = new Date().toISOString().slice(0, 10);
  const claimedToday = save.monthlyCardLastClaim === todayStr;
  const card = document.createElement('div');
  card.className = 'section-card';
  card.style.cssText =
    'border-color:#ffd43b;background:linear-gradient(180deg,#2a2146,#181933);display:flex;flex-direction:column;gap:8px;';
  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <div style="min-width:0;">
        <div style="font-size:14px;font-weight:900;color:#fef08a;white-space:nowrap;">👑 指挥官至尊月卡 <span style="font-size:10px;background:#f59e0b;color:#141824;padding:1px 6px;border-radius:999px;margin-left:4px;">${active ? `生效中·剩${daysLeft}天` : '尊享特权'}</span></div>
        <div class="muted-xs" style="color:#fde68a;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">指挥官专属尊享特权 · 每日领钻极速推图</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;font-size:10.5px;color:#e2e8f0;">
      <div style="background:rgba(15,23,46,0.65);padding:5px 6px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">⚡ <strong>2x极速战斗</strong>·立解锁</div>
      <div style="background:rgba(15,23,46,0.65);padding:5px 6px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🤖 <strong>AI自动选卡</strong>·挂机推</div>
      <div style="background:rgba(15,23,46,0.65);padding:5px 6px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">💎 <strong>每日100钻+2000金</strong></div>
      <div style="background:rgba(15,23,46,0.65);padding:5px 6px;border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">⚡ <strong>扫荡10次·双倍5次</strong></div>
    </div>
    <div style="display:flex;gap:6px;">
      ${
        active
          ? `<button id="btn-mc-claim" class="btn-mini ${claimedToday ? 'ghost-tool' : 'gold-btn'}" style="flex:1;padding:8px;font-size:12px;" ${claimedToday ? 'disabled' : ''}>${claimedToday ? '✅ 今日俸禄已领' : '✨ 领取今日俸禄 (+100💎 +2000💰)'}</button>`
          : `<button id="btn-mc-activate" class="btn-mini gold-btn" style="flex:1.25;padding:8px 6px;font-size:11.5px;">💎 1,280 兑换 30天</button>
             <button id="btn-mc-trial" class="btn-mini sky-tool" style="flex:1;padding:8px 6px;font-size:11.5px;">🎬 免费体验 24h</button>`
      }
    </div>
  `;
  list.appendChild(card);

  const actBtn = card.querySelector('#btn-mc-activate');
  if (actBtn) {
    actBtn.addEventListener('click', () => {
      const costDia = 1280;
      if (save.credits < costDia) {
        showToast(`💎 钻石不足（需 ${costDia.toLocaleString()} 钻，也可先点击右侧免费体验 24h）`, true);
        return;
      }
      openConfirmModal({
        tag: '尊享月卡确认',
        title: '👑 确认兑换指挥官至尊月卡？',
        desc: `将消耗 💎${costDia.toLocaleString()} 开通 30 天特权：立享 2x 极速战斗、AI 自动选卡、扫荡 10 次、双倍 5 次及每日领取 💎100 + 💰2,000。`,
        confirmText: `确认兑换 💎${costDia}`,
        onConfirm: () => {
          if (isMonthlyCardActive() || save.credits < costDia) return;
          save.credits -= costDia;
          save.monthlyCardExpiry = Date.now() + 30 * 86400000;
          save.sweepLeft = Math.min(10, (save.sweepLeft || 0) + 5);
          save.doubleClaimLeft = Math.min(5, (save.doubleClaimLeft || 0) + 2);
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playOverdrive();
          refreshAllLobbyViews();
          showToast('👑 指挥官至尊月卡（30天）已激活！2x加速、自动选卡、扫荡翻倍全部解锁！');
        }
      });
    });
  }
  const trialBtn = card.querySelector('#btn-mc-trial') as HTMLButtonElement | null;
  if (trialBtn) {
    trialBtn.addEventListener('click', async () => {
      if (adActionBusy || isMonthlyCardActive()) return;
      adActionBusy = true;
      trialBtn.disabled = true;
      try {
        const adRes = await showRewardedVideoAd('sweep');
        if (!adRes.ok) {
          showToast(adRes.reason || '未完成视频观看', true);
          return;
        }
        if (isMonthlyCardActive()) return;
        save.monthlyCardExpiry = Date.now() + 86400000;
        save.sweepLeft = Math.min(10, (save.sweepLeft || 0) + 5);
        save.doubleClaimLeft = Math.min(5, (save.doubleClaimLeft || 0) + 2);
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        refreshAllLobbyViews();
        showToast('🎬 已开启 24 小时至尊月卡体验！快去畅享 2x 加速与自动选卡！');
      } finally {
        adActionBusy = false;
      }
    });
  }
  const claimBtn = card.querySelector('#btn-mc-claim');
  if (claimBtn && !claimedToday) {
    claimBtn.addEventListener('click', () => {
      if (save.monthlyCardLastClaim === todayStr) return;
      save.monthlyCardLastClaim = todayStr;
      save.credits += 100;
      save.gold += 2000;
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      refreshAllLobbyViews();
      showToast('✨ 领取今日月卡俸禄：💎+100 · 💰+2,000！');
    });
  }

  const stars = getTotalStars();
  for (const pk of COMMANDER_PACKS) {
    const claimed = save.claimedPacks.includes(pk.id);
    const reqStars = pk.reqStars || 0;
    const starOk = stars >= reqStars;
    const canAfford = save.credits >= pk.costDia;
    const disabled = claimed || !starOk || !canAfford;
    const btnText = claimed
      ? '✅ 已领取'
      : !starOk
        ? `需总星 ${stars}/${reqStars}★`
        : pk.costDia === 0
          ? '免费领取'
          : `兑换 💎${pk.costDia}`;
    const row = document.createElement('div');
    row.className = `pass-row ${!disabled ? 'ready' : ''}`;
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;">
        <div class="pass-tier-badge" style="border-color:#ffd43b;font-size:20px;flex-shrink:0;">${pk.icon}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${pk.name} <span class="gold" style="font-size:10px;">[${pk.badge}]</span></div>
          <div class="muted-xs" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${pk.desc}</div>
        </div>
      </div>
      <button class="btn-mini ${!disabled ? 'gold-btn' : 'ghost-tool'}" style="flex-shrink:0;" ${disabled ? 'disabled' : ''}>${btnText}</button>
    `;
    row.querySelector('button')!.addEventListener('click', () => {
      if (disabled) return;
      const doClaimPack = () => {
        if (save.claimedPacks.includes(pk.id)) return;
        if (getTotalStars() < reqStars || save.credits < pk.costDia) return;
        if (pk.costDia > 0) save.credits -= pk.costDia;
        save.claimedPacks.push(pk.id);
        pk.grant();
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderPacks();
        updateTopBarAndDots();
        showToast(`🎁 成功领取【${pk.name}】！`);
      };
      if (pk.costDia >= 500) {
        openConfirmModal({
          tag: '军备礼包确认',
          title: `👑 确认兑换【${pk.name}】？`,
          desc: `将消耗 💎${pk.costDia.toLocaleString()} 兑换：${pk.desc}。`,
          confirmText: `确认兑换 💎${pk.costDia}`,
          onConfirm: doClaimPack
        });
        return;
      }
      doClaimPack();
    });
    list.appendChild(row);
  }
}

function renderGems(): void {
  $('subtab-gem-bag').classList.toggle('active', activeGemSubtab === 'bag');
  $('subtab-market').classList.toggle('active', activeGemSubtab === 'market');
  $('subtab-packs').classList.toggle('active', activeGemSubtab === 'packs');
  $('panel-gem-bag').classList.toggle('hidden', activeGemSubtab !== 'bag');
  $('panel-market').classList.toggle('hidden', activeGemSubtab !== 'market');
  $('panel-packs').classList.toggle('hidden', activeGemSubtab !== 'packs');
  if (activeGemSubtab === 'market') {
    renderMarket();
    return;
  }
  if (activeGemSubtab === 'packs') {
    renderPacks();
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const freeUsed = save.freeGemDrawDate === today;
  const freeBtn = $<HTMLButtonElement>('btn-draw-free');
  freeBtn.disabled = freeUsed;
  freeBtn.textContent = freeUsed ? '✅ 今日已免' : '🎬 免费单抽';

  $<HTMLButtonElement>('btn-draw-gem').disabled = save.credits < GEM_DRAW_COST;
  $<HTMLButtonElement>('btn-draw10-gem').disabled = save.credits < GEM_DRAW10_COST;
  $('gacha-pity-text').textContent = `保底 👑典藏 ${save.gachaPity}/${GACHA_PITY_MAX}`;
  $('gacha-pity-fill').style.width = `${Math.min(100, (save.gachaPity / GACHA_PITY_MAX) * 100)}%`;

  // Live merge & smelt status on tool buttons
  let mergeableSets = 0;
  for (const r of ['common', 'rare', 'epic', 'legendary'] as UpgradeRarity[]) {
    const cnt = save.gems.filter(
      (g) => g.rarity === r && !save.equippedGemIds.includes(g.uid) && !save.lockedGemIds.includes(g.uid)
    ).length;
    mergeableSets += Math.floor(cnt / 3);
  }
  $('btn-merge-gems').textContent = mergeableSets > 0 ? `🔄 三合一(${mergeableSets})` : '🔄 三合一';
  const smeltCharge = save.smeltCharge || 0;
  const smeltOpenBtn = $('btn-open-smelt');
  smeltOpenBtn.textContent = smeltCharge > 0 ? `🔥 熔炼 ${smeltCharge}/100` : '🔥 熔炼炉';
  smeltOpenBtn.classList.toggle('smelt-ready', smeltCharge >= 100);

  // 6-slot Aligned Equipped Tray (max 6 slots, max 2 per stat type)
  save.equippedGemIds = save.equippedGemIds
    .filter((id) => save.gems.some((x) => x.uid === id))
    .slice(0, MAX_EQUIPPED_GEMS);
  const eqCountEl = document.getElementById('gem-eq-count');
  if (eqCountEl) eqCountEl.textContent = String(save.equippedGemIds.length);
  const slotsBox = $('equipped-slots');
  slotsBox.innerHTML = '';
  const statTotals = new Map<GemStatType, number>();
  for (let i = 0; i < MAX_EQUIPPED_GEMS; i++) {
    const uid = save.equippedGemIds[i];
    const g = uid ? save.gems.find((x) => x.uid === uid) : undefined;
    const slot = document.createElement('button');
    if (g) {
      const m = GEM_STAT_META[g.stat];
      statTotals.set(g.stat, (statTotals.get(g.stat) || 0) + g.value);
      slot.className = `gem-slot-box filled rarity-${g.rarity}`;
      slot.innerHTML = `
        ${g.stars ? `<span class="gem-star-pill" style="top:1px;left:2px;font-size:7px;padding:0 2px;line-height:10px;">★${g.stars}</span>` : ''}
        ${renderGemCrystalSvg(g.stat)}
        <strong class="gold">${m.fmt(g.value)}</strong>
        <span style="font-size:8.5px;opacity:0.95;font-weight:800;line-height:1.05;white-space:nowrap;">${m.short}</span>
      `;
      slot.addEventListener('click', () => {
        save.equippedGemIds = save.equippedGemIds.filter((id) => id !== g.uid);
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playPickup(0.9);
        renderGems();
        updateTopBarAndDots();
      });
    } else {
      slot.className = 'gem-slot-box';
      slot.innerHTML = `<span style="font-size:15px;opacity:0.4">+</span><span style="font-size:8.5px;">空槽</span>`;
    }
    slotsBox.appendChild(slot);
  }
  const bonusParts: string[] = [];
  statTotals.forEach((val, stat) => {
    const m = GEM_STAT_META[stat];
    bonusParts.push(`${m.icon}${m.short}${m.fmt(val)}`);
  });
  const summaryText =
    bonusParts.length > 0 ? `已装(${save.equippedGemIds.length}/6)：${bonusParts.join(' · ')}` : '尚未镶嵌宝石，点击下方宝石即可装配';
  $('gem-bonus-summary').textContent = summaryText;
  const stickySummaryEl = document.getElementById('gem-sticky-summary');
  if (stickySummaryEl) stickySummaryEl.textContent = summaryText;

  // Sort bag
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
    const rDiff = rarityOrder[b.rarity] - rarityOrder[a.rarity];
    if (rDiff !== 0) return rDiff;
    const sDiff = (b.stars || 0) - (a.stars || 0);
    if (sDiff !== 0) return sDiff;
    return a.stat.localeCompare(b.stat);
  });

  $('gem-bag-count').textContent = String(save.gems.length);

  // Selected Gem Inspector
  const inspector = $('gem-inspector');
  const selGem = selectedGemUid ? save.gems.find((g) => g.uid === selectedGemUid) : undefined;
  if (selGem) {
    const eq = save.equippedGemIds.includes(selGem.uid);
    const locked = save.lockedGemIds.includes(selGem.uid);
    const isDiaReforge = selGem.rarity === 'mythic' || selGem.rarity === 'legendary';
    const reforgeCost = isDiaReforge ? 30 : 300;
    const canAffordReforge = isDiaReforge ? save.credits >= reforgeCost : save.gold >= reforgeCost;
    const reforgeLabel = isDiaReforge ? `🎲洗炼💎${reforgeCost}` : `🎲洗炼💰${reforgeCost}`;
    const curStars = selGem.stars || 0;
    const spareMythics =
      selGem.rarity === 'mythic'
        ? save.gems.filter(
            (x) =>
              x.uid !== selGem.uid &&
              x.rarity === 'mythic' &&
              !save.equippedGemIds.includes(x.uid) &&
              !save.lockedGemIds.includes(x.uid)
          )
        : [];
    const canStarUp = selGem.rarity === 'mythic' && curStars < 5 && spareMythics.length >= 2;
    const compactGemDesc = (selGem.desc || '')
      .replace(/每击杀僵尸回复防线血量/g, '击杀僵尸回防线血量')
      .replace(/无视敌人闪避/g, '无视闪避')
      .replace(/（克制刺客）/g, '（克刺客）')
      .replace(/所有大招冷却缩短/g, '全大招冷却缩短')
      .replace(/防线受到的僵尸伤害/g, '防线受击伤害减免')
      .replace(/无视敌人护甲与抗性/g, '无视护甲与元素抗性')
      .replace(/对尸王 BOSS 伤害/g, '对尸王BOSS伤害');
    const tagsHtml = [
      eq ? '<span class="gem-inspector-tag eq">已镶嵌</span>' : '',
      locked ? '<span class="gem-inspector-tag lock">🔒已锁</span>' : '',
      selGem.rarity === 'mythic' && curStars < 5
        ? `<span class="gem-inspector-tag">余典藏 ${spareMythics.length}/2</span>`
        : ''
    ]
      .filter(Boolean)
      .join('');
    inspector.classList.remove('hidden');
    inspector.innerHTML = `
      <div class="gem-inspector-head">
        <div class="gem-inspector-title">💎 ${selGem.name}${curStars > 0 ? ` <span class="gold">${'★'.repeat(curStars)}</span>` : ''}</div>
        <div class="gem-inspector-tags">${tagsHtml}<button id="insp-close" type="button" class="gem-inspector-close" title="收起详情" aria-label="收起详情">✕</button></div>
      </div>
      <div class="gem-inspector-desc">${compactGemDesc}</div>
      <div class="gem-inspector-actions">
        <button id="insp-equip" class="btn-mini gold-btn">${eq ? '卸下' : '镶嵌'}</button>
        ${selGem.rarity === 'mythic' && curStars < 5 ? `<button id="insp-starup" class="btn-mini crimson-btn" title="消耗2颗多余典藏星核升星" ${canStarUp ? '' : 'disabled'}>🌟升星</button>` : ''}
        <button id="insp-lock" class="btn-mini ghost-tool">${locked ? '🔓解锁' : '🔒锁定'}</button>
        <button id="insp-reforge" class="btn-mini sky-tool" ${!canAffordReforge ? 'disabled' : ''}>${reforgeLabel}</button>
        ${!eq && !locked ? `<button id="insp-salvage" class="btn-mini ghost-tool">分解</button>` : ''}
      </div>
    `;
    $('insp-close').addEventListener('click', () => {
      selectedGemUid = null;
      renderGems();
    });
    const starBtn = document.getElementById('insp-starup');
    if (starBtn) {
      starBtn.addEventListener('click', () => {
        if (!canStarUp) return;
        const m = GEM_STAT_META[selGem.stat];
        const previewVal = Math.max(selGem.value + 1, Math.round(selGem.value * 1.18));
        const clampedNext = clampGemValue(selGem.stat, previewVal);
        if (clampedNext <= selGem.value) {
          showToast(`✨ 该词条已达单颗属性上限（${m.fmt(selGem.value)}），无需继续升星`);
          return;
        }
        openConfirmModal({
          tag: '典藏升星确认',
          title: `🌟 确认突破至 ★${curStars + 1}？`,
          desc: `将永久消耗 2 颗多余未锁定的典藏星核，使【${selGem.name}】属性提升：${m.fmt(selGem.value)} → ${m.fmt(clampedNext)}。`,
          confirmText: '确认升星',
          onConfirm: () => {
            const liveSel = save.gems.find((x) => x.uid === selGem.uid);
            if (!liveSel || (liveSel.stars || 0) >= 5) return;
            const liveSpares = save.gems.filter(
              (x) =>
                x.uid !== liveSel.uid &&
                x.rarity === 'mythic' &&
                !save.equippedGemIds.includes(x.uid) &&
                !save.lockedGemIds.includes(x.uid)
            );
            if (liveSpares.length < 2) return;
            const eatIds = new Set(liveSpares.slice(0, 2).map((x) => x.uid));
            save.gems = save.gems.filter((x) => !eatIds.has(x.uid));
            liveSel.stars = (liveSel.stars || 0) + 1;
            liveSel.value = clampedNext;
            liveSel.desc = `${formatGemDesc(liveSel.stat, liveSel.value)}（★${liveSel.stars}突破）`;
            persistSave(save);
            engine.updateSaveRef(save);
            sound.unlock();
            sound.playOverdrive();
            renderGems();
            updateTopBarAndDots();
            showToast(`🌟 典藏星核突破至 ★${liveSel.stars}！属性暴涨至 ${m.fmt(liveSel.value)}！`);
          }
        });
      });
    }
    $('insp-equip').addEventListener('click', () => {
      if (eq) {
        save.equippedGemIds = save.equippedGemIds.filter((id) => id !== selGem.uid);
      } else {
        if (!save.equippedGemIds.includes(selGem.uid)) {
          const sameStatEquipped = save.equippedGemIds
            .map((id) => save.gems.find((x) => x.uid === id))
            .filter((x): x is GemItem => !!x && x.stat === selGem.stat);
          if (sameStatEquipped.length >= MAX_SAME_STAT_GEMS) {
            const weakest = [...sameStatEquipped].sort(
              (a, b) => a.value - b.value || (a.stars || 0) - (b.stars || 0)
            )[0];
            if (selGem.value > weakest.value || (selGem.stars || 0) > (weakest.stars || 0)) {
              save.equippedGemIds = save.equippedGemIds.filter((id) => id !== weakest.uid);
              save.equippedGemIds.push(selGem.uid);
              showToast(`⚡ 同类词条限 2 颗，已自动替换较弱的【${weakest.name}】`);
            } else {
              const m = GEM_STAT_META[selGem.stat];
              showToast(`⚠️ 同类词条【${m.short}】最多同时镶嵌 2 颗，请先卸下或选更强宝石`, true);
              return;
            }
          } else {
            if (save.equippedGemIds.length >= MAX_EQUIPPED_GEMS) {
              save.equippedGemIds.shift();
              showToast('💎 核心槽已满(6/6)，已自动替换最早槽位宝石');
            }
            save.equippedGemIds.push(selGem.uid);
          }
        }
      }
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playPickup(1.25);
      renderGems();
      updateTopBarAndDots();
    });
    $('insp-lock').addEventListener('click', () => {
      if (locked) {
        save.lockedGemIds = save.lockedGemIds.filter((id) => id !== selGem.uid);
        showToast('🔓 已解除宝石锁定');
      } else {
        save.lockedGemIds.push(selGem.uid);
        showToast('🔒 已锁定宝石，不会被一键合成或分解');
      }
      persistSave(save);
      renderGems();
    });
    $('insp-reforge').addEventListener('click', () => {
      if (!canAffordReforge) return;
      if (isDiaReforge) save.credits -= reforgeCost;
      else save.gold -= reforgeCost;
      let next = createGemByRarity(selGem.rarity);
      const isEqNow = save.equippedGemIds.includes(selGem.uid);
      for (
        let tries = 0;
        tries < 14 &&
        (next.stat === selGem.stat || (isEqNow && getEquippedStatCount(next.stat, selGem.uid) >= MAX_SAME_STAT_GEMS));
        tries++
      ) {
        next = createGemByRarity(selGem.rarity);
      }
      selGem.name = next.name;
      selGem.stat = next.stat;
      const starLv = selGem.stars || 0;
      const rawVal =
        starLv > 0
          ? Math.max(next.value + starLv, Math.round(next.value * Math.pow(1.18, starLv)))
          : next.value;
      selGem.value = clampGemValue(selGem.stat, rawVal);
      selGem.desc =
        starLv > 0 ? `${formatGemDesc(selGem.stat, selGem.value)}（★${starLv}突破）` : formatGemDesc(selGem.stat, selGem.value);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playLevelUp();
      renderGems();
      updateTopBarAndDots();
      showToast(`🎲 洗炼成功：${selGem.name}（${selGem.desc}）`);
    });
    const salvBtn = document.getElementById('insp-salvage');
    if (salvBtn) {
      salvBtn.addEventListener('click', () => {
        const rate = GEM_SMELT_RATES[selGem.rarity];
        const doSalvage = () => {
          if (!save.gems.some((x) => x.uid === selGem.uid)) return;
          if (save.equippedGemIds.includes(selGem.uid) || save.lockedGemIds.includes(selGem.uid)) return;
          save.gems = save.gems.filter((x) => x.uid !== selGem.uid);
          save.credits += rate.dia;
          save.gold += rate.gold;
          save.smeltCharge = (save.smeltCharge || 0) + rate.fire;
          selectedGemUid = null;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playPickup(1.3);
          renderGems();
          updateTopBarAndDots();
          showToast(`🔥 已分解宝石：返还 💎+${rate.dia} · 💰+${rate.gold.toLocaleString()} · 🔥炉火+${rate.fire}`);
        };
        if (selGem.rarity === 'epic' || selGem.rarity === 'legendary' || selGem.rarity === 'mythic') {
          openConfirmModal({
            tag: '高阶宝石分解确认',
            title: `⚠️ 确认分解【${selGem.name}】？`,
            desc: `高阶宝石分解后无法找回！预计返还 💎+${rate.dia} · 💰+${rate.gold.toLocaleString()} · 🔥炉火+${rate.fire}。`,
            confirmText: '确认分解',
            danger: true,
            onConfirm: doSalvage
          });
          return;
        }
        doSalvage();
      });
    }
  } else {
    inspector.classList.add('hidden');
  }

  // 6-Column Clean Gem Grid (Color-coded rarity without text clutter; gold ✓ for equipped!)
  (['all', 'mythic', 'legendary', 'epic', 'rare', 'common'] as const).forEach((f) => {
    $(`gf-${f}`).classList.toggle('active', gemFilter === f);
  });
  const filteredGems =
    gemFilter === 'all' ? save.gems : save.gems.filter((g) => g.rarity === gemFilter);

  const grid = $('gems-grid');
  grid.innerHTML = '';
  if (filteredGems.length === 0) {
    grid.innerHTML = `<div class="muted-xs" style="grid-column:1/-1;text-align:center;padding:18px 0;">该品质暂无核心宝石</div>`;
  }
  for (const g of filteredGems) {
    const equipped = save.equippedGemIds.includes(g.uid);
    const locked = save.lockedGemIds.includes(g.uid);
    const m = GEM_STAT_META[g.stat];
    const tile = document.createElement('button');
    tile.className = `gem-tile rarity-${g.rarity} ${equipped ? 'equipped' : ''} ${g.uid === selectedGemUid ? 'selected' : ''}`;
    const topLeftBadge = g.stars
      ? `<span class="gem-star-pill">★${g.stars}</span>`
      : locked
        ? `<span class="gem-tile-lock">🔒</span>`
        : '';
    tile.innerHTML = `
      ${topLeftBadge}
      ${equipped ? '<span class="gem-tile-check" aria-label="已装">✓</span>' : ''}
      <span class="gem-tile-icon">${renderGemCrystalSvg(g.stat)}</span>
      <span class="gem-tile-val">${m.fmt(g.value)}</span>
      <span class="gem-tile-name">${m.short}</span>
    `;
    tile.addEventListener('click', () => {
      selectedGemUid = selectedGemUid === g.uid ? null : g.uid;
      sound.unlock();
      sound.playPickup(1.05);
      renderGems();
    });
    grid.appendChild(tile);
  }
}

function renderRewards(): void {
  const today = new Date().toISOString().slice(0, 10);
  const dailyBtn = $<HTMLButtonElement>('btn-daily');
  const all7Done = save.loginDaysClaimed >= 7;
  const claimedToday = save.lastDailyDate === today;
  dailyBtn.disabled = claimedToday;

  const loginGrid = $('login-7d-grid');
  if (!all7Done) {
    $('login-cal-title').innerHTML = `📅 七日豪礼 (<span id="login-7d-prog">${save.loginDaysClaimed}</span>/7)`;
    dailyBtn.textContent = claimedToday ? '✅ 今日已签' : `🎁 领第${save.loginDaysClaimed + 1}天`;
    loginGrid.innerHTML = LOGIN_REWARDS_7D.map((r) => {
      const done = r.day <= save.loginDaysClaimed;
      const isNext = !claimedToday && r.day === save.loginDaysClaimed + 1;
      const cls = `login-day-tile ${done ? 'claimed' : ''} ${isNext ? 'today' : ''} ${r.day === 7 ? 'day7' : ''}`;
      return `
        <div class="${cls}">
          <span style="font-size:8px;">D${r.day}</span>
          <span style="font-size:15px;line-height:1;">${done ? '✅' : r.icon}</span>
          <span style="font-size:8px;white-space:nowrap;">${r.label}</span>
        </div>`;
    }).join('');
  } else {
    const mDay = save.monthlyLoginDay || 0;
    const weekIdx = Math.min(3, Math.floor(mDay / 7));
    const weekSlice = LOGIN_REWARDS_28D.slice(weekIdx * 7, weekIdx * 7 + 7);
    $('login-cal-title').innerHTML = `📅 月度循环签到 (<span id="login-7d-prog">${mDay}</span>/28)`;
    dailyBtn.textContent = claimedToday ? '✅ 今日已签' : `🎁 签第${(mDay % 28) + 1}天`;
    loginGrid.innerHTML = weekSlice
      .map((r) => {
        const done = r.day <= mDay;
        const isNext = !claimedToday && r.day === mDay + 1;
        const isMilestone = r.day % 7 === 0;
        const cls = `login-day-tile ${done ? 'claimed' : ''} ${isNext ? 'today' : ''} ${isMilestone ? 'day7' : ''}`;
        return `
        <div class="${cls}">
          <span style="font-size:8px;">D${r.day}</span>
          <span style="font-size:15px;line-height:1;">${done ? '✅' : r.icon}</span>
          <span style="font-size:8px;white-space:nowrap;">${r.label}</span>
        </div>`;
      })
      .join('');
  }

  const readyDailyQ = DAILY_QUEST_DEFS.filter(
    (q) => !save.dailyQuests.claimed.includes(q.id) && (save.dailyQuests[q.field] || 0) >= q.target
  ).length;
  const readyPassCount = BATTLE_PASS_TIERS.filter(
    (t) => save.passXp >= t.xpRequired && !save.claimedPassTiers.includes(t.tier)
  ).length;
  const readyBountyCount = BOUNTIES.filter(
    (b) => !save.claimedBounties.includes(b.id) && b.check(save).cur >= b.check(save).target
  ).length;
  const claimAllBtn = $('btn-claim-all-rewards');
  const totalReady = readyDailyQ + readyPassCount + readyBountyCount;
  claimAllBtn.classList.toggle('hidden', totalReady === 0);
  claimAllBtn.textContent = `✨ 一键领取全部可领奖励 (${totalReady} 项)`;

  $('subtab-dailyq').classList.toggle('active', activeRewardSubtab === 'dailyq');
  $('subtab-pass').classList.toggle('active', activeRewardSubtab === 'pass');
  $('subtab-bounty').classList.toggle('active', activeRewardSubtab === 'bounty');
  $('subtab-guide').classList.toggle('active', activeRewardSubtab === 'guide');
  $('panel-dailyq').classList.toggle('hidden', activeRewardSubtab !== 'dailyq');
  $('panel-pass').classList.toggle('hidden', activeRewardSubtab !== 'pass');
  $('panel-bounty').classList.toggle('hidden', activeRewardSubtab !== 'bounty');
  $('panel-guide').classList.toggle('hidden', activeRewardSubtab !== 'guide');

  if (activeRewardSubtab === 'dailyq') renderDailyQuests();
  else if (activeRewardSubtab === 'pass') renderBattlePass();
  else if (activeRewardSubtab === 'bounty') renderBounties();
  else renderGuide();
}

function renderDailyQuests(): void {
  const list = $('dailyq-list');
  list.innerHTML = '';
  for (const q of DAILY_QUEST_DEFS) {
    const claimed = save.dailyQuests.claimed.includes(q.id);
    const cur = save.dailyQuests[q.field] || 0;
    const ready = !claimed && cur >= q.target;
    const pct = Math.min(100, (cur / q.target) * 100);
    const row = document.createElement('div');
    row.className = `pass-row ${ready ? 'ready' : ''}`;
    row.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;font-weight:900;white-space:nowrap;">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;">📆 ${q.title}</span>
          <span class="gold" style="flex-shrink:0;">+💎${q.diamonds} 💰${q.gold}</span>
        </div>
        <div class="muted-xs" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${q.desc}(${Math.min(cur, q.target)}/${q.target}) · 战令+${q.passXp}XP</div>
        <div class="dps-track" style="margin-top:4px;"><div class="dps-fill" style="width:${pct.toFixed(0)}%"></div></div>
      </div>
      <button class="btn-mini ${ready ? 'gold-btn' : 'ghost-tool'}" ${ready ? '' : 'disabled'}>
        ${claimed ? '✅ 已领' : ready ? '领取' : '进行中'}
      </button>
    `;
    row.querySelector('button')!.addEventListener('click', () => {
      if (save.dailyQuests.claimed.includes(q.id) || (save.dailyQuests[q.field] || 0) < q.target) return;
      save.dailyQuests.claimed.push(q.id);
      save.credits += q.diamonds;
      save.gold += q.gold;
      save.passXp += q.passXp;
      const cmdUp = addCommanderXp(save, 120);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderRewards();
      updateTopBarAndDots();
      if (cmdUp.leveledUp > 0) {
        showToast(`🎉 指挥官升级至 Lv.${save.commanderLevel}！💰+${cmdUp.bonusGold} · 💎+${cmdUp.bonusDia}`);
      }
    });
    list.appendChild(row);
  }
}

function renderBattlePass(): void {
  const maxXp = BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].xpRequired;
  $('pass-xp-label').textContent = `${save.passXp.toLocaleString()} / ${maxXp.toLocaleString()} XP`;
  $('pass-xp-fill').style.width = `${Math.min(100, (save.passXp / maxXp) * 100)}%`;

  const list = $('pass-list');
  list.innerHTML = '';
  for (const t of BATTLE_PASS_TIERS) {
    const claimed = save.claimedPassTiers.includes(t.tier);
    const ready = !claimed && save.passXp >= t.xpRequired;
    const row = document.createElement('div');
    row.className = `pass-row ${ready ? 'ready' : ''}`;
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;">
        <div class="pass-tier-badge">T${t.tier}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${t.label}</div>
          <div class="muted-xs" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">需 ${t.xpRequired.toLocaleString()} 战令 XP</div>
        </div>
      </div>
      <button class="btn-mini ${ready ? 'gold-btn' : 'ghost-tool'}" ${ready ? '' : 'disabled'}>
        ${claimed ? '✅ 已领' : ready ? '领取' : '未达成'}
      </button>
    `;
    row.querySelector('button')!.addEventListener('click', () => {
      if (save.claimedPassTiers.includes(t.tier) || save.passXp < t.xpRequired) return;
      save.claimedPassTiers.push(t.tier);
      if (t.gold) save.gold += t.gold;
      if (t.diamonds) save.credits += t.diamonds;
      if (t.gemRarity) {
        const g = createGemByRarity(t.gemRarity);
        save.gems.unshift(g);
        showGachaModal([g]);
      }
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderRewards();
      updateTopBarAndDots();
    });
    list.appendChild(row);
  }
}

function renderBounties(): void {
  const list = $('bounty-list');
  list.innerHTML = '';

  for (const b of BOUNTIES) {
    const claimed = save.claimedBounties.includes(b.id);
    const prog = b.check(save);
    const ready = !claimed && prog.cur >= prog.target;
    const pct = Math.min(100, (prog.cur / prog.target) * 100);

    const item = document.createElement('div');
    item.className = `pass-row ${ready ? 'ready' : ''}`;
    item.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;font-weight:900;white-space:nowrap;">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;">🏆 ${b.title}</span>
          <span class="gold" style="flex-shrink:0;">+💎 ${b.reward}</span>
        </div>
        <div class="muted-xs" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${b.desc} (${Math.min(prog.cur, prog.target)}/${prog.target})</div>
        <div class="dps-track" style="margin-top:4px;"><div class="dps-fill" style="width:${pct.toFixed(0)}%"></div></div>
      </div>
      <button class="btn-mini ${ready ? 'gold-btn' : 'ghost-tool'}" ${ready ? '' : 'disabled'}>
        ${claimed ? '✅ 已领' : ready ? '领取' : '进行中'}
      </button>
    `;
    item.querySelector('button')!.addEventListener('click', () => {
      const liveProg = b.check(save);
      if (save.claimedBounties.includes(b.id) || liveProg.cur < liveProg.target) return;
      save.credits += b.reward;
      save.claimedBounties.push(b.id);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      renderBounties();
      updateTopBarAndDots();
    });
    list.appendChild(item);
  }
}

function renderGuide(): void {
  const synergies = [
    { icon: '🔥', name: '火焰子弹', req: '温压燃烧弹 + 枪械齐射', fx: '主枪子弹升级为烈焰弹，命中附带持续灼烧' },
    { icon: '⚡❄️', name: '超导冰雷', req: '干冰急冻弹 + 电磁雷击', fx: '雷击命中冰冻僵尸触发 +85% 范围冰爆' },
    { icon: '🚛', name: '双重装甲车', req: '装甲车碾压 Lv.3+', fx: '每次召唤双车齐发，Lv.5 觉醒三车钢铁洪流' },
    { icon: '🛰️⚡', name: '天基雷暴', req: '卫星离子炮 + 电磁雷击', fx: '离子光柱轰击时向周围 4 名僵尸扩散紫雷' },
    { icon: '💣🔥', name: '烈焰雷区', req: '集束地雷阵 + 温压燃烧弹', fx: '地雷引爆后原地留下 3 秒灼烧火海' },
    { icon: '🌪️🔥', name: '烈焰风暴', req: '旋风加农 + 温压燃烧弹', fx: '龙卷风进化为炽热火龙卷，绞杀伤害 +45% 并群体灼烧' },
    { icon: '☄️❄️', name: '极寒射线', req: '高能射线 + 干冰急冻弹', fx: '高能激光升级为冰霜射线，瞬间冰冻沿途全部僵尸 1.4 秒' },
    { icon: '🌀🔥', name: '烈焰电锯', req: '回旋锯刃 + 温压燃烧弹', fx: '合金锯刃进化为火焰锯轮，点燃沿途全员且伤害 +45%' },
    { icon: '🌌⚡', name: '虚空雷暴', req: '黑洞奇点 + 电磁雷击', fx: '黑洞坍缩瞬间向周围 5 名僵尸轰出连锁暗紫天雷' },
    { icon: '☄️🌌', name: '灭世陨星', req: '天火陨石雨 + 黑洞奇点', fx: '陨石砸落产生引力坍缩聚怪，并额外造成 +35% 范围爆发' },
    { icon: '⚡❄️', name: '极光瞬刃', req: '链式光刃 + 干冰急冻弹', fx: '弹射光刃每次斩击冰冻目标 1.2 秒并触发 +40% 碎冰增伤' },
    { icon: '☄️🛰️', name: '歼星轨道炮', req: '高能射线 + 卫星离子炮', fx: '激光加宽 40%、伤害 +35% 并在目标点触发金色冲击波爆破' },
    { icon: '🚛💣', name: '爆破战车', req: '装甲车碾压 + 集束地雷阵', fx: '重装战车碾压伤害 +30% 并沿途触发烈焰连环爆破' }
  ];
  const zombies = [
    { img: './assets/enemy_bat.webp', name: '✈️ 变异酸液飞蝠 🦇（低空飞行）', tip: '高空俯冲群飞怪，无视装甲车/地雷/未融合锯刃，弱雷击、旋风、加特林、狙击与无人机(+25%)' },
    { img: './assets/enemy_drone_enemy.webp', name: '✈️ 叛乱自爆蜂翼 💥（机械飞行）', tip: '高速飞行自爆无人机，免疫地面陷阱，撞墙造成高额爆破伤害，需对空火力优先拦截' },
    { img: './assets/enemy_wyvern.webp', name: '✈️ 深渊双足飞龙 🐉（空中精英）', tip: '自带护盾的空中重装精英，悬停中远程齐射双发虚空毒弹，用对空克制武器速破！' },
    { img: './assets/enemy_runner.webp', name: '普通行尸 / 疾跑丧尸 🏃', tip: '成群冲锋，适合用分裂弹、霰弹炮、旋风加农和装甲车清场' },
    { img: './assets/enemy_shieldbearer.webp', name: '铁桶重甲尸 / 防爆盾尸 🛡️', tip: '正面减免 45% 主枪普攻，用爆炸、雷电、破甲宝石或轨道穿甲狙克制' },
    { img: './assets/enemy_frostling.webp', name: '极寒冰尸 ❄️ / 自爆毒胖 🔥', tip: '冰尸冰冻免疫且弱火(+35%)；胖尸灼烧免疫且贴近自爆，需优先集火' },
    { img: './assets/enemy_healer.webp', name: '瘟疫萨满 💚 / 暗影死灵 ☠️', tip: '萨满周期群体回血，死灵持续召唤疾跑尸，务必优先点杀！' },
    { img: './assets/enemy_assassin.webp', name: '幽影刺客 ⚡ / 疾风潜行者 👻', tip: '自带 25% 普攻闪避并侧向闪现突进，镶嵌「真视星瞳晶」可彻底破闪避' },
    { img: './assets/enemy_juggernaut.webp', name: '重装泰坦 🛡️ / 酸液自爆虫 ☣️', tip: '重装泰坦免击退免眩晕且自带护盾；酸液虫毒免且死后留下腐蚀毒池' },
    { img: './assets/enemy_splitter.webp', name: '分裂体 🧬 / 酸液喷射尸 🧪', tip: '分裂体死亡一分为二；喷射尸中远程发射酸液弹，需及时清剿' },
    { img: './assets/enemy_bannerman.webp', name: '狂暴战旗手 🚩 / 折射护盾卫 💠 / 电磁干扰体 📡', tip: '战旗手群体加速；护盾卫周期55%减伤；干扰体免眩晕且降22%射速，优先集火！' },
    { img: './assets/zombie_boss.webp', name: '32 位章节尸王 Boss 👑（含 4 大主动技）', tip: '掌握红线激光扫射、半血狂暴冲锋、虚空传送门召唤、毒霜污染领域！首杀永久激活全伤 +2% 与防线 +40！' }
  ];

  const bossCount = save.defeatedBosses?.length || 0;
  const wepCount = save.unlockedWeapons?.length || 1;
  const codexDmgPct = bossCount * 2 + Math.max(0, wepCount - 1) * 4;
  const codexWallHp = bossCount * 40;
  const unlockedRelicsCount = RELICS.filter((r) => r.isUnlocked(save)).length;
  $('guide-content').innerHTML =
    `<div class="section-card" style="border-color:#38bdf8;margin-bottom:4px;">
      <div class="section-head" style="margin-bottom:3px;">
        <span>📖 图鉴收集永久属性</span>
        <span class="gold" style="font-size:11px;">全伤 +${codexDmgPct}% · 防线 +${codexWallHp}</span>
      </div>
      <div class="muted-xs">已击杀独立尸王：${bossCount}/${BOSS_ROSTER_16.length} · 已收集主武器：${wepCount}/${WEAPONS.length}</div>
    </div>` +
    `<div class="modal-tag" style="margin-top:2px;">🏺 末日神秘遗物 (${unlockedRelicsCount}/${RELICS.length} · 解锁即永久生效)</div>` +
    RELICS.map((r) => {
      const ok = r.isUnlocked(save);
      return `
      <div class="section-card" style="${ok ? 'border-color:#ffd43b;' : 'opacity:0.65;'}">
        <div class="section-head" style="margin-bottom:3px;">
          <span>${ok ? r.icon : '❓'} ${ok ? r.name : '神秘遗物'}</span>
          <span class="gold" style="font-size:10px;">${ok ? '✅ 已激活' : '🔒 未发现'}</span>
        </div>
        <div class="muted-xs">${ok ? r.effectDesc : `探索线索：${r.clue}`}</div>
      </div>`;
    }).join('') +
    `<div class="modal-tag" style="margin-top:6px;">🔫 四大主武器射程与专属特效</div>` +
    `<div class="section-card" style="border-color:rgba(56,189,248,0.45);display:flex;flex-direction:column;gap:4px;">
      <div class="muted-xs" style="color:#bae6fd;">• <strong>🔫 脉冲步枪（中远距）</strong>：28% 触发脉冲连击 +55% 伤害，击杀轰炸充能 +20%</div>
      <div class="muted-xs" style="color:#fed7aa;">• <strong>💥 爆裂霰弹炮（短距爆发）</strong>：5连散弹强力击退，贴近防线 +25% 伤害并附加灼烧</div>
      <div class="muted-xs" style="color:#67e8f9;">• <strong>⚙️ 电磁加特林（中距压制）</strong>：极速弹幕 +1 穿透，破盾 +35% 并附加电磁减速</div>
      <div class="muted-xs" style="color:#e9d5ff;">• <strong>🎯 轨道穿甲狙（全屏超远）</strong>：+4 穿透 +18% 暴击无视重甲，对精英/尸王 +25% 伤害</div>
      <div class="muted-xs" style="color:#fde047;">• <strong>⚔️ 20波闯关</strong>：7/14/20波三阶尸王；高难具更高攻压与韧性</div>
    </div>` +
    `<div class="modal-tag" style="margin-top:6px;">✈️ 陆空立体防线与对空克制</div>` +
    `<div class="section-card" style="border-color:rgba(125,211,252,0.45);display:flex;flex-direction:column;gap:4px;">
      <div class="muted-xs" style="color:#7dd3fc;">• <strong>✈️ 飞行单位</strong>（变异酸液飞蝠、叛乱自爆蜂翼、深渊双足飞龙、霜翼寒灵、电磁干扰体、浮空死灵）：高空浮行，<strong>无视地面技能</strong>（装甲车、集束地雷、未融合回旋锯刃）</div>
      <div class="muted-xs" style="color:#fef08a;">• <strong>🎯 对空克制 (+25% 伤害)</strong>：电磁雷击、旋风加农/烈焰风暴、卫星离子炮、电磁加特林、轨道穿甲狙、全部战术无人机</div>
      <div class="muted-xs" style="color:#fed7aa;">• <strong>🌀🔥 烈焰电锯</strong>：回旋锯刃融合温压燃烧弹后可升空斩击飞行怪；黑洞/龙卷风对重甲与精英有牵引抗性</div>
    </div>` +
    `<div class="modal-tag" style="margin-top:6px;">🔥❄️ 元素异常反应与抗性克制</div>` +
    `<div class="section-card" style="border-color:rgba(250,204,21,0.45);display:flex;flex-direction:column;gap:4px;">
      <div class="muted-xs" style="color:#fef08a;">• <strong>🔥❄️ 融化 (+28%)</strong>：火焰技能命中冰冻目标触发爆发</div>
      <div class="muted-xs" style="color:#a7f3d0;">• <strong>☣️⚡ 感电 (+25%)</strong>：雷电/光刃命中剧毒破甲目标触发传导</div>
      <div class="muted-xs" style="color:#7dd3fc;">• <strong>💥 破甲破抗 / 👁️ 真视破闪避</strong>：镶嵌「裂盾琥珀晶」无视护甲与火冰抗性，镶嵌「真视星瞳晶」克制潜行/刺客 25% 闪避</div>
    </div>` +
    `<div class="modal-tag" style="margin-top:6px;">⚡ 13 大核心融合羁绊配方</div>` +
    synergies
      .map(
        (s) => `
      <div class="section-card">
        <div class="section-head" style="margin-bottom:3px;"><span>${s.icon} ${s.name}</span><span class="gold" style="font-size:10px;">${s.req}</span></div>
        <div class="muted-xs">${s.fx}</div>
      </div>`
      )
      .join('') +
    `<div class="modal-tag" style="margin-top:6px;">🧟 僵尸军团图鉴</div>` +
    zombies
      .map(
        (z) => `
      <div class="section-card" style="display:flex;align-items:center;gap:9px;">
        <img src="${z.img}" style="width:42px;height:42px;object-fit:contain;flex-shrink:0;" />
        <div>
          <div style="font-weight:900;font-size:12px;">${z.name}</div>
          <div class="muted-xs">${z.tip}</div>
        </div>
      </div>`
      )
      .join('');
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

function refreshAllLobbyViews(): void {
  updateTopBarAndDots();
  if (activeTab === 'hero') renderWardrobe();
  else if (activeTab === 'battle') renderBattleView();
  else if (activeTab === 'gems') renderGems();
  else if (activeTab === 'base') renderShop();
  else renderRewards();
}

// Navigation Bar listeners
$('nav-hero').addEventListener('click', () => switchTab('hero'));
$('nav-battle').addEventListener('click', () => switchTab('battle'));
$('nav-gems').addEventListener('click', () => switchTab('gems'));
$('nav-base').addEventListener('click', () => switchTab('base'));
$('nav-rewards').addEventListener('click', () => switchTab('rewards'));

$('subtab-gem-bag').addEventListener('click', () => {
  activeGemSubtab = 'bag';
  renderGems();
});
$('subtab-market').addEventListener('click', () => {
  activeGemSubtab = 'market';
  renderGems();
});
$('btn-refresh-market').addEventListener('click', () => {
  if (save.credits < 50) {
    showToast('钻石不足，刷新黑市需要 💎50', true);
    return;
  }
  save.credits -= 50;
  save.marketBought = [];
  persistSave(save);
  sound.unlock();
  sound.playPickup(1.3);
  renderMarket();
  updateTopBarAndDots();
  showToast('🔄 黑市商品已全部补货刷新！');
});

$('subtab-gear').addEventListener('click', () => {
  activeBaseSubtab = 'gear';
  renderShop();
});
$('subtab-mastery').addEventListener('click', () => {
  activeBaseSubtab = 'mastery';
  renderShop();
});
$('subtab-talents').addEventListener('click', () => {
  activeBaseSubtab = 'talents';
  renderShop();
});
$('btn-reset-talents').addEventListener('click', () => {
  save.talents = {};
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playPickup(1.2);
  renderShop();
  updateTopBarAndDots();
  showToast('🔄 天赋点已全部免费返还！');
});
$('subtab-tech').addEventListener('click', () => {
  activeBaseSubtab = 'tech';
  renderShop();
});

$('btn-forge-best').addEventListener('click', () => {
  let forged = 0;
  const cmdCap = Math.min(GEAR_MAX_LEVEL, save.commanderLevel || 1);
  for (let guard = 0; guard < 80; guard++) {
    let pickId: (typeof GEAR_SLOTS)[number]['id'] | null = null;
    let lowestLv = Infinity;
    for (const g of GEAR_SLOTS) {
      const lv = save.gear[g.id] || 1;
      if (lv >= cmdCap) continue;
      if (lv < lowestLv && save.gold >= getGearUpgradeCost(lv)) {
        lowestLv = lv;
        pickId = g.id;
      }
    }
    if (!pickId) break;
    save.gold -= getGearUpgradeCost(save.gear[pickId] || 1);
    save.gear[pickId] = (save.gear[pickId] || 1) + 1;
    forged++;
  }
  if (forged > 0) {
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderShop();
    updateTopBarAndDots();
  } else {
    const allCapped = GEAR_SLOTS.every((g) => (save.gear[g.id] || 1) >= cmdCap);
    showToast(
      allCapped
        ? `装备已全部达到指挥官等级上限 Lv.${cmdCap}，升级指挥官后可继续锻造`
        : '金币不足，无法继续锻造',
      true
    );
  }
});

$('btn-mastery-best').addEventListener('click', () => {
  let upgraded = 0;
  for (let guard = 0; guard < 80; guard++) {
    let pickId: string | null = null;
    let lowestLv = Infinity;
    for (const sk of SKILL_MASTERY_LIST) {
      const lv = save.skillMastery[sk.id] || 0;
      if (lv >= SKILL_MASTERY_MAX) continue;
      if (lv < lowestLv && save.gold >= getSkillMasteryCost(lv)) {
        lowestLv = lv;
        pickId = sk.id;
      }
    }
    if (!pickId) break;
    const cur = save.skillMastery[pickId] || 0;
    save.gold -= getSkillMasteryCost(cur);
    save.skillMastery[pickId] = cur + 1;
    upgraded++;
  }
  if (upgraded > 0) {
    save.dailyQuests.upgrades = (save.dailyQuests.upgrades || 0) + upgraded;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderShop();
    updateTopBarAndDots();
    showToast(`🌟 已一键平衡专精升级 ${upgraded} 级！`);
  }
});

$('subtab-packs').addEventListener('click', () => {
  activeGemSubtab = 'packs';
  renderGems();
});

$('btn-auto-equip-gems').addEventListener('click', () => {
  const rank: Record<UpgradeRarity, number> = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
  const statWeight: Record<GemStatType, number> = {
    gunDmg: 8,
    cooldown: 7,
    armorBreak: 6,
    trueSight: 6,
    bossDmg: 5,
    critRate: 5,
    startPierce: 4,
    wallArmor: 3,
    wallKillHeal: 3
  };
  const scoreGem = (g: GemItem) =>
    rank[g.rarity] * 1000 + (g.stars || 0) * 350 + statWeight[g.stat] * 25 + Math.min(20, g.value * 0.2);
  const sorted = [...save.gems].sort((a, b) => scoreGem(b) - scoreGem(a));
  const picked: GemItem[] = [];
  const statCounts: Partial<Record<GemStatType, number>> = {};
  for (const g of sorted) {
    if (picked.length >= MAX_EQUIPPED_GEMS) break;
    const c = statCounts[g.stat] || 0;
    if (c < MAX_SAME_STAT_GEMS) {
      picked.push(g);
      statCounts[g.stat] = c + 1;
    }
  }
  save.equippedGemIds = picked.map((g) => g.uid);
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  renderGems();
  updateTopBarAndDots();
  showToast(`⚡ 已智能装配最强 ${picked.length} 颗核心宝石（同类上限 2 颗）！`);
});

$('btn-claim-all-rewards').addEventListener('click', () => {
  const pulledGems: GemItem[] = [];
  let claimedAny = false;
  for (const q of DAILY_QUEST_DEFS) {
    if (!save.dailyQuests.claimed.includes(q.id) && (save.dailyQuests[q.field] || 0) >= q.target) {
      save.dailyQuests.claimed.push(q.id);
      save.credits += q.diamonds;
      save.gold += q.gold;
      save.passXp += q.passXp;
      claimedAny = true;
    }
  }
  for (const t of BATTLE_PASS_TIERS) {
    if (save.passXp >= t.xpRequired && !save.claimedPassTiers.includes(t.tier)) {
      save.claimedPassTiers.push(t.tier);
      if (t.gold) save.gold += t.gold;
      if (t.diamonds) save.credits += t.diamonds;
      if (t.gemRarity) {
        const g = createGemByRarity(t.gemRarity);
        save.gems.unshift(g);
        pulledGems.push(g);
      }
      claimedAny = true;
    }
  }
  for (const b of BOUNTIES) {
    if (!save.claimedBounties.includes(b.id) && b.check(save).cur >= b.check(save).target) {
      save.claimedBounties.push(b.id);
      save.credits += b.reward;
      claimedAny = true;
    }
  }
  if (claimedAny) {
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    if (pulledGems.length > 0) showGachaModal(pulledGems);
    renderRewards();
    updateTopBarAndDots();
  }
});

$('subtab-dailyq').addEventListener('click', () => {
  activeRewardSubtab = 'dailyq';
  renderRewards();
});
$('subtab-pass').addEventListener('click', () => {
  activeRewardSubtab = 'pass';
  renderRewards();
});
$('subtab-bounty').addEventListener('click', () => {
  activeRewardSubtab = 'bounty';
  renderRewards();
});
$('subtab-guide').addEventListener('click', () => {
  activeRewardSubtab = 'guide';
  renderRewards();
});

// Gem Rarity Filter listeners (all 5 tiers + all)
(['all', 'mythic', 'legendary', 'epic', 'rare', 'common'] as const).forEach((f) => {
  $(`gf-${f}`).addEventListener('click', () => {
    gemFilter = f;
    renderGems();
  });
});

// Gem Gacha Odds Disclosure modal
$('btn-gem-odds').addEventListener('click', () => {
  $('gem-odds-modal').classList.remove('hidden');
});
$('btn-odds-close').addEventListener('click', () => {
  $('gem-odds-modal').classList.add('hidden');
});

// Patrol Claim
$('btn-claim-patrol').addEventListener('click', () => {
  const p = getPatrolAccumulated();
  if (p.gold <= 0 && p.diamonds <= 0) {
    showToast('巡逻队正在搜集物资，请稍后再来领取');
    return;
  }
  save.gold += p.gold;
  save.credits += p.diamonds;
  save.lastPatrolTime = Date.now();
  const cmdUp = addCommanderXp(save, Math.min(180, Math.floor(p.mins * 1.5)));
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  refreshAllLobbyViews();
  showToast(
    cmdUp.leveledUp > 0
      ? `🎉 指挥官升级至 Lv.${save.commanderLevel}！巡逻收获 💰+${(p.gold + cmdUp.bonusGold).toLocaleString()} · 💎+${cmdUp.bonusDia}`
      : `🚁 巡逻收获：💰 +${p.gold.toLocaleString()} · +${Math.min(180, Math.floor(p.mins * 1.5))} 指挥官XP`
  );
});

// Mode switchers
$('btn-prev-chapter').addEventListener('click', () => {
  activeChapter = activeChapter <= 1 ? CHAPTERS.length : activeChapter - 1;
  renderBattleView();
});
$('btn-next-chapter').addEventListener('click', () => {
  activeChapter = activeChapter >= CHAPTERS.length ? 1 : activeChapter + 1;
  renderBattleView();
});

$('btn-sweep-stage').addEventListener('click', () => {
  const diff = save.selectedDifficulty;
  const stars = save.clearedStages[getStageClearKey(save.selectedStage, diff)] || 0;
  if (stars < 3 || save.sweepLeft <= 0) return;
  const stage = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
  const diffMult = DIFFICULTIES[diff].rewardMult;
  const goldGain = Math.round((380 + stage.index * 85) * diffMult);
  save.sweepLeft--;
  save.gold += goldGain;
  save.passXp += Math.round(140 + stage.index * 5);
  const sweepXp = Math.round((110 + stage.index * 16) * diffMult);
  const cmdUp = addCommanderXp(save, sweepXp);
  save.dailyQuests.runs = (save.dailyQuests.runs || 0) + 1;
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  refreshAllLobbyViews();
  showToast(
    cmdUp.leveledUp > 0
      ? `🎉 指挥官升级至 Lv.${save.commanderLevel}！💰+${(goldGain + cmdUp.bonusGold).toLocaleString()} · 💎+${cmdUp.bonusDia}`
      : `⚡ 三星扫荡【${stage.name}】：💰+${goldGain.toLocaleString()} · +180 指挥官XP`
  );
});

$('mode-campaign').addEventListener('click', () => {
  save.selectedMode = 'campaign';
  persistSave(save);
  engine.updateSaveRef(save);
  renderBattleView();
});
$('mode-endless').addEventListener('click', () => {
  if (!isEndlessUnlocked()) {
    showToast('请先在闯关模式通关第 1 关解锁无尽模式！', true);
    return;
  }
  save.selectedMode = 'endless';
  persistSave(save);
  engine.updateSaveRef(save);
  renderBattleView();
});
$('mode-daily').addEventListener('click', () => {
  save.selectedMode = 'daily';
  persistSave(save);
  engine.updateSaveRef(save);
  renderBattleView();
});
$('mode-bossrush').addEventListener('click', () => {
  if ((save.commanderLevel || 1) < 5) {
    showToast('🔒 需指挥官达到 Lv.5 解锁【尸王讨伐】模式！', true);
    return;
  }
  save.selectedMode = 'bossrush';
  persistSave(save);
  engine.updateSaveRef(save);
  renderBattleView();
});
(['normal', 'hard', 'nightmare'] as DifficultyId[]).forEach((d) => {
  $(`diff-${d}`).addEventListener('click', () => {
    if (d === 'hard' && !(save.clearedStages.highway > 0)) {
      showToast('请先通关【普通·第1关】解锁困难难度！', true);
      return;
    }
    if (d === 'nightmare' && !(save.clearedStages.highway_hard > 0)) {
      showToast('请先通关【困难·第1关】解锁噩梦难度！', true);
      return;
    }
    save.selectedDifficulty = d;
    ensureValidSelectedStage(d, true);
    persistSave(save);
    engine.updateSaveRef(save);
    renderBattleView();
  });
});

// Pre-Battle Tactical Buff Chips
function syncPreBuffUI(): void {
  $('buff-air').classList.toggle('active', preBuffs.fullAir);
  $('buff-dmg').classList.toggle('active', preBuffs.dmgBoost);
  $('buff-wall').classList.toggle('active', preBuffs.wallBoost);
}
$('buff-air').addEventListener('click', () => {
  preBuffs.fullAir = !preBuffs.fullAir;
  syncPreBuffUI();
});
$('buff-dmg').addEventListener('click', () => {
  preBuffs.dmgBoost = !preBuffs.dmgBoost;
  syncPreBuffUI();
});
$('buff-wall').addEventListener('click', () => {
  preBuffs.wallBoost = !preBuffs.wallBoost;
  syncPreBuffUI();
});

// Play & Base Upgrade All
$('btn-play').addEventListener('click', () => {
  if (runStarting || engine.state === 'playing') return;
  if (save.selectedMode === 'campaign') {
    const selObj = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
    if (!isStageUnlocked(selObj.index, save.selectedDifficulty)) {
      ensureValidSelectedStage(save.selectedDifficulty, true);
      renderBattleView();
      showToast('🔒 该关卡尚未解锁，已自动切换至当前难度最高可挑战关卡', true);
      return;
    }
  }
  runStarting = true;
  window.setTimeout(() => {
    runStarting = false;
  }, 400);
  const count = (preBuffs.fullAir ? 1 : 0) + (preBuffs.dmgBoost ? 1 : 0) + (preBuffs.wallBoost ? 1 : 0);
  const totalCost = count * PREBUFF_COST;
  if (totalCost > 0) {
    if (save.gold < totalCost) {
      showToast(`金币不足！开启 ${count} 项战前芯片需要 💰${totalCost}`, true);
      return;
    }
    save.gold -= totalCost;
    persistSave(save);
    engine.updateSaveRef(save);
    updateTopBarAndDots();
  }
  const runBuffs = { ...preBuffs };
  gameoverModal.classList.add('hidden');
  levelupModal.classList.add('hidden');
  settingsModal.classList.add('hidden');
  engine.startNewRun(runBuffs);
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
      if (cost <= save.gold && cost < bestCost) {
        bestCost = cost;
        bestDef = def;
      }
    }
    if (!bestDef) break;
    save.gold -= bestCost;
    save.meta[bestDef.id] = (save.meta[bestDef.id] || 0) + 1;
    bought++;
  }
  if (bought > 0) {
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderShop();
    updateTopBarAndDots();
  }
});

// Gem Gacha, Merge & Salvage
$('btn-draw-free').addEventListener('click', async () => {
  const today = new Date().toISOString().slice(0, 10);
  if (adActionBusy) return;
  if (save.freeGemDrawDate === today) {
    showToast('今日免费广告单抽已领取，明天再来吧！');
    return;
  }
  const freeBtn = $<HTMLButtonElement>('btn-draw-free');
  adActionBusy = true;
  freeBtn.disabled = true;
  try {
    const adRes = await showRewardedVideoAd('sweep');
    if (!adRes.ok) {
      showToast(adRes.reason || '未完成视频观看', true);
      return;
    }
    if (save.freeGemDrawDate === today) return;
    save.freeGemDrawDate = today;
    save.dailyQuests.draws = (save.dailyQuests.draws || 0) + 1;
    const gem = drawGemWithPity();
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playLevelUp();
    showGachaModal([gem]);
    renderGems();
    updateTopBarAndDots();
  } finally {
    adActionBusy = false;
    freeBtn.disabled = save.freeGemDrawDate === new Date().toISOString().slice(0, 10);
  }
});

$('btn-draw-gem').addEventListener('click', () => {
  if (save.credits < GEM_DRAW_COST) return;
  save.credits -= GEM_DRAW_COST;
  save.dailyQuests.draws = (save.dailyQuests.draws || 0) + 1;
  const gem = drawGemWithPity();
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playLevelUp();
  showGachaModal([gem]);
  renderGems();
  updateTopBarAndDots();
});

$('btn-draw10-gem').addEventListener('click', () => {
  if (save.credits < GEM_DRAW10_COST) return;
  save.credits -= GEM_DRAW10_COST;
  save.dailyQuests.draws = (save.dailyQuests.draws || 0) + 10;
  const pulled: GemItem[] = [];
  for (let i = 0; i < 10; i++) pulled.push(drawGemWithPity());
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  showGachaModal(pulled);
  renderGems();
  updateTopBarAndDots();
});

$('btn-gacha-close').addEventListener('click', () => gachaModal.classList.add('hidden'));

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
      (g) => g.rarity === r && !save.equippedGemIds.includes(g.uid) && !save.lockedGemIds.includes(g.uid)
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
    selectedGemUid = null;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderGems();
    updateTopBarAndDots();
    showToast(`✨ 三合一成功！合成 ${mergedCount} 颗更高品质核心宝石！`);
  } else {
    showToast('需要 3 颗未镶嵌且未锁定的同品质宝石才可三合一', true);
  }
});

// Unified Gem Salvage / Smelt Rates (strictly < 100 fire & < draw cost so zero infinite loop!)
const GEM_SMELT_RATES: Record<UpgradeRarity, { dia: number; gold: number; fire: number }> = {
  common: { dia: 5, gold: 60, fire: 5 },
  rare: { dia: 12, gold: 150, fire: 12 },
  epic: { dia: 25, gold: 320, fire: 24 },
  legendary: { dia: 50, gold: 700, fire: 45 },
  mythic: { dia: 80, gold: 1500, fire: 65 }
};

function getSmeltCandidates(): GemItem[] {
  return save.gems.filter((g) => {
    if (save.equippedGemIds.includes(g.uid) || save.lockedGemIds.includes(g.uid)) return false;
    return !!smeltSelection[g.rarity];
  });
}

function renderSmeltModal(): void {
  const charge = save.smeltCharge || 0;
  $('smelt-charge-text').textContent = `${charge} / 100`;
  $('smelt-charge-fill').style.width = `${Math.min(100, charge)}%`;

  const statBox = $('smelt-stat-picks');
  statBox.innerHTML = '';
  (['gunDmg', 'cooldown', 'critRate', 'bossDmg', 'startPierce', 'wallArmor', 'wallKillHeal', 'armorBreak', 'trueSight'] as GemStatType[]).forEach(
    (st) => {
      const m = GEM_STAT_META[st];
      const b = document.createElement('button');
      b.className = `gf-pill ${selectedSmeltStat === st ? 'active' : ''}`;
      b.textContent = `${m.icon}${m.short}`;
      b.addEventListener('click', () => {
        selectedSmeltStat = st;
        renderSmeltModal();
      });
      statBox.appendChild(b);
    }
  );

  const mythicBtn = $<HTMLButtonElement>('btn-smelt-mythic');
  mythicBtn.disabled = charge < 100;
  mythicBtn.textContent =
    charge >= 100
      ? `👑 100炉火锻造【典藏·${GEM_STAT_META[selectedSmeltStat].short}】`
      : `👑 炉火满100定向锻造 (${charge}/100)`;

  (['common', 'rare', 'epic', 'legendary', 'mythic'] as const).forEach((r) => {
    $(`sm-${r}`).classList.toggle('active', smeltSelection[r]);
  });

  const cands = getSmeltCandidates();
  let sumDia = 0;
  let sumGold = 0;
  let sumFire = 0;
  for (const g of cands) {
    const rate = GEM_SMELT_RATES[g.rarity];
    sumDia += rate.dia;
    sumGold += rate.gold;
    sumFire += rate.fire;
  }
  $('smelt-preview').textContent =
    cands.length > 0
      ? `将熔炼 ${cands.length} 颗 · 返还 +💎${sumDia} +💰${sumGold} · 🔥炉火 +${sumFire}`
      : '当前勾选品质无可熔炼宝石（已跳过已装与🔒锁定）';
  $<HTMLButtonElement>('btn-do-smelt').disabled = cands.length === 0;
}

$('btn-open-smelt').addEventListener('click', () => {
  renderSmeltModal();
  smeltModal.classList.remove('hidden');
});
$('btn-smelt-close').addEventListener('click', () => smeltModal.classList.add('hidden'));

(['common', 'rare', 'epic', 'legendary', 'mythic'] as const).forEach((r) => {
  $(`sm-${r}`).addEventListener('click', () => {
    smeltSelection[r] = !smeltSelection[r];
    renderSmeltModal();
  });
});

function formatStatTokensHtml(text: string): string {
  return text
    .split(/\s*·\s*/)
    .filter(Boolean)
    .map((seg) => `<span class="stat-tok">${seg.trim()}</span>`)
    .join(' · ');
}

function formatCompactLine(raw: string): string {
  return raw
    .replace(/\s+([+-]\d)/g, '$1')
    .replace(/([延长|回复|触发|造成])\s+(\d)/g, '$1$2')
    .replace(/每\s+(\d+(?:\.\d+)?)\s*秒/g, '每$1秒');
}

function formatCompactHeroPassive(raw: string): string {
  return formatCompactLine(raw)
    .replace(/^开局自带/, '自带')
    .replace(/\s*Lv\.1/g, '')
    .replace(/，/g, ' · ')
    .replace(/防线最大血量/g, '防线血量')
    .replace(/火焰与爆炸伤害/g, '火爆伤')
    .replace(/全武器与技能伤害/g, '全伤害')
    .replace(/冰霜与暴击伤害/g, '冰/暴伤')
    .replace(/陨石与火焰伤害/g, '陨石/火伤')
    .replace(/主枪射速/g, '射速')
    .replace(/主枪穿透/g, '穿透')
    .replace(/暴击率/g, '暴击')
    .replace(/暴击伤害/g, '暴伤')
    .replace(/全技能冷却/g, '冷却')
    .replace(/技能冷却/g, '冷却')
    .replace(/全技能伤害/g, '技能伤')
    .replace(/光刃伤害/g, '光刃伤')
    .replace(/光束伤害/g, '光束伤')
    .replace(/命中附加3秒剧毒破甲（受击易伤\+18%）/g, '附3秒剧毒破甲(易伤+18%)');
}

function formatCompactSkinBonus(raw: string): string {
  return formatCompactLine(raw)
    .replace(/^【[^】]+】\s*/, '')
    .replace(/全武器与技能伤害/g, '全伤');
}

// Wardrobe Modal (12 Heroes, 72 Hero Skins, 8 Active Battle Pets + 24 Skins & 8 Tactical Drones)
function renderWardrobe(): void {
  $('wd-tab-heroes').classList.toggle('active', activeWardrobeTab === 'heroes');
  $('wd-tab-pets').classList.toggle('active', activeWardrobeTab === 'pets');
  $('wd-tab-drones').classList.toggle('active', activeWardrobeTab === 'drones');
  const list = $('wardrobe-list');
  list.innerHTML = '';

  // Global Wardrobe Collection Bonus Math (synced 1:1 with CanvasEngine!)
  const ownedHeroSkins = HERO_SKINS.filter((s) => s.cost > 0 && (save.unlockedSkins || []).includes(s.id)).length;
  const totalHeroSkins = HERO_SKINS.filter((s) => s.cost > 0).length;
  const ownedPetSkins = save.unlockedPetSkins?.length || 0;
  const wdOwnedCount =
    ownedHeroSkins +
    ownedPetSkins +
    Math.max(0, (save.unlockedPets?.length || 1) - 1) +
    Math.max(0, (save.unlockedDrones?.length || 1) - 1);
  const wdBonusPct = Math.min(36, wdOwnedCount * 0.6);

  if (activeWardrobeTab === 'drones') {
    const curCmdLv = save.commanderLevel || 1;
    if (!previewDroneId || !DRONES.some((x) => x.id === previewDroneId)) previewDroneId = save.equippedDrone;
    const dIdx = Math.max(0, DRONES.findIndex((x) => x.id === previewDroneId));
    const d = DRONES[dIdx];
    const owned = save.unlockedDrones.includes(d.id);
    const eq = save.equippedDrone === d.id;
    const lv = save.droneLevels?.[d.id] || 1;
    const upCost = getDroneUpgradeCost(lv);
    const lvLocked = !owned && curCmdLv < d.unlockCmdLv;
    const canBuy = !lvLocked && (d.costDiamonds > 0 ? save.credits >= d.costDiamonds : save.gold >= d.costGold);
    const priceLabel = lvLocked
      ? `🔒 需 Lv.${d.unlockCmdLv}`
      : d.costDiamonds > 0
        ? `💎${d.costDiamonds} 解锁`
        : `💰${d.costGold.toLocaleString()} 解锁`;

    const curChip = save.droneChip || 'hunter';
    const chips: { id: 'hunter' | 'swarm' | 'guardian'; icon: string; name: string; short: string; desc: string }[] = [
      { id: 'hunter', icon: '🎯', name: '斩首芯片', short: '斩首', desc: '优先锁Boss/精英 · 首领精英伤+30%' },
      { id: 'swarm', icon: '🌪️', name: '清潮芯片', short: '清潮', desc: '优先锁近墙小怪 · 无人机攻速+20%' },
      { id: 'guardian', icon: '🛡️', name: '护卫芯片', short: '护卫', desc: '每6秒拦截火球/酸液 · 防线回血+1.5%' }
    ];
    const activeChipDef = chips.find((c) => c.id === curChip) || chips[0];

    const prevD = DRONES[(dIdx - 1 + DRONES.length) % DRONES.length];
    const nextD = DRONES[(dIdx + 1) % DRONES.length];
    const dSysLocked = curCmdLv < 8;
    const droneBaseDmg = 24 + lv * 12;
    const dStage = document.createElement('div');
    dStage.className = 'wardrobe-stage hero-full-stage';
    dStage.style.background = `radial-gradient(circle at 50% 38%, ${d.color}40 0%, rgba(15,23,48,0.88) 54%, rgba(8,13,28,0.98) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px)`;
    dStage.style.borderColor = d.color;
    dStage.innerHTML = `
      <div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:6px;white-space:nowrap;">
        <span style="font-size:15px;font-weight:900;min-width:0;overflow:hidden;text-overflow:ellipsis;">${d.icon} ${d.name} <span class="muted-xs">(${dIdx + 1}/${DRONES.length})</span></span>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <span class="gold" style="font-size:11px;font-weight:900;">${owned ? `Lv.${lv}/${DRONE_MAX_LEVEL}` : '未解锁'}</span>
          <button id="btn-drone-pure-preview" type="button" class="pure-preview-btn" title="全屏无遮挡纯净鉴赏" aria-label="全屏无遮挡纯净鉴赏">⛶</button>
        </div>
      </div>
      <div class="stage-arena">
        <div class="stage-halo-ring" style="width:154px;height:154px;border-color:${d.color}55;box-shadow:0 0 28px ${d.color}33;"></div>
        <button id="btn-dr-prev" class="stage-arrow-btn left" title="${prevD.name}">◀</button>
        <img src="./assets/${d.id}.webp" alt="${d.name}" class="wardrobe-stage-img" style="z-index:2;" />
        <button id="btn-dr-next" class="stage-arrow-btn right" title="${nextD.name}">▶</button>
      </div>
      <div class="stage-orb-bar" id="drone-chip-rail" style="padding:3px 6px;"></div>
      <div class="wardrobe-stat-box floating-minimal">
        <div class="wardrobe-stat-line gold-accent">武器【${d.skillName}】：${formatCompactLine(d.skillDesc)}</div>
        <div class="wardrobe-stat-line sky-accent">${formatStatTokensHtml(`芯片【${activeChipDef.icon}${activeChipDef.name}】· ${activeChipDef.desc}`)}</div>
        <div class="wardrobe-stat-line muted-accent">${formatStatTokensHtml(`光环：${formatCompactLine(d.bonusDesc)} · 火力基伤${droneBaseDmg}`)}</div>
      </div>
      <div style="width:100%;display:grid;grid-template-columns:${!dSysLocked && owned && lv < DRONE_MAX_LEVEL ? '1fr 1fr' : '1fr'};gap:6px;">
        <button id="btn-stage-dr-eq" class="btn-mini ${dSysLocked ? 'ghost-tool' : eq ? 'ghost-tool' : owned ? 'sky-tool' : 'gold-btn'}" style="padding:5px 8px;font-size:11.5px;" ${dSysLocked || (!owned && !canBuy) ? 'disabled' : ''}>
          ${dSysLocked ? '🔒 指挥官 Lv.8 开启无人机系统' : eq ? '⏸ 取消参战' : owned ? '🛸 部署出战' : priceLabel}
        </button>
        ${!dSysLocked && owned && lv < DRONE_MAX_LEVEL ? `<button id="btn-stage-dr-up" class="btn-mini gold-btn" style="padding:5px 8px;font-size:11.5px;" title="升级无人机武器火力：每级基础火力伤 +12，战力 +55" ${save.gold < upCost ? 'disabled' : ''}>升级+12伤 💰${upCost.toLocaleString()}</button>` : ''}
      </div>
    `;
    const goPrevD = () => {
      previewDroneId = prevD.id;
      droneCodexPage = Math.floor(((dIdx - 1 + DRONES.length) % DRONES.length) / 4);
      renderWardrobe();
    };
    const goNextD = () => {
      previewDroneId = nextD.id;
      droneCodexPage = Math.floor(((dIdx + 1) % DRONES.length) / 4);
      renderWardrobe();
    };
    dStage.querySelector('#btn-drone-pure-preview')!.addEventListener('click', (e) => {
      e.stopPropagation();
      openPurePreview('drones');
    });
    dStage.querySelector('#btn-dr-prev')!.addEventListener('click', () => { sound.unlock(); sound.playPickup(1.05); goPrevD(); });
    dStage.querySelector('#btn-dr-next')!.addEventListener('click', () => { sound.unlock(); sound.playPickup(1.15); goNextD(); });
    attachStageSwipe(dStage, goPrevD, goNextD);

    const chipRail = dStage.querySelector('#drone-chip-rail')!;
    for (const ch of chips) {
      const isAct = curChip === ch.id;
      const orb = document.createElement('button');
      orb.className = `stage-orb-pill ${isAct ? 'active' : ''}`;
      orb.title = `${ch.name}：${ch.desc}`;
      orb.innerHTML = `<span style="font-size:12px;">${ch.icon}</span><span>${ch.short}芯片</span>`;
      orb.addEventListener('click', () => {
        if (curChip === ch.id) return;
        save.droneChip = ch.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playPickup(1.2);
        renderWardrobe();
        showToast(`🛸 已切换无人机战术芯片：${ch.icon} ${ch.name}`);
      });
      chipRail.appendChild(orb);
    }
    dStage.querySelector('#btn-stage-dr-eq')!.addEventListener('click', () => {
      if (eq) {
        save.equippedDrone = 'none';
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playPickup(0.85);
        showToast(`🛸 已取消【${d.name}】参战（休息中）`);
        renderWardrobe();
        refreshAllLobbyViews();
        return;
      }
      const applyDrone = () => {
        const alreadyOwned = save.unlockedDrones.includes(d.id);
        if (!alreadyOwned) {
          const affordNow = d.costDiamonds > 0 ? save.credits >= d.costDiamonds : save.gold >= d.costGold;
          if (!affordNow) return;
          if (d.costDiamonds > 0) save.credits -= d.costDiamonds;
          else save.gold -= d.costGold;
          save.unlockedDrones.push(d.id);
          save.droneLevels[d.id] = 1;
          showToast(`🛸 解锁并部署战术无人机：${d.name}！`);
        }
        save.equippedDrone = d.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderWardrobe();
        refreshAllLobbyViews();
      };
      if (!owned && d.costDiamonds >= 500) {
        if (!canBuy) return;
        openConfirmModal({
          tag: '无人机解锁确认',
          title: `🛸 确认解锁【${d.name}】？`,
          desc: `将消耗 💎${d.costDiamonds.toLocaleString()} 解锁并部署该无人机（图鉴永久全伤 +0.6%）。`,
          confirmText: `确认解锁 💎${d.costDiamonds}`,
          onConfirm: applyDrone
        });
        return;
      }
      applyDrone();
    });
    const dUpBtn = dStage.querySelector('#btn-stage-dr-up');
    if (dUpBtn) {
      dUpBtn.addEventListener('click', () => {
        if (save.gold < upCost || lv >= DRONE_MAX_LEVEL) return;
        save.gold -= upCost;
        save.droneLevels[d.id] = lv + 1;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playLevelUp();
        renderWardrobe();
        updateTopBarAndDots();
        showToast(`🛸 ${d.name} 升至 Lv.${lv + 1}！火力基伤 ${droneBaseDmg} → ${droneBaseDmg + 12} (+12) · 战力 +55`);
      });
    }
    list.appendChild(dStage);

    // Drone Dedicated Codex Progress + Single-Row 4-Card Paged Strip (◀ 4 Cards ▶)
    const dPageCount = Math.ceil(DRONES.length / 4);
    droneCodexPage = ((droneCodexPage % dPageCount) + dPageCount) % dPageCount;
    const droneCodex = document.createElement('div');
    droneCodex.className = 'wd-codex-card';
    const dPct = Math.min(100, (save.unlockedDrones.length / DRONES.length) * 100);
    droneCodex.innerHTML = `
      <div class="wd-codex-head">
        <span style="color:#fef08a;">🛸 无人机 ${save.unlockedDrones.length}/${DRONES.length} <span style="opacity:0.75;font-weight:700;">(${droneCodexPage + 1}/${dPageCount}页)</span></span>
        <span style="color:#38bdf8;" title="全图鉴收集上限 +36%">图鉴全伤 +${wdBonusPct.toFixed(1)}%</span>
      </div>
      <div class="wd-codex-bar"><div class="wd-codex-bar-fill" style="width:${dPct.toFixed(1)}%;"></div></div>
      <div class="wd-codex-pager">
        <button id="btn-dcodex-prev" class="wd-codex-nav-btn" aria-label="上一页">◀</button>
        <div class="wd-codex-grid cols-4" id="drone-codex-grid"></div>
        <button id="btn-dcodex-next" class="wd-codex-nav-btn" aria-label="下一页">▶</button>
      </div>
    `;
    const flipDPage = (dir: number) => {
      droneCodexPage = (droneCodexPage + dir + dPageCount) % dPageCount;
      sound.unlock();
      sound.playPickup(dir > 0 ? 1.12 : 1.04);
      renderWardrobe();
    };
    droneCodex.querySelector('#btn-dcodex-prev')!.addEventListener('click', () => flipDPage(-1));
    droneCodex.querySelector('#btn-dcodex-next')!.addEventListener('click', () => flipDPage(1));
    attachStageSwipe(droneCodex, () => flipDPage(-1), () => flipDPage(1));
    const dGrid = droneCodex.querySelector('#drone-codex-grid')!;
    for (const dr of DRONES.slice(droneCodexPage * 4, droneCodexPage * 4 + 4)) {
      const isOwned = save.unlockedDrones.includes(dr.id);
      const isEq = save.equippedDrone === dr.id;
      const isSel = d.id === dr.id;
      const cell = document.createElement('button');
      cell.className = `wd-codex-cell ${isOwned ? 'owned' : 'locked'} ${isSel ? 'selected' : ''}`;
      cell.innerHTML = `
        <img src="./assets/${dr.id}.webp" alt="${dr.name}" />
        <span class="wd-codex-name">${dr.name}</span>
        ${isEq ? '<span class="wd-codex-tag eq">战</span>' : !isOwned ? '<span class="wd-codex-tag lock">🔒</span>' : ''}
      `;
      cell.addEventListener('click', () => {
        if (previewDroneId === dr.id) return;
        previewDroneId = dr.id;
        sound.unlock();
        sound.playPickup(1.1);
        renderWardrobe();
      });
      dGrid.appendChild(cell);
    }
    list.appendChild(droneCodex);
    return;
  }

  if (activeWardrobeTab === 'heroes') {
    const curCmdLv = save.commanderLevel || 1;
    if (!previewHeroId || !HEROES.some((x) => x.id === previewHeroId)) previewHeroId = save.selectedHero;
    const h = HEROES.find((x) => x.id === previewHeroId) || HEROES[0];
    const heroSkins = HERO_SKINS.filter((s) => s.heroId === h.id);
    const equippedSkin = getEquippedSkinForHero(h.id, save.equippedSkinsByHero);
    if (!previewSkinId || !heroSkins.some((s) => s.id === previewSkinId)) previewSkinId = equippedSkin.id;
    const curSk = heroSkins.find((s) => s.id === previewSkinId) || equippedSkin;
    const ownedHero = save.unlockedHeroes.includes(h.id);
    const eqHero = save.selectedHero === h.id;
    const lvLocked = !ownedHero && curCmdLv < h.unlockCmdLv;
    const skOwned = curSk.cost === 0 || save.unlockedSkins.includes(curSk.id);
    const skEq = equippedSkin.id === curSk.id;

    const curIdx = HEROES.findIndex((x) => x.id === h.id);
    const prevHero = HEROES[(curIdx - 1 + HEROES.length) % HEROES.length];
    const nextHero = HEROES[(curIdx + 1) % HEROES.length];
    const backSpritePath = curSk.battleBackSprite || `assets/hero_${h.id}_back.webp`;
    const isMythicPoster = Boolean(curSk.fullPoster && !previewBackView);
    const stageImgSrc = previewBackView ? backSpritePath : (curSk.sprite || h.sprite);
    const stagePoster = curSk.fullPoster || HERO_POSTERS[h.id] || HERO_POSTERS.vanguard;
    const tierBadgeHtml =
      curSk.cost === 0
        ? ''
        : curSk.tier === 'collector'
          ? '<span class="skin-tier-badge collector">👑 至臻典藏</span>'
          : curSk.tier === 'mythic'
            ? '<span class="skin-tier-badge mythic">❤️ 神话</span>'
            : curSk.tier === 'legendary'
              ? '<span class="skin-tier-badge legendary">🧡 传说</span>'
              : curSk.tier === 'epic'
                ? '<span class="skin-tier-badge epic">💜 史诗</span>'
                : '<span class="skin-tier-badge classic">🔷 经典</span>';
    const skReqLv = curSk.unlockCmdLv || 1;
    const skLvLocked = !skOwned && (save.commanderLevel || 1) < skReqLv;
    const stage = document.createElement('div');
    stage.className = `wardrobe-stage hero-full-stage ${curSk.tier === 'collector' || curSk.tier === 'mythic' ? 'mythic-stage' : ''}`;
    stage.style.borderColor = curSk.haloColor;
    stage.style.background = isMythicPoster
      ? '#0a1022'
      : `radial-gradient(circle at 50% 38%, ${curSk.haloColor}44 0%, rgba(15,23,48,0.88) 54%, rgba(8,13,28,0.98) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px)`;
    const tierBgPath =
      curSk.cost === 0
        ? './assets/bg_tier_default.webp'
        : curSk.tier === 'mythic'
          ? './assets/bg_tier_mythic.webp'
          : curSk.tier === 'legendary'
            ? './assets/bg_tier_leg.webp'
            : curSk.tier === 'epic'
              ? './assets/bg_tier_epic.webp'
              : './assets/bg_tier_classic.webp';
    const heroSkinBtnLabel = !ownedHero
      ? '🔒 先解锁英雄'
      : skEq
        ? '✅ 皮肤已穿戴'
        : skLvLocked
          ? `🔒 皮肤Lv.${skReqLv}`
          : skOwned
            ? '🎭 穿戴该皮肤'
            : `💎${curSk.cost} 解锁皮肤`;
    const heroSkinBtnCls = !ownedHero || skEq || skLvLocked ? 'ghost-tool' : skOwned ? 'sky-tool' : 'gold-btn';
    const heroSkinBtnDisabled = !ownedHero || skEq || skLvLocked ? 'disabled' : '';
    const heroEqBtnLabel = eqHero
      ? '✅ 英雄出战中'
      : lvLocked
        ? `🔒 英雄需 Lv.${h.unlockCmdLv}`
        : ownedHero
          ? '🦸 出战该英雄'
          : `💎${h.unlockCost} 解锁并出战`;
    const heroEqBtnCls = eqHero || lvLocked ? 'ghost-tool' : ownedHero ? 'sky-tool' : 'gold-btn';
    const heroEqBtnDisabled = eqHero || lvLocked ? 'disabled' : '';
    const heroBottomActionHtml = !skEq
      ? eqHero
        ? `<button id="btn-stage-skin-eq" class="btn-mini ${heroSkinBtnCls}" style="width:100%;padding:5px 8px;font-size:11.5px;" ${heroSkinBtnDisabled}>${heroSkinBtnLabel}</button>`
        : `<div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button id="btn-stage-hero-eq" class="btn-mini ${heroEqBtnCls}" style="padding:5px 6px;font-size:11.5px;" ${heroEqBtnDisabled}>${heroEqBtnLabel}</button>
            <button id="btn-stage-skin-eq" class="btn-mini ${heroSkinBtnCls}" style="padding:5px 6px;font-size:11.5px;" ${heroSkinBtnDisabled}>${heroSkinBtnLabel}</button>
          </div>`
      : `<button id="btn-stage-hero-eq" class="btn-mini ${heroEqBtnCls}" style="width:100%;padding:5px 8px;font-size:11.5px;" ${heroEqBtnDisabled}>${heroEqBtnLabel}</button>`;
    const posterLayersHtml = isMythicPoster
      ? `<img src="./${stagePoster}" class="mythic-bg-img" alt="${curSk.name}" /><div class="mythic-bg-vignette"></div>`
      : `<img src="${tierBgPath}" class="tier-stage-bg" alt="" onerror="this.style.display='none'" /><div class="tier-stage-vignette"></div>`;
    stage.innerHTML = `
      ${posterLayersHtml}
      <div style="width:100%;display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
        <div style="min-width:0;flex:1;">
          <div style="font-size:15.5px;font-weight:900;text-shadow:0 2px 8px rgba(0,0,0,0.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${h.icon} ${h.name} <span style="font-size:10.5px;color:#bae6fd;font-weight:800;">· ${h.title} (${curIdx + 1}/${HEROES.length})</span></div>
          <div style="font-size:10.5px;color:#fef08a;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${curSk.icon} ${curSk.name}${tierBadgeHtml}</div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <button id="btn-hero-pure-preview" type="button" class="pure-preview-btn" title="全屏无遮挡纯净鉴赏" aria-label="全屏无遮挡纯净鉴赏">⛶</button>
          <button id="btn-toggle-view-angle" class="view-angle-seg" style="flex-shrink:0;" title="切换正面立绘与战斗背身">
            <span class="${!previewBackView ? 'on' : ''}">正面</span>
            <span class="${previewBackView ? 'on' : ''}">背身</span>
          </button>
        </div>
      </div>
      <div class="stage-arena has-right-rail">
        ${isMythicPoster ? '' : `<div class="stage-halo-ring" style="border-color:${curSk.haloColor}55;box-shadow:0 0 32px ${curSk.haloColor}33, inset 0 0 22px ${curSk.haloColor}22;"></div>`}
        ${isMythicPoster ? '<div style="width:176px;height:176px;pointer-events:none;"></div>' : `<img id="hero-stage-sprite" src="./${stageImgSrc}" alt="${h.name}" class="wardrobe-stage-img" style="z-index:2;" />`}
        <div class="skin-rail-vertical" id="hero-skin-rail"></div>
      </div>
      <div class="wardrobe-stat-box floating-minimal">
        <div class="wardrobe-stat-line primary">${formatStatTokensHtml(formatCompactHeroPassive(h.passiveDesc))}</div>
        <div class="wardrobe-stat-line gold-accent">${formatStatTokensHtml(`皮肤加成：${formatCompactSkinBonus(curSk.bonusDesc)}`)}</div>
      </div>
      ${heroBottomActionHtml}
    `;
    const goPrevHero = () => {
      previewHeroId = prevHero.id;
      previewSkinId = getEquippedSkinForHero(prevHero.id, save.equippedSkinsByHero).id;
      heroCodexPage = Math.floor(((curIdx - 1 + HEROES.length) % HEROES.length) / 4);
      renderWardrobe();
    };
    const goNextHero = () => {
      previewHeroId = nextHero.id;
      previewSkinId = getEquippedSkinForHero(nextHero.id, save.equippedSkinsByHero).id;
      heroCodexPage = Math.floor(((curIdx + 1) % HEROES.length) / 4);
      renderWardrobe();
    };
    attachStageSwipe(stage, goPrevHero, goNextHero);

    const hSkinRail = stage.querySelector('#hero-skin-rail')!;
    for (const sk of heroSkins) {
      const isAct = curSk.id === sk.id;
      const isEq = equippedSkin.id === sk.id;
      const tierCls = sk.cost === 0 ? 'tier-default' : `tier-${sk.tier || 'classic'}`;
      const orb = document.createElement('button');
      orb.className = `skin-avatar-btn ${isAct ? 'active' : ''}`;
      orb.title = `${sk.name}：${sk.bonusDesc}`;
      const shortSkinName = sk.name.replace(/·典藏$/, '').slice(0, 5);
      orb.innerHTML = `
        <div class="skin-avatar-ring ${tierCls}">
          <img src="./${sk.sprite || h.sprite}" alt="${shortSkinName}" style="object-fit:${sk.fullPoster ? 'cover' : 'contain'};object-position:${sk.fullPoster ? 'center 30%' : 'center'};" />
          ${ownedHero && isEq ? '<span class="skin-avatar-check">✓</span>' : ''}
        </div>
      `;
      orb.addEventListener('click', () => {
        previewSkinId = sk.id;
        sound.unlock();
        sound.playPickup(1.15);
        renderWardrobe();
      });
      hSkinRail.appendChild(orb);
    }
    stage.querySelector('#btn-hero-pure-preview')!.addEventListener('click', (e) => {
      e.stopPropagation();
      openPurePreview('heroes');
    });
    stage.querySelector('#btn-toggle-view-angle')!.addEventListener('click', () => {
      previewBackView = !previewBackView;
      sound.unlock();
      sound.playPickup(1.08);
      // Zero-flicker in-place sprite swap when background stays identical (no DOM rebuild, zero background jump!)
      const spriteEl = stage.querySelector('#hero-stage-sprite') as HTMLImageElement | null;
      if (!curSk.fullPoster && spriteEl) {
        spriteEl.src = `./${previewBackView ? backSpritePath : (curSk.sprite || h.sprite)}`;
        const segSpans = stage.querySelectorAll('#btn-toggle-view-angle span');
        if (segSpans.length === 2) {
          segSpans[0].classList.toggle('on', !previewBackView);
          segSpans[1].classList.toggle('on', previewBackView);
        }
        return;
      }
      renderWardrobe();
    });
    const heroEqBtn = stage.querySelector('#btn-stage-hero-eq');
    if (heroEqBtn) heroEqBtn.addEventListener('click', () => {
      if (eqHero || lvLocked) return;
      const applyHero = () => {
        if (!save.unlockedHeroes.includes(h.id)) {
          if (save.credits < h.unlockCost) {
            showToast(`需通关第 ${h.unlockStageIndex} 关或消耗 💎${h.unlockCost} 解锁【${h.name}】`, true);
            return;
          }
          save.credits -= h.unlockCost;
          save.unlockedHeroes.push(h.id);
          showToast(`🦸 解锁并出战新英雄：${h.name}！`);
        }
        save.selectedHero = h.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderWardrobe();
        refreshAllLobbyViews();
      };
      if (!ownedHero && h.unlockCost >= 500) {
        if (save.credits < h.unlockCost) {
          showToast(`需通关第 ${h.unlockStageIndex} 关或消耗 💎${h.unlockCost} 解锁【${h.name}】`, true);
          return;
        }
        openConfirmModal({
          tag: '英雄招募确认',
          title: `🦸 确认解锁【${h.name}】？`,
          desc: `将消耗 💎${h.unlockCost.toLocaleString()} 解锁并立即出战该英雄。`,
          confirmText: `确认解锁 💎${h.unlockCost}`,
          onConfirm: applyHero
        });
        return;
      }
      applyHero();
    });
    const skinEqBtn = stage.querySelector('#btn-stage-skin-eq');
    if (skinEqBtn) skinEqBtn.addEventListener('click', () => {
      if (skEq) return;
      const applyHeroSkin = () => {
        if (curSk.cost > 0 && !save.unlockedSkins.includes(curSk.id)) {
          if (save.credits < curSk.cost) {
            showToast(`需要 💎${curSk.cost} 解锁【${h.name}】专属皮肤【${curSk.name}】`, true);
            return;
          }
          save.credits -= curSk.cost;
          save.unlockedSkins.push(curSk.id);
          showToast(`🎭 解锁【${h.name}】专属皮肤：${curSk.name}！`);
        }
        if (!save.equippedSkinsByHero) {
          save.equippedSkinsByHero = {
            vanguard: 'vanguard_default',
            pyro: 'pyro_default',
            frost: 'frost_default',
            void: 'void_default',
            valkyrie: 'valkyrie_default',
            alchemist: 'alchemist_default',
            sakura: 'sakura_default',
            stella: 'stella_default',
            swordlord: 'swordlord_default',
            feitian: 'feitian_default',
            wukong: 'wukong_default',
            change: 'change_default'
          };
        }
        save.equippedSkinsByHero[h.id] = curSk.id;
        if (save.selectedHero === h.id) save.equippedSkin = curSk.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderWardrobe();
        refreshAllLobbyViews();
      };
      if (!skOwned && curSk.cost >= 500) {
        if (save.credits < curSk.cost) {
          showToast(`需要 💎${curSk.cost} 解锁【${h.name}】专属皮肤【${curSk.name}】`, true);
          return;
        }
        openConfirmModal({
          tag: '皮肤解锁确认',
          title: `🎭 确认解锁【${curSk.name}】？`,
          desc: `将消耗 💎${curSk.cost.toLocaleString()} 解锁【${h.name}】专属皮肤并立即穿戴（${formatCompactSkinBonus(curSk.bonusDesc)}）。`,
          confirmText: `确认解锁 💎${curSk.cost}`,
          onConfirm: applyHeroSkin
        });
        return;
      }
      applyHeroSkin();
    });
    list.appendChild(stage);

    // Hero Dedicated Codex Progress + Single-Row 4-Card Paged Strip (◀ 4 Cards ▶)
    const hPageCount = Math.ceil(HEROES.length / 4);
    heroCodexPage = ((heroCodexPage % hPageCount) + hPageCount) % hPageCount;
    const heroCodex = document.createElement('div');
    heroCodex.className = 'wd-codex-card';
    const hSkinPct = totalHeroSkins > 0 ? Math.min(100, (ownedHeroSkins / totalHeroSkins) * 100) : 0;
    heroCodex.innerHTML = `
      <div class="wd-codex-head">
        <span style="color:#fef08a;">🦸 英雄 ${save.unlockedHeroes.length}/${HEROES.length} · 皮肤 ${ownedHeroSkins}/${totalHeroSkins} <span style="opacity:0.75;font-weight:700;">(${heroCodexPage + 1}/${hPageCount}页)</span></span>
        <span style="color:#38bdf8;" title="全图鉴收集上限 +36%">图鉴全伤 +${wdBonusPct.toFixed(1)}%</span>
      </div>
      <div class="wd-codex-bar"><div class="wd-codex-bar-fill" style="width:${hSkinPct.toFixed(1)}%;"></div></div>
      <div class="wd-codex-pager">
        <button id="btn-hcodex-prev" class="wd-codex-nav-btn" aria-label="上一页">◀</button>
        <div class="wd-codex-grid cols-4" id="hero-codex-grid"></div>
        <button id="btn-hcodex-next" class="wd-codex-nav-btn" aria-label="下一页">▶</button>
      </div>
    `;
    const flipHPage = (dir: number) => {
      heroCodexPage = (heroCodexPage + dir + hPageCount) % hPageCount;
      sound.unlock();
      sound.playPickup(dir > 0 ? 1.12 : 1.04);
      renderWardrobe();
    };
    heroCodex.querySelector('#btn-hcodex-prev')!.addEventListener('click', () => flipHPage(-1));
    heroCodex.querySelector('#btn-hcodex-next')!.addEventListener('click', () => flipHPage(1));
    attachStageSwipe(heroCodex, () => flipHPage(-1), () => flipHPage(1));
    const hGrid = heroCodex.querySelector('#hero-codex-grid')!;
    for (const hero of HEROES.slice(heroCodexPage * 4, heroCodexPage * 4 + 4)) {
      const isOwned = save.unlockedHeroes.includes(hero.id);
      const isEq = save.selectedHero === hero.id;
      const isSel = h.id === hero.id;
      const eqSk = getEquippedSkinForHero(hero.id, save.equippedSkinsByHero);
      const thumbSrc = eqSk.sprite || hero.sprite;
      const cell = document.createElement('button');
      cell.className = `wd-codex-cell ${isOwned ? 'owned' : 'locked'} ${isSel ? 'selected' : ''}`;
      cell.innerHTML = `
        <img src="./${thumbSrc}" alt="${hero.name}" style="object-fit:${eqSk.fullPoster ? 'cover' : 'contain'};object-position:${eqSk.fullPoster ? 'center 32%' : 'center'};" />
        <span class="wd-codex-name">${hero.name}</span>
        ${isEq ? '<span class="wd-codex-tag eq">战</span>' : !isOwned ? '<span class="wd-codex-tag lock">🔒</span>' : ''}
      `;
      cell.addEventListener('click', () => {
        if (previewHeroId === hero.id) return;
        previewHeroId = hero.id;
        previewSkinId = getEquippedSkinForHero(hero.id, save.equippedSkinsByHero).id;
        sound.unlock();
        sound.playPickup(1.1);
        renderWardrobe();
      });
      hGrid.appendChild(cell);
    }
    list.appendChild(heroCodex);
    return;
  } else {
    // PET SHOWCASE STAGE + UNIFIED ZERO-SCROLL BOTTOM SWITCHER (CODEX / GEAR / TALENTS)!
    if (!previewPetId || !PETS.some((x) => x.id === previewPetId)) previewPetId = save.equippedPet;
    const pIdx = Math.max(0, PETS.findIndex((x) => x.id === previewPetId));
    const pPet = PETS[pIdx];
    const pOwned = save.unlockedPets.includes(pPet.id);
    const pEq = save.equippedPet === pPet.id;
    const pLv = save.petLevels[pPet.id] || 1;
    const pUpCost = getPetUpgradeCost(pLv);
    const pSkinPreview =
      previewPetSkinId === '__default__'
        ? null
        : previewPetSkinId
          ? PET_SKINS.find((s) => s.id === previewPetSkinId) || null
          : getEquippedPetSkin(pPet.id, save.equippedPetSkins);
    const pStageImg = pSkinPreview?.sprite || pPet.sprite || '';
    const pStageName = pSkinPreview ? `${pSkinPreview.icon} ${pSkinPreview.name}` : `${pPet.icon} ${pPet.name}`;
    const pStageColor = pSkinPreview?.ringColor || pPet.color;

    const prevP = PETS[(pIdx - 1 + PETS.length) % PETS.length];
    const nextP = PETS[(pIdx + 1) % PETS.length];
    const petSkinsForPet = PET_SKINS.filter((s) => s.petId === pPet.id);
    const pSysLocked = (save.commanderLevel || 1) < 5;
    const pSkinOwned = pSkinPreview ? (save.unlockedPetSkins || []).includes(pSkinPreview.id) : false;
    const pSkinEq = pSkinPreview ? save.equippedPetSkins?.[pPet.id] === pSkinPreview.id : false;
    const pSkinReqLv = pSkinPreview?.unlockCmdLv || 1;
    const pSkinLvLocked = !!(pSkinPreview && !pSkinOwned && (save.commanderLevel || 1) < pSkinReqLv);
    const isPetCollectorPoster = Boolean(pSkinPreview?.fullPoster);
    const pTierBadge =
      pSkinPreview?.tier === 'collector'
        ? '<span class="skin-tier-badge collector">👑 至臻典藏</span>'
        : pSkinPreview?.tier === 'mythic'
          ? '<span class="skin-tier-badge mythic">❤️ 神话</span>'
          : pSkinPreview?.tier === 'epic'
            ? '<span class="skin-tier-badge epic">💜 史诗</span>'
            : pSkinPreview
              ? '<span class="skin-tier-badge legendary">🧡 传说</span>'
              : '';
    const pStage = document.createElement('div');
    pStage.className = `wardrobe-stage hero-full-stage ${pSkinPreview?.tier === 'collector' || pSkinPreview?.tier === 'mythic' ? 'mythic-stage' : ''}`;
    pStage.style.background = isPetCollectorPoster
      ? '#0a1022'
      : `radial-gradient(circle at 50% 38%, ${pStageColor}40 0%, rgba(15,23,48,0.88) 54%, rgba(8,13,28,0.98) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(148,163,184,0.04) 0 1px, transparent 1px 28px)`;
    pStage.style.borderColor = pStageColor;
    const pTierBgPath = !pSkinPreview
      ? './assets/bg_tier_default.webp'
      : pSkinPreview.tier === 'mythic'
        ? './assets/bg_tier_mythic.webp'
        : pSkinPreview.tier === 'epic'
          ? './assets/bg_tier_epic.webp'
          : pSkinPreview.tier === 'classic'
            ? './assets/bg_tier_classic.webp'
            : './assets/bg_tier_leg.webp';
    const showPetSkinCta = Boolean(!pSysLocked && pSkinPreview && !pSkinEq);
    const petBaseDmg = 42 + pLv * 20;
    const petLine1Html = pSkinPreview
      ? formatStatTokensHtml(`皮肤加成：${formatCompactSkinBonus(pSkinPreview.bonusDesc)}`)
      : formatCompactLine(`技能【${pPet.skillName}】：${pPet.skillDesc}`);
    pStage.innerHTML = `
      ${
        isPetCollectorPoster
          ? `<img src="./${pSkinPreview!.fullPoster}" class="mythic-bg-img" alt="${pStageName}" /><div class="mythic-bg-vignette"></div>`
          : `<img src="${pTierBgPath}" class="tier-stage-bg" alt="" onerror="this.style.display='none'" /><div class="tier-stage-vignette"></div>`
      }
      <div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:6px;white-space:nowrap;">
        <span style="font-size:15px;font-weight:900;text-shadow:0 2px 8px rgba(0,0,0,0.9);min-width:0;overflow:hidden;text-overflow:ellipsis;">${pStageName}${pTierBadge} <span class="muted-xs">(${pIdx + 1}/${PETS.length})</span></span>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <span class="gold" style="font-size:11px;font-weight:900;">${pOwned ? `Lv.${pLv}/${PET_MAX_LEVEL}` : '未领养'}</span>
          <button id="btn-pet-pure-preview" type="button" class="pure-preview-btn" title="全屏无遮挡纯净鉴赏" aria-label="全屏无遮挡纯净鉴赏">⛶</button>
        </div>
      </div>
      <div class="stage-arena ${petSkinsForPet.length > 0 ? 'has-right-rail' : ''}">
        ${isPetCollectorPoster ? '' : `<div class="stage-halo-ring" style="border-color:${pStageColor}55;box-shadow:0 0 28px ${pStageColor}33;"></div>`}
        ${isPetCollectorPoster ? '<div style="width:176px;height:176px;pointer-events:none;"></div>' : pStageImg ? `<img src="./${pStageImg}" alt="${pStageName}" class="wardrobe-stage-img" style="z-index:2;" />` : ''}
        ${petSkinsForPet.length > 0 ? '<div class="skin-rail-vertical" id="pet-skin-rail"></div>' : ''}
      </div>
      <div class="wardrobe-stat-box floating-minimal">
        <div class="wardrobe-stat-line ${pSkinPreview ? 'gold-accent' : 'primary'}">${petLine1Html}</div>
        <div class="wardrobe-stat-line sky-accent">${formatStatTokensHtml(`光环：${formatCompactLine(pPet.bonusDesc)} · 宠技基伤${petBaseDmg}`)}</div>
      </div>
      <div style="width:100%;display:grid;grid-template-columns:${showPetSkinCta || (!pSysLocked && pOwned && pLv < PET_MAX_LEVEL) ? '1fr 1fr' : '1fr'};gap:6px;">
        <button id="btn-stage-pet-eq" class="btn-mini ${pSysLocked ? 'ghost-tool' : pEq ? 'ghost-tool' : (!pOwned && (save.commanderLevel || 1) < (pPet.unlockCmdLv || 1)) ? 'ghost-tool' : pOwned ? 'sky-tool' : 'gold-btn'}" style="padding:5px 6px;font-size:11.5px;" ${pSysLocked || (!pOwned && (save.commanderLevel || 1) < (pPet.unlockCmdLv || 1)) ? 'disabled' : ''}>
          ${pSysLocked ? '🔒 指挥官 Lv.5 开启战宠系统' : pEq ? '⏸ 取消参战' : (!pOwned && (save.commanderLevel || 1) < (pPet.unlockCmdLv || 1)) ? `🔒 战宠需 Lv.${pPet.unlockCmdLv}` : pOwned ? '🐾 切换出战' : `💎${pPet.cost} 领养战宠`}
        </button>
        ${
          showPetSkinCta && pSkinPreview
            ? `<button id="btn-stage-petskin-eq" class="btn-mini ${!pOwned || pSkinLvLocked ? 'ghost-tool' : pSkinOwned ? 'sky-tool' : 'gold-btn'}" style="padding:5px 6px;font-size:11.5px;" ${!pOwned || pSkinLvLocked ? 'disabled' : ''}>
                ${!pOwned ? '🔒 先领养战宠' : pSkinLvLocked ? `🔒 皮肤Lv.${pSkinReqLv}` : pSkinOwned ? '🎭 穿戴该皮肤' : `💎${pSkinPreview.cost} 解锁皮肤`}
              </button>`
            : !pSysLocked && pOwned && pLv < PET_MAX_LEVEL
              ? `<button id="btn-stage-pet-up" class="btn-mini gold-btn" style="padding:5px 6px;font-size:11.5px;" title="升级战宠主动技能：每级基础宠技伤 +20，战力 +60（上限Lv.20）" ${save.gold < pUpCost ? 'disabled' : ''}>升技+20伤 💰${pUpCost.toLocaleString()}</button>`
              : ''
        }
      </div>
    `;
    pStage.querySelector('#btn-pet-pure-preview')!.addEventListener('click', (e) => {
      e.stopPropagation();
      openPurePreview('pets');
    });
    const goPrevP = () => {
      previewPetId = prevP.id;
      previewPetSkinId = null;
      petCodexPage = Math.floor(((pIdx - 1 + PETS.length) % PETS.length) / 4);
      renderWardrobe();
    };
    const goNextP = () => {
      previewPetId = nextP.id;
      previewPetSkinId = null;
      petCodexPage = Math.floor(((pIdx + 1) % PETS.length) / 4);
      renderWardrobe();
    };
    attachStageSwipe(pStage, goPrevP, goNextP);

    if (petSkinsForPet.length > 0) {
      const pRail = pStage.querySelector('#pet-skin-rail')!;
      const eqPsk = getEquippedPetSkin(pPet.id, save.equippedPetSkins);
      const baseOrb = document.createElement('button');
      baseOrb.className = `skin-avatar-btn ${!pSkinPreview ? 'active' : ''}`;
      baseOrb.title = `${pPet.name}（默认）`;
      baseOrb.innerHTML = `
        <div class="skin-avatar-ring tier-default">
          <img src="./${pPet.sprite}" alt="默认" style="object-fit:contain;" />
          ${pOwned && !eqPsk ? '<span class="skin-avatar-check">✓</span>' : ''}
        </div>
      `;
      baseOrb.addEventListener('click', () => {
        previewPetSkinId = null;
        if (save.equippedPetSkins?.[pPet.id]) {
          delete save.equippedPetSkins[pPet.id];
          persistSave(save);
          engine.updateSaveRef(save);
          refreshAllLobbyViews();
        }
        renderWardrobe();
      });
      pRail.appendChild(baseOrb);

      for (const psk of petSkinsForPet) {
        const isAct = pSkinPreview?.id === psk.id;
        const isEq = eqPsk?.id === psk.id;
        const tierCls = `tier-${psk.tier || 'legendary'}`;
        const shortName = psk.name.replace(/·典藏$/, '').slice(0, 5);
        const skOrb = document.createElement('button');
        skOrb.className = `skin-avatar-btn ${isAct ? 'active' : ''}`;
        skOrb.title = `${psk.name}：${psk.bonusDesc}`;
        skOrb.innerHTML = `
          <div class="skin-avatar-ring ${tierCls}">
            <img src="./${psk.sprite}" alt="${shortName}" style="object-fit:${psk.fullPoster ? 'cover' : 'contain'};object-position:${psk.fullPoster ? 'center 46%' : 'center'};" />
            ${pOwned && isEq ? '<span class="skin-avatar-check">✓</span>' : ''}
          </div>
        `;
        skOrb.addEventListener('click', () => {
          previewPetSkinId = psk.id;
          sound.unlock();
          sound.playPickup(1.15);
          renderWardrobe();
        });
        pRail.appendChild(skOrb);
      }
    }
    pStage.querySelector('#btn-stage-pet-eq')!.addEventListener('click', () => {
      if (pEq) {
        save.equippedPet = 'none';
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playPickup(0.85);
        showToast(`🐾 已取消【${pPet.name}】参战（休息中）`);
        renderWardrobe();
        refreshAllLobbyViews();
        return;
      }
      const applyPet = () => {
        if (!save.unlockedPets.includes(pPet.id)) {
          if (save.credits < pPet.cost) {
            showToast(`需要 💎${pPet.cost} 领养宠物【${pPet.name}】`, true);
            return;
          }
          save.credits -= pPet.cost;
          save.unlockedPets.push(pPet.id);
          save.petLevels[pPet.id] = 1;
          showToast(`🐾 成功领养战斗宠物：${pPet.name}！`);
        }
        save.equippedPet = pPet.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playOverdrive();
        renderWardrobe();
        refreshAllLobbyViews();
      };
      if (!pOwned && pPet.cost >= 500) {
        if (save.credits < pPet.cost) {
          showToast(`需要 💎${pPet.cost} 领养宠物【${pPet.name}】`, true);
          return;
        }
        openConfirmModal({
          tag: '战宠领养确认',
          title: `🐾 确认领养【${pPet.name}】？`,
          desc: `将消耗 💎${pPet.cost.toLocaleString()} 领养并立即出战该战宠（${formatCompactLine(pPet.bonusDesc)}）。`,
          confirmText: `确认领养 💎${pPet.cost}`,
          onConfirm: applyPet
        });
        return;
      }
      applyPet();
    });
    const pSkinBtn = pStage.querySelector('#btn-stage-petskin-eq');
    if (pSkinBtn && pSkinPreview) {
      pSkinBtn.addEventListener('click', () => {
        if (pSkinEq || pSkinLvLocked) return;
        const applyPetSkin = () => {
          if (!save.unlockedPetSkins) save.unlockedPetSkins = [];
          if (!save.equippedPetSkins) save.equippedPetSkins = {};
          if (!save.unlockedPetSkins.includes(pSkinPreview.id)) {
            if (save.credits < pSkinPreview.cost) {
              showToast(`需要 💎${pSkinPreview.cost} 解锁战宠皮肤【${pSkinPreview.name}】`, true);
              return;
            }
            save.credits -= pSkinPreview.cost;
            save.unlockedPetSkins.push(pSkinPreview.id);
            showToast(`✨ 解锁战宠皮肤：${pSkinPreview.name}！`);
          }
          save.equippedPetSkins[pPet.id] = pSkinPreview.id;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playOverdrive();
          renderWardrobe();
          refreshAllLobbyViews();
        };
        if (!pSkinOwned && pSkinPreview.cost >= 500) {
          if (save.credits < pSkinPreview.cost) {
            showToast(`需要 💎${pSkinPreview.cost} 解锁战宠皮肤【${pSkinPreview.name}】`, true);
            return;
          }
          openConfirmModal({
            tag: '战宠皮肤确认',
            title: `✨ 确认解锁【${pSkinPreview.name}】？`,
            desc: `将消耗 💎${pSkinPreview.cost.toLocaleString()} 解锁并穿戴该战宠皮肤（${formatCompactSkinBonus(pSkinPreview.bonusDesc)}）。`,
            confirmText: `确认解锁 💎${pSkinPreview.cost}`,
            onConfirm: applyPetSkin
          });
          return;
        }
        applyPetSkin();
      });
    }
    const pUpBtn = pStage.querySelector('#btn-stage-pet-up');
    if (pUpBtn) {
      pUpBtn.addEventListener('click', () => {
        if (save.gold < pUpCost || pLv >= PET_MAX_LEVEL) return;
        save.gold -= pUpCost;
        save.petLevels[pPet.id] = pLv + 1;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.unlock();
        sound.playLevelUp();
        renderWardrobe();
        updateTopBarAndDots();
        showToast(`🐾 ${pPet.name} 升技至 Lv.${pLv + 1}！宠技基伤 ${petBaseDmg} → ${petBaseDmg + 20} (+20) · 战力 +60`);
      });
    }
    list.appendChild(pStage);

    // Unified Zero-Scroll Pet Bottom Card: [🐾 战宠图鉴 | ⚒️ 宠装锻造 | 🧬 协同天赋]
    const petCmdCap = Math.min(PET_GEAR_MAX_LEVEL, save.commanderLevel || 1);
    const hasPetGearUp = PET_GEAR_SLOTS.some((pg) => {
      const lv = save.petGear?.[pg.id] || 1;
      return lv < petCmdCap && save.gold >= getPetGearUpgradeCost(lv);
    });
    const hasPetTalUp = PET_TALENTS.some((pt) => {
      const lv = save.petTalents?.[pt.id] || 0;
      return lv < pt.maxLevel && save.gold >= pt.baseCost + lv * pt.costStep;
    });

    const petBottomCard = document.createElement('div');
    petBottomCard.className = 'wd-codex-card';
    petBottomCard.innerHTML = `
      <div class="wd-pet-subtabs">
        <button id="pet-sub-codex" class="wd-pet-subtab ${activePetSubPanel === 'codex' ? 'active' : ''}">🐾 图鉴 ${save.unlockedPets.length}/${PETS.length}</button>
        <button id="pet-sub-gear" class="wd-pet-subtab ${activePetSubPanel === 'gear' ? 'active' : ''}">⚒️ 宠装锻造${hasPetGearUp ? '<span class="mini-dot"></span>' : ''}</button>
        <button id="pet-sub-talents" class="wd-pet-subtab ${activePetSubPanel === 'talents' ? 'active' : ''}">🧬 协同天赋${hasPetTalUp ? '<span class="mini-dot"></span>' : ''}</button>
      </div>
      <div id="pet-sub-body" style="display:flex;flex-direction:column;gap:5px;"></div>
    `;
    petBottomCard.querySelector('#pet-sub-codex')!.addEventListener('click', () => {
      if (activePetSubPanel === 'codex') return;
      activePetSubPanel = 'codex';
      sound.unlock();
      sound.playPickup(1.05);
      renderWardrobe();
    });
    petBottomCard.querySelector('#pet-sub-gear')!.addEventListener('click', () => {
      if (activePetSubPanel === 'gear') return;
      activePetSubPanel = 'gear';
      sound.unlock();
      sound.playPickup(1.1);
      renderWardrobe();
    });
    petBottomCard.querySelector('#pet-sub-talents')!.addEventListener('click', () => {
      if (activePetSubPanel === 'talents') return;
      activePetSubPanel = 'talents';
      sound.unlock();
      sound.playPickup(1.15);
      renderWardrobe();
    });

    const subBody = petBottomCard.querySelector('#pet-sub-body')!;
    if (activePetSubPanel === 'codex') {
      const petTotalEntries = PETS.length + PET_SKINS.length;
      const petOwnedEntries = save.unlockedPets.length + ownedPetSkins;
      const pPct = Math.min(100, (petOwnedEntries / petTotalEntries) * 100);
      const pPageCount = Math.ceil(PETS.length / 4);
      petCodexPage = ((petCodexPage % pPageCount) + pPageCount) % pPageCount;
      subBody.innerHTML = `
        <div class="wd-codex-head">
          <span style="color:#fef08a;">🐾 战宠 ${save.unlockedPets.length}/${PETS.length} · 宠皮 ${ownedPetSkins}/${PET_SKINS.length} <span style="opacity:0.75;font-weight:700;">(${petCodexPage + 1}/${pPageCount}页)</span></span>
          <span style="color:#38bdf8;" title="全图鉴收集上限 +36%">图鉴全伤 +${wdBonusPct.toFixed(1)}%</span>
        </div>
        <div class="wd-codex-bar"><div class="wd-codex-bar-fill" style="width:${pPct.toFixed(1)}%;"></div></div>
        <div class="wd-codex-pager">
          <button id="btn-pcodex-prev" class="wd-codex-nav-btn" aria-label="上一页">◀</button>
          <div class="wd-codex-grid cols-4" id="pet-codex-grid"></div>
          <button id="btn-pcodex-next" class="wd-codex-nav-btn" aria-label="下一页">▶</button>
        </div>
      `;
      const flipPPage = (dir: number) => {
        petCodexPage = (petCodexPage + dir + pPageCount) % pPageCount;
        sound.unlock();
        sound.playPickup(dir > 0 ? 1.12 : 1.04);
        renderWardrobe();
      };
      subBody.querySelector('#btn-pcodex-prev')!.addEventListener('click', () => flipPPage(-1));
      subBody.querySelector('#btn-pcodex-next')!.addEventListener('click', () => flipPPage(1));
      attachStageSwipe(subBody as HTMLElement, () => flipPPage(-1), () => flipPPage(1));
      const pGrid = subBody.querySelector('#pet-codex-grid')!;
      for (const pet of PETS.slice(petCodexPage * 4, petCodexPage * 4 + 4)) {
        const isOwned = save.unlockedPets.includes(pet.id);
        const isEq = save.equippedPet === pet.id;
        const isSel = pPet.id === pet.id;
        const eqPsk = getEquippedPetSkin(pet.id, save.equippedPetSkins);
        const thumbSrc = eqPsk?.sprite || pet.sprite;
        const cell = document.createElement('button');
        cell.className = `wd-codex-cell ${isOwned ? 'owned' : 'locked'} ${isSel ? 'selected' : ''}`;
        cell.innerHTML = `
          <img src="./${thumbSrc}" alt="${pet.name}" style="object-fit:${eqPsk?.fullPoster ? 'cover' : 'contain'};object-position:${eqPsk?.fullPoster ? 'center 46%' : 'center'};" />
          <span class="wd-codex-name">${pet.name}</span>
          ${isEq ? '<span class="wd-codex-tag eq">战</span>' : !isOwned ? '<span class="wd-codex-tag lock">🔒</span>' : ''}
        `;
        cell.addEventListener('click', () => {
          if (previewPetId === pet.id) return;
          previewPetId = pet.id;
          previewPetSkinId = null;
          sound.unlock();
          sound.playPickup(1.1);
          renderWardrobe();
        });
        pGrid.appendChild(cell);
      }
    } else if (activePetSubPanel === 'gear') {
      const hdr = document.createElement('div');
      hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
      hdr.innerHTML = `
        <span class="muted-xs" style="color:#7dd3fc;font-weight:800;">全战宠无损继承 · 上限 Lv.${petCmdCap}</span>
        <button id="btn-pet-forge-best" class="btn-mini gold-btn" style="padding:3px 8px;font-size:10px;">⚡ 一键锻造</button>
      `;
      hdr.querySelector('#btn-pet-forge-best')!.addEventListener('click', () => {
        let forged = 0;
        if (!save.petGear) save.petGear = { collar: 1, core: 1, wing: 1 };
        for (let guard = 0; guard < 60; guard++) {
          let pickId: (typeof PET_GEAR_SLOTS)[number]['id'] | null = null;
          let lowestLv = Infinity;
          for (const pg of PET_GEAR_SLOTS) {
            const lv = save.petGear[pg.id] || 1;
            if (lv >= petCmdCap) continue;
            if (lv < lowestLv && save.gold >= getPetGearUpgradeCost(lv)) {
              lowestLv = lv;
              pickId = pg.id;
            }
          }
          if (!pickId) break;
          save.gold -= getPetGearUpgradeCost(save.petGear[pickId] || 1);
          save.petGear[pickId] = (save.petGear[pickId] || 1) + 1;
          forged++;
        }
        if (forged > 0) {
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playOverdrive();
          renderWardrobe();
          updateTopBarAndDots();
          showToast(`⚡ 宠装一键平衡锻造 +${forged} 级！`);
        } else {
          const allCapped = PET_GEAR_SLOTS.every((pg) => (save.petGear?.[pg.id] || 1) >= petCmdCap);
          showToast(
            allCapped
              ? `宠装已全部达到指挥官等级上限 Lv.${petCmdCap}，升级指挥官可继续锻造`
              : '金币不足，无法继续锻造宠装',
            true
          );
        }
      });
      subBody.appendChild(hdr);

      const petGearGrid = document.createElement('div');
      petGearGrid.className = 'pet-gear-compact-grid';
      PET_GEAR_SLOTS.forEach((pg) => {
        const lv = save.petGear?.[pg.id] || 1;
        const maxed = lv >= PET_GEAR_MAX_LEVEL;
        const cappedByCmd = !maxed && lv >= petCmdCap;
        const cost = getPetGearUpgradeCost(lv);
        const ench = save.petGearEnchants?.[pg.id];
        const tierMeta = getFiveTierMeta(lv, PET_GEAR_MAX_LEVEL);
        const card = document.createElement('div');
        card.className = `pet-gear-mini-card ${tierMeta.rarityClass}`;
        card.innerHTML = `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;">
              <span style="white-space:nowrap;">${pg.icon}${pg.name.slice(-2)}</span>
              <span class="gold">Lv.${lv}</span>
            </div>
            <div class="dps-track" style="margin:2px 0;height:2.5px;"><div class="dps-fill" style="width:${((lv / PET_GEAR_MAX_LEVEL) * 100).toFixed(0)}%"></div></div>
            <div style="font-size:8.5px;color:#e2e8f0;font-weight:800;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${formatCompactLine(pg.statLabel(lv))}</div>
            <div style="font-size:8px;color:${ench ? '#ffd43b' : '#64748b'};font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${ench ? `✨${ench.icon}${ench.name}` : '未附魔'}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;">
            <button class="shop-buy-btn btn-pg-up" style="padding:3px 1px;font-size:8.5px;margin:0;white-space:nowrap;" ${maxed || cappedByCmd || save.gold < cost ? 'disabled' : ''}>
              ${maxed ? 'MAX' : cappedByCmd ? `需Lv.${lv + 1}` : `锻💰${cost.toLocaleString()}`}
            </button>
            <button class="btn-mini sky-tool btn-pg-ench" style="padding:3px 1px;font-size:8.5px;white-space:nowrap;" ${save.gold < PET_ENCHANT_COST ? 'disabled' : ''}>
              附💰${PET_ENCHANT_COST}
            </button>
          </div>
        `;
        card.querySelector('.btn-pg-up')!.addEventListener('click', () => {
          if (maxed || cappedByCmd || save.gold < cost) return;
          save.gold -= cost;
          save.petGear[pg.id] = lv + 1;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playLevelUp();
          renderWardrobe();
          updateTopBarAndDots();
        });
        card.querySelector('.btn-pg-ench')!.addEventListener('click', () => {
          if (save.gold < PET_ENCHANT_COST) return;
          save.gold -= PET_ENCHANT_COST;
          const rolled = rollGearEnchant();
          save.petGearEnchants[pg.id] = rolled;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playOverdrive();
          renderWardrobe();
          updateTopBarAndDots();
          showToast(`✨ ${pg.name}附魔：${rolled.icon}${rolled.name}（${rolled.desc}）`);
        });
        petGearGrid.appendChild(card);
      });
      subBody.appendChild(petGearGrid);
    } else {
      const petTalGrid = document.createElement('div');
      petTalGrid.className = 'pet-tal-compact-grid';
      for (const pt of PET_TALENTS) {
        const lv = save.petTalents?.[pt.id] || 0;
        const maxed = lv >= pt.maxLevel;
        const cost = pt.baseCost + lv * pt.costStep;
        const ptTier = getFiveTierMeta(lv, pt.maxLevel);
        const card = document.createElement('div');
        card.className = `pet-tal-mini-card ${lv > 0 ? ptTier.rarityClass : ''}`;
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <div style="font-size:9.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${pt.icon}${pt.name} <span class="gold">Lv.${lv}/${pt.maxLevel}</span>
            </div>
            <button class="shop-buy-btn" style="padding:2px 6px;font-size:8.5px;margin:0;width:auto;flex-shrink:0;white-space:nowrap;" ${maxed || save.gold < cost ? 'disabled' : ''}>
              ${maxed ? 'MAX' : `💰${cost.toLocaleString()}`}
            </button>
          </div>
          <div class="dps-track" style="margin:0;height:2.5px;"><div class="dps-fill" style="width:${((lv / pt.maxLevel) * 100).toFixed(0)}%"></div></div>
          <div style="font-size:8.5px;color:#cbd5e1;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${formatCompactLine(pt.desc(Math.max(1, lv)))}</div>
        `;
        card.querySelector('button')!.addEventListener('click', () => {
          if (maxed || save.gold < cost) return;
          save.gold -= cost;
          save.petTalents[pt.id] = lv + 1;
          persistSave(save);
          engine.updateSaveRef(save);
          sound.unlock();
          sound.playLevelUp();
          renderWardrobe();
          updateTopBarAndDots();
        });
        petTalGrid.appendChild(card);
      }
      subBody.appendChild(petTalGrid);
    }
    list.appendChild(petBottomCard);
  }
}

// Fullscreen Pure Unobstructed Art Showcase (0 UI / 0 Watermark)
let purePreviewKind: 'heroes' | 'pets' | 'drones' | null = null;
let purePreviewHintTimer: number | null = null;

function renderPurePreview(): void {
  if (!purePreviewKind) return;
  const stageEl = $('pure-preview-stage');
  if (purePreviewKind === 'heroes') {
    const h = HEROES.find((x) => x.id === previewHeroId) || HEROES[0];
    const heroSkins = HERO_SKINS.filter((s) => s.heroId === h.id);
    const equippedSkin = getEquippedSkinForHero(h.id, save.equippedSkinsByHero);
    const curSk = heroSkins.find((s) => s.id === previewSkinId) || equippedSkin;
    const isPoster = Boolean(curSk.fullPoster && !previewBackView);
    if (isPoster) {
      stageEl.style.background = '#040712';
      stageEl.innerHTML = `<img src="./${curSk.fullPoster}" alt="" class="pure-preview-poster" />`;
    } else {
      const tierBg =
        curSk.cost === 0
          ? './assets/bg_tier_default.webp'
          : curSk.tier === 'mythic'
            ? './assets/bg_tier_mythic.webp'
            : curSk.tier === 'legendary'
              ? './assets/bg_tier_leg.webp'
              : curSk.tier === 'epic'
                ? './assets/bg_tier_epic.webp'
                : './assets/bg_tier_classic.webp';
      const backPath = curSk.battleBackSprite || `assets/hero_${h.id}_back.webp`;
      const imgSrc = previewBackView ? backPath : curSk.sprite || h.sprite;
      stageEl.style.background = '#040712';
      stageEl.innerHTML = `
        <img src="${tierBg}" alt="" class="pure-preview-tier-bg" onerror="this.style.display='none'" />
        <div class="pure-preview-vignette"></div>
        <div class="pure-preview-halo" style="border-color:${curSk.haloColor}66;box-shadow:0 0 38px ${curSk.haloColor}38;"></div>
        <img src="./${imgSrc}" alt="" class="pure-preview-sprite" />
      `;
    }
  } else if (purePreviewKind === 'pets') {
    const pPet = PETS.find((x) => x.id === previewPetId) || PETS[0];
    const pSkin =
      previewPetSkinId === '__default__'
        ? null
        : previewPetSkinId
          ? PET_SKINS.find((s) => s.id === previewPetSkinId) || null
          : getEquippedPetSkin(pPet.id, save.equippedPetSkins);
    const color = pSkin?.ringColor || pPet.color;
    if (pSkin?.fullPoster) {
      stageEl.style.background = '#040712';
      stageEl.innerHTML = `<img src="./${pSkin.fullPoster}" alt="" class="pure-preview-poster" />`;
    } else {
      const tierBg = !pSkin
        ? './assets/bg_tier_default.webp'
        : pSkin.tier === 'mythic'
          ? './assets/bg_tier_mythic.webp'
          : pSkin.tier === 'epic'
            ? './assets/bg_tier_epic.webp'
            : pSkin.tier === 'classic'
              ? './assets/bg_tier_classic.webp'
              : './assets/bg_tier_leg.webp';
      const imgSrc = pSkin?.sprite || pPet.sprite || '';
      stageEl.style.background = '#040712';
      stageEl.innerHTML = `
        <img src="${tierBg}" alt="" class="pure-preview-tier-bg" onerror="this.style.display='none'" />
        <div class="pure-preview-vignette"></div>
        <div class="pure-preview-halo" style="border-color:${color}66;box-shadow:0 0 38px ${color}38;"></div>
        ${imgSrc ? `<img src="./${imgSrc}" alt="" class="pure-preview-sprite" />` : ''}
      `;
    }
  } else {
    const d = DRONES.find((x) => x.id === previewDroneId) || DRONES[0];
    stageEl.style.background = `radial-gradient(circle at 50% 48%, ${d.color}42 0%, #0b142d 56%, #040712 100%)`;
    stageEl.innerHTML = `
      <div class="pure-preview-vignette"></div>
      <div class="pure-preview-halo" style="border-color:${d.color}66;box-shadow:0 0 38px ${d.color}38;"></div>
      <img src="./assets/${d.id}.webp" alt="" class="pure-preview-sprite" />
    `;
  }
}

function stepPurePreview(dir: number): void {
  if (!purePreviewKind) return;
  if (purePreviewKind === 'heroes') {
    const h = HEROES.find((x) => x.id === previewHeroId) || HEROES[0];
    const skins = HERO_SKINS.filter((s) => s.heroId === h.id);
    if (skins.length <= 1) return;
    const eqSk = getEquippedSkinForHero(h.id, save.equippedSkinsByHero);
    const curId = previewSkinId && skins.some((s) => s.id === previewSkinId) ? previewSkinId : eqSk.id;
    const idx = Math.max(0, skins.findIndex((s) => s.id === curId));
    previewSkinId = skins[(idx + dir + skins.length) % skins.length].id;
  } else if (purePreviewKind === 'pets') {
    const pPet = PETS.find((x) => x.id === previewPetId) || PETS[0];
    const skins = PET_SKINS.filter((s) => s.petId === pPet.id);
    const forms: string[] = ['__default__', ...skins.map((s) => s.id)];
    const curSkin =
      previewPetSkinId === '__default__'
        ? null
        : previewPetSkinId
          ? skins.find((s) => s.id === previewPetSkinId) || null
          : getEquippedPetSkin(pPet.id, save.equippedPetSkins);
    const curForm = curSkin ? curSkin.id : '__default__';
    const idx = Math.max(0, forms.indexOf(curForm));
    previewPetSkinId = forms[(idx + dir + forms.length) % forms.length];
  } else {
    const idx = Math.max(0, DRONES.findIndex((x) => x.id === previewDroneId));
    const nextIdx = (idx + dir + DRONES.length) % DRONES.length;
    previewDroneId = DRONES[nextIdx].id;
    droneCodexPage = Math.floor(nextIdx / 4);
  }
  sound.unlock();
  sound.playPickup(dir > 0 ? 1.15 : 1.05);
  renderPurePreview();
  renderWardrobe();
}

function openPurePreview(kind: 'heroes' | 'pets' | 'drones'): void {
  purePreviewKind = kind;
  sound.unlock();
  sound.playPickup(1.2);
  renderPurePreview();
  const overlay = $('pure-preview-overlay');
  const hint = $('pure-preview-hint');
  hint.textContent = kind === 'drones' ? '轻触屏幕退出 · 左右滑动切无人机' : '轻触屏幕退出 · 左右滑动切皮肤';
  hint.classList.remove('faded');
  overlay.classList.remove('hidden');
  if (purePreviewHintTimer !== null) window.clearTimeout(purePreviewHintTimer);
  purePreviewHintTimer = window.setTimeout(() => {
    hint.classList.add('faded');
  }, 1600);
}

function closePurePreview(): void {
  if (!purePreviewKind) return;
  purePreviewKind = null;
  if (purePreviewHintTimer !== null) {
    window.clearTimeout(purePreviewHintTimer);
    purePreviewHintTimer = null;
  }
  $('pure-preview-overlay').classList.add('hidden');
  sound.unlock();
  sound.playPickup(0.92);
}

{
  const pureOverlay = $('pure-preview-overlay');
  let pStartX = 0;
  let pStartY = 0;
  let pActive = false;
  pureOverlay.addEventListener('pointerdown', (e) => {
    pActive = true;
    pStartX = e.clientX;
    pStartY = e.clientY;
  });
  pureOverlay.addEventListener('pointerup', (e) => {
    if (!pActive) return;
    pActive = false;
    const dx = e.clientX - pStartX;
    const dy = e.clientY - pStartY;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      stepPurePreview(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      closePurePreview();
    }
  });
  pureOverlay.addEventListener('pointercancel', () => {
    pActive = false;
  });
  window.addEventListener('keydown', (e) => {
    if (!purePreviewKind) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closePurePreview();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepPurePreview(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepPurePreview(1);
    }
  });
}

$('btn-open-wardrobe').addEventListener('click', () => switchTab('hero'));
$('wd-tab-heroes').addEventListener('click', () => {
  activeWardrobeTab = 'heroes';
  renderWardrobe();
});
$('wd-tab-pets').addEventListener('click', () => {
  activeWardrobeTab = 'pets';
  renderWardrobe();
});
$('wd-tab-drones').addEventListener('click', () => {
  activeWardrobeTab = 'drones';
  renderWardrobe();
});

$('btn-do-smelt').addEventListener('click', () => {
  const cands = getSmeltCandidates();
  if (cands.length === 0) return;
  const ids = new Set(cands.map((g) => g.uid));
  let sumDia = 0;
  let sumGold = 0;
  let sumFire = 0;
  let highCount = 0;
  for (const g of cands) {
    const rate = GEM_SMELT_RATES[g.rarity];
    sumDia += rate.dia;
    sumGold += rate.gold;
    sumFire += rate.fire;
    if (g.rarity === 'epic' || g.rarity === 'legendary' || g.rarity === 'mythic') highCount++;
  }
  const doSmelt = () => {
    const liveCands = save.gems.filter(
      (g) => ids.has(g.uid) && !save.equippedGemIds.includes(g.uid) && !save.lockedGemIds.includes(g.uid)
    );
    if (liveCands.length === 0) return;
    const liveIds = new Set(liveCands.map((g) => g.uid));
    let liveDia = 0;
    let liveGold = 0;
    let liveFire = 0;
    for (const g of liveCands) {
      const rate = GEM_SMELT_RATES[g.rarity];
      liveDia += rate.dia;
      liveGold += rate.gold;
      liveFire += rate.fire;
    }
    save.gems = save.gems.filter((g) => !liveIds.has(g.uid));
    save.credits += liveDia;
    save.gold += liveGold;
    save.smeltCharge = (save.smeltCharge || 0) + liveFire;
    selectedGemUid = null;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    renderSmeltModal();
    renderGems();
    updateTopBarAndDots();
    showToast(`🔥 熔炼 ${liveCands.length} 颗！获得 💎+${liveDia} 💰+${liveGold} 🔥+${liveFire}`);
  };
  if (highCount > 0) {
    openConfirmModal({
      tag: '批量熔炼确认',
      title: `⚠️ 包含 ${highCount} 颗高阶宝石！`,
      desc: `本次将熔炼共 ${cands.length} 颗宝石（含 ${highCount} 颗传说/神话/典藏），熔炼后无法找回！预计返还 💎+${sumDia} · 💰+${sumGold.toLocaleString()} · 🔥炉火+${sumFire}。`,
      confirmText: '确认熔炼',
      danger: true,
      onConfirm: doSmelt
    });
    return;
  }
  doSmelt();
});

$('btn-smelt-mythic').addEventListener('click', () => {
  if ((save.smeltCharge || 0) < 100) return;
  save.smeltCharge -= 100;
  const gem = createGemByStatAndRarity(selectedSmeltStat, 'mythic');
  save.gems.unshift(gem);
  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  smeltModal.classList.add('hidden');
  showGachaModal([gem]);
  renderGems();
  updateTopBarAndDots();
});

// Daily 7-Day Commander Login Check-In
$('btn-daily').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (save.lastDailyDate === today) return;
  save.lastDailyDate = today;

  if (save.loginDaysClaimed < 7) {
    const reward = LOGIN_REWARDS_7D[save.loginDaysClaimed];
    save.loginDaysClaimed++;
    if (reward.gold) save.gold += reward.gold;
    if (reward.diamonds) save.credits += reward.diamonds;
    if (reward.gemRarity) {
      const g = createGemByRarity(reward.gemRarity);
      save.gems.unshift(g);
      showGachaModal([g]);
    }
  } else {
    const curM = save.monthlyLoginDay || 0;
    const reward = LOGIN_REWARDS_28D[curM % 28];
    save.monthlyLoginDay = curM + 1 >= 28 ? 0 : curM + 1;
    if (reward.gold) save.gold += reward.gold;
    if (reward.diamonds) save.credits += reward.diamonds;
    if (reward.smeltFire) save.smeltCharge = (save.smeltCharge || 0) + reward.smeltFire;
    if (reward.passXp) save.passXp += reward.passXp;
    if (reward.gemRarity) {
      const g = createGemByRarity(reward.gemRarity);
      save.gems.unshift(g);
      showGachaModal([g]);
    }
    showToast(`📅 月签第 ${reward.day} 天领取成功：${reward.icon} ${reward.label}！`);
  }

  persistSave(save);
  engine.updateSaveRef(save);
  sound.unlock();
  sound.playOverdrive();
  renderRewards();
  updateTopBarAndDots();
});

function switchActiveLocalAccount(accountId: string): void {
  const acc = setActiveAccount(accountId);
  const nextSave = loadSave();
  Object.assign(save, nextSave);
  engine.updateSaveRef(save);
  sound.setBgmEnabled(save.settings.bgm);
  sound.setSfxEnabled(save.settings.sfx);
  selectedGemUid = null;
  renderAccountModal();
  refreshAllLobbyViews();
  showToast(`👤 已切换至账号【${acc.nickname}】(UID:${acc.uid})`);
}

function renderAccountModal(): void {
  const cur = getActiveAccount();
  const isGuest = cur.id === 'guest_default' || cur.username === 'guest';
  const nameEl = $('acc-cur-name');
  nameEl.textContent = cur.nickname;
  const badge = document.createElement('span');
  badge.className = isGuest ? 'acc-mode-badge' : 'acc-mode-badge bound';
  badge.textContent = isGuest ? '游客模式' : `@${cur.username}`;
  nameEl.appendChild(badge);
  $('acc-cur-meta').textContent = `UID: ${cur.uid} · 指挥官 Lv.${save.commanderLevel || 1} · 累计击杀 ${save.totalKills.toLocaleString()}`;
}

let activeAccTab: 'profile' | 'login' = 'profile';
function syncAccTabs(): void {
  $('acc-panel-profile').classList.toggle('hidden', activeAccTab !== 'profile');
  $('acc-panel-login').classList.toggle('hidden', activeAccTab !== 'login');
  const titleEl = document.getElementById('acc-modal-title');
  if (titleEl) titleEl.textContent = activeAccTab === 'login' ? '🔑 通行证登录' : '👤 指挥官账号';
}

$('btn-acc-to-login').addEventListener('click', () => {
  activeAccTab = 'login';
  syncAccTabs();
});

$('menu-rank-badge').addEventListener('click', () => {
  activeAccTab = 'profile';
  syncAccTabs();
  renderAccountModal();
  accountModal.classList.remove('hidden');
});
$('btn-open-account').addEventListener('click', () => {
  settingsModal.classList.add('hidden');
  activeAccTab = 'profile';
  syncAccTabs();
  renderAccountModal();
  accountModal.classList.remove('hidden');
});
$('btn-acc-close').addEventListener('click', () => accountModal.classList.add('hidden'));
$('btn-acc-rename').addEventListener('click', () => {
  const cur = getActiveAccount();
  openInputModal({
    tag: '指挥官通行证',
    title: '✏️ 修改指挥官昵称',
    desc: '请输入新的指挥官昵称（最多 12 字）：',
    placeholder: '如：苍穹先锋',
    initialValue: cur.nickname,
    confirmText: '保存昵称',
    onConfirm: (next) => {
      if (!next.trim()) return;
      updateAccountNickname(cur.id, next);
      renderAccountModal();
      updateTopBarAndDots();
      showToast(`✏️ 昵称已修改为【${next.trim().slice(0, 12)}】`);
    }
  });
});
$('btn-acc-do-login').addEventListener('click', () => {
  const username = ($<HTMLInputElement>('inp-login-user').value || '').trim();
  const password = ($<HTMLInputElement>('inp-login-pass').value || '').trim();
  if (username.length < 3) {
    showToast('❌ 账号名至少 3 位字符', true);
    return;
  }
  const exists = listAccounts().some((a) => a.username.toLowerCase() === username.toLowerCase());
  const res = exists
    ? loginLocalAccount(username, password)
    : registerLocalAccount(username, password, username);
  if (!res.ok) {
    showToast(`❌ ${res.error}`, true);
    return;
  }
  $<HTMLInputElement>('inp-login-pass').value = '';
  activeAccTab = 'profile';
  syncAccTabs();
  switchActiveLocalAccount(res.account.id);
  if (!exists) showToast(`✨ 首次登录，已自动注册并创建独立账号【${res.account.nickname}】！`);
  try { localStorage.setItem('sw_auth_ack', '1'); } catch {}
  syncSplashAccountPill();
  const sc = document.getElementById('splash-cover');
  if (sc && sc.style.display !== 'none') {
    accountModal.classList.add('hidden');
    dismissSplashCover();
  }
});
$('btn-acc-logout').addEventListener('click', () => {
  openConfirmModal({
    tag: '账号安全提示',
    title: '🚪 确认退出当前账号？',
    desc: '你的游戏进度已自动保存在本地，退出后将返回启动登录页。',
    confirmText: '确认退出',
    danger: true,
    onConfirm: () => {
      try { localStorage.removeItem('sw_auth_ack'); } catch {}
      const sc = document.getElementById('splash-cover');
      if (sc) {
        sc.style.display = 'flex';
        sc.style.opacity = '1';
        sc.style.pointerEvents = 'auto';
      }
      syncSplashAccountPill();
      activeAccTab = 'login';
      syncAccTabs();
      renderAccountModal();
      accountModal.classList.remove('hidden');
      showToast('🚪 已退出当前账号，请登录或注册新通行证');
    }
  });
});
document.querySelectorAll<HTMLButtonElement>('.oauth-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const provider = btn.dataset.oauth || '第三方';
    showToast(`🔗 ${provider}快捷登录已预留接口，接入云端服务器后即可启用！`);
  });
});

// Settings, Rank & Save Export/Import
$('btn-open-settings').addEventListener('click', () => {
  updateTopBarAndDots();
  settingsModal.classList.remove('hidden');
});
$('btn-settings-close').addEventListener('click', () => settingsModal.classList.add('hidden'));

const REDEEM_CODES: Record<string, { label: string; apply: () => void }> = {
  VIP666: { label: '💰+2,000 金币 · 💎+300 钻石', apply: () => { save.gold += 2000; save.credits += 300; } },
  VIP888: { label: '💎+500 钻石 · 🔥+50 炉火', apply: () => { save.credits += 500; save.smeltCharge = (save.smeltCharge || 0) + 50; } },
  ZOMBIE2026: { label: '❤️ 免费神话宝石 1 颗', apply: () => { const g = createGemByRarity('legendary'); save.gems.unshift(g); showGachaModal([g]); } },
  BOSS999: { label: '💰+5,000 金币 · 🎖️+800 战令XP', apply: () => { save.gold += 5000; save.passXp += 800; } },
  SWF9X7K2M8Q4V6R9Z8: {
    label: '💰 纯净测试神豪号：仅 Lv.50 + 无限金币/钻石，其余全部清零重测',
    apply: () => {
      const fresh = sanitizeSave({});
      Object.assign(save, fresh);
      save.commanderLevel = 50;
      save.commanderXp = 0;
      save.gold = 999999999;
      save.credits = 999999999;
      save.smeltCharge = 0;
      save.monthlyCardExpiry = 0;
    }
  }
};

$('btn-redeem-code').addEventListener('click', () => {
  openInputModal({
    tag: '福利兑换中心',
    title: '🎁 输入礼包兑换码',
    desc: '可用兑换码：VIP666 / VIP888 / ZOMBIE2026 / BOSS999',
    placeholder: '请输入兑换码（不区分大小写）',
    confirmText: '立即兑换',
    onConfirm: (input) => {
      const code = input.trim().toUpperCase();
      if (!code) return;
      const def = REDEEM_CODES[code];
      if (!def) {
        showToast('❌ 无效兑换码，请检查拼写', true);
        return;
      }
      if (code !== 'SWF9X7K2M8Q4V6R9Z8' && save.redeemedCodes.includes(code)) {
        showToast('该兑换码已领取过啦！', true);
        return;
      }
      def.apply();
      if (!save.redeemedCodes.includes(code)) save.redeemedCodes.push(code);
      persistSave(save);
      engine.updateSaveRef(save);
      sound.unlock();
      sound.playOverdrive();
      refreshAllLobbyViews();
      showToast(`🎁 兑换成功：${def.label}`);
    }
  });
});

$('btn-rank').addEventListener('click', () => {
  settingsModal.classList.add('hidden');
  renderRank();
  rankModal.classList.remove('hidden');
});
$('btn-rank-close').addEventListener('click', () => rankModal.classList.add('hidden'));

$('toggle-bgm').addEventListener('click', () => {
  save.settings.bgm = !save.settings.bgm;
  sound.setBgmEnabled(save.settings.bgm);
  persistSave(save);
  updateTopBarAndDots();
});
$('toggle-sfx').addEventListener('click', () => {
  save.settings.sfx = !save.settings.sfx;
  sound.setSfxEnabled(save.settings.sfx);
  persistSave(save);
  updateTopBarAndDots();
});
$('toggle-autoair').addEventListener('click', () => {
  if ((save.commanderLevel || 1) < 5) {
    showToast('🔒 指挥官 Lv.5 解锁【✈️ 战术地毯轰炸】后可开启自动轰炸', true);
    return;
  }
  save.settings.autoAirstrike = !save.settings.autoAirstrike;
  persistSave(save);
  engine.updateSaveRef(save);
  updateTopBarAndDots();
});
$('toggle-autopick').addEventListener('click', () => {
  if (!save.settings.autoPick && !canUseAutoPick()) {
    showToast('👑 开通「指挥官月卡」立享 AI 自动选卡（或指挥官 Lv.15 免费解锁）', true);
    return;
  }
  save.settings.autoPick = !save.settings.autoPick;
  persistSave(save);
  engine.updateSaveRef(save);
  updateTopBarAndDots();
});
$('pause-toggle-autoair').addEventListener('click', () => {
  if ((save.commanderLevel || 1) < 5) {
    showToast('🔒 指挥官 Lv.5 解锁【✈️ 战术地毯轰炸】后可开启自动轰炸', true);
    return;
  }
  save.settings.autoAirstrike = !save.settings.autoAirstrike;
  persistSave(save);
  engine.updateSaveRef(save);
  updateTopBarAndDots();
});
$('pause-toggle-autopick').addEventListener('click', () => {
  if (!save.settings.autoPick && !canUseAutoPick()) {
    showToast('👑 开通「指挥官月卡」立享 AI 自动选卡（或指挥官 Lv.15 免费解锁）', true);
    return;
  }
  save.settings.autoPick = !save.settings.autoPick;
  persistSave(save);
  engine.updateSaveRef(save);
  updateTopBarAndDots();
});
$('pause-toggle-sfx').addEventListener('click', () => {
  save.settings.sfx = !save.settings.sfx;
  sound.setSfxEnabled(save.settings.sfx);
  persistSave(save);
  updateTopBarAndDots();
});
$('pause-toggle-bgm').addEventListener('click', () => {
  save.settings.bgm = !save.settings.bgm;
  sound.setBgmEnabled(save.settings.bgm);
  persistSave(save);
  updateTopBarAndDots();
});

// Input Modal controls & click-backdrop-to-close for all non-blocking lobby modals
$('btn-input-cancel').addEventListener('click', closeInputModal);
$('btn-input-confirm').addEventListener('click', () => {
  const val = $<HTMLInputElement>('input-modal-field').value;
  const cb = inputModalCallback;
  closeInputModal();
  if (cb) cb(val);
});
$('input-modal-field').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('btn-input-confirm').click();
});
[settingsModal, accountModal, smeltModal, rankModal, gachaModal, $('input-modal')].forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m) {
      if (m.id === 'input-modal') closeInputModal();
      else m.classList.add('hidden');
    }
  });
});

// In-Game HUD & Modal buttons
$('btn-shield').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.tryEmpShield();
});
$('btn-pause').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.togglePause();
});
$('btn-speed').addEventListener('click', (e) => {
  e.stopPropagation();
  if (!canUseSpeedBoost()) {
    showToast('👑 开通「指挥官月卡」立享 2x 极速战斗（或累计 5★ 免费解锁）', true);
    return;
  }
  engine.toggleSpeed();
});
$('btn-airstrike').addEventListener('click', (e) => {
  e.stopPropagation();
  engine.tryAirstrike();
});
$('btn-reroll').addEventListener('click', () => engine.rerollLevelUp());

$('btn-accept-revive').addEventListener('click', async () => {
  if (adActionBusy || engine.state !== 'paused') return;
  const revBtn = $<HTMLButtonElement>('btn-accept-revive');
  adActionBusy = true;
  revBtn.disabled = true;
  try {
    const res = await showRewardedVideoAd('revive');
    if (!res.ok) {
      showToast(res.reason || '未完成广告观看', true);
      return;
    }
    if (engine.state !== 'paused') return;
    reviveModal.classList.add('hidden');
    engine.acceptRevive();
  } finally {
    adActionBusy = false;
    revBtn.disabled = false;
  }
});
$('btn-decline-revive').addEventListener('click', () => {
  reviveModal.classList.add('hidden');
  engine.declineRevive();
});

$('btn-resume').addEventListener('click', () => engine.togglePause());
$('btn-restart').addEventListener('click', () => {
  openConfirmModal({
    tag: '战斗重新挑战',
    title: '🔄 确认重新开始本关？',
    desc: '当前波次进度与已选战中技能将被清空，从第 1 波重新挑战防线。',
    confirmText: '确认重开',
    cancelText: '继续战斗',
    danger: true,
    onConfirm: () => {
      pauseModal.classList.add('hidden');
      engine.startNewRun();
    }
  });
});
$('btn-quit').addEventListener('click', () => {
  openConfirmModal({
    tag: '提前撤离确认',
    title: '🏠 确认返回大厅？',
    desc: '当前战斗波次进度、已选战中技能与战前芯片增益将直接放弃，确定要撤离防线吗？',
    confirmText: '确认返回',
    cancelText: '继续守卫',
    danger: true,
    onConfirm: () => {
      pauseModal.classList.add('hidden');
      levelupModal.classList.add('hidden');
      engine.returnToMenu();
      refreshAllLobbyViews();
    }
  });
});
$('btn-double-loot').addEventListener('click', async () => {
  if (adActionBusy || lastRunReward.doubled || save.doubleClaimLeft <= 0) return;
  const dblBtn = $<HTMLButtonElement>('btn-double-loot');
  adActionBusy = true;
  dblBtn.disabled = true;
  try {
    const adRes = await showRewardedVideoAd('double_loot');
    if (!adRes.ok) {
      showToast(adRes.reason || '未完成广告观看', true);
      return;
    }
    if (lastRunReward.doubled || save.doubleClaimLeft <= 0) return;
    lastRunReward.doubled = true;
    save.doubleClaimLeft--;
    save.gold += lastRunReward.gold;
    save.credits += lastRunReward.credits;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.unlock();
    sound.playOverdrive();
    $('go-gold').textContent = (lastRunReward.gold * 2).toLocaleString();
    $('go-credits').textContent = (lastRunReward.credits * 2).toLocaleString();
    dblBtn.disabled = true;
    dblBtn.textContent = `✅ 已领取双倍！(剩余 ${save.doubleClaimLeft}/${getDailyDoubleCap()})`;
    dblBtn.style.opacity = '0.55';
    refreshAllLobbyViews();
    showToast(`⚡ 双倍成功！额外获得 💰+${lastRunReward.gold.toLocaleString()} · 💎+${lastRunReward.credits}`);
  } finally {
    adActionBusy = false;
    if (!lastRunReward.doubled && save.doubleClaimLeft > 0) dblBtn.disabled = false;
  }
});

$('btn-retry').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.startNewRun();
});
$('btn-go-shop').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.returnToMenu();
  switchTab('base');
  updateTopBarAndDots();
});
$('btn-go-menu').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  engine.returnToMenu();
  refreshAllLobbyViews();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('confirm-modal').classList.contains('hidden')) closeConfirmModal();
    else if (!$('input-modal').classList.contains('hidden')) closeInputModal();
    else if (!smeltModal.classList.contains('hidden')) smeltModal.classList.add('hidden');
    else if (!accountModal.classList.contains('hidden')) accountModal.classList.add('hidden');
    else if (!gachaModal.classList.contains('hidden')) gachaModal.classList.add('hidden');
    else if (!rankModal.classList.contains('hidden')) rankModal.classList.add('hidden');
    else if (!settingsModal.classList.contains('hidden')) settingsModal.classList.add('hidden');
  }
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

// Startup Splash Cover + Smart Commercial Auth Flow (Remembered -> 1-tap enter; First-time -> Login/Register or Guest)
function dismissSplashCover(): void {
  const sc = document.getElementById('splash-cover');
  if (!sc) return;
  sound.unlock();
  sound.playOverdrive();
  sc.style.opacity = '0';
  sc.style.pointerEvents = 'none';
  window.setTimeout(() => {
    sc.style.display = 'none';
  }, 360);
}

function syncSplashAccountPill(): void {
  const pill = document.getElementById('btn-splash-account');
  const guestBtn = document.getElementById('btn-splash-guest');
  const cur = getActiveAccount();
  const hasAuth = cur.username !== 'commander' || localStorage.getItem('sw_auth_ack') === '1';
  if (pill) {
    pill.textContent = hasAuth ? `👤 ${cur.nickname} · 切换` : '🔑 登录 / 注册';
  }
  if (guestBtn) {
    guestBtn.style.display = hasAuth ? 'none' : 'inline-block';
  }
}

const splashCover = document.getElementById('splash-cover');
if (splashCover) {
  syncSplashAccountPill();
  const accBtn = document.getElementById('btn-splash-account');
  const enterBtn = document.getElementById('btn-enter-game');
  const guestBtn = document.getElementById('btn-splash-guest');

  if (accBtn) {
    accBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = getActiveAccount();
      activeAccTab = cur.username !== 'commander' ? 'profile' : 'login';
      syncAccTabs();
      renderAccountModal();
      accountModal.classList.remove('hidden');
    });
  }
  if (enterBtn) {
    enterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = getActiveAccount();
      const hasAuth = cur.username !== 'commander' || localStorage.getItem('sw_auth_ack') === '1';
      if (hasAuth) {
        dismissSplashCover();
      } else {
        activeAccTab = 'login';
        syncAccTabs();
        renderAccountModal();
        accountModal.classList.remove('hidden');
        showToast('🔑 请登录或注册指挥官通行证（也可点下方“游客快速试玩”）');
      }
    });
  }
  if (guestBtn) {
    guestBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      try { localStorage.setItem('sw_auth_ack', '1'); } catch {}
      dismissSplashCover();
    });
  }
}

// Ambient stardust & golden ember particle canvas for the steady-HD Splash Cover (auto-pauses when hidden)
{
  const fxCanvas = document.getElementById('splash-fx-canvas') as HTMLCanvasElement | null;
  const splashEl = document.getElementById('splash-cover');
  if (fxCanvas && splashEl) {
    const fctx = fxCanvas.getContext('2d');
    if (fctx) {
      const W = 540;
      const H = 960;
      fxCanvas.width = W;
      fxCanvas.height = H;
      type SplashMote = {
        x: number;
        y: number;
        vx: number;
        vy: number;
        r: number;
        alpha: number;
        phase: number;
        color: string;
      };
      const palette = ['#fef08a', '#ffd43b', '#7dd3fc', '#bae6fd', '#fb923c'];
      const motes: SplashMote[] = Array.from({ length: 42 }, (_, idx) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 14,
        vy: -(12 + Math.random() * 26),
        r: 1.2 + Math.random() * 2.4,
        alpha: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        color: palette[idx % palette.length]
      }));
      let lastTs = performance.now();
      const tickSplashFx = (now: number) => {
        requestAnimationFrame(tickSplashFx);
        if (splashEl.style.display === 'none' || splashEl.style.opacity === '0' || document.hidden) {
          lastTs = now;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        fctx.clearRect(0, 0, W, H);
        fctx.save();
        fctx.globalCompositeOperation = 'lighter';
        for (const m of motes) {
          m.phase += dt * 2.4;
          m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
          m.y += m.vy * dt;
          if (m.y < -12) {
            m.y = H + 10;
            m.x = Math.random() * W;
          }
          if (m.x < -10) m.x = W + 10;
          if (m.x > W + 10) m.x = -10;
          const twinkle = 0.45 + 0.55 * Math.sin(m.phase * 1.4);
          const a = m.alpha * twinkle;
          const g = fctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.4);
          g.addColorStop(0, m.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          fctx.globalAlpha = a;
          fctx.fillStyle = g;
          fctx.beginPath();
          fctx.arc(m.x, m.y, m.r * 3.4, 0, Math.PI * 2);
          fctx.fill();
        }
        fctx.restore();
      };
      requestAnimationFrame(tickSplashFx);
    }
  }
}

// Auto-pause battle when player switches apps / minimizes tab (mobile & Douyin/WeChat Mini-Program UX guard)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.state === 'playing') {
    engine.togglePause();
  }
});
onPlatformLifecycle(() => {
  if (engine.state === 'playing') engine.togglePause();
});

// Periodic patrol clock refresh while in Lobby
setInterval(() => {
  if (engine.state === 'menu') {
    updateTopBarAndDots();
    if (activeTab === 'battle') renderBattleView();
  }
}, 30000);

refreshAllLobbyViews();
