import { API_ENDPOINTS } from './config'
import http from './request'
import { enhancedErrorHandler } from '../utils/enhancedErrorHandler'
import { logger } from '../utils/logger'

/**
 * 用户服务API
 */
export const userService = {
  /**
   * 用户登录（手机号+密码）
   * @param phone - 手机号
   * @param password - 密码
   * @returns 登录结果
   */
  async login(phone: string, password: string) {
    try {
      const response = await http.post(API_ENDPOINTS.USER.LOGIN, {
        phone,
        password
      })

      // 保存token和过期时间
      if (response.data && response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token)
        localStorage.setItem('access_expire', response.data.access_expire)
        localStorage.setItem('isLoggedIn', 'true')
        localStorage.setItem('userPhone', phone)
        
        // 如果响应中包含用户名，也保存
        if (response.data.username) {
          localStorage.setItem('username', response.data.username)
        }
        
        // 如果响应中包含性别，也保存
        if (response.data.gender) {
          localStorage.setItem('gender', response.data.gender)
        }
      }

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '用户登录',
        component: 'userService',
        metadata: { phone }
      })
      throw error
    }
  },

  /**
   * 短信登录（手机号+验证码）
   * @param phone - 手机号
   * @param msgCode - 短信验证码
   * @returns 登录结果
   */
  async msgLogin(phone: string, msgCode: string) {
    try {
      const response = await http.post(API_ENDPOINTS.USER.MSG_LOGIN, {
        phone,
        msg_code: msgCode
      })

      // 保存token和过期时间
      if (response.data && response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token)
        localStorage.setItem('access_expire', response.data.access_expire)
        localStorage.setItem('isLoggedIn', 'true')
        localStorage.setItem('userPhone', phone)
        
        // 如果响应中包含用户名，也保存
        if (response.data.username) {
          localStorage.setItem('username', response.data.username)
        }
        
        // 如果响应中包含性别，也保存
        if (response.data.gender) {
          localStorage.setItem('gender', response.data.gender)
        }
      }

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '短信登录',
        component: 'userService',
        metadata: { phone }
      })
      throw error
    }
  },

  /**
   * 用户注册
   * @param phone - 手机号
   * @param password - 密码
   * @param msgCode - 短信验证码
   * @param username - 用户名（可选）
   * @param gender - 性别（可选）
   * @returns 注册结果
   */
  async register(phone: string, password: string, msgCode: string, username: string = '', gender: string = '') {
    try {
      const requestData: { phone: string; password: string; msg_code: string; username?: string; gender?: string } = {
        phone,
        password,
        msg_code: msgCode
      }

      // 如果提供了用户名，则添加到请求数据中
      if (username) {
        requestData.username = username
      }

      // 如果提供了性别，则添加到请求数据中
      if (gender) {
        requestData.gender = gender
      }

      const response = await http.post(API_ENDPOINTS.USER.REGISTER, requestData)

      // 注册成功后自动保存token
      if (response.data && response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token)
        localStorage.setItem('access_expire', response.data.access_expire)
        localStorage.setItem('isLoggedIn', 'true')
        localStorage.setItem('userPhone', phone)
        
        // 保存用户名
        if (username) {
          localStorage.setItem('username', username)
        }
        
        // 保存性别
        if (gender) {
          localStorage.setItem('gender', gender)
        }
      }

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '用户注册',
        component: 'userService',
        metadata: { phone, username }
      })
      throw error
    }
  },

  /**
   * 获取短信验证码
   * @param phone - 手机号
   * @param msgType - 消息类型（register/login/change_pwd等）
   * @returns 发送结果
   */
  async getMessageCode(phone: string, msgType: string = 'register') {
    try {
      const response = await http.post(API_ENDPOINTS.USER.MESSAGE_CODE, {
        phone,
        msg_type: msgType
      })

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '获取验证码',
        component: 'userService',
        metadata: { phone, msgType }
      })
      throw error
    }
  },

  /**
   * 修改密码
   * @param phone - 手机号
   * @param msgCode - 短信验证码
   * @param newPassword - 新密码
   * @returns 修改结果
   */
  async changePassword(phone: string, msgCode: string, newPassword: string) {
    try {
      const response = await http.post(API_ENDPOINTS.USER.CHANGE_PASSWORD, {
        phone,
        msg_code: msgCode,
        new_password: newPassword
      })

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '修改密码',
        component: 'userService',
        metadata: { phone }
      })
      throw error
    }
  },

  /**
   * 获取用户信息
   * @returns 用户信息
   */
  async getUserInfo() {
    // 对齐 usercenter：GET /user/me（走网关，前端不带 /api/v1 前缀）
    const res = await http.get<{ created_at?: number; phone?: string; username?: string; gender?: string }>(API_ENDPOINTS.USER.ME)
    // 同步本地存储，方便其他页面展示
    if (res?.data?.username) {
      localStorage.setItem('username', res.data.username)
    }
    if (res?.data?.phone) {
      localStorage.setItem('userPhone', res.data.phone)
    }
    if (res?.data?.gender) {
      localStorage.setItem('gender', res.data.gender)
    }
    return res
  },

  /**
   * 刷新 Token
   * @returns 新的 Token 信息
   */
  async refreshToken() {
    try {
      const response = await http.post(API_ENDPOINTS.USER.REFRESH_TOKEN, {}, {
        skipAuth: false  // 需要携带当前 Token
      })

      // 保存新的 Token
      if (response.data && response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token)
        localStorage.setItem('access_expire', response.data.access_expire)
        
        logger.info('[UserService] Token 刷新成功', {
          expire: response.data.access_expire
        })
      }

      return response
    } catch (error) {
      logger.error('[UserService] Token 刷新失败:', error)
      throw error
    }
  },

  /**
   * 更新用户名
   * @param username - 新用户名
   * @returns 更新结果
   */
  async updateUserName(username: string) {
    try {
      const response = await http.post(API_ENDPOINTS.USER.UPDATE_NAME, {
        username
      })

      return response
    } catch (error) {
      enhancedErrorHandler.handleNetworkError(error, {
        operation: '更新用户名',
        component: 'userService',
        metadata: { username }
      })
      throw error
    }
  },

  /**
   * 退出登录
   */
  logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('access_expire')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('userPhone')
    localStorage.removeItem('username')
    localStorage.removeItem('gender')
  },

  /**
   * 检查token是否有效
   * @returns token是否有效
   */
  isTokenValid(): boolean {
    const token = localStorage.getItem('access_token')
    const expire = localStorage.getItem('access_expire')
    
    if (!token || !expire) {
      return false
    }

    // 检查是否过期（提前5分钟判断过期）
    const now = Math.floor(Date.now() / 1000)
    const expireTime = parseInt(expire)
    
    return now < (expireTime - 300) // 提前5分钟
  }
}