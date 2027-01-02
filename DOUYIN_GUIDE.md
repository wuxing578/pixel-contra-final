# 《银翼防线》抖音小程序 / 抖音小游戏上线指南

本项目已完成 **233 张素材 WebP 极速瘦身（89.88 MB → 24.66 MB，减少 72.6%）**、**CDN 远程资源前缀化**，以及 **抖音开放平台跨端 SDK 抽象层（`src/platform.ts`）**，可直接对接抖音生态！

---

## ⚠️ 重要平台规则提醒（避免踩坑）
1. **抖音小程序 vs 抖音小游戏**：
   - 抖音官方审核规定：**纯游戏产品正式提审必须走「抖音小游戏（Mini-Game）」主体**，不能用普通“抖音小程序”类目上架纯游戏。
   - **纯广告变现（IAA：激励视频看广告复活 / 双倍战利品 / 扫荡）不需要游戏版号**，只需要 **营业执照（个体户/企业）+ 软件著作权（软著）**！
   - 只有接入 **虚拟道具充值内购（IAP）** 时才必须办理国家新闻出版署游戏版号。
2. **我们已为你同时准备好两套工程目录**：
   - `douyin-miniapp/`：**抖音小程序 `web-view` 壳**（适合企业号快速在抖音开发者工具里直接拉起 100% 完整版 H5 游戏真机预览体验）。
   - `douyin-minigame/`：**抖音小游戏原生 `game.js` 壳**（正式走小游戏提审的起点，已接入竖屏全屏 Canvas、CDN 资源前缀与分享封面）。

---

## 🚀 四步快速跑通抖音开发者工具

### 第 1 步：下载并安装抖音开发者工具
前往抖音开放平台（`https://developer.open-douyin.com/`）注册开发者账号，下载并安装 **抖音开发者工具**。

### 第 2 步：上传 24.66 MB 的 WebP 素材至国内备案 CDN
- 抖音小游戏主包限 `4 MB`，请把 `public/assets/` 下的全部 **233 个 `.webp` 文件（共 `24.66 MB`）** 上传至腾讯云 COS / 阿里云 OSS / 火山引擎 TOS，并绑定你自己的 **国内已备案 HTTPS 域名**（例如 `https://cdn.yourdomain.com/silverwing/assets/...`）。
- 打包 H5 走 CDN 时只需设置环境变量后编译：
  ```powershell
  $env:VITE_ASSET_BASE_URL = "https://cdn.yourdomain.com/silverwing"
  npm run build
  ```
- 同时在抖音开放平台后台 → **开发管理 → 服务器域名** 中，将你的 CDN 域名加入 `request` / `downloadFile` 合法域名白名单（小程序 `web-view` 需加入「业务域名」白名单）。

### 第 3 步：填入你的 AppID 与流量主广告位 ID
1. **AppID**：分别填入 `douyin-miniapp/project.config.json` 或 `douyin-minigame/project.config.json` 的 `"appid"` 字段。
2. **激励视频广告位 ID（变现核心）**：打开 `src/platform.ts`，找到 `DOUYIN_AD_UNIT_IDS` 填入你在抖音流量主后台创建的 3 个激励视频广告位 ID：
   ```ts
   export const DOUYIN_AD_UNIT_IDS = {
     revive: 'adunit-你的复活广告位ID',
     double_loot: 'adunit-你的双倍战利品广告位ID',
     sweep: 'adunit-你的免费扫荡广告位ID'
   };
   ```
   > 填好后，游戏内 **紧急复活** 与 **结算双倍战利品** 按钮会自动拉起抖音原生激励视频广告，完整看完自动发奖！同时游戏内已接入 `startDouyinBattleRecord()` 战中自动录屏、`platformVibrate()` 震动反馈、`tt.setStorageSync` 本地存档与切后台自动暂停。

### 第 4 步：在抖音开发者工具中导入预览
- **完整版快速预览**：在抖音开发者工具选择「小程序」→ 导入 `douyin-miniapp/`（测试阶段可在详情里勾选「不校验合法域名」直接拉起现有线上地址预览）。
- **正式小游戏开发**：在抖音开发者工具选择「小游戏」→ 导入 `douyin-minigame/`。
  - *注*：由于抖音小游戏原生环境不支持 HTML/CSS DOM，若决定正式提审抖音小游戏，下一步我们可将大厅 UI 改为纯 Canvas 绘制（或迁入 Cocos Creator），核心战斗引擎 `src/game/CanvasEngine.ts` 与全部数值 `src/constants.ts` 可 100% 复用。
