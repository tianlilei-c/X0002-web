/**
 * 统一错误码定义
 * 规范错误分类和用户提示
 */

export enum ErrorCategory {
  NETWORK = 'NETWORK',          // 网络错误
  AUTH = 'AUTH',                // 认证错误
  VALIDATION = 'VALIDATION',    // 验证错误
  BUSINESS = 'BUSINESS',        // 业务错误
  SYSTEM = 'SYSTEM',            // 系统错误
  RESOURCE = 'RESOURCE'         // 资源错误
}

export enum ErrorSeverity {
  INFO = 'INFO',                // 信息提示
  WARNING = 'WARNING',          // 警告
  ERROR = 'ERROR',              // 错误
  CRITICAL = 'CRITICAL'         // 严重错误
}

export interface ErrorCode {
  code: string                  // 错误码
  category: ErrorCategory       // 错误分类
  severity?: ErrorSeverity      // 错误严重程度
  message: string               // 用户友好提示
  technicalMessage?: string     // 技术细节(仅开发环境)
  action?: string               // 建议操作
  retryable?: boolean          // 是否可重试
  trackingId?: string          // 错误追踪ID (自动生成)
}

/**
 * 错误码映射表
 */
export const ERROR_CODES: Record<string, ErrorCode> = {
  // ==================== 网络错误 ====================
  'NETWORK_TIMEOUT': {
    code: 'NETWORK_TIMEOUT',
    category: ErrorCategory.NETWORK,
    message: '网络请求超时,请检查网络连接',
    action: '请稍后重试',
    retryable: true
  },
  'NETWORK_OFFLINE': {
    code: 'NETWORK_OFFLINE',
    category: ErrorCategory.NETWORK,
    message: '网络连接已断开',
    action: '请检查网络设置后重试',
    retryable: true
  },
  'NETWORK_ERROR': {
    code: 'NETWORK_ERROR',
    category: ErrorCategory.NETWORK,
    message: '网络连接失败',
    action: '请检查网络设置',
    retryable: true
  },
  'SERVER_UNREACHABLE': {
    code: 'SERVER_UNREACHABLE',
    category: ErrorCategory.NETWORK,
    message: '无法连接到服务器',
    action: '请稍后重试或联系管理员',
    retryable: true
  },

  // ==================== 认证错误 ====================
  'AUTH_INVALID_CREDENTIALS': {
    code: 'AUTH_INVALID_CREDENTIALS',
    category: ErrorCategory.AUTH,
    message: '手机号或密码错误',
    action: '请检查后重新输入',
    retryable: false
  },
  'AUTH_ACCOUNT_NOT_FOUND': {
    code: 'AUTH_ACCOUNT_NOT_FOUND',
    category: ErrorCategory.AUTH,
    message: '账号不存在',
    action: '请先注册账号',
    retryable: false
  },
  'AUTH_ACCOUNT_LOCKED': {
    code: 'AUTH_ACCOUNT_LOCKED',
    category: ErrorCategory.AUTH,
    message: '账号已被锁定',
    action: '请联系管理员解锁',
    retryable: false
  },
  'AUTH_TOKEN_EXPIRED': {
    code: 'AUTH_TOKEN_EXPIRED',
    category: ErrorCategory.AUTH,
    message: '登录已过期',
    action: '请重新登录',
    retryable: false
  },
  'AUTH_TOKEN_INVALID': {
    code: 'AUTH_TOKEN_INVALID',
    category: ErrorCategory.AUTH,
    message: '登录凭证无效',
    action: '请重新登录',
    retryable: false
  },
  'AUTH_PERMISSION_DENIED': {
    code: 'AUTH_PERMISSION_DENIED',
    category: ErrorCategory.AUTH,
    message: '没有访问权限',
    action: '请联系管理员获取权限',
    retryable: false
  },

  // ==================== 验证错误 ====================
  'VALIDATION_PHONE_INVALID': {
    code: 'VALIDATION_PHONE_INVALID',
    category: ErrorCategory.VALIDATION,
    message: '手机号格式不正确',
    action: '请输入11位有效手机号',
    retryable: false
  },
  'VALIDATION_PASSWORD_TOO_SHORT': {
    code: 'VALIDATION_PASSWORD_TOO_SHORT',
    category: ErrorCategory.VALIDATION,
    message: '密码长度不足',
    action: '密码至少需要8个字符',
    retryable: false
  },
  'VALIDATION_PASSWORD_MISMATCH': {
    code: 'VALIDATION_PASSWORD_MISMATCH',
    category: ErrorCategory.VALIDATION,
    message: '两次输入的密码不一致',
    action: '请重新输入',
    retryable: false
  },
  'VALIDATION_CODE_INVALID': {
    code: 'VALIDATION_CODE_INVALID',
    category: ErrorCategory.VALIDATION,
    message: '验证码错误',
    action: '请重新输入',
    retryable: false
  },
  'VALIDATION_CODE_EXPIRED': {
    code: 'VALIDATION_CODE_EXPIRED',
    category: ErrorCategory.VALIDATION,
    message: '验证码已过期',
    action: '请重新获取验证码',
    retryable: false
  },
  'VALIDATION_REQUIRED_FIELD': {
    code: 'VALIDATION_REQUIRED_FIELD',
    category: ErrorCategory.VALIDATION,
    message: '请填写必填项',
    action: '请检查表单并完善信息',
    retryable: false
  },

  // ==================== 业务错误 ====================
  'BUSINESS_ACCOUNT_EXISTS': {
    code: 'BUSINESS_ACCOUNT_EXISTS',
    category: ErrorCategory.BUSINESS,
    message: '该手机号已注册',
    action: '请直接登录或使用其他手机号',
    retryable: false
  },
  'BUSINESS_SEND_CODE_TOO_FREQUENT': {
    code: 'BUSINESS_SEND_CODE_TOO_FREQUENT',
    category: ErrorCategory.BUSINESS,
    message: '验证码发送过于频繁',
    action: '请稍后再试',
    retryable: false
  },
  'BUSINESS_RESOURCE_NOT_FOUND': {
    code: 'BUSINESS_RESOURCE_NOT_FOUND',
    category: ErrorCategory.BUSINESS,
    message: '请求的资源不存在',
    action: '请检查后重试',
    retryable: false
  },
  'BUSINESS_OPERATION_FAILED': {
    code: 'BUSINESS_OPERATION_FAILED',
    category: ErrorCategory.BUSINESS,
    message: '操作失败',
    action: '请稍后重试',
    retryable: true
  },
  'BUSINESS_SESSION_NOT_FOUND': {
    code: 'BUSINESS_SESSION_NOT_FOUND',
    category: ErrorCategory.BUSINESS,
    message: '会话不存在',
    action: '请重新创建会话',
    retryable: false
  },
  'BUSINESS_AGENT_NOT_FOUND': {
    code: 'BUSINESS_AGENT_NOT_FOUND',
    category: ErrorCategory.BUSINESS,
    message: 'Agent不存在',
    action: '请检查后重试',
    retryable: false
  },

  // ==================== 系统错误 ====================
  'SYSTEM_INTERNAL_ERROR': {
    code: 'SYSTEM_INTERNAL_ERROR',
    category: ErrorCategory.SYSTEM,
    message: '系统内部错误',
    action: '请稍后重试或联系技术支持',
    retryable: true
  },
  'SYSTEM_SERVICE_UNAVAILABLE': {
    code: 'SYSTEM_SERVICE_UNAVAILABLE',
    category: ErrorCategory.SYSTEM,
    message: '服务暂时不可用',
    action: '请稍后重试',
    retryable: true
  },
  'SYSTEM_DATABASE_ERROR': {
    code: 'SYSTEM_DATABASE_ERROR',
    category: ErrorCategory.SYSTEM,
    message: '数据库错误',
    technicalMessage: 'Database operation failed',
    action: '请稍后重试',
    retryable: true
  },

  // ==================== 资源错误 ====================
  'RESOURCE_UPLOAD_FAILED': {
    code: 'RESOURCE_UPLOAD_FAILED',
    category: ErrorCategory.RESOURCE,
    message: '文件上传失败',
    action: '请重新上传',
    retryable: true
  },
  'RESOURCE_FILE_TOO_LARGE': {
    code: 'RESOURCE_FILE_TOO_LARGE',
    category: ErrorCategory.RESOURCE,
    message: '文件大小超出限制',
    action: '请选择较小的文件',
    retryable: false
  },
  'RESOURCE_INVALID_FORMAT': {
    code: 'RESOURCE_INVALID_FORMAT',
    category: ErrorCategory.RESOURCE,
    message: '文件格式不支持',
    action: '请选择支持的文件格式',
    retryable: false
  },

  // ==================== 通用错误 ====================
  'UNKNOWN_ERROR': {
    code: 'UNKNOWN_ERROR',
    category: ErrorCategory.SYSTEM,
    message: '未知错误',
    action: '请稍后重试',
    retryable: true
  }
}

/**
 * HTTP状态码映射到错误码
 */
export const HTTP_STATUS_TO_ERROR: Record<number, string> = {
  400: 'VALIDATION_REQUIRED_FIELD',
  401: 'AUTH_TOKEN_INVALID',
  403: 'AUTH_PERMISSION_DENIED',
  404: 'BUSINESS_RESOURCE_NOT_FOUND',
  408: 'NETWORK_TIMEOUT',
  429: 'BUSINESS_SEND_CODE_TOO_FREQUENT',
  500: 'SYSTEM_INTERNAL_ERROR',
  502: 'SERVER_UNREACHABLE',
  503: 'SYSTEM_SERVICE_UNAVAILABLE',
  504: 'NETWORK_TIMEOUT'
}

/**
 * 后端业务错误码映射到前端错误码
 */
export const BACKEND_CODE_TO_ERROR: Record<number, string> = {
  110000: 'BUSINESS_SMS_SEND_FAILED',
  110001: 'VALIDATION_PASSWORD_TOO_SHORT',
  110002: 'VALIDATION_USERNAME_INVALID',
  110003: 'BUSINESS_ACCOUNT_EXISTS',
  110004: 'AUTH_INVALID_CREDENTIALS',
  110005: 'VALIDATION_CODE_INVALID',
  110006: 'AUTH_ACCOUNT_NOT_FOUND',
  110007: 'BUSINESS_OPERATION_FAILED',
  120000: 'BUSINESS_OPERATION_FAILED',
  120001: 'BUSINESS_SESSION_NOT_FOUND',
  120002: 'BUSINESS_OPERATION_FAILED',
  120003: 'BUSINESS_SESSION_NOT_FOUND',
  120004: 'BUSINESS_OPERATION_FAILED',
  130000: 'BUSINESS_OPERATION_FAILED',
  130001: 'RESOURCE_AUDIO_LOAD_FAILED',
  130002: 'BUSINESS_OPERATION_FAILED',
  130003: 'BUSINESS_RESOURCE_NOT_FOUND',
  140000: 'BUSINESS_AGENT_NOT_FOUND',
  200001: 'BUSINESS_OPERATION_FAILED',
  200002: 'BUSINESS_AGENT_NOT_FOUND',
  200003: 'BUSINESS_AGENT_NOT_FOUND',
  200004: 'BUSINESS_OPERATION_FAILED',
  200005: 'BUSINESS_OPERATION_FAILED',
  10001: 'BUSINESS_DEVICE_NOT_FOUND',
  10002: 'SYSTEM_INTERNAL_ERROR',
  10003: 'AUTH_TOKEN_INVALID',
  10004: 'BUSINESS_DEVICE_NOT_FOUND',
  10005: 'VALIDATION_REQUIRED_FIELD',
  10006: 'BUSINESS_SMS_SEND_FAILED',
  10007: 'BUSINESS_INVALID_ACTIVATION_CODE',
  10008: 'VALIDATION_CODE_INVALID',
  10010: 'BUSINESS_OPERATION_FAILED',
  10011: 'BUSINESS_OPERATION_FAILED'
}

/**
 * 业务错误消息映射到错误码
 */
export const MESSAGE_TO_ERROR: Record<string, string> = {
  // 认证相关
  '登录失败': 'AUTH_INVALID_CREDENTIALS',  // 对应 110004
  '密码错误': 'AUTH_INVALID_CREDENTIALS',
  '密码不正确': 'AUTH_INVALID_CREDENTIALS',
  '用户名或密码错误': 'AUTH_INVALID_CREDENTIALS',
  '手机号或密码错误': 'AUTH_INVALID_CREDENTIALS',
  '用户登录错误': 'AUTH_INVALID_CREDENTIALS',
  'password incorrect': 'AUTH_INVALID_CREDENTIALS',
  'invalid password': 'AUTH_INVALID_CREDENTIALS',
  'wrong password': 'AUTH_INVALID_CREDENTIALS',
  'login failed': 'AUTH_INVALID_CREDENTIALS',
  '账号不存在': 'AUTH_ACCOUNT_NOT_FOUND',
  '用户不存在': 'AUTH_ACCOUNT_NOT_FOUND',
  '用户名为空错误': 'AUTH_ACCOUNT_NOT_FOUND',  // 对应 110006
  'user not found': 'AUTH_ACCOUNT_NOT_FOUND',
  'account not found': 'AUTH_ACCOUNT_NOT_FOUND',
  '账号已被锁定': 'AUTH_ACCOUNT_LOCKED',
  'account locked': 'AUTH_ACCOUNT_LOCKED',
  '登录已过期': 'AUTH_TOKEN_EXPIRED',
  'token过期': 'AUTH_TOKEN_EXPIRED',
  'token expired': 'AUTH_TOKEN_EXPIRED',
  '没有权限': 'AUTH_PERMISSION_DENIED',
  'permission denied': 'AUTH_PERMISSION_DENIED',
  'unauthorized': 'AUTH_TOKEN_INVALID',
  
  // 验证相关
  '验证码错误': 'VALIDATION_CODE_INVALID',
  '验证码不正确': 'VALIDATION_CODE_INVALID',
  '获取验证码错误': 'VALIDATION_CODE_INVALID',  // 对应 110005
  'invalid code': 'VALIDATION_CODE_INVALID',
  'code incorrect': 'VALIDATION_CODE_INVALID',
  '验证码已过期': 'VALIDATION_CODE_EXPIRED',
  'code expired': 'VALIDATION_CODE_EXPIRED',
  '手机号格式错误': 'VALIDATION_PHONE_INVALID',
  'invalid phone': 'VALIDATION_PHONE_INVALID',
  '密码长度不足': 'VALIDATION_PASSWORD_TOO_SHORT',
  '修改密码错误': 'VALIDATION_PASSWORD_TOO_SHORT',  // 对应 110001
  'password too short': 'VALIDATION_PASSWORD_TOO_SHORT',
  '修改用户名错误': 'VALIDATION_REQUIRED_FIELD',  // 对应 110002
  '获取用户信息错误': 'VALIDATION_REQUIRED_FIELD',  // 对应 110007
  
  // 业务相关
  '手机号已注册': 'BUSINESS_ACCOUNT_EXISTS',
  '该手机号已存在': 'BUSINESS_ACCOUNT_EXISTS',
  '用户注册错误': 'BUSINESS_ACCOUNT_EXISTS',  // 对应 110003
  'phone already exists': 'BUSINESS_ACCOUNT_EXISTS',
  'account exists': 'BUSINESS_ACCOUNT_EXISTS',
  '发送过于频繁': 'BUSINESS_SEND_CODE_TOO_FREQUENT',
  '请求过于频繁': 'BUSINESS_SEND_CODE_TOO_FREQUENT',
  '短信类型错误': 'BUSINESS_SEND_CODE_TOO_FREQUENT',  // 对应 110000
  'too frequent': 'BUSINESS_SEND_CODE_TOO_FREQUENT',
  '资源不存在': 'BUSINESS_RESOURCE_NOT_FOUND',
  'resource not found': 'BUSINESS_RESOURCE_NOT_FOUND',
  '会话不存在': 'BUSINESS_SESSION_NOT_FOUND',
  'session not found': 'BUSINESS_SESSION_NOT_FOUND',
  'agent不存在': 'BUSINESS_AGENT_NOT_FOUND',
  'agent not found': 'BUSINESS_AGENT_NOT_FOUND',
  
  // 网络相关
  '网络连接失败': 'NETWORK_ERROR',
  'network error': 'NETWORK_ERROR',
  'connection failed': 'NETWORK_ERROR',
  '请求超时': 'NETWORK_TIMEOUT',
  'timeout': 'NETWORK_TIMEOUT',
  '服务器无响应': 'SERVER_UNREACHABLE',
  'server unreachable': 'SERVER_UNREACHABLE',
  
  // 系统相关
  '系统错误': 'SYSTEM_INTERNAL_ERROR',
  'internal error': 'SYSTEM_INTERNAL_ERROR',
  'server error': 'SYSTEM_INTERNAL_ERROR',
  '服务不可用': 'SYSTEM_SERVICE_UNAVAILABLE',
  'service unavailable': 'SYSTEM_SERVICE_UNAVAILABLE'
}

/**
 * 根据错误信息获取错误码
 */
export function getErrorCodeByMessage(message: string): ErrorCode {
  const lowerMessage = message.toLowerCase()
  
  // 调试日志
  if (import.meta.env.MODE === 'development') {
    console.log('[ErrorCodes] 尝试匹配错误消息:', message)
  }
  
  // 遍历消息映射表
  for (const [key, errorCode] of Object.entries(MESSAGE_TO_ERROR)) {
    if (lowerMessage.includes(key.toLowerCase())) {
      if (import.meta.env.MODE === 'development') {
        console.log('[ErrorCodes] 匹配成功:', key, '→', errorCode)
      }
      return ERROR_CODES[errorCode]
    }
  }
  
  // 调试日志 - 未匹配
  if (import.meta.env.MODE === 'development') {
    console.warn('[ErrorCodes] 未匹配到错误码,返回 UNKNOWN_ERROR')
  }
  
  // 返回未知错误
  return ERROR_CODES.UNKNOWN_ERROR
}

/**
 * 根据HTTP状态码获取错误码
 */
export function getErrorCodeByStatus(status: number): ErrorCode {
  const errorCodeKey = HTTP_STATUS_TO_ERROR[status] || 'UNKNOWN_ERROR'
  const error = { ...ERROR_CODES[errorCodeKey] }
  error.trackingId = generateTrackingId()
  return error
}

/**
 * 根据后端业务错误码获取错误码
 */
export function getErrorCodeByBackendCode(code: number): ErrorCode {
  const errorCodeKey = BACKEND_CODE_TO_ERROR[code] || 'UNKNOWN_ERROR'
  const error = { ...ERROR_CODES[errorCodeKey] }
  error.trackingId = generateTrackingId()
  return error
}

/**
 * 生成错误追踪ID
 */
function generateTrackingId(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 9)
  return `ERR-${timestamp}-${random}`.toUpperCase()
}

/**
 * 格式化错误消息(用户友好 + 建议操作)
 */
export function formatErrorMessage(errorCode: ErrorCode): string {
  if (errorCode.action) {
    return errorCode.message + '\n' + errorCode.action
  }
  return errorCode.message
}

/**
 * 格式化完整错误信息(包含追踪ID,用于技术支持)
 */
export function formatFullErrorMessage(errorCode: ErrorCode): string {
  const parts = [errorCode.message]
  if (errorCode.action) {
    parts.push(errorCode.action)
  }
  if (errorCode.trackingId) {
    parts.push('[追踪ID: ' + errorCode.trackingId + ']')
  }
  return parts.join('\n')
}

/**
 * 判断错误是否为认证相关错误
 */
export function isAuthError(errorCode: ErrorCode): boolean {
  return errorCode.category === ErrorCategory.AUTH
}

/**
 * 判断错误是否为网络相关错误
 */
export function isNetworkError(errorCode: ErrorCode): boolean {
  return errorCode.category === ErrorCategory.NETWORK
}

/**
 * 判断错误是否为严重错误
 */
export function isCriticalError(errorCode: ErrorCode): boolean {
  return errorCode.severity === ErrorSeverity.CRITICAL
}
