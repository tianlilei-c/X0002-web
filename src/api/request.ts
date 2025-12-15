import { API_CONFIG, RESPONSE_CODES } from './config'
import { enhancedErrorHandler } from '../utils/enhancedErrorHandler'
import { logger } from '../utils/logger'
import router from '../router'

// 定义请求选项接口
interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  data?: any
  headers?: Record<string, string>
  timeout?: number
  // 为 true 时跳过自动注入用户 Authorization 头
  skipAuth?: boolean
  // 为 true 时跳过错误提示
  silent?: boolean
  // 操作名称(用于错误日志和重试)
  operation?: string
}

import type { ApiResponse } from '../types'

// 是否正在跳转到登录页(防止重复跳转)
let isRedirectingToLogin = false

/**
 * HTTP请求工具类
 */
class HttpRequest {
  private baseURL: string
  private timeout: number
  
  // Token 刷新相关状态
  private isRefreshing = false  // 是否正在刷新 Token
  private refreshSubscribers: Array<(token: string) => void> = []  // 等待刷新完成的请求队列

  constructor() {
    this.baseURL = API_CONFIG.BASE_URL
    this.timeout = API_CONFIG.TIMEOUT
  }

  /**
   * 发送HTTP请求
   * @param url - 请求URL
   * @param options - 请求选项
   * @returns 请求结果
   */
  async request<T = any>(url: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const {
      method = 'GET',
      data = null,
      headers = {},
      timeout = this.timeout,
      silent = false,
      operation = `${method} ${url}`
    } = options

    // 构建完整URL
    const fullUrl = url.startsWith('http') ? url : `${this.baseURL}${url}`

    // 构建请求配置
    const config: RequestInit = {
      method,
      headers: {
        ...API_CONFIG.HEADERS,
        ...headers
      }
    }

    // 添加请求体
    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      config.body = JSON.stringify(data)
    }

    // 添加认证头（可跳过）
    const token = localStorage.getItem('access_token')
    if (token && config.headers && !options.skipAuth) {
      (config.headers as Record<string, string>).Authorization = `Bearer ${token}`
    }

    try {
      // 创建超时控制
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeout)
      config.signal = controller.signal

      // 记录请求日志
      if (API_CONFIG.DEBUG) {
        logger.info('[API Request]', {
          method,
          url: fullUrl,
          data: method !== 'GET' ? data : undefined
        })
      }

      // 发送请求
      const response = await fetch(fullUrl, config)
      clearTimeout(timeoutId)

      // 检查HTTP状态
      if (!response.ok) {
        const error: any = new Error(`HTTP ${response.status}: ${response.statusText}`)
        error.status = response.status
        error.response = response
        
        // 尝试解析错误响应
        try {
          const errorData = await response.json()
          error.message = errorData.msg || errorData.message || error.message
          error.data = errorData
        } catch {}
        
        // 处理认证失败 - 401/403 尝试自动刷新 Token
        if (response.status === 401 || response.status === 403) {
          // 如果是刷新接口本身失败,直接跳转登录
          if (url.includes('/refresh-token') || options.skipAuth) {
            this.handleAuthExpired()
            throw error
          }
          
          // 尝试刷新 Token 并重试请求
          try {
            const newToken = await this.handleTokenRefresh()
            
            // 更新请求头中的 Token
            if (config.headers) {
              (config.headers as Record<string, string>).Authorization = `Bearer ${newToken}`
            }
            
            // 重试当前请求
            logger.info('[API Request] Token 刷新成功,重试请求:', fullUrl)
            return await this.request(url, options)
          } catch (refreshError) {
            // Token 刷新失败,跳转登录
            logger.error('[API Request] Token 刷新失败:', refreshError)
            this.handleAuthExpired()
            throw error
          }
        }
        
        throw error
      }

      // 解析响应
      const result = await response.json()

      // 记录响应日志
      if (API_CONFIG.DEBUG) {
        logger.info('[API Response]', {
          url: fullUrl,
          code: result.code,
          data: result.data
        })
      }

      // 检查业务状态码
      if (result.code !== RESPONSE_CODES.SUCCESS) {
        // 创建业务错误对象,保留原始消息
        const error: any = new Error(result.msg || '请求失败')
        error.code = result.code
        error.data = result.data
        error.businessError = true  // 标记为业务错误
        
        // 调试日志
        if (API_CONFIG.DEBUG) {
          logger.warn('[API Business Error]', {
            code: result.code,
            message: result.msg,
            url: fullUrl
          })
        }
        
        // 检查是否是认证错误(根据后端返回的 msg 或 code 判断)
        const authErrorKeywords = ['登录已过期', 'token过期', '认证失败', '未登录', '请先登录']
        const isAuthError = authErrorKeywords.some(keyword => 
          result.msg?.includes(keyword) || error.message?.includes(keyword)
        )
        
        if (isAuthError) {
          this.handleAuthExpired()
        }
        
        throw error
      }

      // 请求成功,重置重试次数
      enhancedErrorHandler.resetRetry(operation)

      return result

    } catch (error: any) {
      // 请求中止错误(组件卸载/页面切换)
      if (error.name === 'AbortError' || error.message?.includes('abort')) {
        if (!silent) {
          logger.warn('[API Request] 请求已取消:', fullUrl)
        }
        throw error
      }

      // 使用增强错误处理器
      const errorContext = {
        operation,
        component: 'HttpRequest',
        metadata: {
          method,
          url: fullUrl,
          data: method !== 'GET' ? data : undefined
        }
      }

      // 处理网络错误
      const errorCode = enhancedErrorHandler.handleNetworkError(error, errorContext)

      // 如果是静默模式,不显示错误提示
      if (silent) {
        // 仅记录日志,不显示Toast
      }

      // 包装错误对象
      const wrappedError: any = new Error(errorCode.message)
      wrappedError.code = errorCode.code
      wrappedError.category = errorCode.category
      wrappedError.originalError = error
      wrappedError.retryable = errorCode.retryable

      throw wrappedError
    }
  }

  /**
   * GET请求
   */
  get<T = any>(url: string, params: Record<string, any> = {}, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    // 构建查询参数
    const queryString = new URLSearchParams(params).toString()
    const fullUrl = queryString ? `${url}?${queryString}` : url
    
    return this.request<T>(fullUrl, { ...options, method: 'GET' })
  }

  /**
   * POST请求
   */
  post<T = any>(url: string, data: any = {}, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: 'POST', data })
  }

  /**
   * PUT请求
   */
  put<T = any>(url: string, data: any = {}, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: 'PUT', data })
  }

  /**
   * DELETE请求
   */
  delete<T = any>(url: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: 'DELETE' })
  }

  /**
   * 处理认证过期
   */
  private handleAuthExpired() {
    // 防止重复跳转
    if (isRedirectingToLogin) {
      return
    }
    
    isRedirectingToLogin = true
    
    logger.warn('[HTTP Request] Token 过期或无效,即将跳转到登录页')
    
    // 清除认证信息
    localStorage.removeItem('access_token')
    localStorage.removeItem('access_expire')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('current_session_id')
    
    // 保存当前页面路径,登录后可以跳转回来
    const currentPath = router.currentRoute.value.fullPath
    if (currentPath && currentPath !== '/login') {
      localStorage.setItem('redirect_after_login', currentPath)
    }
    
    // 显示提示
    enhancedErrorHandler.handle(
      new Error('登录已过期,请重新登录'),
      { operation: '认证检查', component: 'HttpRequest' }
    )
    
    // 延迟跳转,让用户看到提示
    setTimeout(() => {
      router.push('/login').finally(() => {
        // 重置跳转标志
        setTimeout(() => {
          isRedirectingToLogin = false
        }, 1000)
      })
    }, 1500)
  }

  /**
   * 刷新 Token
   * @returns 新的 access_token
   */
  private async refreshToken(): Promise<string> {
    const fullUrl = `${this.baseURL}/user/refresh-token`
    
    logger.info('[Token Refresh] 开始刷新 Token')
    
    try {
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include'  // 携带 httpOnly Cookie (如果后端使用)
      })

      if (!response.ok) {
        throw new Error(`刷新失败: HTTP ${response.status}`)
      }

      const result = await response.json()

      if (result.code !== RESPONSE_CODES.SUCCESS) {
        throw new Error(result.msg || '刷新失败')
      }

      const { access_token, access_expire } = result.data

      if (!access_token) {
        throw new Error('刷新响应缺少 access_token')
      }

      // 更新本地存储
      localStorage.setItem('access_token', access_token)
      if (access_expire) {
        localStorage.setItem('access_expire', access_expire)
      }

      logger.info('[Token Refresh] Token 刷新成功')
      
      return access_token
    } catch (error) {
      logger.error('[Token Refresh] Token 刷新失败:', error)
      throw error
    }
  }

  /**
   * 处理 Token 刷新逻辑 (支持并发请求队列)
   * @returns 新的 access_token
   */
  private async handleTokenRefresh(): Promise<string> {
    // 如果正在刷新,将当前请求加入队列
    if (this.isRefreshing) {
      logger.info('[Token Refresh] Token 刷新进行中,请求加入等待队列')
      
      return new Promise((resolve) => {
        this.refreshSubscribers.push((newToken: string) => {
          resolve(newToken)
        })
      })
    }

    // 开始刷新
    this.isRefreshing = true

    try {
      const newToken = await this.refreshToken()

      // 通知所有等待的请求
      logger.info(`[Token Refresh] 通知 ${this.refreshSubscribers.length} 个等待请求`)
      this.refreshSubscribers.forEach(callback => callback(newToken))
      this.refreshSubscribers = []

      return newToken
    } catch (error) {
      // 刷新失败,清空队列
      this.refreshSubscribers = []
      throw error
    } finally {
      this.isRefreshing = false
    }
  }
}

// 创建实例
const http = new HttpRequest()

export default http