/**
 * 《银翼防线》微信小游戏 / 抖音小游戏 完整商业级纯 Canvas 原生入口 (src/wx-entry.ts)
 * 完整 5 页签商业大厅（英雄/战宠/无人机 · 宝石抽卡/三合一 · 战斗/4模式/64关/主线/巡逻 · 基地/4武器/6部位锻造附魔 · 福利/签到/战令/分享）
 * + 100% 真实 CanvasEngine 20波战斗引擎 + 微信/抖音原生激励广告 + 微信好友分享 + WebAudio 音效！
 * 编译产物：wechat-minigame/game.js & douyin-minigame/game.js (< 260 KB，远低于 4MB 限制！)
 */

import { SoundEngine } from './audio/SoundEngine';
import {
  BATTLE_PASS_TIERS,
  createGemByRarity,
  DAILY_QUEST_DEFS,
  DIFFICULTIES,
  DRONE_MAX_LEVEL,
  DRONES,
  GACHA_PITY_MAX,
  GEAR_ENCHANT_COST,
  GEAR_MAX_LEVEL,
  GEAR_SLOTS,
  GEM_DRAW10_COST,
  GEM_DRAW_COST,
  getDroneUpgradeCost,
  getEquippedSkinForHero,
  getFiveTierMeta,
  getGearSetTier,
  getGearUpgradeCost,
  getPetUpgradeCost,
  getStageClearKey,
  HERO_SKINS,
  HEROES,
  LOGIN_REWARDS_7D,
  PET_MAX_LEVEL,
  PETS,
  rollGearEnchant,
  rollRandomGem,
  STAGES,
  WEAPONS
} from './constants';
import { CanvasEngine, STAGE_H, STAGE_W } from './game/CanvasEngine';
import {
  createPlatformImage,
  getMiniGameApi,
  onPlatformLifecycle,
  platformShare,
  resolveAssetUrl,
  showRewardedVideoAd
} from './platform';
import { addCommanderXp, loadSave, persistSave, recordRunResult } from './storage';
import type { DifficultyId, GameMode, GemItem, GemStatType, HudSnapshot, UpgradeDef, UpgradeRarity } from './types';

const GEM_STAT_META: Record<GemStatType, { short: string; fmt: (v: number) => string }> = {
  gunDmg: { short: '全伤', fmt: (v) => `+${v}%` },
  critRate: { short: '暴击', fmt: (v) => `+${v}%` },
  cooldown: { short: '冷却', fmt: (v) => `-${v}%` },
  bossDmg: { short: '首领', fmt: (v) => `+${v}%` },
  wallKillHeal: { short: '生机', fmt: (v) => `+${v}` },
  wallArmor: { short: '减伤', fmt: (v) => `+${v}%` },
  startPierce: { short: '穿透', fmt: (v) => `+${v}` },
  armorBreak: { short: '破甲', fmt: (v) => `+${v}%` },
  trueSight: { short: '弱点', fmt: (v) => `+${v}%` }
};

// ===== 1. CDN 静态资源域名配置（正式提审前替换为你的已备案国内 HTTPS CDN 域名！）=====
const DEFAULT_CDN = 'https://wuxing578.github.io/pixel-contra-final';
const G = globalThis as unknown as { __ASSET_BASE_URL__?: string };
if (!G.__ASSET_BASE_URL__) G.__ASSET_BASE_URL__ = DEFAULT_CDN;

const api = getMiniGameApi();
const sys = api?.getSystemInfoSync
  ? api.getSystemInfoSync()
  : { windowWidth: 414, windowHeight: 896, pixelRatio: 2 };

const canvas: HTMLCanvasElement = api?.createCanvas
  ? api.createCanvas()
  : (document.createElement('canvas') as HTMLCanvasElement);

const dpr = Math.min(2, Math.max(1, sys.pixelRatio || 1));
canvas.width = Math.round(sys.windowWidth * dpr);
canvas.height = Math.round(sys.windowHeight * dpr);

const scale = Math.min(canvas.width / STAGE_W, canvas.height / STAGE_H);
const vpOffsetX = (canvas.width - STAGE_W * scale) / 2;
const vpOffsetY = (canvas.height - STAGE_H * scale) / 2;

if (api?.showShareMenu) {
  api.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
}
if (api?.onShareAppMessage) {
  api.onShareAppMessage(() => ({
    title: '《银翼防线》20波极限守城！12大英雄 × 13种元素羁绊爽爆屏！',
    imageUrl: resolveAssetUrl('assets/splash_cover.webp')
  }));
}

// ===== 2. Game State & Persistence =====
const save = loadSave();
const sound = new SoundEngine();
sound.setBgmEnabled(save.settings.bgm);
sound.setSfxEnabled(save.settings.sfx);

type UiScreen = 'splash' | 'lobby' | 'battle' | 'levelup' | 'pause' | 'revive' | 'gameover';
type LobbyTab = 'hero' | 'gems' | 'battle' | 'base' | 'rewards';
type HeroSubTab = 'hero' | 'pet' | 'drone';

let uiScreen: UiScreen = 'splash';
let lobbyTab: LobbyTab = 'battle';
let heroSubTab: HeroSubTab = 'hero';
let previewHeroIdx = Math.max(0, HEROES.findIndex((h) => h.id === save.selectedHero));
let previewSkinIdx = 0;
let previewPetIdx = Math.max(0, PETS.findIndex((p) => p.id === save.equippedPet));
let previewDroneIdx = Math.max(0, DRONES.findIndex((d) => d.id === save.equippedDrone));
let previewWepIdx = Math.max(0, WEAPONS.findIndex((w) => w.id === save.equippedWeapon));
let hudSnap: HudSnapshot | null = null;
let levelChoices: UpgradeDef[] = [];
let lastSummary: {
  score: number;
  wave: number;
  kills: number;
  goldEarned: number;
  creditsEarned: number;
  victory: boolean;
  stars: number;
  doubled?: boolean;
} | null = null;
let toastMsg = '';
let toastUntil = 0;

function showMiniToast(msg: string, ms = 2200): void {
  toastMsg = msg;
  toastUntil = Date.now() + ms;
}

const uiImgCache: Record<string, HTMLImageElement> = {};
function getUiImg(rel: string): HTMLImageElement {
  if (!uiImgCache[rel]) {
    const im = createPlatformImage();
    im.src = resolveAssetUrl(rel);
    uiImgCache[rel] = im;
  }
  return uiImgCache[rel];
}
getUiImg('assets/splash_cover.webp');

interface HitBox {
  x: number;
  y: number;
  w: number;
  h: number;
  onTap: () => void;
}
let hitBoxes: HitBox[] = [];

function drawBtn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  bg: string,
  border: string,
  textColor: string,
  fontSize: number,
  onTap: () => void,
  subLabel?: string
): void {
  hitBoxes.push({ x, y, w, h, onTap });
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `900 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subLabel) {
    ctx.fillText(label, x + w / 2, y + h * 0.37);
    ctx.font = `700 ${Math.max(11, fontSize - 4)}px sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.fillText(subLabel, x + w / 2, y + h * 0.72);
  } else {
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}

function drawCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, border = 'rgba(148,163,184,0.3)'): void {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 31, 60, 0.93)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function fmtCompact(n: number): string {
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`;
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`;
  return n.toLocaleString();
}

function getPatrolGold(): { mins: number; gold: number } {
  const mins = Math.min(720, Math.max(0, Math.floor((Date.now() - (save.lastPatrolTime || Date.now())) / 60000)));
  const clearedCount = Object.values(save.clearedStages || {}).filter((s) => s > 0).length;
  const gold = Math.round(mins * (18 + clearedCount * 6));
  return { mins, gold };
}

function drawOneGemWithPity(): GemItem {
  save.gachaPity = (save.gachaPity || 0) + 1;
  let g: GemItem;
  if (save.gachaPity >= GACHA_PITY_MAX) {
    save.gachaPity = 0;
    g = createGemByRarity('mythic');
  } else {
    g = rollRandomGem();
    if (g.rarity === 'mythic') save.gachaPity = 0;
  }
  save.gems.unshift(g);
  const sameCnt = save.equippedGemIds.filter((id) => save.gems.find((x) => x.uid === id)?.stat === g.stat).length;
  if (save.equippedGemIds.length < 6 && sameCnt < 2) save.equippedGemIds.push(g.uid);
  return g;
}

const RARITY_RANK: Record<UpgradeRarity, number> = { common: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
const RARITY_COL: Record<UpgradeRarity, string> = {
  common: '#38bdf8',
  rare: '#c084fc',
  epic: '#fb923c',
  legendary: '#f43f5e',
  mythic: '#ffd43b'
};

function equipBestGems(): void {
  const sorted = [...save.gems].sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.value - a.value);
  const picked: GemItem[] = [];
  const counts: Record<string, number> = {};
  for (const g of sorted) {
    if (picked.length >= 6) break;
    const c = counts[g.stat] || 0;
    if (c < 2) {
      picked.push(g);
      counts[g.stat] = c + 1;
    }
  }
  save.equippedGemIds = picked.map((g) => g.uid);
  persistSave(save);
  engine.updateSaveRef(save);
  sound.playOverdrive();
  showMiniToast(`⚡ 已自动装配最强 ${picked.length} 颗核心宝石（同类限2）！`);
}

function fuseGems3To1(): void {
  const nextRarity: Partial<Record<UpgradeRarity, UpgradeRarity>> = {
    common: 'rare',
    rare: 'epic',
    epic: 'legendary',
    legendary: 'mythic'
  };
  let fused = 0;
  for (const r of ['common', 'rare', 'epic', 'legendary'] as UpgradeRarity[]) {
    const pool = save.gems.filter(
      (g) => g.rarity === r && !save.equippedGemIds.includes(g.uid) && !(save.lockedGemIds || []).includes(g.uid)
    );
    while (pool.length >= 3) {
      const batch = pool.splice(0, 3);
      for (const rem of batch) {
        const idx = save.gems.findIndex((x) => x.uid === rem.uid);
        if (idx !== -1) save.gems.splice(idx, 1);
      }
      save.gems.unshift(createGemByRarity(nextRarity[r]!));
      fused++;
    }
  }
  if (fused > 0) {
    persistSave(save);
    sound.playOverdrive();
    showMiniToast(`🔄 成功三合一进阶 ${fused} 颗更高品质宝石！`);
  } else {
    showMiniToast('未镶嵌同品质宝石不足 3 颗');
  }
}

// ===== 3. Instantiate Real 20-Wave CanvasEngine =====
const engine = new CanvasEngine(canvas, sound, save, {
  onHudUpdate: (hud) => {
    hudSnap = hud;
  },
  onLevelUpChoices: (choices) => {
    levelChoices = choices;
    uiScreen = 'levelup';
  },
  onReviveOffer: () => {
    uiScreen = 'revive';
  },
  onGameOver: (summary) => {
    const st = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
    if (summary.bossRushDamage !== undefined) {
      if (summary.bossRushDamage > (save.bestBossDamage || 0)) save.bestBossDamage = summary.bossRushDamage;
    } else if (summary.victory && save.selectedMode === 'campaign') {
      const ck = getStageClearKey(st.id, save.selectedDifficulty);
      if (summary.stars > (save.clearedStages[ck] || 0)) save.clearedStages[ck] = summary.stars;
    }
    recordRunResult(save, summary.score, summary.wave, summary.kills, summary.level, summary.creditsEarned, summary.goldEarned);
    lastSummary = { ...summary, doubled: false };
    uiScreen = 'gameover';
  },
  onAfterRender: (ctx) => {
    renderMiniGameOverlay(ctx);
  }
});

engine.setNativeViewport(vpOffsetX, vpOffsetY, scale);
onPlatformLifecycle(() => {
  if (engine.state === 'playing') {
    engine.togglePause();
    uiScreen = 'pause';
  }
});

// ===== 4. Pure-Canvas Commercial 5-Tab Lobby & Battle Overlay Renderer =====
function renderMiniGameOverlay(ctx: CanvasRenderingContext2D): void {
  hitBoxes = [];
  const t = Date.now() / 1000;

  // --- A. SPLASH SCREEN ---
  if (uiScreen === 'splash') {
    const cover = getUiImg('assets/splash_cover.webp');
    ctx.fillStyle = '#070b16';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    if (cover.width > 0) {
      const s = Math.max(STAGE_W / cover.width, STAGE_H / cover.height);
      const dw = cover.width * s;
      const dh = cover.height * s;
      ctx.drawImage(cover, (STAGE_W - dw) / 2, (STAGE_H - dh) / 2, dw, dh);
    }
    const grad = ctx.createLinearGradient(0, STAGE_H * 0.56, 0, STAGE_H);
    grad.addColorStop(0, 'rgba(7, 11, 22, 0)');
    grad.addColorStop(1, 'rgba(7, 11, 22, 0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, STAGE_H * 0.56, STAGE_W, STAGE_H * 0.44);

    for (let i = 0; i < 18; i++) {
      const mx = ((i * 83 + Math.sin(t + i) * 18) % STAGE_W + STAGE_W) % STAGE_W;
      const my = ((STAGE_H - ((t * (28 + (i % 4) * 10) + i * 67) % STAGE_H)) + STAGE_H) % STAGE_H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 212, 59, 0.65)' : 'rgba(125, 211, 252, 0.65)';
      ctx.beginPath();
      ctx.arc(mx, my, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('银 翼 防 线', STAGE_W / 2, STAGE_H - 210);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('末日科幻 × 东方国风 · 20波肉鸽防线守卫', STAGE_W / 2, STAGE_H - 168);

    drawBtn(ctx, 70, STAGE_H - 134, STAGE_W - 140, 66, '⚔️ 点击进入防线', '#f59e0b', '#fef08a', '#0b1120', 24, () => {
      sound.unlock();
      sound.playOverdrive();
      uiScreen = 'lobby';
    });
    drawToastBanner(ctx);
    return;
  }

  // --- B. FULL 5-TAB COMMERCIAL LOBBY ---
  if (uiScreen === 'lobby') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#070b16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Top Header Bar
    ctx.fillStyle = 'rgba(12, 19, 38, 0.96)';
    ctx.fillRect(0, 0, STAGE_W, 60);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Lv.${save.commanderLevel || 1} 银翼指挥官`, 16, 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`💰${fmtCompact(save.gold)}   💎${fmtCompact(save.credits)}`, STAGE_W - 16, 36);

    if (lobbyTab === 'hero') renderLobbyHeroTab(ctx);
    else if (lobbyTab === 'gems') renderLobbyGemsTab(ctx);
    else if (lobbyTab === 'battle') renderLobbyBattleTab(ctx);
    else if (lobbyTab === 'base') renderLobbyBaseTab(ctx);
    else renderLobbyRewardsTab(ctx);

    // Fixed Bottom 5-Tab Navigation Bar (Battle C-Position)
    ctx.fillStyle = 'rgba(10, 16, 32, 0.98)';
    ctx.fillRect(0, STAGE_H - 76, STAGE_W, 76);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, STAGE_H - 76);
    ctx.lineTo(STAGE_W, STAGE_H - 76);
    ctx.stroke();

    const tabs: { id: LobbyTab; icon: string; label: string }[] = [
      { id: 'hero', icon: '🦸', label: '英雄' },
      { id: 'gems', icon: '💎', label: '宝石' },
      { id: 'battle', icon: '⚔️', label: '战斗' },
      { id: 'base', icon: '🛠️', label: '基地' },
      { id: 'rewards', icon: '🎁', label: '福利' }
    ];
    tabs.forEach((tb, idx) => {
      const tw = STAGE_W / 5;
      const tx = idx * tw + 4;
      const active = lobbyTab === tb.id;
      drawBtn(
        ctx,
        tx,
        STAGE_H - 68,
        tw - 8,
        60,
        `${tb.icon} ${tb.label}`,
        active ? (tb.id === 'battle' ? '#f59e0b' : '#0284c7') : 'rgba(22,33,62,0.7)',
        active ? (tb.id === 'battle' ? '#fef08a' : '#7dd3fc') : 'rgba(100,116,139,0.28)',
        active && tb.id === 'battle' ? '#0b1120' : '#ffffff',
        15,
        () => {
          lobbyTab = tb.id;
          sound.playPickup(1.05);
        }
      );
    });

    drawToastBanner(ctx);
    return;
  }

  // --- C. LIVE BATTLE HUD ---
  if (hudSnap && (uiScreen === 'battle' || uiScreen === 'levelup' || uiScreen === 'pause' || uiScreen === 'revive')) {
    ctx.fillStyle = 'rgba(8, 13, 28, 0.78)';
    ctx.fillRect(0, 0, STAGE_W, 54);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LV.${hudSnap.level}  第${hudSnap.wave}/20波`, 12, 32);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(`分 ${fmtCompact(hudSnap.score)}  💰${hudSnap.goldEarned}`, STAGE_W * 0.52, 32);

    drawBtn(ctx, STAGE_W - 146, 9, 60, 36, `${hudSnap.speedMultiplier}x`, '#1e293b', '#38bdf8', '#fff', 14, () => {
      engine.toggleSpeed();
    });
    drawBtn(ctx, STAGE_W - 78, 9, 66, 36, '暂停', '#1e293b', '#94a3b8', '#fff', 14, () => {
      if (engine.state === 'playing') {
        engine.togglePause();
        uiScreen = 'pause';
      }
    });

    const shReady = hudSnap.empShieldRatio >= 1;
    drawBtn(
      ctx,
      STAGE_W - 224,
      STAGE_H - 62,
      100,
      46,
      shReady ? '🛡️ 护盾' : `🛡️ ${Math.round(hudSnap.empShieldRatio * 100)}%`,
      shReady ? '#0284c7' : '#1e293b',
      shReady ? '#7dd3fc' : '#475569',
      '#fff',
      14,
      () => engine.tryEmpShield()
    );
    const airReady = hudSnap.airstrikeCharge >= 100 && hudSnap.airstrikeCdLeft <= 0;
    drawBtn(
      ctx,
      STAGE_W - 114,
      STAGE_H - 62,
      100,
      46,
      hudSnap.airstrikeCdLeft > 0
        ? `✈️ ${hudSnap.airstrikeCdLeft}s`
        : airReady
          ? hudSnap.airstrikeFreeLeft > 0
            ? '✈️ 免费轰'
            : `✈️ 💰${hudSnap.airstrikeCost}`
          : `✈️ ${Math.round(hudSnap.airstrikeCharge)}%`,
      airReady ? '#f59e0b' : '#1e293b',
      airReady ? '#fef08a' : '#475569',
      airReady ? '#0b1120' : '#fff',
      14,
      () => engine.tryAirstrike()
    );
  }

  // --- D. LEVEL-UP 3-CARD MODAL ---
  if (uiScreen === 'levelup') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 升级！选择一项技能强化', STAGE_W / 2, 162);

    levelChoices.forEach((c, idx) => {
      const cy = 212 + idx * 160;
      const curLv = engine.getUpgradeLevel(c.id);
      drawBtn(
        ctx,
        32,
        cy,
        STAGE_W - 64,
        138,
        `${c.icon} ${c.name}  (Lv.${curLv} → ${curLv + 1})`,
        '#16213e',
        c.category === 'skill' ? '#38bdf8' : '#f59e0b',
        '#ffffff',
        20,
        () => {
          engine.applyUpgrade(c.id);
          uiScreen = 'battle';
        },
        c.desc(curLv + 1).slice(0, 34)
      );
    });

    drawBtn(ctx, 130, 720, STAGE_W - 260, 54, '🎲 刷新技能词条', '#1e293b', '#38bdf8', '#bae6fd', 18, () => {
      if (!engine.rerollLevelUp()) showMiniToast('本局刷新次数已用完');
    });
  }

  // --- E. PAUSE MODAL (with live Top DPS!) ---
  if (uiScreen === 'pause') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.84)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ 防线已暂停', STAGE_W / 2, 190);

    const stats = engine.getDamageStats().slice(0, 5);
    if (stats.length > 0) {
      drawCard(ctx, 48, 226, STAGE_W - 96, 178, '#38bdf8');
      ctx.fillStyle = '#bae6fd';
      ctx.font = '800 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('📊 本局技能伤害统计 TOP 5', 66, 254);
      stats.forEach((s, i) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${i + 1}. ${s.label}`, 66, 286 + i * 26);
        ctx.fillStyle = '#ffd43b';
        ctx.textAlign = 'right';
        ctx.fillText(fmtCompact(s.damage), STAGE_W - 66, 286 + i * 26);
      });
    }

    drawBtn(ctx, 76, 434, STAGE_W - 152, 62, '▶ 继续守卫', '#f59e0b', '#fef08a', '#0b1120', 22, () => {
      engine.togglePause();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 76, 514, STAGE_W - 152, 56, '🔄 重新挑战', '#0284c7', '#7dd3fc', '#ffffff', 19, () => {
      engine.startNewRun();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 76, 588, STAGE_W - 152, 56, '🏠 返回大厅', '#1e293b', '#64748b', '#e2e8f0', 19, () => {
      engine.returnToMenu();
      uiScreen = 'lobby';
    });
  }

  // --- F. REVIVE AD MODAL ---
  if (uiScreen === 'revive') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.86)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ff4d6d';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 防线濒危！紧急复活？', STAGE_W / 2, 320);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('恢复 60% 防线血量 + 4 秒无敌护盾 + 全屏清弹！', STAGE_W / 2, 368);

    drawBtn(ctx, 58, 420, STAGE_W - 116, 68, '🎬 看激励视频免费复活', '#16a34a', '#4ade80', '#ffffff', 21, () => {
      void showRewardedVideoAd('revive').then((res) => {
        if (!res.ok) {
          showMiniToast(res.reason || '未看完广告');
          return;
        }
        engine.acceptRevive();
        uiScreen = 'battle';
      });
    });
    drawBtn(ctx, 110, 514, STAGE_W - 220, 54, '放弃并结算', '#1e293b', '#64748b', '#cbd5e1', 18, () => {
      engine.declineRevive();
    });
  }

  // --- G. VICTORY / GAME OVER MODAL ---
  if (uiScreen === 'gameover' && lastSummary) {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = lastSummary.victory ? '#ffd43b' : '#ff4d6d';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lastSummary.victory ? '🏆 防线大捷！通关成功' : '💥 防线失守 · 战斗结算', STAGE_W / 2, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px sans-serif';
    ctx.fillText(`守住第 ${lastSummary.wave} 波 · 击杀 ${lastSummary.kills} 僵尸`, STAGE_W / 2, 294);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`收获 💰+${lastSummary.goldEarned.toLocaleString()}   💎+${lastSummary.creditsEarned}`, STAGE_W / 2, 338);

    if (!lastSummary.doubled) {
      drawBtn(ctx, 60, 404, STAGE_W - 120, 62, '🎬 看激励视频双倍战利品', '#7e22ce', '#e879f9', '#ffffff', 19, () => {
        void showRewardedVideoAd('double_loot').then((res) => {
          if (!res.ok || !lastSummary || lastSummary.doubled) {
            if (!res.ok) showMiniToast(res.reason || '未看完广告');
            return;
          }
          lastSummary.doubled = true;
          save.gold += lastSummary.goldEarned;
          save.credits += lastSummary.creditsEarned;
          persistSave(save);
          showMiniToast('⚡ 双倍战利品已到账！');
        });
      });
    }
    drawBtn(ctx, 60, 486, STAGE_W - 120, 56, '📤 分享战绩给微信好友', '#14532d', '#4ade80', '#ffffff', 19, () => {
      platformShare(`我在《银翼防线》守住第 ${lastSummary?.wave || 1} 波，狂揽 ${lastSummary?.score || 0} 分，快来挑战！`);
    });
    drawBtn(ctx, 60, 562, STAGE_W - 120, 62, '⚔️ 再战一局', '#f59e0b', '#fef08a', '#0b1120', 22, () => {
      engine.startNewRun();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 60, 642, STAGE_W - 120, 56, '🏠 返回大厅', '#1e293b', '#64748b', '#e2e8f0', 19, () => {
      engine.returnToMenu();
      uiScreen = 'lobby';
    });
  }

  drawToastBanner(ctx);
}

// ===== TAB 1: HERO / SKINS / PETS / DRONES =====
function renderLobbyHeroTab(ctx: CanvasRenderingContext2D): void {
  const subs: { id: HeroSubTab; label: string }[] = [
    { id: 'hero', label: '🦸 英雄与皮肤(12)' },
    { id: 'pet', label: '🐾 战宠(8)' },
    { id: 'drone', label: '🛸 无人机(8)' }
  ];
  subs.forEach((s, i) => {
    const active = heroSubTab === s.id;
    drawBtn(ctx, 18 + i * 170, 74, 162, 42, s.label, active ? '#0284c7' : '#16213e', active ? '#7dd3fc' : '#334155', '#fff', 14, () => {
      heroSubTab = s.id;
      sound.playPickup(1.05);
    });
  });

  if (heroSubTab === 'hero') {
    const hero = HEROES[previewHeroIdx] || HEROES[0];
    const heroSkins = HERO_SKINS.filter((s) => s.heroId === hero.id);
    if (previewSkinIdx >= heroSkins.length) previewSkinIdx = 0;
    const skin = heroSkins[previewSkinIdx] || getEquippedSkinForHero(hero.id, save.equippedSkinsByHero);
    const heroOwned = save.unlockedHeroes.includes(hero.id);
    const skinOwned = skin.cost === 0 || (save.unlockedSkins || []).includes(skin.id);
    const heroEq = save.selectedHero === hero.id;
    const skinEq = getEquippedSkinForHero(hero.id, save.equippedSkinsByHero).id === skin.id;

    drawCard(ctx, 18, 130, STAGE_W - 36, 736, skin.haloColor || '#38bdf8');
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${hero.icon} ${hero.name} · ${hero.title} (${previewHeroIdx + 1}/12)`, STAGE_W / 2, 168);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '800 15px sans-serif';
    ctx.fillText(`${skin.icon} ${skin.name} (${previewSkinIdx + 1}/${heroSkins.length})`, STAGE_W / 2, 196);

    const artImg = getUiImg(skin.fullPoster || skin.sprite || hero.sprite);
    if (artImg.width > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(74, 214, STAGE_W - 148, 364, 16);
      ctx.clip();
      const s = Math.max((STAGE_W - 148) / artImg.width, 364 / artImg.height);
      const dw = artImg.width * s;
      const dh = artImg.height * s;
      ctx.drawImage(artImg, STAGE_W / 2 - dw / 2, 214 + (364 - dh) / 2, dw, dh);
      ctx.restore();
    }

    drawBtn(ctx, 28, 360, 42, 66, '◀', 'rgba(15,23,42,0.85)', '#38bdf8', '#fff', 20, () => {
      previewHeroIdx = (previewHeroIdx - 1 + HEROES.length) % HEROES.length;
      previewSkinIdx = 0;
    });
    drawBtn(ctx, STAGE_W - 70, 360, 42, 66, '▶', 'rgba(15,23,42,0.85)', '#38bdf8', '#fff', 20, () => {
      previewHeroIdx = (previewHeroIdx + 1) % HEROES.length;
      previewSkinIdx = 0;
    });

    // 6-Skin Quick Switch Dots
    heroSkins.forEach((sk, idx) => {
      const bx = 34 + idx * 79;
      const sel = idx === previewSkinIdx;
      drawBtn(
        ctx,
        bx,
        594,
        72,
        44,
        sk.icon + (idx === 0 ? '原' : `${idx}阶`),
        sel ? '#1e3a8a' : '#0f172a',
        sel ? '#ffd43b' : '#475569',
        '#fff',
        12,
        () => {
          previewSkinIdx = idx;
          sound.playPickup(1.1);
        }
      );
    });

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hero.passiveDesc.slice(0, 35), STAGE_W / 2, 666);
    ctx.fillStyle = '#fde047';
    ctx.fillText(skin.bonusDesc.slice(0, 36), STAGE_W / 2, 692);

    // Bottom dual action buttons: Hero Deploy/Buy + Skin Equip/Buy
    drawBtn(
      ctx,
      30,
      724,
      232,
      58,
      heroEq ? '✅ 英雄出战中' : heroOwned ? '⚔️ 切换出战' : `💎${hero.unlockCost} 解锁英雄`,
      heroEq ? '#1e293b' : heroOwned ? '#0284c7' : '#f59e0b',
      heroEq ? '#475569' : '#fef08a',
      heroEq || heroOwned ? '#fff' : '#0b1120',
      16,
      () => {
        if (heroEq) return;
        if (!heroOwned) {
          if (save.credits < hero.unlockCost) return showMiniToast(`💎 钻石不足（需 ${hero.unlockCost}）`);
          save.credits -= hero.unlockCost;
          save.unlockedHeroes.push(hero.id);
        }
        save.selectedHero = hero.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.playOverdrive();
        showMiniToast(`⚔️ ${hero.name} 已出战！`);
      }
    );
    drawBtn(
      ctx,
      278,
      724,
      232,
      58,
      skinEq ? '✅ 皮肤已穿戴' : skinOwned ? '👔 穿戴皮肤' : `💎${skin.cost} 解锁皮肤`,
      skinEq ? '#1e293b' : skinOwned ? '#7e22ce' : '#f59e0b',
      skinEq ? '#475569' : '#fde047',
      skinEq || skinOwned ? '#fff' : '#0b1120',
      16,
      () => {
        if (skinEq) return;
        if (!skinOwned) {
          if (save.credits < skin.cost) return showMiniToast(`💎 钻石不足（需 ${skin.cost}）`);
          save.credits -= skin.cost;
          save.unlockedSkins.push(skin.id);
        }
        save.equippedSkinsByHero[hero.id] = skin.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.playOverdrive();
        showMiniToast(`✨ 已穿戴 ${skin.name}！`);
      }
    );
  } else if (heroSubTab === 'pet') {
    const pet = PETS[previewPetIdx] || PETS[0];
    const owned = save.unlockedPets.includes(pet.id);
    const eq = save.equippedPet === pet.id;
    const lv = save.petLevels?.[pet.id] || 1;
    const upCost = getPetUpgradeCost(lv);

    drawCard(ctx, 18, 130, STAGE_W - 36, 736, pet.color);
    ctx.fillStyle = '#fff';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${pet.icon} ${pet.name} (${previewPetIdx + 1}/8) · Lv.${lv}`, STAGE_W / 2, 174);
    const pImg = getUiImg(pet.sprite || 'assets/pet_spark.webp');
    if (pImg.width > 0) ctx.drawImage(pImg, STAGE_W / 2 - 140, 210, 280, 280);

    drawBtn(ctx, 30, 320, 48, 66, '◀', '#0f172a', '#38bdf8', '#fff', 20, () => {
      previewPetIdx = (previewPetIdx - 1 + PETS.length) % PETS.length;
    });
    drawBtn(ctx, STAGE_W - 78, 320, 48, 66, '▶', '#0f172a', '#38bdf8', '#fff', 20, () => {
      previewPetIdx = (previewPetIdx + 1) % PETS.length;
    });

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 14px sans-serif';
    ctx.fillText(`技能【${pet.skillName}】：${pet.skillDesc.slice(0, 26)}`, STAGE_W / 2, 534);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`永久光环：${pet.bonusDesc}（指挥官 Lv.5 上阵）`, STAGE_W / 2, 566);

    drawBtn(
      ctx,
      40,
      610,
      STAGE_W - 80,
      62,
      eq ? '⏸ 取消参战' : owned ? '🐾 出战该战宠' : `💎${pet.cost} 领养战宠`,
      eq ? '#334155' : owned ? '#0284c7' : '#f59e0b',
      '#7dd3fc',
      eq || owned ? '#fff' : '#0b1120',
      19,
      () => {
        if (eq) {
          save.equippedPet = 'none';
          persistSave(save);
          engine.updateSaveRef(save);
          return showMiniToast('⏸ 已取消战宠参战');
        }
        if (!owned) {
          if (save.credits < pet.cost) return showMiniToast(`💎 钻石不足（需 ${pet.cost}）`);
          save.credits -= pet.cost;
          save.unlockedPets.push(pet.id);
        }
        save.equippedPet = pet.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.playOverdrive();
        showMiniToast(`🐾 ${pet.name} 已出战！`);
      }
    );

    if (owned) {
      drawBtn(
        ctx,
        40,
        694,
        STAGE_W - 80,
        58,
        lv >= PET_MAX_LEVEL ? '👑 战宠已满级' : `⬆️ 升级战宠 Lv.${lv}→${lv + 1} (💰${upCost})`,
        '#1e3a8a',
        '#38bdf8',
        '#fff',
        17,
        () => {
          if (lv >= PET_MAX_LEVEL) return;
          if (save.gold < upCost) return showMiniToast(`💰 金币不足（需 ${upCost}）`);
          save.gold -= upCost;
          save.petLevels[pet.id] = lv + 1;
          persistSave(save);
          sound.playLevelUp();
          showMiniToast(`🐾 ${pet.name} 升至 Lv.${lv + 1}！`);
        }
      );
    }
  } else {
    const dr = DRONES[previewDroneIdx] || DRONES[0];
    const owned = save.unlockedDrones.includes(dr.id);
    const eq = save.equippedDrone === dr.id;
    const lv = save.droneLevels?.[dr.id] || 1;
    const upCost = getDroneUpgradeCost(lv);

    drawCard(ctx, 18, 130, STAGE_W - 36, 736, dr.color);
    ctx.fillStyle = '#fff';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${dr.icon} ${dr.name} (${previewDroneIdx + 1}/8) · Lv.${lv}`, STAGE_W / 2, 174);
    const dImg = getUiImg(`assets/${dr.id}.webp`);
    if (dImg.width > 0) ctx.drawImage(dImg, STAGE_W / 2 - 140, 210, 280, 280);

    drawBtn(ctx, 30, 320, 48, 66, '◀', '#0f172a', '#38bdf8', '#fff', 20, () => {
      previewDroneIdx = (previewDroneIdx - 1 + DRONES.length) % DRONES.length;
    });
    drawBtn(ctx, STAGE_W - 78, 320, 48, 66, '▶', '#0f172a', '#38bdf8', '#fff', 20, () => {
      previewDroneIdx = (previewDroneIdx + 1) % DRONES.length;
    });

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 14px sans-serif';
    ctx.fillText(`技能【${dr.skillName}】：${dr.skillDesc.slice(0, 26)}`, STAGE_W / 2, 534);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`永久加成：${dr.bonusDesc}（指挥官 Lv.8 上阵）`, STAGE_W / 2, 566);

    const priceTxt = dr.costDiamonds > 0 ? `💎${dr.costDiamonds} 解锁无人机` : `💰${dr.costGold} 解锁无人机`;
    drawBtn(
      ctx,
      40,
      610,
      STAGE_W - 80,
      62,
      eq ? '⏸ 取消参战' : owned ? '🛸 部署出战' : priceTxt,
      eq ? '#334155' : owned ? '#0284c7' : '#f59e0b',
      '#7dd3fc',
      eq || owned ? '#fff' : '#0b1120',
      19,
      () => {
        if (eq) {
          save.equippedDrone = 'none';
          persistSave(save);
          engine.updateSaveRef(save);
          return showMiniToast('⏸ 已取消无人机参战');
        }
        if (!owned) {
          if (dr.costDiamonds > 0) {
            if (save.credits < dr.costDiamonds) return showMiniToast(`💎 钻石不足（需 ${dr.costDiamonds}）`);
            save.credits -= dr.costDiamonds;
          } else {
            if (save.gold < dr.costGold) return showMiniToast(`💰 金币不足（需 ${dr.costGold}）`);
            save.gold -= dr.costGold;
          }
          save.unlockedDrones.push(dr.id);
        }
        save.equippedDrone = dr.id;
        persistSave(save);
        engine.updateSaveRef(save);
        sound.playOverdrive();
        showMiniToast(`🛸 ${dr.name} 已部署！`);
      }
    );
    if (owned) {
      drawBtn(
        ctx,
        40,
        694,
        STAGE_W - 80,
        58,
        lv >= DRONE_MAX_LEVEL ? '👑 无人机已满级' : `⬆️ 升级无人机 Lv.${lv}→${lv + 1} (💰${upCost})`,
        '#1e3a8a',
        '#38bdf8',
        '#fff',
        17,
        () => {
          if (lv >= DRONE_MAX_LEVEL) return;
          if (save.gold < upCost) return showMiniToast(`💰 金币不足（需 ${upCost}）`);
          save.gold -= upCost;
          save.droneLevels[dr.id] = lv + 1;
          persistSave(save);
          sound.playLevelUp();
          showMiniToast(`🛸 ${dr.name} 升至 Lv.${lv + 1}！`);
        }
      );
    }
  }
}

// ===== TAB 2: CORE GEMS & GACHA =====
function renderLobbyGemsTab(ctx: CanvasRenderingContext2D): void {
  drawCard(ctx, 18, 76, STAGE_W - 36, 176, '#38bdf8');
  ctx.fillStyle = '#fff';
  ctx.font = '900 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`💎 已镶嵌核心宝石槽 (${save.equippedGemIds.length}/6 · 同类限2)`, 34, 108);

  for (let i = 0; i < 6; i++) {
    const gid = save.equippedGemIds[i];
    const g = save.gems.find((x) => x.uid === gid);
    const gx = 28 + i * 81;
    if (g) {
      const m = GEM_STAT_META[g.stat];
      drawBtn(ctx, gx, 128, 75, 104, m.fmt(g.value), '#172554', RARITY_COL[g.rarity], '#fff', 15, () => {
        save.equippedGemIds = save.equippedGemIds.filter((id) => id !== g.uid);
        persistSave(save);
        engine.updateSaveRef(save);
        showMiniToast(`已卸下 ${g.name}`);
      }, m.short);
    } else {
      drawCard(ctx, gx, 128, 75, 104, 'rgba(148,163,184,0.28)');
      ctx.fillStyle = '#64748b';
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('空槽', gx + 37, 184);
    }
  }

  // Gacha Supply Card
  drawCard(ctx, 18, 268, STAGE_W - 36, 198, '#f59e0b');
  ctx.fillStyle = '#ffd43b';
  ctx.font = '900 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('✨ 核心宝石补给箱', 34, 300);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 13px sans-serif';
  ctx.fillText(`保底 👑典藏星核：${save.gachaPity || 0}/${GACHA_PITY_MAX}`, STAGE_W - 34, 300);

  drawBtn(ctx, 34, 324, 226, 60, `✨ 单抽 💎${GEM_DRAW_COST}`, '#f59e0b', '#fef08a', '#0b1120', 18, () => {
    if (save.credits < GEM_DRAW_COST) return showMiniToast(`💎 钻石不足（需 ${GEM_DRAW_COST}）`);
    save.credits -= GEM_DRAW_COST;
    const g = drawOneGemWithPity();
    save.dailyQuests.draws = (save.dailyQuests.draws || 0) + 1;
    persistSave(save);
    sound.playOverdrive();
    showMiniToast(`🎉 抽中 ${g.name}！`);
  });
  drawBtn(ctx, 280, 324, 226, 60, `🔥 十连 💎${GEM_DRAW10_COST}`, '#e11d48', '#fda4af', '#ffffff', 18, () => {
    if (save.credits < GEM_DRAW10_COST) return showMiniToast(`💎 钻石不足（需 ${GEM_DRAW10_COST}）`);
    save.credits -= GEM_DRAW10_COST;
    const pulled = Array.from({ length: 10 }, () => drawOneGemWithPity());
    save.dailyQuests.draws = (save.dailyQuests.draws || 0) + 10;
    persistSave(save);
    sound.playOverdrive();
    const best = pulled.sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity])[0];
    showMiniToast(`🎉 十连出货！最高：${best.name}`);
  });

  drawBtn(ctx, 34, 398, 226, 50, '⚡ 一键最强装配', '#0284c7', '#7dd3fc', '#fff', 15, equipBestGems);
  drawBtn(ctx, 280, 398, 226, 50, '🔄 批量三合一升阶', '#7e22ce', '#d8b4fe', '#fff', 15, fuseGems3To1);

  // Backpack Preview Grid (Top 8 Gems)
  drawCard(ctx, 18, 482, STAGE_W - 36, 384, 'rgba(148,163,184,0.35)');
  ctx.fillStyle = '#fff';
  ctx.font = '900 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🎒 核心宝石背包 (共 ${save.gems.length} 颗 · 点击镶嵌)`, 34, 514);

  const shown = save.gems.slice(0, 8);
  shown.forEach((g, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const gx = 32 + col * 121;
    const gy = 536 + row * 150;
    const m = GEM_STAT_META[g.stat];
    const eq = save.equippedGemIds.includes(g.uid);
    drawBtn(
      ctx,
      gx,
      gy,
      112,
      134,
      m.fmt(g.value),
      eq ? '#1e3a8a' : '#0f172a',
      RARITY_COL[g.rarity],
      '#fff',
      17,
      () => {
        if (eq) {
          save.equippedGemIds = save.equippedGemIds.filter((id) => id !== g.uid);
        } else {
          const sameCnt = save.equippedGemIds.filter((id) => save.gems.find((x) => x.uid === id)?.stat === g.stat).length;
          if (sameCnt >= 2) {
            showMiniToast(`同类词条【${m.short}】最多镶嵌 2 颗`);
            return;
          }
          if (save.equippedGemIds.length < 6) {
            save.equippedGemIds.push(g.uid);
          } else {
            save.equippedGemIds[5] = g.uid;
          }
        }
        persistSave(save);
        engine.updateSaveRef(save);
        sound.playPickup(1.15);
      },
      eq ? `${m.short} ✓` : m.short
    );
  });
}

// ===== TAB 3: BATTLE HOME (4 Modes, 64 Stages, Patrol, Launch!) =====
function renderLobbyBattleTab(ctx: CanvasRenderingContext2D): void {
  const hero = HEROES.find((h) => h.id === save.selectedHero) || HEROES[0];
  const wep = WEAPONS.find((w) => w.id === save.equippedWeapon) || WEAPONS[0];
  const pet = PETS.find((p) => p.id === save.equippedPet);

  // Active Loadout Summary Banner
  drawCard(ctx, 18, 76, STAGE_W - 36, 134, '#38bdf8');
  const hImg = getUiImg(hero.sprite);
  if (hImg.width > 0) ctx.drawImage(hImg, 28, 86, 110, 110);
  ctx.fillStyle = '#fff';
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${hero.icon} ${hero.name}`, 148, 114);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 13px sans-serif';
  ctx.fillText(`${wep.icon} ${wep.name} · ${pet ? `${pet.icon}${pet.name}` : '未上阵战宠'}`, 148, 144);
  ctx.fillStyle = '#fde047';
  ctx.fillText(hero.passiveDesc.slice(0, 26), 148, 174);
  drawBtn(ctx, STAGE_W - 108, 92, 76, 36, '更换', '#0284c7', '#7dd3fc', '#fff', 13, () => {
    lobbyTab = 'hero';
  });

  // 4-Mode Strip
  const modes: { id: GameMode; label: string }[] = [
    { id: 'campaign', label: '🎯 闯关' },
    { id: 'endless', label: '♾️ 无尽' },
    { id: 'daily', label: '🔥 每日' },
    { id: 'bossrush', label: '👹 讨伐' }
  ];
  modes.forEach((m, idx) => {
    const active = save.selectedMode === m.id;
    drawBtn(ctx, 18 + idx * 128, 226, 120, 44, m.label, active ? '#0284c7' : '#16213e', active ? '#7dd3fc' : '#334155', '#fff', 15, () => {
      save.selectedMode = m.id;
      persistSave(save);
      sound.playPickup(1.05);
    });
  });

  // Stage & Difficulty Card
  const sIdx = Math.max(0, STAGES.findIndex((s) => s.id === save.selectedStage));
  const st = STAGES[sIdx];
  const stars = save.clearedStages[getStageClearKey(st.id, save.selectedDifficulty)] || 0;
  drawCard(ctx, 18, 286, STAGE_W - 36, 212, 'rgba(56,189,248,0.45)');
  ctx.fillStyle = '#ffd43b';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${st.icon} ${st.name}`, STAGE_W / 2, 330);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 14px sans-serif';
  ctx.fillText(
    `第 ${Math.floor(sIdx / 8) + 1} 章 · ${st.subtitle} · ${stars > 0 ? '★'.repeat(stars) : '未通关'}`,
    STAGE_W / 2,
    364
  );

  drawBtn(ctx, 34, 306, 50, 56, '◀', '#0f172a', '#38bdf8', '#fff', 20, () => {
    if (sIdx > 0) {
      save.selectedStage = STAGES[sIdx - 1].id;
      persistSave(save);
    }
  });
  drawBtn(ctx, STAGE_W - 84, 306, 50, 56, '▶', '#0f172a', '#38bdf8', '#fff', 20, () => {
    if (sIdx < STAGES.length - 1) {
      save.selectedStage = STAGES[sIdx + 1].id;
      persistSave(save);
    }
  });

  const diffs: DifficultyId[] = ['normal', 'hard', 'nightmare'];
  diffs.forEach((d, i) => {
    const active = save.selectedDifficulty === d;
    const df = DIFFICULTIES[d];
    drawBtn(
      ctx,
      34 + i * 160,
      414,
      150,
      58,
      `${df.name} ${df.badge}`,
      active ? '#0284c7' : '#0f172a',
      active ? '#7dd3fc' : '#475569',
      '#fff',
      16,
      () => {
        save.selectedDifficulty = d;
        persistSave(save);
      }
    );
  });

  // Patrol Idle Loot Card
  const p = getPatrolGold();
  drawBtn(
    ctx,
    18,
    518,
    STAGE_W - 36,
    78,
    `🚁 防线巡逻挂机收益 (${p.mins}分钟)`,
    'rgba(20, 83, 45, 0.85)',
    '#4ade80',
    '#ffffff',
    17,
    () => {
      if (p.gold <= 0) return showMiniToast('巡逻累积中，稍后再领！');
      save.gold += p.gold;
      save.lastPatrolTime = Date.now();
      addCommanderXp(save, Math.min(180, Math.floor(p.mins * 1.5)));
      persistSave(save);
      sound.playOverdrive();
      showMiniToast(`🚁 领取巡逻收益 💰+${p.gold.toLocaleString()}！`);
    },
    `点击领取 💰+${p.gold.toLocaleString()}（纯金币补给）`
  );

  // Quick Records / Best Score Bar
  drawCard(ctx, 18, 616, STAGE_W - 36, 126, 'rgba(148,163,184,0.3)');
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🏆 最高守波：第 ${save.bestWave} 波   |   最高分：${fmtCompact(save.bestScore)}`, STAGE_W / 2, 658);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px sans-serif';
  ctx.fillText('提示：战斗中按住屏幕可手动集火，点击空投/火球可凌空拦截！', STAGE_W / 2, 698);

  // Launch CTA
  drawBtn(ctx, 18, 766, STAGE_W - 36, 86, '⚔️ 开始守卫防线 (20波)', '#f59e0b', '#fef08a', '#0b1120', 25, () => {
    sound.unlock();
    engine.updateSaveRef(save);
    engine.startNewRun();
    uiScreen = 'battle';
  });
}

// ===== TAB 4: BASE ARMORY & 6-SLOT GEAR FORGE =====
function renderLobbyBaseTab(ctx: CanvasRenderingContext2D): void {
  const wep = WEAPONS[previewWepIdx] || WEAPONS[0];
  const owned = save.unlockedWeapons.includes(wep.id);
  const eq = save.equippedWeapon === wep.id;

  drawCard(ctx, 18, 76, STAGE_W - 36, 246, eq ? '#ffd43b' : '#38bdf8');
  ctx.fillStyle = '#fff';
  ctx.font = '900 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${wep.icon} ${wep.name}（${wep.tag}）`, STAGE_W / 2, 110);
  const wImg = getUiImg(`assets/wep_${wep.id}.webp`);
  if (wImg.width > 0) ctx.drawImage(wImg, STAGE_W / 2 - 78, 122, 156, 110);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 12px sans-serif';
  ctx.fillText(wep.desc.slice(0, 36), STAGE_W / 2, 246);

  drawBtn(ctx, 30, 156, 44, 52, '◀', '#0f172a', '#38bdf8', '#fff', 18, () => {
    previewWepIdx = (previewWepIdx - 1 + WEAPONS.length) % WEAPONS.length;
  });
  drawBtn(ctx, STAGE_W - 74, 156, 44, 52, '▶', '#0f172a', '#38bdf8', '#fff', 18, () => {
    previewWepIdx = (previewWepIdx + 1) % WEAPONS.length;
  });
  const priceTxt = wep.costDiamonds > 0 ? `💎${wep.costDiamonds} 解锁并装备` : `💰${wep.costGold} 解锁并装备`;
  drawBtn(ctx, 64, 262, STAGE_W - 128, 46, eq ? '✅ 当前已装备' : owned ? '🔫 切换装备' : priceTxt, eq ? '#1e293b' : '#f59e0b', '#fef08a', eq ? '#94a3b8' : '#0b1120', 15, () => {
    if (eq) return;
    if (!owned) {
      if (wep.costDiamonds > 0) {
        if (save.credits < wep.costDiamonds) return showMiniToast(`💎 钻石不足（需 ${wep.costDiamonds}）`);
        save.credits -= wep.costDiamonds;
      } else {
        if (save.gold < wep.costGold) return showMiniToast(`💰 金币不足（需 ${wep.costGold}）`);
        save.gold -= wep.costGold;
      }
      save.unlockedWeapons.push(wep.id);
    }
    save.equippedWeapon = wep.id;
    persistSave(save);
    engine.updateSaveRef(save);
    sound.playOverdrive();
    showMiniToast(`🔫 已装备 ${wep.name}！`);
  });

  // 6-Slot Gear Forge Grid
  const setTier = getGearSetTier(save.gear);
  const cmdCap = Math.min(GEAR_MAX_LEVEL, save.commanderLevel || 1);
  ctx.fillStyle = '#fde047';
  ctx.font = '800 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`6部位无损继承锻造（当前共鸣 ${setTier} 阶 · 上限 Lv.${cmdCap}）`, STAGE_W / 2, 348);

  GEAR_SLOTS.forEach((g, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const gx = 18 + col * 256;
    const gy = 366 + row * 158;
    const lv = save.gear[g.id] || 1;
    const cost = getGearUpgradeCost(lv);
    const tm = getFiveTierMeta(lv, GEAR_MAX_LEVEL);
    const ench = save.gearEnchants?.[g.id];

    drawCard(ctx, gx, gy, 248, 146, '#38bdf8');
    ctx.fillStyle = '#fff';
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${g.icon} ${g.name}`, gx + 12, gy + 28);
    ctx.fillStyle = '#ffd43b';
    ctx.textAlign = 'right';
    ctx.fillText(`${tm.tierLabel} Lv.${lv}/${cmdCap}`, gx + 236, gy + 28);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(g.statLabel(lv), gx + 12, gy + 56);
    ctx.fillStyle = ench ? '#e879f9' : '#64748b';
    ctx.font = '700 12px sans-serif';
    ctx.fillText(ench ? `✨${ench.name} ${ench.desc}` : '未附魔', gx + 12, gy + 78);

    drawBtn(ctx, gx + 10, gy + 94, 134, 42, lv >= cmdCap ? `需Lv.${lv + 1}` : `锻造 💰${cost}`, '#f59e0b', '#fef08a', '#0b1120', 13, () => {
      if (lv >= cmdCap) return showMiniToast(`🔒 需指挥官 Lv.${lv + 1}`);
      if (save.gold < cost) return showMiniToast(`💰 金币不足（需 ${cost}）`);
      save.gold -= cost;
      save.gear[g.id] = lv + 1;
      save.dailyQuests.upgrades = (save.dailyQuests.upgrades || 0) + 1;
      persistSave(save);
      sound.playLevelUp();
    });
    drawBtn(ctx, gx + 150, gy + 94, 88, 42, `✨附魔`, '#0284c7', '#7dd3fc', '#fff', 13, () => {
      if (save.gold < GEAR_ENCHANT_COST) return showMiniToast(`💰 金币不足（需 ${GEAR_ENCHANT_COST}）`);
      save.gold -= GEAR_ENCHANT_COST;
      const r = rollGearEnchant();
      save.gearEnchants[g.id] = r;
      persistSave(save);
      sound.playOverdrive();
      showMiniToast(`✨ 附魔：${r.name} ${r.desc}`);
    });
  });
}

// ===== TAB 5: REWARDS / SIGN-IN / DAILY QUESTS / SHARE =====
function renderLobbyRewardsTab(ctx: CanvasRenderingContext2D): void {
  const today = new Date().toISOString().slice(0, 10);
  const canSign = save.lastDailyDate !== today;
  const dayIdx = (save.loginDaysClaimed || 0) % LOGIN_REWARDS_7D.length;
  const signReward = LOGIN_REWARDS_7D[dayIdx];

  drawBtn(
    ctx,
    18,
    78,
    STAGE_W - 36,
    88,
    canSign ? `📅 今日签到领奖（第 ${dayIdx + 1} 天）` : '✅ 今日已完成签到',
    canSign ? '#f59e0b' : '#1e293b',
    canSign ? '#fef08a' : '#475569',
    canSign ? '#0b1120' : '#94a3b8',
    19,
    () => {
      if (!canSign) return showMiniToast('明天再来领取下一日补给吧！');
      save.lastDailyDate = today;
      save.loginDaysClaimed = (save.loginDaysClaimed || 0) + 1;
      if (signReward.gold) save.gold += signReward.gold;
      if (signReward.diamonds) save.credits += signReward.diamonds;
      persistSave(save);
      sound.playOverdrive();
      showMiniToast(`🎁 签到成功：${signReward.label}！`);
    },
    `奖励：${signReward.label}`
  );

  // Daily Quests
  drawCard(ctx, 18, 184, STAGE_W - 36, 392, '#38bdf8');
  ctx.fillStyle = '#fff';
  ctx.font = '900 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📋 每日任务（零点刷新 · 免费赚钻）', 34, 218);

  DAILY_QUEST_DEFS.forEach((q, idx) => {
    const qy = 240 + idx * 82;
    const cur = save.dailyQuests?.[q.field] || 0;
    const claimed = (save.dailyQuests?.claimed || []).includes(q.id);
    const ready = !claimed && cur >= q.target;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${q.title} (${Math.min(cur, q.target)}/${q.target})`, 34, qy + 24);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 12px sans-serif';
    ctx.fillText(`${q.desc} · 💎${q.diamonds} 💰${q.gold}`, 34, qy + 48);

    drawBtn(
      ctx,
      STAGE_W - 134,
      qy + 10,
      100,
      46,
      claimed ? '已领取' : ready ? '🎁 领取' : '进行中',
      ready ? '#16a34a' : '#1e293b',
      ready ? '#4ade80' : '#475569',
      ready ? '#fff' : '#94a3b8',
      14,
      () => {
        if (!ready) return;
        save.dailyQuests.claimed.push(q.id);
        save.credits += q.diamonds;
        save.gold += q.gold;
        save.passXp += q.passXp;
        addCommanderXp(save, 120);
        persistSave(save);
        sound.playOverdrive();
        showMiniToast(`🎁 任务完成：💎+${q.diamonds} 💰+${q.gold}`);
      }
    );
  });

  // Battle Pass Summary
  const maxBpXp = BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].xpRequired;
  const nextTier = BATTLE_PASS_TIERS.find((t) => !(save.claimedPassTiers || []).includes(t.tier) && save.passXp >= t.xpRequired);
  drawBtn(
    ctx,
    18,
    594,
    STAGE_W - 36,
    92,
    nextTier ? `🎖️ 领取战令第 ${nextTier.tier} 阶奖励！` : `🎖️ S1 银翼赛季战令 (${save.passXp}/${maxBpXp} XP)`,
    nextTier ? '#7e22ce' : '#16213e',
    nextTier ? '#e879f9' : '#38bdf8',
    '#ffffff',
    17,
    () => {
      if (!nextTier) return showMiniToast('多打关卡累积战令 XP 解锁免费典藏星核！');
      save.claimedPassTiers.push(nextTier.tier);
      if (nextTier.gold) save.gold += nextTier.gold;
      if (nextTier.diamonds) save.credits += nextTier.diamonds;
      if (nextTier.gemRarity) save.gems.unshift(createGemByRarity(nextTier.gemRarity));
      persistSave(save);
      sound.playOverdrive();
      showMiniToast(`🎖️ 领取战令：${nextTier.label}！`);
    },
    nextTier ? `奖励：${nextTier.label}` : '每局自动累积战令经验，满级必领👑典藏星核'
  );

  // WeChat Viral Share Button
  drawBtn(
    ctx,
    18,
    706,
    STAGE_W - 36,
    76,
    '📤 分享给微信好友 · 一起守卫银翼防线',
    '#14532d',
    '#4ade80',
    '#ffffff',
    18,
    () => {
      platformShare();
      showMiniToast('📤 已拉起微信分享！');
    }
  );
}

function drawToastBanner(ctx: CanvasRenderingContext2D): void {
  if (!toastMsg || Date.now() > toastUntil) return;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(30, 74, STAGE_W - 60, 48, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toastMsg, STAGE_W / 2, 98);
  ctx.restore();
}

// ===== 5. Native Touch Mapping =====
function clientToStage(cx: number, cy: number): { x: number; y: number } {
  const px = cx * dpr;
  const py = cy * dpr;
  return { x: (px - vpOffsetX) / scale, y: (py - vpOffsetY) / scale };
}

function handleTouchStart(cx: number, cy: number): void {
  const p = clientToStage(cx, cy);
  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const b = hitBoxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.onTap();
      return;
    }
  }
  if (uiScreen === 'battle') {
    engine.setStagePointer(p.x, p.y, true);
  }
}

if (api?.onTouchStart) {
  api.onTouchStart((e) => {
    const t0 = e.touches?.[0];
    if (t0) handleTouchStart(t0.clientX, t0.clientY);
  });
  api.onTouchMove?.((e) => {
    if (uiScreen !== 'battle') return;
    const t0 = e.touches?.[0];
    if (t0) {
      const p = clientToStage(t0.clientX, t0.clientY);
      engine.setStagePointer(p.x, p.y, true);
    }
  });
  api.onTouchEnd?.(() => engine.setStagePointer(STAGE_W / 2, STAGE_H / 2, false));
}
