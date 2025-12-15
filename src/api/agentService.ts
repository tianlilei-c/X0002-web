import { API_ENDPOINTS } from './config'
import http from './request'
import type { ApiResponse } from '@/types'
import type { AgentListData, AgentEmotionData } from '@/types'

/**
 * Agent 服务API（对齐 agentCenter 文档）
 */
export const agentService = {
  /**
   * 创建 Agent
   * 需要用户登录（Authorization）
   * 文档：POST /api/v1/agent/create
   * @param name - Agent 名称
   * @param character - Agent 性格/提示词
   * @returns 创建结果，包含 agent_id
   */
  async createAgent(name: string, character: string) {
    const body = { 
      name, 
      character
      // user_id 由后端从 JWT 中提取，前端不需要传
    }
    const response = await http.post(API_ENDPOINTS.AGENT.CREATE, body)
    return response
  },

  /**
   * 获取当前登录用户的 Agent 列表
   * 说明：无需传 user_id，后端从 JWT 注入
   */
  async listAgents(): Promise<ApiResponse<AgentListData>> {
    const res = await http.get<AgentListData>(API_ENDPOINTS.AGENT.LIST)
    // 返回结构与文档一致 { agents, total }
    return res
  },

  /**
   * 获取 Agent 详情
   * 需要用户登录（Authorization）
   * @param agentId - Agent ID
   * @returns 详情信息
   */
  async getAgentDetail(agentId: string) {
    const params: Record<string, any> = { agent_id: agentId }
    const response = await http.get(API_ENDPOINTS.AGENT.DETAIL, params)
    return response
  },

  /**
   * 删除 Agent
   * 需要用户登录（Authorization）
   * @param agentId - Agent ID
   */
  async deleteAgent(agentId: string) {
    const url = API_ENDPOINTS.AGENT.DELETE.replace('{agent_id}', agentId)
    return http.delete(url)
  },

  /**
   * 获取 Agent 情感信息
   * 文档：GET /api/v1/agent/{agent_id}/emotion（需要 Authorization）
   */
  async getEmotion(agentId: string): Promise<ApiResponse<AgentEmotionData>> {
    const url = API_ENDPOINTS.AGENT.EMOTION.replace('{agent_id}', agentId)
    return http.get<AgentEmotionData>(url)
  }
}
