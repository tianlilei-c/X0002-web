// API配置
export const API_CONFIG = {
  // 基础URL - 从环境变量读取
  // 开发环境：使用空字符串（通过 Vite 代理）
  // 生产环境：使用完整的后端地址
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '',
  
  // WebSocket URL - 从环境变量读取
  WS_URL: import.meta.env.VITE_WS_URL || 'wss://www.xuanxiaotech.cc/ws/frontend',
  
  // 超时时间 - 从环境变量读取
  TIMEOUT: Number(import.meta.env.VITE_API_TIMEOUT) || 10000,
  
  // 请求头
  HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json, */*;q=0.5'
  },
  
  // 调试模式
  DEBUG: import.meta.env.VITE_DEBUG === 'true'
}

// API端点
export const API_ENDPOINTS = {
  // 用户服务
  USER: {
    LOGIN: '/user/login',
    MSG_LOGIN: '/user/msg-login',
    REGISTER: '/user/register',
    MESSAGE_CODE: '/user/message-code',
    CHANGE_PASSWORD: '/user/change-password',
    UPDATE_NAME: '/user/update-name',
    ME: '/user/me',
    REFRESH_TOKEN: '/user/refresh-token'  // Token 刷新接口
  },
  
  // 设备服务
  DEVICE: {
    LIST: '/device/list',
    LOGIN: '/device/login',
    REGISTER: '/device/register'
  },

  // Agent 服务
  AGENT: {
    CREATE: '/agent/create',
    DETAIL: '/agent/detail',
    LIST: '/agent/list',
    DELETE: '/agent/{agent_id}',
    // 获取指定 Agent 的情感信息（网关自动转发到 /api/v1）
    EMOTION: '/agent/{agent_id}/emotion'
  },

  // 会话服务
  SESSIONS: {
    LIST: '/sessions',
    CREATE: '/sessions',
    UPDATE_TITLE: '/sessions/title',
    BIND_DEVICE: '/sessions/{session_id}/bind-device',
    // 消息相关（走网关，无需 api/v1 前缀）
    MESSAGES: '/sessions/{session_id}/messages',
    SEND_MESSAGE: '/sessions/{session_id}/chat',
    // 🎯 新增：获取指定消息的音频
    GET_AUDIO: '/sessions/{session_id}/message/{message_id}/audio'
  }
}

// 响应状态码
export const RESPONSE_CODES = {
  SUCCESS: 0,
  ERROR: -1
}