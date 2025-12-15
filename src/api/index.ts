// API统一入口文件
export { userService } from './userService'
export { deviceService } from './deviceService'
export { agentService } from './agentService'
export { sessionService } from './sessionService'
export { API_CONFIG, API_ENDPOINTS, RESPONSE_CODES } from './config'
export { default as http } from './request'

// 定义API工具函数接口
interface ApiUtils {
  isUserLoggedIn(): boolean
  isDeviceLoggedIn(): boolean
  getCurrentUserPhone(): string | null
  getCurrentDeviceId(): string | null
  clearAllAuth(): void
}

// 导出常用的工具函数
export const apiUtils: ApiUtils = {
  /**
   * 检查用户是否已登录
   * @returns 是否已登录
   */
  isUserLoggedIn(): boolean {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true'
    const hasToken = localStorage.getItem('access_token') !== null
    return isLoggedIn && hasToken
  },

  /**
   * 检查设备是否已登录
   * @returns 是否已登录
   */
  isDeviceLoggedIn(): boolean {
    return localStorage.getItem('device_token') !== null
  },

  /**
   * 获取当前用户手机号
   * @returns 用户手机号
   */
  getCurrentUserPhone(): string | null {
    return localStorage.getItem('userPhone')
  },

  /**
   * 获取当前设备ID
   * @returns 设备ID
   */
  getCurrentDeviceId(): string | null {
    return localStorage.getItem('currentDeviceId')
  },

  /**
   * 清除所有登录状态
   */
  clearAllAuth(): void {
    // 清除用户登录状态
    localStorage.removeItem('access_token')
    localStorage.removeItem('access_expire')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('userPhone')
    
    // 清除设备登录状态
    localStorage.removeItem('device_token')
    localStorage.removeItem('device_token_timestamp')
    localStorage.removeItem('device_version')
    localStorage.removeItem('device_login_url')
    localStorage.removeItem('currentDeviceId')
    
    // 清除记住我状态
    localStorage.removeItem('rememberMe')
    localStorage.removeItem('savedPhone')
  }
}