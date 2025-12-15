import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/global.css'
import { errorHandler } from './utils/errorHandler'
import { logger } from './utils/logger'
import { startTokenCheckInterval } from './utils/authGuard'
import { preloadDefaultModel } from './utils/live2dPreloader'
import { resolveModelUrl } from './config/live2d'

// 创建应用实例
const app = createApp(App)

// 全局错误处理
app.config.errorHandler = (err: any, instance, info) => {
  errorHandler.handleVueError(err, instance, info)
}

// 全局警告处理（仅开发环境）
if (import.meta.env.MODE === 'development') {
  app.config.warnHandler = (msg, instance, trace) => {
    errorHandler.handleVueWarning(msg, instance, trace)
  }
}

// 全局未捕获的 Promise 错误
window.addEventListener('unhandledrejection', (event) => {
  errorHandler.handleUnhandledRejection(event)
})

// 全局未捕获错误
window.addEventListener('error', (event) => {
  // 区分资源加载错误和 JS 运行错误
  if (event.target !== window) {
    errorHandler.handleResourceError(event)
  } else {
    errorHandler.handleGlobalError(event)
  }
})

// 路由错误处理
router.onError((error) => {
  logger.error('[Router Error]', error)
  errorHandler.showErrorToast('页面加载失败，请刷新重试')
})

// 使用路由
app.use(router)

// 挂载应用
app.mount('#app')

// 🎯 启动全局 Token 定期检查（每分钟检查一次）
startTokenCheckInterval(60000)

// 开发环境提示
if (import.meta.env.MODE === 'development') {
  logger.info('🚀 应用启动成功', {
    mode: import.meta.env.MODE,
    version: import.meta.env.VITE_APP_VERSION
  })
}

// 🎨 预加载 Live2D 模型 (后台异步,不阻塞启动)
const modelUrl = resolveModelUrl()
preloadDefaultModel(modelUrl, (progress) => {
  if (import.meta.env.MODE === 'development') {
    logger.debug(`[Live2D Preload] ${progress.percentage}% (${progress.loaded}/${progress.total})`, progress.currentFile)
  }
}).catch(err => {
  // 预加载失败不影响应用启动
  logger.warn('[Live2D Preload] 预加载失败,将在首次渲染时加载', err)
})