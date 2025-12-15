/**
 * 增强型错误处理器
 * 提供统一的错误处理、日志记录和用户反馈机制
 */

import { logger } from './logger'
import { 
  ErrorCode, 
  ERROR_CODES, 
  getErrorCodeByMessage, 
  getErrorCodeByStatus,
  getErrorCodeByBackendCode,
  ErrorCategory,
  ErrorSeverity,
  formatErrorMessage,
  isAuthError,
  isCriticalError
} from './errorCodes'

export interface ErrorContext {
  operation?: string        // 操作名称
  component?: string        // 组件名称
  userId?: string          // 用户ID
  metadata?: any           // 附加元数据
  timestamp?: number       // 时间戳
}

export interface ErrorLogEntry {
  errorCode: string
  category: ErrorCategory
  severity: ErrorSeverity
  message: string
  technicalMessage?: string
  context?: ErrorContext
  stack?: string
  timestamp: number
  trackingId?: string
}

class EnhancedErrorHandler {
  private errorLogs: ErrorLogEntry[] = []
  private maxLogSize = 100
  private retryAttempts: Map<string, number> = new Map()
  private maxRetries = 3

  /**
   * 处理通用错误
   */
  handle(error: any, context?: ErrorContext): ErrorCode {
    const errorCode = this.parseError(error)
    
    // 记录错误日志
    this.logError(errorCode, error, context)
    
    // 显示用户提示
    this.showUserFeedback(errorCode, context)
    
    // 上报错误(生产环境)
    this.reportError(errorCode, error, context)
    
    return errorCode
  }

  /**
   * 处理网络请求错误
   */
  handleNetworkError(error: any, context?: ErrorContext): ErrorCode {
    let errorCode: ErrorCode

    // 判断网络状态
    if (!navigator.onLine) {
      errorCode = ERROR_CODES.ERR_NET_OFFLINE
    }
    // 超时错误
    else if (error.name === 'AbortError' || error.message?.includes('timeout')) {
      errorCode = ERROR_CODES.ERR_NET_TIMEOUT
    }
    // HTTP状态码错误
    else if (error.status) {
      errorCode = getErrorCodeByStatus(error.status)
    }
    // 后端业务错误码
    else if (error.code && typeof error.code === 'number') {
      errorCode = getErrorCodeByBackendCode(error.code)
    }
    // 网络连接失败
    else if (error.message?.includes('Failed to fetch') || error.message?.includes('Network')) {
      errorCode = ERROR_CODES.ERR_NET_FAILED
    }
    // CORS错误
    else if (error.message?.includes('CORS')) {
      errorCode = ERROR_CODES.ERR_NET_CORS
    }
    // 其他错误
    else {
      errorCode = this.parseError(error)
    }

    // 处理重试逻辑
    if (errorCode.retryable && context?.operation) {
      const canRetry = this.canRetry(context.operation)
      if (canRetry) {
        logger.info(`[Error Handler] 操作 ${context.operation} 可重试 (${this.getRetryCount(context.operation)}/${this.maxRetries})`)
      }
    }

    this.logError(errorCode, error, context)
    this.showUserFeedback(errorCode, context)
    
    return errorCode
  }

  /**
   * 处理认证错误
   */
  handleAuthError(error: any, context?: ErrorContext): ErrorCode {
    const errorCode = this.parseError(error)
    
    // 认证失败需要特殊处理
    if (isAuthError(errorCode)) {
      // Token过期 - 仅清除本地存储(跳转由 request.ts 统一处理)
      if (errorCode.code === 'ERR_AUTH_TOKEN_EXPIRED' || errorCode.code === 'ERR_AUTH_TOKEN_INVALID') {
        this.clearAuthData()
        // 注意: 路由跳转已在 request.ts 中统一处理,避免重复跳转
      }
    }

    this.logError(errorCode, error, context)
    this.showUserFeedback(errorCode, context)
    
    return errorCode
  }

  /**
   * 处理表单验证错误
   */
  handleValidationError(error: any, context?: ErrorContext): ErrorCode {
    const errorCode = this.parseError(error)
    
    this.logError(errorCode, error, context)
    // 验证错误不显示Toast,由表单组件处理
    
    return errorCode
  }

  /**
   * 处理业务错误
   */
  handleBusinessError(error: any, context?: ErrorContext, silent: boolean = false): ErrorCode {
    const errorCode = this.parseError(error)
    
    this.logError(errorCode, error, context)
    
    // 如果不是静默模式,显示用户反馈
    if (!silent) {
      this.showUserFeedback(errorCode, context)
    }
    
    return errorCode
  }

  /**
   * 解析错误对象
   */
  private parseError(error: any): ErrorCode {
    // 调试日志
    if (import.meta.env.MODE === 'development') {
      console.log('[ErrorHandler] 解析错误对象:', error)
    }
    
    // 已经是ErrorCode对象
    if (error.code && error.category && error.severity) {
      return error as ErrorCode
    }

    // 后端业务错误码 (优先级高)
    if (error.code && typeof error.code === 'number') {
      if (import.meta.env.MODE === 'development') {
        console.log('[ErrorHandler] 使用后端错误码:', error.code)
      }
      return getErrorCodeByBackendCode(error.code)
    }

    // HTTP响应错误
    if (error.response?.status) {
      return getErrorCodeByStatus(error.response.status)
    }

    // 根据错误消息匹配
    if (error.message) {
      if (import.meta.env.MODE === 'development') {
        console.log('[ErrorHandler] 使用 error.message 匹配:', error.message)
      }
      return getErrorCodeByMessage(error.message)
    }

    // 字符串错误
    if (typeof error === 'string') {
      if (import.meta.env.MODE === 'development') {
        console.log('[ErrorHandler] 字符串错误:', error)
      }
      return getErrorCodeByMessage(error)
    }

    // 未知错误
    if (import.meta.env.MODE === 'development') {
      console.warn('[ErrorHandler] 无法解析错误,返回 ERR_UNKNOWN')
    }
    return { ...ERROR_CODES.ERR_UNKNOWN }
  }

  /**
   * 记录错误日志
   */
  private logError(errorCode: ErrorCode, originalError: any, context?: ErrorContext) {
    const logEntry: ErrorLogEntry = {
      errorCode: errorCode.code,
      category: errorCode.category,
      severity: errorCode.severity,
      message: errorCode.message,
      technicalMessage: errorCode.technicalMessage || originalError.message,
      context: {
        ...context,
        timestamp: Date.now()
      },
      stack: originalError.stack,
      timestamp: Date.now(),
      trackingId: errorCode.trackingId
    }

    // 添加到日志队列
    this.errorLogs.push(logEntry)
    
    // 限制日志大小
    if (this.errorLogs.length > this.maxLogSize) {
      this.errorLogs.shift()
    }

    // 控制台输出 - 根据严重程度选择日志级别
    const logLevel = this.getLogLevel(errorCode.severity)
    const logData: any = {
      code: errorCode.code,
      category: errorCode.category,
      severity: errorCode.severity,
      message: errorCode.message,
      trackingId: errorCode.trackingId,
      context
    }
    
    // 开发环境输出完整错误信息
    if (import.meta.env.MODE === 'development') {
      logData.originalError = originalError
      logData.technicalMessage = errorCode.technicalMessage
    }
    
    logger[logLevel]('[Enhanced Error Handler]', logData)
  }

  /**
   * 显示用户反馈
   */
  private showUserFeedback(errorCode: ErrorCode, _context?: ErrorContext) {
    // 使用格式化的错误消息
    const message = formatErrorMessage(errorCode)
    
    // 根据错误严重程度选择提示方式
    const toastType = this.getToastType(errorCode.severity)
    
    // 根据错误类别决定是否显示
    switch (errorCode.category) {
      case ErrorCategory.VALIDATION:
        // 验证错误由表单组件处理,这里不显示
        break
      default:
        this.showToast(message, toastType, errorCode)
    }
  }

  /**
   * 根据严重程度获取Toast类型
   */
  private getToastType(severity: ErrorSeverity): 'info' | 'warning' | 'error' {
    switch (severity) {
      case ErrorSeverity.INFO:
        return 'info'
      case ErrorSeverity.WARNING:
        return 'warning'
      case ErrorSeverity.ERROR:
      case ErrorSeverity.CRITICAL:
        return 'error'
      default:
        return 'error'
    }
  }

  /**
   * 显示Toast提示
   */
  private showToast(message: string, type: 'info' | 'warning' | 'error' = 'error', errorCode?: ErrorCode) {
    if (typeof window === 'undefined') return

    // 移除已存在的Toast
    const existingToast = document.querySelector('.enhanced-error-toast')
    if (existingToast) {
      existingToast.remove()
    }

    const colors = {
      info: '#409EFF',
      warning: '#E6A23C',
      error: '#F56C6C'
    }

    const icons = {
      info: 'ℹ️',
      warning: '⚠️',
      error: '❌'
    }

    const toast = document.createElement('div')
    toast.className = 'enhanced-error-toast'
    
    // 构建Toast内容
    let content = `
      <span class="toast-icon">${icons[type]}</span>
      <div class="toast-content">
        <span class="toast-message">${message}</span>
    `
    
    // 如果是严重错误或开发环境,显示追踪ID
    if (errorCode?.trackingId && (isCriticalError(errorCode) || import.meta.env.MODE === 'development')) {
      content += `<span class="toast-tracking-id">追踪ID: ${errorCode.trackingId}</span>`
    }
    
    content += `</div>`
    
    toast.innerHTML = content
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: ${colors[type]};
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 9999;
      font-size: 14px;
      max-width: 90%;
      display: flex;
      align-items: flex-start;
      gap: 8px;
      animation: slideDown 0.3s ease;
    `

    document.body.appendChild(toast)

    // 根据严重程度调整显示时间
    const duration = errorCode?.severity === ErrorSeverity.CRITICAL ? 5000 : 3000
    
    setTimeout(() => {
      toast.style.animation = 'slideUp 0.3s ease'
      setTimeout(() => toast.remove(), 300)
    }, duration)
  }

  /**
   * 上报错误
   */
  private reportError(_errorCode: ErrorCode, _originalError: any, _context?: ErrorContext) {
    // 仅在生产环境上报
    if (import.meta.env.MODE !== 'production') {
      return
    }

    // TODO: 接入第三方错误监控服务 (Sentry, LogRocket等)
    // 示例错误报告数据结构:
    // const errorReport = {
    //   code: errorCode.code,
    //   category: errorCode.category,
    //   message: errorCode.message,
    //   technicalMessage: errorCode.technicalMessage,
    //   context,
    //   stack: originalError.stack,
    //   timestamp: Date.now(),
    //   userAgent: navigator.userAgent,
    //   url: window.location.href
    // }

    // 示例: 发送到监控服务
    // fetch('/api/error-report', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(errorReport)
    // }).catch(() => {})
  }

  /**
   * 清除认证数据
   */
  private clearAuthData() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('current_session_id')
  }

  /**
   * 获取日志级别 - 基于错误严重程度
   */
  private getLogLevel(severity: ErrorSeverity): 'error' | 'warn' | 'info' {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
      case ErrorSeverity.ERROR:
        return 'error'
      case ErrorSeverity.WARNING:
        return 'warn'
      case ErrorSeverity.INFO:
        return 'info'
      default:
        return 'error'
    }
  }

  /**
   * 检查是否可以重试
   */
  canRetry(operation: string): boolean {
    const count = this.retryAttempts.get(operation) || 0
    return count < this.maxRetries
  }

  /**
   * 增加重试次数
   */
  incrementRetry(operation: string): number {
    const count = (this.retryAttempts.get(operation) || 0) + 1
    this.retryAttempts.set(operation, count)
    return count
  }

  /**
   * 重置重试次数
   */
  resetRetry(operation: string) {
    this.retryAttempts.delete(operation)
  }

  /**
   * 获取重试次数
   */
  getRetryCount(operation: string): number {
    return this.retryAttempts.get(operation) || 0
  }

  /**
   * 获取错误日志
   */
  getErrorLogs(): ErrorLogEntry[] {
    return [...this.errorLogs]
  }

  /**
   * 清除错误日志
   */
  clearErrorLogs() {
    this.errorLogs = []
  }

  /**
   * 导出错误日志(用于调试)
   */
  exportLogs(): string {
    return JSON.stringify(this.errorLogs, null, 2)
  }
}

// 添加CSS动画和样式
if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.textContent = `
    @keyframes slideDown {
      from {
        transform: translate(-50%, -100%);
        opacity: 0;
      }
      to {
        transform: translate(-50%, 0);
        opacity: 1;
      }
    }
    @keyframes slideUp {
      from {
        transform: translate(-50%, 0);
        opacity: 1;
      }
      to {
        transform: translate(-50%, -100%);
        opacity: 0;
      }
    }
    .enhanced-error-toast .toast-content {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .enhanced-error-toast .toast-message {
      white-space: pre-line;
      line-height: 1.5;
    }
    .enhanced-error-toast .toast-tracking-id {
      font-size: 11px;
      opacity: 0.8;
      font-family: monospace;
    }
  `
  document.head.appendChild(style)
}

// 导出单例
export const enhancedErrorHandler = new EnhancedErrorHandler()

export default enhancedErrorHandler
