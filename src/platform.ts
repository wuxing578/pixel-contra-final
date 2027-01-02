/**
 * 《银翼防线》跨平台商业 SDK 抽象层
 * 自动兼容：微信小游戏 (wx) / 抖音小游戏 (tt) / H5 网页 / Android Capacitor APK
 */

export type PlatformKind = 'douyin' | 'wechat' | 'web';
export type AdPlacement = 'revive' | 'double_loot' | 'sweep';

interface RewardedAdInstance {
  load: () => Promise<void>;
  show: () => Promise<void>;
  onClose: (cb: (res?: { isEnded?: boolean }) => void) => void;
  offClose?: (cb: (res?: { isEnded?: boolean }) => void) => void;
  onError?: (cb: (err: unknown) => void) => void;
}

interface MiniGameApi {
  getSystemInfoSync?: () => { windowWidth: number; windowHeight: number; pixelRatio: number };
  getStorageSync?: (key: string) => string;
  setStorageSync?: (key: string, data: string) => void;
  vibrateShort?: (opts?: { type?: 'light' | 'medium' | 'heavy' }) => void;
  showToast?: (opts: { title: string; icon?: string; duration?: number }) => void;
  onHide?: (cb: () => void) => void;
  onShow?: (cb: () => void) => void;
  showShareMenu?: (opts?: Record<string, unknown>) => void;
  onShareAppMessage?: (cb: () => Record<string, unknown>) => void;
  shareAppMessage?: (opts: Record<string, unknown>) => void;
  createImage?: () => HTMLImageElement;
  createCanvas?: () => HTMLCanvasElement;
  createWebAudioContext?: () => AudioContext;
  createRewardedVideoAd?: (opts: { adUnitId: string }) => RewardedAdInstance;
  onTouchStart?: (cb: (e: { touches: { clientX: number; clientY: number }[] }) => void) => void;
  onTouchMove?: (cb: (e: { touches: { clientX: number; clientY: number }[] }) => void) => void;
  onTouchEnd?: (cb: (e: { changedTouches: { clientX: number; clientY: number }[] }) => void) => void;
  getGameRecorderManager?: () => {
    start: (opts?: { duration?: number }) => void;
    stop: () => void;
    onStart?: (cb: () => void) => void;
    onStop?: (cb: (res: { videoPath?: string }) => void) => void;
    onError?: (cb: (err: unknown) => void) => void;
  };
}

interface MiniGameGlobal {
  tt?: MiniGameApi;
  wx?: MiniGameApi;
  __ASSET_BASE_URL__?: string;
}

const G = globalThis as unknown as MiniGameGlobal;

/** 微信小游戏「流量主」激励视频广告位 ID（上线前填入你在微信公众平台创建的广告位 ID） */
export const WECHAT_AD_UNIT_IDS: Record<AdPlacement, string> = {
  revive: '', // 例如：'adunit-xxxxxxxxxxxxxxxx'
  double_loot: '',
  sweep: ''
};

/** 抖音小游戏「流量主」激励视频广告位 ID（上线前填入你的抖音广告位 ID） */
export const DOUYIN_AD_UNIT_IDS: Record<AdPlacement, string> = {
  revive: '',
  double_loot: '',
  sweep: ''
};

export function getPlatform(): PlatformKind {
  if (typeof G.tt !== 'undefined' && G.tt) return 'douyin';
  if (typeof G.wx !== 'undefined' && G.wx) return 'wechat';
  return 'web';
}

export function getMiniGameApi(): MiniGameApi | null {
  return G.tt || G.wx || null;
}

export function isMiniGameRuntime(): boolean {
  return getPlatform() !== 'web';
}

export function getPlatformPixelRatio(): number {
  try {
    const api = getMiniGameApi();
    if (api?.getSystemInfoSync) {
      const info = api.getSystemInfoSync();
      return Math.min(2, Math.max(1, info.pixelRatio || 1));
    }
    if (typeof window !== 'undefined') {
      return Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    }
  } catch {
    // ignore
  }
  return 1;
}

export function createPlatformImage(): HTMLImageElement {
  const api = getMiniGameApi();
  if (api?.createImage) return api.createImage();
  return new Image();
}

export function createPlatformAudioContext(): AudioContext | null {
  try {
    const api = getMiniGameApi();
    if (api?.createWebAudioContext) return api.createWebAudioContext();
    if (typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) return new AudioCtx();
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * 统一静态资源路径解析（本地相对路径 & 微信/抖音小游戏 HTTPS CDN 远程加载）
 */
export function resolveAssetUrl(relPath: string): string {
  if (!relPath) return relPath;
  if (/^https?:\/\//i.test(relPath)) return relPath;
  const clean = relPath.replace(/^\.\//, '');
  const envBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ASSET_BASE_URL) ||
    G.__ASSET_BASE_URL__ ||
    '';
  if (envBase) {
    return `${envBase.replace(/\/+$/, '')}/${clean}`;
  }
  return `./${clean}`;
}

export function platformStorageGet(key: string): string | null {
  try {
    const api = getMiniGameApi();
    if (api?.getStorageSync) {
      const v = api.getStorageSync(key);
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
    const api = getMiniGameApi();
    if (api?.setStorageSync) {
      api.setStorageSync(key, value);
      return;
    }
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export function platformVibrate(type: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    const api = getMiniGameApi();
    if (api?.vibrateShort) api.vibrateShort({ type });
    else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(type === 'heavy' ? 28 : type === 'medium' ? 16 : 8);
    }
  } catch {
    // ignore
  }
}

export function onPlatformLifecycle(onHideCb: () => void, onShowCb?: () => void): void {
  const api = getMiniGameApi();
  if (api?.onHide) api.onHide(onHideCb);
  if (onShowCb && api?.onShow) api.onShow(onShowCb);
}

export function platformShare(
  title = '《银翼防线》20波极限守城！13大元素融合羁绊爽爆屏！',
  imageUrl?: string
): void {
  const api = getMiniGameApi();
  if (!api?.shareAppMessage) return;
  try {
    api.shareAppMessage({
      title,
      imageUrl: imageUrl || resolveAssetUrl('assets/splash_cover.webp')
    });
  } catch {
    // ignore
  }
}

/**
 * 统一激励视频广告接口（同时支持微信小游戏 wx + 抖音小游戏 tt）：
 * - 在微信/抖音小游戏且填入真实 adUnitId 时拉起平台激励视频，完整观看才发奖；
 * - 在网页/APK/内测未填广告位时直接发放，方便开发与体验。
 */
let adRequestInFlight = false;

export async function showRewardedVideoAd(placement: AdPlacement): Promise<{ ok: boolean; reason?: string }> {
  if (adRequestInFlight) {
    return { ok: false, reason: '操作处理中，请稍候' };
  }
  adRequestInFlight = true;
  try {
    const plat = getPlatform();
    const api = getMiniGameApi();
    const adUnitId = plat === 'douyin' ? DOUYIN_AD_UNIT_IDS[placement] : WECHAT_AD_UNIT_IDS[placement];
    if (!api?.createRewardedVideoAd || !adUnitId) {
      return { ok: true };
    }
    return await new Promise((resolve) => {
      try {
        const ad = api.createRewardedVideoAd!({ adUnitId });
        let settled = false;
        const finish = (result: { ok: boolean; reason?: string }) => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        const handleClose = (res?: { isEnded?: boolean }) => {
          ad.offClose?.(handleClose);
          if (!res || res.isEnded) finish({ ok: true });
          else finish({ ok: false, reason: '需完整观看视频广告才可领取奖励' });
        };
        ad.onClose(handleClose);
        ad.onError?.(() => {
          ad.offClose?.(handleClose);
          finish({ ok: false, reason: '暂无可用广告，请稍后再试' });
        });
        ad.load()
          .then(() => ad.show())
          .catch(() => {
            ad.offClose?.(handleClose);
            finish({ ok: false, reason: '广告加载失败，请稍后重试' });
          });
      } catch {
        resolve({ ok: false, reason: '广告组件暂不可用' });
      }
    });
  } finally {
    adRequestInFlight = false;
  }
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
