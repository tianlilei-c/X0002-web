/**
 * 认证守卫工具
 * 用于检测 token 是否过期，并在必要时跳转到登录页
 */

import { logger } from './logger'
import router from '../router'
import { userService } from '../api/userService'

/**
 * 检查 token 是否过期
 * @param earlyExpireSeconds 提前判定过期的秒数,默认 0 (不提前)
 * @returns token 是否有效
 */
export function isTokenValid(earlyExpireSeconds: number = 0): boolean {
  const token = localStorage.getItem('access_token')
  const expire = localStorage.getItem('access_expire')
  const isLoggedIn = localStorage.getItem('isLoggedIn')
  
  // 基础验证
  if (!token || !isLoggedIn) {
    logger.debug('[AuthGuard] Token 不存在或未登录')
    return false
  }
  
  // 检查过期时间
  if (!expire) {
    logger.warn('[AuthGuard] Token 过期时间不存在，视为无效')
    return false
  }
  
  // 检查是否过期
  const now = Math.floor(Date.now() / 1000)
  const expireTime = parseInt(expire)
  
  if (isNaN(expireTime)) {
    logger.warn('[AuthGuard] Token 过期时间格式错误')
    return false
  }
  
  const isValid = now < (expireTime - earlyExpireSeconds)
  
  if (!isValid) {
    logger.info('[AuthGuard] Token 已过期', {
      now,
      expireTime,
      expired: now - expireTime
    })
  }
  
  return isValid
}

/**
 * 清除所有认证信息
 */
export function clearAuthData() {
  logger.info('[AuthGuard] 清除认证信息')
  
  localStorage.removeItem('access_token')
  localStorage.removeItem('access_expire')
  localStorage.removeItem('isLoggedIn')
  localStorage.removeItem('userPhone')
  localStorage.removeItem('username')
  localStorage.removeItem('gender')
  localStorage.removeItem('current_session_id')
}

/**
 * 处理 token 过期，跳转到登录页
 * @param currentPath 当前页面路径（用于登录后重定向）
 * @param showMessage 是否显示提示消息
 */
export function handleTokenExpired(currentPath?: string, showMessage: boolean = true) {
  logger.warn('[AuthGuard] 处理 token 过期')
  
  // 清除认证信息
  clearAuthData()
  
  // 保存当前页面路径，登录后重定向
  if (currentPath && currentPath !== '/login' && currentPath !== '/register') {
    localStorage.setItem('redirect_after_login', currentPath)
  }
  
  // 跳转到登录页
  router.push({
    path: '/login',
    query: showMessage ? { expired: '1' } : {}
  }).catch(err => {
    logger.error('[AuthGuard] 跳转登录页失败:', err)
  })
}

/**
 * 在组件挂载时检查 token 有效性
 * 用于页面级别的守卫
 * @returns 如果 token 无效则返回 false，否则返回 true
 */
export function checkAuthOnMount(): boolean {
  if (!isTokenValid()) {
    const currentPath = router.currentRoute.value.fullPath
    handleTokenExpired(currentPath)
    return false
  }
  return true
}

/**
 * 启动定期检查 token 的定时器 (优化版: 支持自动刷新)
 * @param intervalMs 检查间隔（毫秒），默认 60 秒
 * @returns 停止定时器的函数
 */
export function startTokenCheckInterval(intervalMs: number = 60000): () => void {
  logger.info('[AuthGuard] 启动 token 定期检查', { interval: intervalMs })
  
  const checkToken = async () => {
    // 跳过登录、注册等公开页面
    const currentPath = router.currentRoute.value.path
    const publicPaths = ['/login', '/register', '/forgot-password']
    
    if (publicPaths.includes(currentPath)) {
      return
    }
    
    const remaining = getTokenRemainingTime()
    
    // Token 已过期,跳转登录
    if (remaining <= 0) {
      logger.warn('[AuthGuard] 定期检查发现 token 已过期')
      handleTokenExpired(router.currentRoute.value.fullPath)
      return
    }
    
    // Token 即将过期 (剩余时间 < 5 分钟),主动刷新
    if (remaining > 0 && remaining < 300) {
      logger.info('[AuthGuard] Token 即将过期,主动刷新', { remaining })
      
      try {
        await userService.refreshToken()
        logger.info('[AuthGuard] Token 自动刷新成功')
      } catch (error) {
        logger.error('[AuthGuard] Token 自动刷新失败:', error)
        // 刷新失败,跳转登录
        handleTokenExpired(router.currentRoute.value.fullPath)
      }
    }
  }
  
  // 立即执行一次检查
  checkToken()
  
  // 启动定时器
  const timerId = setInterval(checkToken, intervalMs)
  
  // 返回停止函数
  return () => {
    logger.info('[AuthGuard] 停止 token 定期检查')
    clearInterval(timerId)
  }
}

/**
 * 解析 token 载荷（仅用于调试，不应依赖客户端解析）
 * @param token JWT token
 * @returns 解析后的载荷对象，失败返回 null
 */
export function parseTokenPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return null
    }
    
    const payload = parts[1]
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decoded)
  } catch (error) {
    logger.error('[AuthGuard] 解析 token 失败:', error)
    return null
  }
}

/**
 * 获取 token 剩余有效时间（秒）
 * @returns 剩余秒数，如果 token 无效返回 0
 */
export function getTokenRemainingTime(): number {
  const expire = localStorage.getItem('access_expire')
  
  if (!expire) {
    return 0
  }
  
  const expireTime = parseInt(expire)
  if (isNaN(expireTime)) {
    return 0
  }
  
  const now = Math.floor(Date.now() / 1000)
  const remaining = expireTime - now
  
  return Math.max(0, remaining)
}

/**
 * 格式化剩余时间为可读字符串
 * @returns 格式化的时间字符串，如 "2小时30分钟"
 */
export function formatRemainingTime(): string {
  const seconds = getTokenRemainingTime()
  
  if (seconds <= 0) {
    return '已过期'
  }
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  
  if (hours > 0) {
    return `${hours}小时${minutes}分钟`
  } else if (minutes > 0) {
    return `${minutes}分钟`
  } else {
    return '不足1分钟'
  }
}
