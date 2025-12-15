// 全局类型定义文件

// API响应基础接口
export interface ApiResponse<T = any> {
  code: number
  msg: string
  data?: T
}

// 用户相关类型
export interface User {
  id: string
  phone: string
  username?: string
  avatar?: string
}

export interface LoginResponse {
  access_token: string
  access_expire: number
  user?: User
}

// 设备相关类型
// 与 deviceCenter 文档对齐的数据结构
export interface DeviceListItem {
  device_id: string
  create_at: number
}

export interface DeviceListData {
  devices: DeviceListItem[]
  total: number
}

export interface DeviceLoginData {
  token: string
  url?: string
  version?: string
  timestamp?: number
  code?: string
}

export interface DeviceRegisterData {
  msg: string
}

// Agent 相关类型
export interface AgentCreateData {
  agent_id: string
}

export interface AgentDetailData {
  created_at: number
  name: string
  prompt: string
  user_id: string
}

export interface AgentListItem {
  agent_id: string
  user_id: string
  name: string
  prompt: string
  is_active: boolean
  created_at: number
}

export interface AgentListData {
  agents: AgentListItem[]
  total: number
}

// Agent 情感信息（与 agentCenter 文档结构对齐）
export interface AgentEmotionData {
  emotions: Record<string, number>
  intensity: number
  primary_emotion: string
}

// 会话相关类型（与 sessionCenter 文档对齐）
export interface SessionItem {
  session_id: string
  agent_id: string
  title: string
}

export interface SessionCreateData {
  session_id: string
}

// 会话消息响应类型
export interface SessionMessageData {
  content?: string
  audio_type?: string
  audio_format?: string
  audio_data?: string
  emotion?: string
}

// 路由元信息类型
export interface RouteMeta {
  title?: string
  requiresAuth?: boolean
  icon?: string
}

// 表单验证规则类型
export interface ValidationRule {
  required?: boolean
  pattern?: RegExp
  min?: number
  max?: number
  message: string
}

// 通用分页参数
export interface PaginationParams {
  page?: number
  size?: number
  keyword?: string
}

// 通用分页响应
export interface PaginationResponse<T> {
  list: T[]
  total: number
  page: number
  size: number
}