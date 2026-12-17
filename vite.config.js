import { defineConfig } from 'vite'

// 游戏逻辑更新时，浏览器可以复用已缓存的 Three.js。
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core'
          if (id.endsWith('/three.module.js')) return 'three-renderer'
        },
      },
    },
  },
})
