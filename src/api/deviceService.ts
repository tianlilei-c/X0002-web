import { API_ENDPOINTS } from './config'
import http from './request'
import { enhancedErrorHandler } from '../utils/enhancedErrorHandler'

/**
 * 设备服务API（对齐 deviceCenter 文档）
 */
export const deviceService = {
  /**
   * 获取设备列表
   * 需要用户登录（Authorization）
   * @returns 设备列表与总数
   */
  async getDeviceList() {
    try {
      // 按 device.openapi：无需传 user_id，后端以 JWT 中的用户身份为准
      const response = await http.get(API_ENDPOINTS.DEVICE.LIST)
      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '获取设备列表',
        component: 'deviceService'
      })
      throw error
    }
  },

  /**
   * 设备登录
   * @param deviceId - 设备ID
   * @returns 登录结果（包含 token、url、version、timestamp 等）
   */
  async deviceLogin(deviceId: string) {
    try {
      const response = await http.post(
        API_ENDPOINTS.DEVICE.LOGIN,
        { device_id: deviceId },
        { skipAuth: true }
      )

      // 保存设备令牌及相关信息
      const data = response.data as any
      if (data && data.token) {
        localStorage.setItem('device_token', data.token)
        localStorage.setItem('currentDeviceId', deviceId)
        if (data.timestamp) localStorage.setItem('device_token_timestamp', String(data.timestamp))
        if (data.version) localStorage.setItem('device_version', data.version)
        if (data.url) localStorage.setItem('device_login_url', data.url)
      }

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '设备登录',
        component: 'deviceService',
        metadata: { deviceId }
      })
      throw error
    }
  },

  /**
   * 设备注册
   * 需要用户登录（Authorization）
   * 支持通过请求头 Device-Id 或请求体 device_id 传递设备ID（至少一个）
   * @param code - 注册激活码
   * @param deviceId - 设备ID（可选，默认同时放入 header 与 body 以最大兼容）
   * @returns 注册结果（包含 msg）
   */
  async deviceRegister(code: string, deviceId?: string) {
    try {
      const headers: Record<string, string> = {}
      if (deviceId) headers['Device-Id'] = deviceId

      const body: any = { code }
      if (deviceId) body.device_id = deviceId

      const response = await http.post(API_ENDPOINTS.DEVICE.REGISTER, body, { headers })
      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '设备注册',
        component: 'deviceService',
        metadata: { code, deviceId }
      })
      throw error
    }
  },

  /**
   * 设备退出登录
   */
  deviceLogout() {
    localStorage.removeItem('device_token')
    localStorage.removeItem('device_token_timestamp')
    localStorage.removeItem('device_version')
    localStorage.removeItem('device_login_url')
    localStorage.removeItem('currentDeviceId')
  },

  /**
   * 检查设备token是否存在
   * @returns token是否存在
   */
  isDeviceTokenValid(): boolean {
    const token = localStorage.getItem('device_token')
    return !!token
  },

  /**
   * 获取当前设备ID
   * @returns 当前设备ID
   */
  getCurrentDeviceId(): string | null {
    return localStorage.getItem('currentDeviceId')
  }
}
