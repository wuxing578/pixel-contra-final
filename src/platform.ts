/**
 * 《银翼防线》跨平台商业 SDK 抽象层
 * 自动兼容：抖音小游戏 (tt) / 微信小游戏 (wx) / H5 网页 / Android APK
 */

export type PlatformKind = 'douyin' | 'wechat' | 'web';
export type AdPlacement = 'revive' | 'double_loot' | 'sweep';

interface MiniGameGlobal {
  tt?: {
    getSystemInfoSync?: () => { windowWidth: number; windowHeight: number; pixelRatio: number };
    getStorageSync?: (key: string) => string;
    setStorageSync?: (key: string, data: string) => void;
    vibrateShort?: (opts?: { type?: 'light' | 'medium' | 'heavy' }) => void;
    showToast?: (opts: { title: string; icon?: string; duration?: number }) => void;
    onHide?: (cb: () => void) => void;
    onShow?: (cb: () => void) => void;
    shareAppMessage?: (opts: Record<string, unknown>) => void;
    createRewardedVideoAd?: (opts: { adUnitId: string }) => {
      load: () => Promise<void>;
      show: () => Promise<void>;
      onClose: (cb: (res?: { isEnded?: boolean }) => void) => void;
      offClose?: (cb: (res?: { isEnded?: boolean }) => void) => void;
      onError?: (cb: (err: unknown) => void) => void;
    };
    getGameRecorderManager?: () => {
      start: (opts?: { duration?: number }) => void;
      stop: () => void;
      onStart?: (cb: () => void) => void;
      onStop?: (cb: (res: { videoPath?: string }) => void) => void;
      onError?: (cb: (err: unknown) => void) => void;
    };
  };
  wx?: {
    getStorageSync?: (key: string) => string;
    setStorageSync?: (key: string, data: string) => void;
    vibrateShort?: (opts?: { type?: 'light' | 'medium' | 'heavy' }) => void;
    onHide?: (cb: () => void) => void;
    onShow?: (cb: () => void) => void;
    shareAppMessage?: (opts: Record<string, unknown>) => void;
  };
  __ASSET_BASE_URL__?: string;
}

const G = globalThis as unknown as MiniGameGlobal;

/** 抖音开放平台「流量主」激励视频广告位 ID（上线前替换为你的真实广告位 ID） */
export const DOUYIN_AD_UNIT_IDS: Record<AdPlacement, string> = {
  revive: '', // 例如：'adunit-xxxxxxxxxxxxxxxx'
  double_loot: '',
  sweep: ''
};

export function getPlatform(): PlatformKind {
  if (typeof G.tt !== 'undefined' && G.tt) return 'douyin';
  if (typeof G.wx !== 'undefined' && G.wx) return 'wechat';
  return 'web';
}

export function isDouyinRuntime(): boolean {
  return getPlatform() === 'douyin';
}

/**
 * 统一静态资源路径解析（支持本地相对路径 & 抖音小游戏 HTTPS CDN 远程加载）
 * 打包抖音小游戏时只需配置 VITE_ASSET_BASE_URL=https://你的备案CDN域名/silverwing
 */
export function resolveAssetUrl(relPath: string): string {
  if (!relPath) return relPath;
  if (/^https?:\/\//i.test(relPath)) return relPath;
  const clean = relPath.replace(/^\.\//, '');
  const envBase =
    (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ASSET_BASE_URL) ||
    G.__ASSET_BASE_URL__ ||
    '';
  if (envBase) {
    return `${envBase.replace(/\/+$/, '')}/${clean}`;
  }
  return `./${clean}`;
}

export function platformStorageGet(key: string): string | null {
  try {
    if (G.tt?.getStorageSync) {
      const v = G.tt.getStorageSync(key);
      return v ? String(v) : null;
    }
    if (G.wx?.getStorageSync) {
      const v = G.wx.getStorageSync(key);
      return v ? String(v) : null;
    }
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch {
    // ignore
  }
  return null;
}

export function platformStorageSet(key: string, value: string): void {
  try {
    if (G.tt?.setStorageSync) {
      G.tt.setStorageSync(key, value);
      return;
    }
    if (G.wx?.setStorageSync) {
      G.wx.setStorageSync(key, value);
      return;
    }
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export function platformVibrate(type: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    if (G.tt?.vibrateShort) G.tt.vibrateShort({ type });
    else if (G.wx?.vibrateShort) G.wx.vibrateShort({ type });
    else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(type === 'heavy' ? 28 : type === 'medium' ? 16 : 8);
    }
  } catch {
    // ignore
  }
}

export function onPlatformLifecycle(onHideCb: () => void, onShowCb?: () => void): void {
  if (G.tt?.onHide) G.tt.onHide(onHideCb);
  else if (G.wx?.onHide) G.wx.onHide(onHideCb);
  if (onShowCb) {
    if (G.tt?.onShow) G.tt.onShow(onShowCb);
    else if (G.wx?.onShow) G.wx.onShow(onShowCb);
  }
}

/**
 * 统一激励视频广告接口：
 * - 在抖音小游戏且配置了真实 adUnitId 时拉起抖音原生激励视频，完整观看才发奖；
 * - 在网页/内测环境直接免广告发放，方便测试。
 */
export async function showRewardedVideoAd(placement: AdPlacement): Promise<{ ok: boolean; reason?: string }> {
  const adUnitId = DOUYIN_AD_UNIT_IDS[placement];
  if (!G.tt?.createRewardedVideoAd || !adUnitId) {
    return { ok: true };
  }
  return new Promise((resolve) => {
    try {
      const ad = G.tt!.createRewardedVideoAd!({ adUnitId });
      const handleClose = (res?: { isEnded?: boolean }) => {
        ad.offClose?.(handleClose);
        if (!res || res.isEnded) resolve({ ok: true });
        else resolve({ ok: false, reason: '需完整观看视频广告才可领取奖励' });
      };
      ad.onClose(handleClose);
      ad.onError?.(() => {
        ad.offClose?.(handleClose);
        resolve({ ok: false, reason: '暂无可用广告，请稍后再试' });
      });
      ad.load()
        .then(() => ad.show())
        .catch(() => {
          ad.offClose?.(handleClose);
          resolve({ ok: false, reason: '广告加载失败，请稍后重试' });
        });
    } catch {
      resolve({ ok: false, reason: '广告组件暂不可用' });
    }
  });
}

// ===== 抖音小游戏核心裂变：战中自动录屏 + 一键发抖音短视频 =====
let lastRecordedVideoPath = '';
let isRecordingBattle = false;
let recorderReady = false;

export function startDouyinBattleRecord(): void {
  if (!G.tt?.getGameRecorderManager) return;
  try {
    const rec = G.tt.getGameRecorderManager();
    if (!recorderReady) {
      recorderReady = true;
      rec.onStop?.((res) => {
        isRecordingBattle = false;
        if (res?.videoPath) lastRecordedVideoPath = res.videoPath;
      });
      rec.onError?.(() => {
        isRecordingBattle = false;
      });
    }
    lastRecordedVideoPath = '';
    isRecordingBattle = true;
    rec.start({ duration: 60 });
  } catch {
    isRecordingBattle = false;
  }
}

export function stopDouyinBattleRecord(): void {
  if (!G.tt?.getGameRecorderManager || !isRecordingBattle) return;
  try {
    G.tt.getGameRecorderManager().stop();
  } catch {
    // ignore
  }
}

export function hasDouyinHighlightVideo(): boolean {
  return Boolean(G.tt?.shareAppMessage && lastRecordedVideoPath);
}

export function shareDouyinHighlightVideo(
  title = '《银翼防线》20波极限守城！这套元素羁绊也太爽了！'
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!G.tt?.shareAppMessage) {
      resolve(false);
      return;
    }
    try {
      const payload: Record<string, unknown> = lastRecordedVideoPath
        ? {
            channel: 'video',
            title,
            extra: {
              videoPath: lastRecordedVideoPath,
              videoTopics: ['银翼防线', '抖音小游戏', '末日肉鸽防线'],
              withVideoId: true
            },
            success: () => resolve(true),
            fail: () => resolve(false)
          }
        : {
            title,
            success: () => resolve(true),
            fail: () => resolve(false)
          };
      G.tt.shareAppMessage(payload);
    } catch {
      resolve(false);
    }
  });
}
