/**
 * 全局错误处理工具
 */

import { logger } from './logger'

export interface ErrorInfo {
  message: string
  stack?: string
  componentName?: string
  errorInfo?: any
}

class ErrorHandler {
  /**
   * 处理 Vue 组件错误
   */
  handleVueError(err: Error, instance: any, info: string) {
    logger.error('[Vue Error]', {
      message: err.message,
      stack: err.stack,
      component: instance?.$options?.name || 'Anonymous',
      info
    })

    // 可以在这里上报到错误监控服务
    this.reportError({
      message: err.message,
      stack: err.stack,
      componentName: instance?.$options?.name,
      errorInfo: info
    })
  }

  /**
   * 处理 Vue 警告
   */
  handleVueWarning(msg: string, instance: any, trace: string) {
    logger.warn('[Vue Warning]', {
      message: msg,
      component: instance?.$options?.name || 'Anonymous',
      trace
    })
  }

  /**
   * 处理未捕获的 Promise 错误
   */
  handleUnhandledRejection(event: PromiseRejectionEvent) {
    logger.error('[Unhandled Promise Rejection]', {
      reason: event.reason,
      promise: event.promise
    })

    this.reportError({
      message: `Unhandled Promise Rejection: ${event.reason}`,
      stack: event.reason?.stack
    })

    // 阻止默认行为（避免控制台重复输出）
    event.preventDefault()
  }

  /**
   * 处理全局未捕获错误
   */
  handleGlobalError(event: ErrorEvent) {
    logger.error('[Global Error]', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error
    })

    this.reportError({
      message: event.message,
      stack: event.error?.stack
    })

    // 阻止默认行为
    event.preventDefault()
  }

  /**
   * 处理资源加载错误
   */
  handleResourceError(event: Event) {
    const target = event.target as HTMLElement
    logger.error('[Resource Load Error]', {
      tagName: target.tagName,
      src: (target as any).src || (target as any).href
    })
  }

  /**
   * 上报错误（可接入第三方错误监控服务）
   */
  private reportError(_errorInfo: ErrorInfo) {
    // 只在生产环境上报
    if (import.meta.env.MODE !== 'production') {
      return
    }

    // TODO: 接入 Sentry 或其他错误监控服务
    // 示例：
    // Sentry.captureException(new Error(_errorInfo.message), {
    //   extra: _errorInfo
    // })
  }

  /**
   * 显示用户友好的错误提示
   */
  showErrorToast(message: string) {
    // 简单的错误提示实现
    // 可以替换为更好的 UI 组件库
    if (typeof window !== 'undefined') {
      // 防止重复提示
      const existingToast = document.querySelector('.error-toast')
      if (existingToast) {
        existingToast.remove()
      }

      const toast = document.createElement('div')
      toast.className = 'error-toast'
      toast.textContent = message
      toast.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #f56c6c;
        color: white;
        padding: 12px 20px;
        border-radius: 4px;
        box-shadow: 0 2px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        font-size: 14px;
        max-width: 90%;
        animation: slideDown 0.3s ease;
      `
      
      document.body.appendChild(toast)
      
      setTimeout(() => {
        toast.style.animation = 'slideUp 0.3s ease'
        setTimeout(() => toast.remove(), 300)
      }, 3000)
    }
  }
}

// 导出单例
export const errorHandler = new ErrorHandler()

export default errorHandler
