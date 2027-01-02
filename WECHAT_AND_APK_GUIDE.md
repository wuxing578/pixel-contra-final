# 《银翼防线》微信小游戏 + 云端免费 Android APK 上线指南

---

## 一、微信小游戏（最省钱：个人主体 `¥0` 认证即可接广告变现！）

### 1. 立即真机/模拟器开玩（今天 0 元体验）
1. 下载安装 **微信开发者工具**（`https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html`）。
2. 选择 **「小游戏」** → 导入本地目录：`c:\Users\liume\Desktop\Gemini\项目1\pixel-contra-final\wechat-minigame`。
3. AppID 处可先选「测试号（`touristappid`）」，点击顶部「详情 → 本地设置 → 勾选 **不校验合法域名**」，即可立刻在模拟器跑起完整 20 波战斗、12 英雄、4 主武器、WebAudio 音效与 233 张 WebP 素材！
4. 每次修改核心战斗逻辑后，运行以下命令即可 1 秒更新微信小游戏包：
   ```powershell
   npm run build:wx
   ```
   > 整包 `wechat-minigame/game.js` 仅约 **250 KB**（远低于微信 4 MB 主包限制，图片全部走远程 CDN 按需加载！）。

### 2. 正式上线微信小游戏并收广告费（最低总成本约 ¥60）
1. **0 元软著**：直接用 `c:\Users\liume\Desktop\Gemini\项目1\软著申请材料_银翼防线V3.0` 里的 60 页 PDF 和操作说明书去中国版权保护中心官网免费提交。
2. **注册微信小游戏个人号（¥0 认证）**：登录微信公众平台（`mp.weixin.qq.com`）注册小游戏账号，免费完成小游戏备案，把你的真实 `AppID` 填入 `wechat-minigame/project.config.json`。
3. **部署图片 CDN（约 ¥60/年）**：把 `public/assets/` 下 233 个 `.webp` 文件（仅 24.66 MB）上传到腾讯云 COS / 阿里云 OSS，并在 `src/wx-entry.ts` 中把 `DEFAULT_CDN` 改为你的已备案 HTTPS CDN 域名，同时加入微信后台「downloadFile 合法域名」。
4. **开通微信流量主接广告赚钱**：拿到广告位 ID 后填入 `src/platform.ts` 中的 `WECHAT_AD_UNIT_IDS`（复活 / 双倍战利品 / 扫荡），重新运行 `npm run build:wx` 上传提审即可！

---

## 二、Android 安卓 APK（云端免费一键构建，电脑零安装！）

我们已在仓库配好 **GitHub Actions 云端自动构包脚本**（`.github/workflows/build-android-apk.yml` + `capacitor.config.ts`）：
1. 打开你的 GitHub 仓库页面：`https://github.com/wuxing578/pixel-contra-final/actions`
2. 左侧点击 **「Build Android APK (Free Cloud)」** → 点击右侧 **「Run workflow」** 按钮。
3. 等待约 3~4 分钟（GitHub 云端免费自动安装 Capacitor + Gradle 打包，**你的电脑不用装任何软件、0 元免费**）。
4. 构建绿勾完成后，点进该次运行，在底部 **Artifacts** 下载 **`silverwing-frontline-apk`** 解压得到 `app-debug.apk`（含全量 233 张离线 WebP 美术，约 28 MB），发到安卓手机直接安装离线畅玩！
