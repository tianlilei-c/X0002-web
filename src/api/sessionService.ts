import http from './request'
import { API_ENDPOINTS } from './config'
import type { ApiResponse } from '@/types'
import type { SessionItem, SessionCreateData, SessionMessageData } from '@/types'

function normalizeSessions(data: any): SessionItem[] {
  if (!data) return []
  const list = data.sessions || data.list || data || []
  return Array.isArray(list)
    ? list.map((s: any) => ({
        session_id: s.session_id ?? s.id ?? '',
        agent_id: s.agent_id ?? '',
        title: s.title ?? ''
      }))
    : []
}

export const sessionService = {
  async getSessions(): Promise<ApiResponse<SessionItem[]>> {
    const res = await http.get<any>(API_ENDPOINTS.SESSIONS.LIST)
    return { ...res, data: normalizeSessions(res.data) }
  },

  async createSession(agentId: string, title: string): Promise<ApiResponse<SessionCreateData>> {
    return http.post<SessionCreateData>(API_ENDPOINTS.SESSIONS.CREATE, {
      agent_id: agentId,
      title
    })
  },

  async updateSessionTitle(sessionId: string, title: string): Promise<ApiResponse<{ msg: string }>> {
    return http.post<{ msg: string }>(API_ENDPOINTS.SESSIONS.UPDATE_TITLE, {
      session_id: sessionId,
      title
    })
  },

  async bindDevice(sessionId: string, deviceId: string): Promise<ApiResponse<{ msg: string }>> {
    const url = API_ENDPOINTS.SESSIONS.BIND_DEVICE.replace('{session_id}', sessionId)
    return http.post<{ msg: string }>(url, { device_id: deviceId })
  },

  /**
   * 获取指定会话的消息列表（支持分页）
   * 返回结构对齐 sessionCenter：data.chats
   */
  async getMessages(sessionId: string, page: number = 1, limit: number = 50): Promise<ApiResponse<any[]>> {
    const url = API_ENDPOINTS.SESSIONS.MESSAGES.replace('{session_id}', sessionId)
    const res = await http.get<any>(url, { page, limit })
    const chats = Array.isArray(res?.data?.chats) ? res.data.chats : []
    // 归一化为 Chat.vue 需要的结构
    const normalized = chats.map((c: any) => ({
      id: String(c.message_id ?? Math.random().toString(36).slice(2)),
      role: (c.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: String(c.content ?? ''),
      timestamp: Number(c.created_at ?? Date.now())
    }))
    return { ...res, data: normalized }
  },

  /**
   * 发送消息到指定会话，并返回助手回复内容
   * 🎯 后端更新：只返回文本、情感和message_id，音频需要单独获取
   */
  async sendMessage(sessionId: string, agentId: string, content: string): Promise<ApiResponse<SessionMessageData>> {
    const url = API_ENDPOINTS.SESSIONS.SEND_MESSAGE.replace('{session_id}', sessionId)
    // 聊天请求设置单次超时为30秒，避免全局超时影响其他接口
    return http.post(url, { agent_id: agentId, content }, { timeout: 30000 })
  },

  /**
   * 🎯 新增：获取指定消息的音频数据
   * @param sessionId 会话ID
   * @param messageId 消息ID
   * @returns 音频数据(Base64)、音频类型、音频格式
   */
  async getAudio(sessionId: string, messageId: string): Promise<ApiResponse<{
    audio_data: string
    audio_type: string
    audio_format: string
  }>> {
    const url = API_ENDPOINTS.SESSIONS.GET_AUDIO
      .replace('{session_id}', sessionId)
      .replace('{message_id}', messageId)
    return http.get(url)
  }
}

export default sessionService
