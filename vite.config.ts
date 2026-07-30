import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    host: '0.0.0.0',          // 允许外部访问
    port: 5173,
    allowedHosts: [
      'developer.dy.ci',       // 允许你的域名访问
      // 开发阶段也可用 'all' 完全放开，但不推荐
    ],
    proxy: {
      '/api': {
        target: 'http://localhost:8000',   // Docker服务名
        changeOrigin: false,             // 🔥 关键：不修改Host头
        // 强制设置原始的Host为真实域名（可选，保证万无一失）
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            // 告诉后端真实的请求域名和端口
            proxyReq.setHeader('Host', 'developer.dy.ci:5173');
          });
        }
      },
      '/ws': {
        target: 'http://localhost:8000',
        ws: true,
        changeOrigin: false,
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            proxyReq.setHeader('Host', 'developer.dy.ci:5173');
          });
        }
      }
    }
  },
})
