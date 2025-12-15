import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import fs from 'fs'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import autoprefixer from 'autoprefixer'

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), '')
  
  // HTTPS 证书配置
  const httpsConfig = (() => {
    const keyPath = resolve(__dirname, '.cert/localhost-key.pem')
    const certPath = resolve(__dirname, '.cert/localhost-cert.pem')
    
    // 检查证书文件是否存在
    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      console.log('✅ 使用 HTTPS 证书')
      return {
        key: fs.readFileSync(keyPath),
        cert: fs.readFileSync(certPath)
      }
    } else {
      console.log('⚠️  未找到 HTTPS 证书，使用 HTTP 模式')
      console.log('💡 运行 ./generate-cert.ps1 或 ./generate-cert.sh 生成证书')
      return undefined
    }
  })()
  
  return {
    plugins: [
      vue(),
      // 复制用户协议和隐私政策（注册页面必需）
      viteStaticCopy({
        targets: [
          {
            src: 'docs/用户协议.md',
            dest: 'docs'
          },
          {
            src: 'docs/隐私政策.md',
            dest: 'docs'
          }
        ]
      })
    ],
    
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
      }
    },
    
    // CSS处理配置 - 增强Safari兼容性
    css: {
      postcss: {
        plugins: [
          autoprefixer({
            overrideBrowserslist: [
              '> 1%',
              'last 2 versions',
              'iOS >= 10',
              'Safari >= 10',
              'not dead'
            ]
          })
        ]
      }
    },
    
    // 基础路径配置
    base: mode === 'production' ? './' : '/',
    
    server: {
      port: 3000, 
      host: 'localhost', 
      // HTTPS 配置
      https: httpsConfig,
      // 支持 SPA history 模式
      strictPort: false,
      // 配置 history fallback，所有路由都返回 index.html
      middlewareMode: false,
      proxy: {
        '/api': {
          // 正式服务器（当前使用）
          target: 'http://www.xuanxiaotech.cc:8950',
          // 测试服务器（已注释）
          // target: 'http://42.194.218.227:8500',
          changeOrigin: true,
          secure: false
        },
        '/user': {
          // 正式服务器（当前使用）
          target: 'http://www.xuanxiaotech.cc:8950',
          // 测试服务器（已注释）
          // target: 'http://42.194.218.227:8500',
          changeOrigin: true,
          secure: false
        },
        '/device': {
          // 正式服务器（当前使用）
          target: 'http://www.xuanxiaotech.cc:8950',
          // 测试服务器（已注释）
          // target: 'http://42.194.218.227:8500',
          changeOrigin: true,
          secure: false
        },
        '/agent': {
          // 正式服务器（当前使用）
          target: 'http://www.xuanxiaotech.cc:8950',
          // 测试服务器（已注释）
          // target: 'http://42.194.218.227:8500',
          changeOrigin: true,
          secure: false
        },
        '/sessions': {
          // 正式服务器（当前使用）
          target: 'http://www.xuanxiaotech.cc:8950',
          // 测试服务器（已注释）
          // target: 'http://42.194.218.227:8500',
          changeOrigin: true,
          secure: false
        }
      }
    },
    
    // 构建优化
    build: {
      target: 'es2015',
      outDir: 'dist',
      assetsDir: 'assets',
      // 排除不必要的文件
      assetsInlineLimit: 4096, // 小于4kb的资源内联为base64
      // 压缩选项
      minify: 'terser',
      terserOptions: {
        compress: {
          // 生产环境移除 console
          drop_console: mode === 'production',
          drop_debugger: true,
          // 移除未使用的代码
          pure_funcs: mode === 'production' ? ['console.log', 'console.info', 'console.debug'] : []
        },
        format: {
          // 移除注释
          comments: false
        }
      },
      // 代码分割优化
      rollupOptions: {
        output: {
          // 分包策略
          manualChunks: {
            // Vue 核心
            'vue-vendor': ['vue', 'vue-router'],
            // Pixi 和 Live2D
            'live2d-vendor': [
              '@pixi/app',
              '@pixi/core',
              '@pixi/interaction',
              '@pixi/loaders',
              '@pixi/ticker',
              'pixi-live2d-display'
            ],
            // Axios
            'axios-vendor': ['axios']
          },
          // 资源文件命名
          chunkFileNames: 'js/[name]-[hash].js',
          entryFileNames: 'js/[name]-[hash].js',
          assetFileNames: '[ext]/[name]-[hash].[ext]'
        }
      },
      // chunk 大小警告限制
      chunkSizeWarningLimit: 1000,
      // 启用 CSS 代码分割
      cssCodeSplit: true,
      // sourcemap（生产环境关闭）
      sourcemap: mode === 'development'
    },
    
    // 优化依赖预构建
    optimizeDeps: {
      include: [
        'vue',
        'vue-router',
        'axios',
        '@pixi/app',
        '@pixi/core',
        '@pixi/interaction',
        '@pixi/loaders',
        '@pixi/ticker'
      ]
    }
  }
})
