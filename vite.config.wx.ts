import { defineConfig } from 'vite';

/**
 * 微信小游戏 / 抖音小游戏原生纯 Canvas 构建配置
 * 输出单个自包含 bundle: wechat-minigame/game.js (< 300 KB，远低于 4MB 主包限制！)
 */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'wechat-minigame',
    emptyOutDir: false,
    minify: 'esbuild',
    lib: {
      entry: 'src/wx-entry.ts',
      name: 'SilverwingMiniGame',
      formats: ['iife'],
      fileName: () => 'game.js'
    }
  }
});
