/**
 * 《银翼防线》微信小游戏 / 抖音小游戏 纯 Canvas 原生入口 (src/wx-entry.ts)
 * 编译命令：npm run build:wx -> 输出至 wechat-minigame/game.js (< 300 KB，远低于微信 4MB 主包限制！)
 * 100% 零 DOM 依赖，直接复用完整 CanvasEngine 20波战斗引擎、SoundEngine 音频与 233 张 WebP CDN 美术资产。
 */

import { SoundEngine } from './audio/SoundEngine';
import {
  DIFFICULTIES,
  GEAR_MAX_LEVEL,
  getGearUpgradeCost,
  getStageClearKey,
  HEROES,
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
import { loadSave, persistSave, recordRunResult } from './storage';
import type { DifficultyId, HudSnapshot, UpgradeDef } from './types';

// ===== 1. CDN 静态资源域名配置（正式上架微信小游戏前替换为你的备案 HTTPS CDN 域名！）=====
const DEFAULT_CDN = 'https://wuxing578.github.io/pixel-contra-final';
const G = globalThis as unknown as { __ASSET_BASE_URL__?: string };
if (!G.__ASSET_BASE_URL__) G.__ASSET_BASE_URL__ = DEFAULT_CDN;

const api = getMiniGameApi();
const sys = api?.getSystemInfoSync
  ? api.getSystemInfoSync()
  : { windowWidth: 414, windowHeight: 896, pixelRatio: 2 };

// Create fullscreen native Mini-Game canvas (or browser fallback canvas)
const canvas: HTMLCanvasElement = api?.createCanvas
  ? api.createCanvas()
  : (document.createElement('canvas') as HTMLCanvasElement);

const dpr = Math.min(2, Math.max(1, sys.pixelRatio || 1));
canvas.width = Math.round(sys.windowWidth * dpr);
canvas.height = Math.round(sys.windowHeight * dpr);

// Fit 540x960 logical stage centered inside device fullscreen canvas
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

// ===== 2. Game State, Save, Sound & Core Engine =====
const save = loadSave();
const sound = new SoundEngine();
sound.setBgmEnabled(save.settings.bgm);
sound.setSfxEnabled(save.settings.sfx);

type UiScreen = 'splash' | 'lobby' | 'battle' | 'levelup' | 'pause' | 'revive' | 'gameover';
let uiScreen: UiScreen = 'splash';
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

// Cached UI images (Splash Cover + Current Hero Portrait)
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

// Interactive button hit-boxes collected each frame (in 540x960 logical stage coordinates)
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
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `900 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subLabel) {
    ctx.fillText(label, x + w / 2, y + h * 0.38);
    ctx.font = `700 ${Math.max(12, fontSize - 5)}px sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.fillText(subLabel, x + w / 2, y + h * 0.72);
  } else {
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}

function getHeroIdx(): number {
  return Math.max(0, HEROES.findIndex((h) => h.id === save.selectedHero));
}
function getWepIdx(): number {
  return Math.max(0, WEAPONS.findIndex((w) => w.id === save.equippedWeapon));
}
function getStageIdx(): number {
  return Math.max(0, STAGES.findIndex((s) => s.id === save.selectedStage));
}

// ===== 3. Instantiate Real CanvasEngine (100% Same Combat & Balance!) =====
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
    if (summary.victory && save.selectedMode === 'campaign') {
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

// ===== 4. Pure-Canvas Overlay Renderer (Splash / Lobby / HUD / LevelUp / Modals) =====
function renderMiniGameOverlay(ctx: CanvasRenderingContext2D): void {
  hitBoxes = [];
  const t = Date.now() / 1000;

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

    // Subtle rising stardust
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 83 + Math.sin(t + i) * 18) % STAGE_W + STAGE_W) % STAGE_W;
      const my = ((STAGE_H - ((t * (28 + (i % 4) * 10) + i * 67) % STAGE_H)) + STAGE_H) % STAGE_H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 212, 59, 0.65)' : 'rgba(125, 211, 252, 0.65)';
      ctx.beginPath();
      ctx.arc(mx, my, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('银 翼 防 线', STAGE_W / 2, STAGE_H - 210);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('末日科幻 × 东方国风 · 20波肉鸽防线守卫', STAGE_W / 2, STAGE_H - 168);

    drawBtn(
      ctx,
      70,
      STAGE_H - 134,
      STAGE_W - 140,
      66,
      '⚔️ 点击进入防线',
      '#f59e0b',
      '#fef08a',
      '#0b1120',
      24,
      () => {
        sound.unlock();
        sound.playOverdrive();
        uiScreen = 'lobby';
      }
    );
    drawToastBanner(ctx);
    return;
  }

  if (uiScreen === 'lobby') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#070b16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Top resource bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(0, 0, STAGE_W, 64);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Lv.${save.commanderLevel || 1} 银翼指挥官`, 18, 39);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`💰${save.gold.toLocaleString()}   💎${save.credits.toLocaleString()}`, STAGE_W - 18, 39);

    // Hero Showcase Card
    const hIdx = getHeroIdx();
    const hero = HEROES[hIdx];
    const heroOwned = save.unlockedHeroes.includes(hero.id);
    ctx.fillStyle = 'rgba(22, 33, 62, 0.94)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 82, STAGE_W - 44, 340, 18);
    ctx.fill();
    ctx.stroke();

    const hImg = getUiImg(hero.sprite);
    if (hImg.width > 0) {
      ctx.drawImage(hImg, STAGE_W / 2 - 108, 108, 216, 216);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${hero.icon} ${hero.name} · ${hero.title}`, STAGE_W / 2, 354);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(hero.passiveDesc.slice(0, 32), STAGE_W / 2, 382);
    ctx.fillStyle = heroOwned ? '#4ade80' : '#fbbf24';
    ctx.font = '800 14px sans-serif';
    ctx.fillText(heroOwned ? '✅ 已拥有 · 点击左右切换英雄' : `🔒 解锁需 💎${hero.unlockCost}（点中图解锁）`, STAGE_W / 2, 408);

    drawBtn(ctx, 36, 210, 52, 60, '◀', 'rgba(15,23,42,0.85)', '#38bdf8', '#fff', 22, () => {
      const prev = HEROES[(hIdx - 1 + HEROES.length) % HEROES.length];
      if (save.unlockedHeroes.includes(prev.id)) {
        save.selectedHero = prev.id;
        persistSave(save);
      } else {
        save.selectedHero = prev.id;
      }
      sound.playPickup(1.0);
    });
    drawBtn(ctx, STAGE_W - 88, 210, 52, 60, '▶', 'rgba(15,23,42,0.85)', '#38bdf8', '#fff', 22, () => {
      const next = HEROES[(hIdx + 1) % HEROES.length];
      save.selectedHero = next.id;
      if (save.unlockedHeroes.includes(next.id)) persistSave(save);
      sound.playPickup(1.1);
    });
    if (!heroOwned) {
      drawBtn(ctx, STAGE_W / 2 - 90, 290, 180, 42, `💎${hero.unlockCost} 解锁出战`, '#f59e0b', '#fef08a', '#0b1120', 15, () => {
        if (save.credits < hero.unlockCost) {
          showMiniToast(`💎 钻石不足（需 ${hero.unlockCost}）`);
          return;
        }
        save.credits -= hero.unlockCost;
        save.unlockedHeroes.push(hero.id);
        save.selectedHero = hero.id;
        persistSave(save);
        sound.playOverdrive();
        showMiniToast(`🎉 解锁英雄：${hero.name}！`);
      });
    }

    // Weapon Selector Strip
    const wIdx = getWepIdx();
    const wep = WEAPONS[wIdx];
    const wepOwned = save.unlockedWeapons.includes(wep.id);
    ctx.fillStyle = 'rgba(22, 33, 62, 0.92)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.roundRect(22, 438, STAGE_W - 44, 108, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`主武器：${wep.icon} ${wep.name}（${wep.tag}）`, STAGE_W / 2, 474);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px sans-serif';
    ctx.fillText(wep.desc.slice(0, 34), STAGE_W / 2, 502);
    ctx.fillStyle = wepOwned ? '#4ade80' : '#fbbf24';
    ctx.fillText(
      wepOwned ? '✅ 已装备' : wep.costDiamonds > 0 ? `未解锁 · 💎${wep.costDiamonds}` : `未解锁 · 💰${wep.costGold}`,
      STAGE_W / 2,
      528
    );
    drawBtn(ctx, 34, 464, 44, 52, '◀', '#1e293b', '#64748b', '#fff', 18, () => {
      const prevW = WEAPONS[(wIdx - 1 + WEAPONS.length) % WEAPONS.length];
      if (save.unlockedWeapons.includes(prevW.id)) {
        save.equippedWeapon = prevW.id;
        persistSave(save);
      } else showMiniToast(`🔒 ${prevW.name} 需先解锁`);
    });
    drawBtn(ctx, STAGE_W - 78, 464, 44, 52, '▶', '#1e293b', '#64748b', '#fff', 18, () => {
      const nextW = WEAPONS[(wIdx + 1) % WEAPONS.length];
      if (save.unlockedWeapons.includes(nextW.id)) {
        save.equippedWeapon = nextW.id;
        persistSave(save);
      } else if (nextW.costGold > 0 && save.gold >= nextW.costGold) {
        save.gold -= nextW.costGold;
        save.unlockedWeapons.push(nextW.id);
        save.equippedWeapon = nextW.id;
        persistSave(save);
        showMiniToast(`🔫 已解锁并装备 ${nextW.name}`);
      } else if (nextW.costDiamonds > 0 && save.credits >= nextW.costDiamonds) {
        save.credits -= nextW.costDiamonds;
        save.unlockedWeapons.push(nextW.id);
        save.equippedWeapon = nextW.id;
        persistSave(save);
        showMiniToast(`🔫 已解锁并装备 ${nextW.name}`);
      } else {
        showMiniToast(`🔒 ${nextW.name} 资源不足`);
      }
    });

    // Stage + Difficulty Card
    const sIdx = getStageIdx();
    const st = STAGES[sIdx];
    ctx.fillStyle = 'rgba(22, 33, 62, 0.92)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.roundRect(22, 562, STAGE_W - 44, 146, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${st.icon} ${st.name} (${st.subtitle})`, STAGE_W / 2, 600);

    drawBtn(ctx, 34, 574, 44, 46, '◀', '#1e293b', '#64748b', '#fff', 18, () => {
      if (sIdx > 0) {
        save.selectedStage = STAGES[sIdx - 1].id;
        persistSave(save);
      }
    });
    drawBtn(ctx, STAGE_W - 78, 574, 44, 46, '▶', '#1e293b', '#64748b', '#fff', 18, () => {
      if (sIdx < STAGES.length - 1) {
        save.selectedStage = STAGES[sIdx + 1].id;
        persistSave(save);
      }
    });

    const diffs: DifficultyId[] = ['normal', 'hard', 'nightmare'];
    diffs.forEach((d, idx) => {
      const active = save.selectedDifficulty === d;
      const def = DIFFICULTIES[d];
      drawBtn(
        ctx,
        36 + idx * 160,
        636,
        148,
        52,
        `${def.name} ${def.badge}`,
        active ? '#0284c7' : '#1e293b',
        active ? '#7dd3fc' : '#475569',
        '#ffffff',
        16,
        () => {
          save.selectedDifficulty = d;
          persistSave(save);
        }
      );
    });

    // Quick Gear Forge + Share Row
    const wepLv = save.gear.weapon || 1;
    const forgeCost = getGearUpgradeCost(wepLv);
    drawBtn(
      ctx,
      22,
      726,
      242,
      64,
      `🛠️ 强化主枪 Lv.${wepLv}`,
      '#1e3a8a',
      '#38bdf8',
      '#ffffff',
      16,
      () => {
        if (wepLv >= Math.min(GEAR_MAX_LEVEL, save.commanderLevel || 1)) {
          showMiniToast('🔒 请先提升指挥官等级解锁更高强化上限');
          return;
        }
        if (save.gold < forgeCost) {
          showMiniToast(`💰 金币不足（需 ${forgeCost}）`);
          return;
        }
        save.gold -= forgeCost;
        save.gear.weapon = wepLv + 1;
        persistSave(save);
        sound.playLevelUp();
        showMiniToast(`⚒️ 主枪强化至 Lv.${save.gear.weapon}！`);
      },
      `消耗 💰${forgeCost}`
    );

    drawBtn(
      ctx,
      276,
      726,
      242,
      64,
      '📤 邀请微信好友',
      '#14532d',
      '#4ade80',
      '#ffffff',
      16,
      () => {
        platformShare();
        showMiniToast('📤 已拉起微信分享！');
      },
      '炫耀战力 · 组队守防线'
    );

    // Primary Launch Battle CTA
    drawBtn(
      ctx,
      22,
      812,
      STAGE_W - 44,
      78,
      '⚔️ 开始守卫防线 (20波)',
      '#f59e0b',
      '#fef08a',
      '#0b1120',
      25,
      () => {
        if (!save.unlockedHeroes.includes(save.selectedHero)) {
          save.selectedHero = 'vanguard';
        }
        sound.unlock();
        engine.updateSaveRef(save);
        engine.startNewRun();
        uiScreen = 'battle';
      }
    );

    drawToastBanner(ctx);
    return;
  }

  // ===== Live Battle HUD (drawn over running CanvasEngine) =====
  if (hudSnap && (uiScreen === 'battle' || uiScreen === 'levelup' || uiScreen === 'pause' || uiScreen === 'revive')) {
    ctx.fillStyle = 'rgba(8, 13, 28, 0.78)';
    ctx.fillRect(0, 0, STAGE_W, 56);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LV.${hudSnap.level}  第 ${hudSnap.wave}/20 波`, 14, 34);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(`分 ${hudSnap.score.toLocaleString()}  💰${hudSnap.goldEarned}`, STAGE_W * 0.54, 34);

    drawBtn(ctx, STAGE_W - 148, 10, 62, 36, `${hudSnap.speedMultiplier}x`, '#1e293b', '#38bdf8', '#fff', 14, () => {
      engine.toggleSpeed();
    });
    drawBtn(ctx, STAGE_W - 78, 10, 66, 36, '暂停', '#1e293b', '#94a3b8', '#fff', 14, () => {
      if (engine.state === 'playing') {
        engine.togglePause();
        uiScreen = 'pause';
      }
    });

    // Bottom right EMP Shield & Airstrike controls
    const shReady = hudSnap.empShieldRatio >= 1;
    drawBtn(
      ctx,
      STAGE_W - 226,
      STAGE_H - 64,
      102,
      48,
      shReady ? '🛡️ 护盾' : `🛡️ ${Math.round(hudSnap.empShieldRatio * 100)}%`,
      shReady ? '#0284c7' : '#1e293b',
      shReady ? '#7dd3fc' : '#475569',
      '#fff',
      14,
      () => engine.tryEmpShield()
    );
    const airReady = hudSnap.airstrikeCharge >= 100;
    drawBtn(
      ctx,
      STAGE_W - 114,
      STAGE_H - 64,
      102,
      48,
      airReady ? '✈️ 轰炸' : `✈️ ${Math.round(hudSnap.airstrikeCharge)}%`,
      airReady ? '#f59e0b' : '#1e293b',
      airReady ? '#fef08a' : '#475569',
      airReady ? '#0b1120' : '#fff',
      14,
      () => engine.tryAirstrike()
    );
  }

  // ===== Level-Up 3-Card Selection Modal =====
  if (uiScreen === 'levelup') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 升级！选择一项技能强化', STAGE_W / 2, 168);

    levelChoices.forEach((c, idx) => {
      const cy = 220 + idx * 162;
      const curLv = engine.getUpgradeLevel(c.id);
      drawBtn(
        ctx,
        36,
        cy,
        STAGE_W - 72,
        140,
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

    drawBtn(
      ctx,
      130,
      730,
      STAGE_W - 260,
      56,
      '🎲 刷新技能词条',
      '#1e293b',
      '#38bdf8',
      '#bae6fd',
      18,
      () => {
        if (!engine.rerollLevelUp()) showMiniToast('本局刷新次数已用完');
      }
    );
  }

  // ===== Pause Modal =====
  if (uiScreen === 'pause') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ 防线已暂停', STAGE_W / 2, 300);

    drawBtn(ctx, 80, 370, STAGE_W - 160, 64, '▶ 继续守卫', '#f59e0b', '#fef08a', '#0b1120', 22, () => {
      engine.togglePause();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 80, 456, STAGE_W - 160, 58, '🔄 重新挑战', '#0284c7', '#7dd3fc', '#ffffff', 20, () => {
      engine.startNewRun();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 80, 536, STAGE_W - 160, 58, '🏠 返回大厅', '#1e293b', '#64748b', '#e2e8f0', 20, () => {
      engine.returnToMenu();
      uiScreen = 'lobby';
    });
  }

  // ===== Emergency Revive Ad Modal (WeChat Rewarded Video Ad!) =====
  if (uiScreen === 'revive') {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.84)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ff4d6d';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 防线濒危！紧急复活？', STAGE_W / 2, 320);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('恢复 60% 防线血量 + 4 秒无敌护盾 + 全屏清弹！', STAGE_W / 2, 368);

    drawBtn(ctx, 64, 420, STAGE_W - 128, 68, '🎬 看激励视频免费复活', '#16a34a', '#4ade80', '#ffffff', 21, () => {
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

  // ===== Game Over / Victory Modal =====
  if (uiScreen === 'gameover' && lastSummary) {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.86)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = lastSummary.victory ? '#ffd43b' : '#ff4d6d';
    ctx.font = '900 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lastSummary.victory ? '🏆 防线大捷！通关成功' : '💥 防线失守 · 战斗结算', STAGE_W / 2, 240);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px sans-serif';
    ctx.fillText(`守住第 ${lastSummary.wave} 波 · 击杀 ${lastSummary.kills} 僵尸`, STAGE_W / 2, 305);
    ctx.fillStyle = '#fde047';
    ctx.fillText(
      `收获 💰+${lastSummary.goldEarned.toLocaleString()}   💎+${lastSummary.creditsEarned}`,
      STAGE_W / 2,
      348
    );

    if (!lastSummary.doubled) {
      drawBtn(ctx, 64, 410, STAGE_W - 128, 62, '🎬 看激励视频双倍战利品', '#7e22ce', '#e879f9', '#ffffff', 19, () => {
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
    drawBtn(ctx, 64, 492, STAGE_W - 128, 56, '📤 分享战绩给微信好友', '#14532d', '#4ade80', '#ffffff', 19, () => {
      platformShare(`我在《银翼防线》守住第 ${lastSummary?.wave || 1} 波，狂揽 ${lastSummary?.score || 0} 分，来挑战！`);
    });
    drawBtn(ctx, 64, 568, STAGE_W - 128, 64, '⚔️ 再战一局', '#f59e0b', '#fef08a', '#0b1120', 22, () => {
      engine.startNewRun();
      uiScreen = 'battle';
    });
    drawBtn(ctx, 64, 650, STAGE_W - 128, 56, '🏠 返回大厅', '#1e293b', '#64748b', '#e2e8f0', 19, () => {
      engine.returnToMenu();
      uiScreen = 'lobby';
    });
  }

  drawToastBanner(ctx);
}

function drawToastBanner(ctx: CanvasRenderingContext2D): void {
  if (!toastMsg || Date.now() > toastUntil) return;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 80, STAGE_W - 80, 48, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toastMsg, STAGE_W / 2, 104);
  ctx.restore();
}

// ===== 5. Native Touch Mapping (wx.onTouchStart/Move/End) =====
function clientToStage(cx: number, cy: number): { x: number; y: number } {
  const px = cx * dpr;
  const py = cy * dpr;
  return {
    x: (px - vpOffsetX) / scale,
    y: (py - vpOffsetY) / scale
  };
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

function handleTouchMove(cx: number, cy: number): void {
  if (uiScreen === 'battle') {
    const p = clientToStage(cx, cy);
    engine.setStagePointer(p.x, p.y, true);
  }
}

function handleTouchEnd(): void {
  engine.setStagePointer(STAGE_W / 2, STAGE_H / 2, false);
}

if (api?.onTouchStart) {
  api.onTouchStart((e) => {
    const t0 = e.touches?.[0];
    if (t0) handleTouchStart(t0.clientX, t0.clientY);
  });
  api.onTouchMove?.((e) => {
    const t0 = e.touches?.[0];
    if (t0) handleTouchMove(t0.clientX, t0.clientY);
  });
  api.onTouchEnd?.(() => handleTouchEnd());
}
