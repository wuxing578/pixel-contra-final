// 正式提审前，请将 GAME_URL 替换为你已在抖音开放平台配置「业务域名」的国内备案 HTTPS 域名！
const GAME_URL = 'https://wuxing578.github.io/pixel-contra-final/';

Page({
  data: {
    gameUrl: GAME_URL
  },
  onLoad() {
    if (typeof tt !== 'undefined' && tt.showShareMenu) {
      tt.showShareMenu({ withShareTicket: true });
    }
  },
  onWebMessage(e) {
    console.log('[银翼防线 web-view 消息]', e.detail);
  },
  onWebError(e) {
    console.error('[银翼防线 web-view 加载失败]', e.detail);
    if (typeof tt !== 'undefined' && tt.showToast) {
      tt.showToast({ title: '网络加载异常，请检查业务域名配置', icon: 'none' });
    }
  },
  onShareAppMessage() {
    return {
      title: '《银翼防线》末日科幻 × 东方国风 20 波极限守城！',
      desc: '12 大英雄、13 种元素融合羁绊，快来挑战关底尸王！',
      path: '/pages/index/index'
    };
  }
});
