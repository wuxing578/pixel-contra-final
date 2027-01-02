/**
 * 《银翼防线》抖音小游戏标准入口壳 (game.js)
 * 说明：抖音小游戏主包限 4MB，233 张 WebP 素材（总计 24.66MB）请上传至国内备案 HTTPS CDN，
 * 并将下方 ASSET_CDN_BASE 替换为你的 CDN 域名，然后在抖音开发者工具 -> 小游戏模式导入本目录。
 */

const ASSET_CDN_BASE = 'https://wuxing578.github.io/pixel-contra-final';
globalThis.__ASSET_BASE_URL__ = ASSET_CDN_BASE;

const sys = typeof tt !== 'undefined' && tt.getSystemInfoSync ? tt.getSystemInfoSync() : { windowWidth: 430, windowHeight: 880, pixelRatio: 2 };
const canvas = typeof tt !== 'undefined' && tt.createCanvas ? tt.createCanvas() : null;

if (typeof tt !== 'undefined' && tt.onShareAppMessage) {
  tt.onShareAppMessage(() => ({
    title: '《银翼防线》20波极限守城！13大元素羁绊爽爆屏！',
    imageUrl: `${ASSET_CDN_BASE}/assets/splash_cover.webp`
  }));
}

if (canvas) {
  const dpr = Math.min(2, sys.pixelRatio || 1);
  canvas.width = Math.round(sys.windowWidth * dpr);
  canvas.height = Math.round(sys.windowHeight * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // 启动画面：直接从 CDN 加载 S++ 典藏封面图验证小游戏运行环境与 CDN 连通性
  const cover = tt.createImage();
  cover.src = `${ASSET_CDN_BASE}/assets/splash_cover.webp`;

  const renderSplash = () => {
    const w = sys.windowWidth;
    const h = sys.windowHeight;
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);
    if (cover.width > 0) {
      const scale = Math.max(w / cover.width, h / cover.height);
      const dw = cover.width * scale;
      const dh = cover.height * scale;
      ctx.drawImage(cover, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    // 底部深色渐变托底 + 标题与小游戏环境就绪提示
    const g = ctx.createLinearGradient(0, h * 0.62, 0, h);
    g.addColorStop(0, 'rgba(8,13,28,0)');
    g.addColorStop(1, 'rgba(8,13,28,0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('银翼防线', w / 2, h - 125);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '14px sans-serif';
    ctx.fillText('抖音小游戏原生环境 + CDN 封面加载就绪', w / 2, h - 92);

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 110, h - 68, 220, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#0b1120';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('⚔️ 抖音小游戏壳已就绪', w / 2, h - 40);
  };

  cover.onload = renderSplash;
  cover.onerror = () => {
    renderSplash();
    if (tt.showToast) tt.showToast({ title: '请配置合法 downloadFile / CDN 域名', icon: 'none' });
  };
  renderSplash();
}
