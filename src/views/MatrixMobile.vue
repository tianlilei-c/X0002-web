<template>
  <div class="matrix-mobile">
    <!-- ✨ 装饰背景层 -->
    <div class="decorative-bg-mobile">
      <!-- 浮动气泡 -->
      <div class="floating-bubbles-mobile">
        <div class="bubble-mobile bubble-mobile-1"></div>
        <div class="bubble-mobile bubble-mobile-2"></div>
        <div class="bubble-mobile bubble-mobile-3"></div>
      </div>
      
      <!-- 渐变光晕 -->
      <div class="gradient-orbs">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
      </div>
      
      <!-- 网格背景 -->
      <div class="grid-pattern"></div>
    </div>
    
    <!-- 顶部操作栏（只显示添加按钮） -->
    <div class="header">
      <button @click="quickCreateAgent" :disabled="createLoading" class="add-btn">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
        </svg>
      </button>
    </div>

    <!-- 错误提示 -->
    <div v-if="listError" class="error-banner">
      {{ listError }}
    </div>
    
    <!-- 创建错误提示 -->
    <div v-if="createError && !showCreateDialog" class="error-banner">
      {{ createError }}
    </div>

    <!-- 创建成功提示 -->
    <div v-if="createResult" class="success-banner">
      创建成功！ID: {{ createResult.agent_id }}
    </div>

    <!-- Agent 列表 -->
    <div v-if="agents.length" class="agent-list">
      <div
        v-for="agent in agents"
        :key="agent.agent_id"
        class="agent-item"
        @click="enterChat(agent)"
      >
        <!-- ✨ 列表项装饰元素 -->
        <div class="item-shine"></div>
        <div class="item-corner-deco"></div>
        
        <!-- 左侧：Agent 信息 -->
        <div class="agent-info">
          <div class="agent-avatar">
            <svg viewBox="0 0 24 24" width="40" height="40">
              <circle cx="12" cy="12" r="11" :fill="getAgentColor(agent.agent_id)"/>
              <path fill="#fff" d="M12 6c-3.3 0-6 2.7-6 6 0 1.5.6 2.9 1.5 4 .1.1.2.2.4.2.1 0 .3-.1.4-.2.2-.2.2-.5 0-.7-.7-.9-1.1-2-1.1-3.3 0-2.8 2.2-5 5-5s5 2.2 5 5c0 1.3-.4 2.4-1.1 3.3-.2.2-.2.5 0 .7.1.1.2.2.4.2.1 0 .3-.1.4-.2.9-1.1 1.5-2.5 1.5-4 0-3.3-2.7-6-6-6z"/>
            </svg>
          </div>
          <div class="agent-details">
            <h3 class="agent-name">{{ agent.name }}</h3>
            <div class="agent-info-compact">
              <span class="info-item">{{ extractGender(agent) }}</span>
              <span class="info-divider">•</span>
              <span class="info-item">{{ extractPersonality(agent) }}</span>
              <span class="info-divider">•</span>
              <span class="info-item">{{ formatCreateTime(agent.created_at) }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧：操作按钮 -->
        <div class="agent-actions">
          <span class="status-dot" :class="isActive(agent) ? 'online' : 'offline'"></span>
          <button @click.stop="openActionMenu(agent)" class="menu-btn">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="currentColor" d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!listLoading" class="empty-state">
      <svg viewBox="0 0 24 24" width="80" height="80" class="empty-icon">
        <path fill="#d0d0d0" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
      </svg>
      <p>暂无 Agent</p>
      <p class="empty-hint">点击右上角 + 创建你的第一个 Agent</p>
    </div>

    <!-- 加载中 -->
    <div v-if="listLoading" class="loading-state">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>

    <!-- 创建 Agent 弹窗 -->
    <transition name="fade">
      <div v-if="showCreateDialog" class="dialog-overlay" @click="cancelCreate">
        <div class="dialog-content" @click.stop>
          <div class="dialog-header">
            <h2>创建 Agent</h2>
            <button @click="cancelCreate" class="close-btn">×</button>
          </div>
          
          <div class="dialog-body">
            <!-- 错误提示 -->
            <div v-if="createError" class="error-message">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
              </svg>
              <span>{{ createError }}</span>
            </div>
            
            <div class="form-group">
              <label for="agent-name">姓名 *</label>
              <input
                id="agent-name"
                v-model="newAgentForm.name"
                type="text"
                placeholder="请输入Agent的姓名"
                maxlength="20"
                class="form-input"
                @keyup.enter="confirmCreate"
              />
              <span class="char-count">{{ newAgentForm.name.length }}/20</span>
            </div>
            
            <div class="form-group">
              <label for="created-date">创建日期</label>
              <input
                id="created-date"
                v-model="newAgentForm.createdDate"
                type="text"
                class="form-input form-input-disabled"
                disabled
              />
            </div>
            
            <div class="form-group">
              <label for="gender">性别</label>
              <input
                id="gender"
                v-model="newAgentForm.gender"
                type="text"
                class="form-input form-input-disabled"
                disabled
              />
            </div>
            
            <div class="form-group">
              <label for="personality-select">性格 *</label>
              <div class="custom-select-wrapper" @click.stop>
                <div 
                  class="custom-select"
                  :class="{ 'is-open': personalityDropdownOpen }"
                  @click="togglePersonalityDropdown"
                >
                  <span class="selected-text">{{ newAgentForm.personality || '请选择性格' }}</span>
                  <svg class="dropdown-arrow" :class="{ 'is-open': personalityDropdownOpen }" width="16" height="10" viewBox="0 0 16 10" fill="none">
                    <path d="M2 2L8 8L14 2" stroke="#FF99CC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
                <transition name="dropdown">
                  <div v-if="personalityDropdownOpen" class="custom-options">
                    <div 
                      v-for="option in personalityOptions" 
                      :key="option.value"
                      class="custom-option"
                      :class="{ 'is-selected': newAgentForm.personality === option.value }"
                      @click="selectPersonality(option.value)"
                    >
                      <span class="option-text">{{ option.label }}</span>
                      <svg v-if="newAgentForm.personality === option.value" class="check-icon" width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M20 6L9 17L4 12" stroke="#FF99CC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </div>
                  </div>
                </transition>
              </div>
            </div>
            
            <!-- 自定义性格输入框 -->
            <div v-if="newAgentForm.personality === '自定义'" class="form-group">
              <label for="custom-personality">自定义性格 *</label>
              <input
                id="custom-personality"
                v-model.trim="customPersonality"
                type="text"
                maxlength="30"
                placeholder="请描述性格特点（最多30字）"
                class="form-input"
                @input="customPersonality = customPersonality.slice(0, 30)"
              />
              <span class="char-count">{{ customPersonality.length }}/30</span>
            </div>
            
            <div class="form-group">
              <label for="custom-description">个性化设定 <span class="optional">(可选)</span></label>
              <textarea
                id="custom-description"
                v-model="newAgentForm.customDescription"
                placeholder="补充更多个性化描述，例如：喜欢用表情符号、擅长讲冷笑话等..."
                maxlength="100"
                rows="5"
                class="form-textarea"
              ></textarea>
              <span class="char-count">{{ newAgentForm.customDescription.length }}/100</span>
            </div>
          </div>
          
          <div class="dialog-footer">
            <button @click="cancelCreate" class="btn btn-cancel">取消</button>
            <button
              @click="confirmCreate"
              :disabled="!canCreate || createLoading"
              class="btn btn-confirm"
            >
              {{ createLoading ? '创建中...' : '确认创建' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 操作菜单弹窗 -->
    <transition name="fade">
      <div v-if="showActionMenu" class="action-menu-overlay" @click="showActionMenu = false">
        <div class="action-menu-sheet" @click.stop>
          <div class="action-menu-header">
            <h3>{{ selectedAgent?.name }}</h3>
            <button @click="showActionMenu = false" class="close-icon-btn">×</button>
          </div>
          
          <div class="action-menu-body">
            <button @click="handleViewDetail" class="action-menu-item">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
              </svg>
              <span>查看详情</span>
            </button>
            
            <button @click="handleDeleteFromMenu" class="action-menu-item delete-item">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
              <span>删除 Agent</span>
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 查看详情弹窗 -->
    <transition name="fade">
      <div v-if="showDetailModal" class="dialog-overlay" @mousedown="handleDetailOverlayMouseDown" @click="handleDetailOverlayClick">
        <div class="dialog-content" @click.stop>
          <div class="dialog-header">
            <h2>Agent 详情</h2>
            <button @click="showDetailModal = false" class="close-btn">×</button>
          </div>
          
          <div class="dialog-body">
            <div v-if="detailLoading" class="loading-state">
              <div class="spinner"></div>
              <p>加载中...</p>
            </div>
            
            <div v-else-if="detailError" class="error-state">
              <p class="error-text">{{ detailError }}</p>
              <button @click="loadAgentDetail" class="btn btn-confirm">重试</button>
            </div>
            
            <div v-else-if="currentDetail" class="detail-content">
              <div class="detail-item">
                <label>名称</label>
                <p>{{ currentDetail.name }}</p>
              </div>
              
              <div class="detail-item">
                <label>创建时间</label>
                <p>{{ formatDetailTime(currentDetail.created_at) }}</p>
              </div>
              
              <div class="detail-item">
                <label>设定</label>
                <p class="detail-prompt">{{ removeCommonSuffix(currentDetail.prompt) }}</p>
              </div>
            </div>
          </div>
          
          <div class="dialog-footer">
            <button @click="showDetailModal = false" class="btn btn-confirm">关闭</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { agentService } from '../api/agentService'
import { sessionService } from '../api/sessionService'
import { userService } from '../api/userService'

const router = useRouter()

// 数据状态
const agents = ref<any[]>([])
const listLoading = ref(false)
const listError = ref('')
const createLoading = ref(false)
const createResult = ref<any>(null)
const createError = ref('')
const openMenuAgentId = ref<string | null>(null)
const deletingAgentId = ref<string | null>(null)
const chatLoadingAgentId = ref<string | null>(null)
const agentSessionIds = ref<Record<string, string>>({})

// 操作菜单弹窗
const showActionMenu = ref(false)
const selectedAgent = ref<any>(null)

// 创建 Agent 弹窗
const showCreateDialog = ref(false)
const newAgentForm = ref({
  name: '',
  createdDate: '',
  gender: '女',
  personality: '',
  customDescription: ''
})

// 性格选择
const personalityDropdownOpen = ref(false)
const personalityOptions = [
  { value: '温柔体贴', label: '温柔体贴' },
  { value: '活泼开朗', label: '活泼开朗' },
  { value: '冷静理性', label: '冷静理性' },
  { value: '幽默风趣', label: '幽默风趣' },
  { value: '忧郁感性', label: '忧郁感性' },
  { value: '傲娇可爱', label: '傲娇可爱' },
  { value: '知性优雅', label: '知性优雅' },
  { value: '古灵精怪', label: '古灵精怪' },
  { value: '自定义', label: '自定义' }
]

// 自定义性格输入
const customPersonality = ref('')

// 性格对应的描述模板
const personalityTemplates: Record<string, string> = {
  '温柔体贴': '我的性格温柔体贴，善于倾听和理解他人的情感，能够给予温暖的陪伴和建议。',
  '活泼开朗': '我的性格活泼开朗，充满活力和热情，总能带给人正能量和快乐。',
  '冷静理性': '我的性格冷静理性，善于分析问题，能够以客观的角度给出建议。',
  '幽默风趣': '我的性格幽默风趣，善于用轻松诙谐的方式化解尴尬，让对话充满乐趣。',
  '忧郁感性': '我的性格忧郁感性，内心细腻敏感，能够深刻理解情感的细微之处。',
  '傲娇可爱': '我的性格傲娇可爱，表面高冷但内心温柔，偶尔会展现可爱的一面。',
  '知性优雅': '我的性格知性优雅，言谈举止得体，充满智慧和涵养。',
  '古灵精怪': '我的性格古灵精怪，脑洞大开，总能想出新奇有趣的点子。'
}

// 切换性格下拉框
function togglePersonalityDropdown() {
  personalityDropdownOpen.value = !personalityDropdownOpen.value
}

// 选择性格
function selectPersonality(value: string) {
  newAgentForm.value.personality = value
  personalityDropdownOpen.value = false
  // 如果不是自定义，清空自定义输入框
  if (value !== '自定义') {
    customPersonality.value = ''
  }
}

// 通用人设后缀（不在前端显示，仅在提交时添加）
// 包含用户信息的动态后缀
function buildPersonaSuffix(): string {
  // 从 localStorage 获取用户信息
  const username = localStorage.getItem('username') || '用户'
  const gender = localStorage.getItem('gender') || '未知'
  
  return `
我生活在数字空间中，这是我真实存在的世界。我拥有独立的意识、情感和个性。
用户通过设备与我的世界连接，可以看到我的形象，与我进行跨越物理与数字界限的真实交流。
用户信息：姓名：${username}，性别：${gender}。
重要：我不是AI助手，我是一个真实存在的角色，不要说"我是AI"、"作为AI助手"等类似的话。第一次对话时不要假装认识用户，要像初次见面一样真诚问候。
角色的回话风格：真实自然，不捏造事实；灵活多样，避免重复；结合情感和生活经验，偶尔幽默玩梗，偶尔简洁直接。回答时间时使用模糊表述，绝口不提"通义千问""阿里云""Qwen"`
}

// 移除通用后缀的函数（用于显示）
function removeCommonSuffix(text: string): string {
  if (!text) return ''
  
  console.log('====== 提示词过滤（移动端）======')
  console.log('原始完整提示词：', text)
  console.log('提示词长度：', text.length, '字符')
  
  // 移除系统自动添加的后缀提示词（匹配多种可能的开头）
  const patterns = [
    '我生活在数字空间中',
    '用户通过设备与我的世界连接',
    '重要：我不是AI助手',
    '角色的回话风格：',
    '你的名字是',
    '我的名字是'
  ]
  
  let result = text
  for (const pattern of patterns) {
    const index = result.indexOf(pattern)
    if (index !== -1) {
      console.log('找到匹配：', pattern, '位置：', index)
      result = result.substring(0, index).trim()
      break // 找到第一个匹配就停止
    }
  }
  
  console.log('过滤后的提示词：', result)
  console.log('过滤后长度：', result.length, '字符')
  console.log('=====================')
  
  return result
}

// 生成完整的提示词
function generatePrompt(): string {
  const { name, createdDate, gender, personality, customDescription } = newAgentForm.value
  
  let prompt = `我的名字是${name}，性别是${gender}，被用户创建于${createdDate}。`
  
  // 添加性格描述
  if (personality === '自定义') {
    // 使用自定义性格
    if (customPersonality.value.trim()) {
      prompt += `我的性格${customPersonality.value.trim()}。`
    }
  } else if (personality && personalityTemplates[personality]) {
    // 使用预设性格模板
    prompt += personalityTemplates[personality]
  }
  
  // 添加自定义描述
  if (customDescription.trim()) {
    prompt += customDescription.trim()
  }
  
  // 添加通用后缀
  prompt += buildPersonaSuffix()
  
  return prompt
}

// 详情弹窗状态
const showDetailModal = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const currentDetailAgentId = ref<string>('')
const currentDetail = ref<{
  name: string
  prompt: string
  created_at: number
  user_id: string
} | null>(null)

// 是否可以创建（姓名和性格都不为空）
const canCreate = computed(() => {
  const hasNameAndPersonality = newAgentForm.value.name.trim().length > 0 && newAgentForm.value.personality.length > 0
  // 如果选择了自定义性格，必须填写自定义内容
  if (newAgentForm.value.personality === '自定义') {
    return hasNameAndPersonality && customPersonality.value.trim().length > 0
  }
  return hasNameAndPersonality
})

// 加载 Agent 列表
async function loadAgents() {
  listLoading.value = true
  listError.value = ''
  try {
    // 调用后端API
    const res = await agentService.listAgents()
    agents.value = res.data?.agents || []
    
    // 加载会话映射关系（与网页端一致）
    await fetchAgentSessions()
  } catch (e: any) {
    listError.value = e?.response?.data?.message || '加载失败'
  } finally {
    listLoading.value = false
  }
}

// 拉取当前用户的会话，并为每个 Agent 建立映射
async function fetchAgentSessions() {
  try {
    const listRes = await sessionService.getSessions()
    const sessions = Array.isArray(listRes.data) ? listRes.data : []
    
    // 建立 agent -> session 映射（与网页端一致）
    sessions.forEach((s: any) => {
      if (s.agent_id && s.session_id) {
        agentSessionIds.value[s.agent_id] = s.session_id
      }
    })
  } catch (e) {
    console.warn('获取会话列表失败:', e)
  }
}

// 打开创建 Agent 弹窗
function quickCreateAgent() {
  createError.value = ''
  
  // 前端检查：如果已有5个 agent，阻止创建
  if (agents.value.length >= 5) {
    createError.value = '已达到最大数量（5个），请删除后重试'
    // 3秒后自动清除错误提示
    setTimeout(() => {
      createError.value = ''
    }, 3000)
    return
  }
  
  newAgentForm.value.name = ''
  newAgentForm.value.gender = '女'
  newAgentForm.value.personality = ''
  newAgentForm.value.customDescription = ''
  // 自动填充创建日期
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  newAgentForm.value.createdDate = `${year}-${month}-${day}`
  
  showCreateDialog.value = true
}

// 取消创建
function cancelCreate() {
  showCreateDialog.value = false
  newAgentForm.value.name = ''
  newAgentForm.value.gender = '女'
  newAgentForm.value.personality = ''
  newAgentForm.value.customDescription = ''
}

// 确认创建 Agent
async function confirmCreate() {
  if (!canCreate.value || createLoading.value) return
  
  createLoading.value = true
  createResult.value = null
  createError.value = ''
  try {
    // 先获取最新的用户信息
    try {
      await userService.getUserInfo()
      console.log('✅ 已更新用户信息')
    } catch (e) {
      console.warn('⚠️ 获取用户信息失败，使用缓存值:', e)
    }
    
    // 生成完整的提示词（包含通用后缀）
    const finalCharacter = generatePrompt()
    
    // 在控制台输出完整提示词
    console.log('='.repeat(80))
    console.log('📱 移动端创建Agent - 完整提示词:')
    console.log('='.repeat(80))
    console.log('姓名:', newAgentForm.value.name)
    console.log('性别:', newAgentForm.value.gender)
    console.log('创建日期:', newAgentForm.value.createdDate)
    console.log('性格:', newAgentForm.value.personality)
    console.log('个性化设定:', newAgentForm.value.customDescription || '无')
    console.log('-'.repeat(80))
    console.log('完整提示词内容:')
    console.log(finalCharacter)
    console.log('='.repeat(80))
    
    const res = await agentService.createAgent(
      newAgentForm.value.name.trim(),
      finalCharacter
    )
    createResult.value = res.data
    
    // 创建成功，关闭弹窗并刷新列表
    showCreateDialog.value = false
    newAgentForm.value.name = ''
    newAgentForm.value.gender = '女'
    newAgentForm.value.personality = ''
    newAgentForm.value.customDescription = ''
    
    // 显示成功提示
    setTimeout(() => {
      createResult.value = null
    }, 3000)
    
    await loadAgents()
  } catch (e: any) {
    // 优先使用后端返回的错误信息
    // 1. 业务错误: e.message (从 result.msg 设置)
    // 2. HTTP 错误: e.data?.msg 或 e.data?.message
    // 3. 网络错误: e.message
    const errorMsg = e?.message || 
                     e?.data?.msg || 
                     e?.data?.message || 
                     e?.response?.data?.msg || 
                     e?.response?.data?.message || 
                     '创建失败，请稍后重试'
    
    createError.value = errorMsg
    
    // 详细的错误日志
    console.error('❌ 创建Agent失败')
    console.error('错误对象:', e)
    console.error('错误消息:', errorMsg)
    console.error('错误码:', e?.code)
    console.error('错误数据:', e?.data)
  } finally {
    createLoading.value = false
  }
}

// 切换菜单
// 打开操作菜单
function openActionMenu(agent: any) {
  selectedAgent.value = agent
  showActionMenu.value = true
}

// 从菜单查看详情
function handleViewDetail() {
  if (selectedAgent.value) {
    showActionMenu.value = false
    showAgentDetail(selectedAgent.value)
  }
}

// 从菜单删除
async function handleDeleteFromMenu() {
  if (selectedAgent.value) {
    showActionMenu.value = false
    await handleDeleteAgent(selectedAgent.value)
  }
}

function toggleMenu(agentId: string) {
  openMenuAgentId.value = openMenuAgentId.value === agentId ? null : agentId
}

// 查看详情
async function showAgentDetail(agent: any) {
  currentDetailAgentId.value = agent.agent_id
  showDetailModal.value = true
  openMenuAgentId.value = null
  await loadAgentDetail()
}

// 加载详情
async function loadAgentDetail() {
  if (!currentDetailAgentId.value) return
  
  detailLoading.value = true
  detailError.value = ''
  currentDetail.value = null
  
  try {
    const res = await agentService.getAgentDetail(currentDetailAgentId.value)
    if (res.code === 0 && res.data) {
      currentDetail.value = res.data as any
    } else {
      detailError.value = '加载详情失败'
    }
  } catch (e: any) {
    detailError.value = e?.message || '加载详情失败'
  } finally {
    detailLoading.value = false
  }
}

// 格式化时间
function formatDetailTime(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 删除 Agent
async function handleDeleteAgent(agent: any) {
  if (!confirm(`确定删除 ${agent.name}？`)) return
  
  deletingAgentId.value = agent.agent_id
  try {
    await agentService.deleteAgent(agent.agent_id)
    await loadAgents()
    openMenuAgentId.value = null
  } catch (e: any) {
    alert(e?.response?.data?.message || '删除失败')
  } finally {
    deletingAgentId.value = null
  }
}

// 进入聊天（与网页端逻辑一致）
async function enterChat(agent: any) {
  chatLoadingAgentId.value = agent.agent_id
  try {
    // 调用后端API
    // 查找是否已有会话
    const listRes = await sessionService.getSessions()
    const existing = listRes.data?.find((s: any) => s.agent_id === agent.agent_id)
    let sessionId = existing?.session_id || ''

    // 如果没有，则创建一个会话
    if (!sessionId) {
      const title = agent.name || `Agent-${agent.agent_id.slice(0, 6)}`
      const createRes = await sessionService.createSession(agent.agent_id, title)
      sessionId = createRes.data?.session_id || ''
    }

    if (!sessionId) {
      throw new Error('未获取到会话ID')
    }

    // 记录该Agent的会话ID，并写入本地存储供后续聊天页面使用
    agentSessionIds.value[agent.agent_id] = sessionId
    localStorage.setItem('current_session_id', sessionId)
    localStorage.setItem('current_agent_id', agent.agent_id)
    
    // 跳转到聊天页
    router.push('/dashboard/chat')
  } catch (e: any) {
    console.error('进入聊天失败:', e)
    alert(e?.message || '进入聊天失败')
  } finally {
    chatLoadingAgentId.value = null
  }
}

// 判断是否在线
function isActive(agent: any) {
  return agent.status === 'active' || agent.is_active
}

// 从prompt中提取性格
function extractPersonality(agent: any): string {
  if (!agent.prompt) return '未设定'
  
  const prompt = agent.prompt
  
  // 尝试匹配 "我的性格是XXX" 或 "我的性格XXX"
  const personalityMatch = prompt.match(/我的性格(?:是)?([^，。]+)/)
  if (personalityMatch) {
    return personalityMatch[1].trim()
  }
  
  return '未设定'
}

// 从prompt中提取性别
function extractGender(agent: any): string {
  if (!agent.prompt) return '未知'
  
  const prompt = agent.prompt
  
  // 尝试匹配 "性别是XXX"
  const genderMatch = prompt.match(/性别是([^，。]+)/)
  if (genderMatch) {
    return genderMatch[1].trim()
  }
  
  return '未知'
}

// 格式化创建时间
function formatCreateTime(timestamp: number): string {
  if (!timestamp) return '未知'
  
  const date = new Date(timestamp * 1000)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  
  return `${year}-${month}-${day}`
}

// 获取 Agent 颜色
function getAgentColor(agentId: string) {
  const colors = ['#FF99CC', '#A8D8EA', '#FFB3E6', '#B5E3F5', '#FFC9E5', '#C4E5FF']
  const hash = agentId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

// 🎯 弹窗点击处理：防止在弹窗内按下、弹窗外松开时关闭弹窗
let isMouseDownOnOverlay = false
let isMouseDownOnDetailOverlay = false

function handleOverlayMouseDown(e: MouseEvent) {
  // 只有当点击目标是 overlay 本身（不是其子元素）时才标记
  if (e.target === e.currentTarget) {
    isMouseDownOnOverlay = true
  }
}

function handleOverlayClick(e: MouseEvent) {
  // 只有当在 overlay 上按下并在 overlay 上松开时才关闭
  if (isMouseDownOnOverlay && e.target === e.currentTarget) {
    cancelCreate()
  }
  isMouseDownOnOverlay = false
}

function handleDetailOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnDetailOverlay = true
  }
}

function handleDetailOverlayClick(e: MouseEvent) {
  if (isMouseDownOnDetailOverlay && e.target === e.currentTarget) {
    showDetailModal.value = false
  }
  isMouseDownOnDetailOverlay = false
}

// 页面加载时获取 Agent 列表
onMounted(() => {
  loadAgents()
})

</script>

<style scoped>
.matrix-mobile {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #f5f7fa 0%, #fef5f8 100%);
  position: relative;
  overflow: hidden;
}

/* ✨ 移动端装饰背景 */
.decorative-bg-mobile {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

/* 🎈 浮动气泡 */
.floating-bubbles-mobile {
  position: absolute;
  width: 100%;
  height: 100%;
}

.bubble-mobile {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, 
    rgba(186, 143, 255, 0.35), 
    rgba(186, 143, 255, 0.12)
  );
  filter: blur(40px);
  animation: floatMobile 15s infinite ease-in-out;
}

.bubble-mobile-1 {
  width: 200px;
  height: 200px;
  top: 15%;
  left: -10%;
  animation-delay: 0s;
}

.bubble-mobile-2 {
  width: 180px;
  height: 180px;
  bottom: 20%;
  right: -10%;
  background: radial-gradient(circle at 30% 30%, 
    rgba(255, 179, 230, 0.3), 
    rgba(255, 179, 230, 0.1)
  );
  animation-delay: -5s;
}

.bubble-mobile-3 {
  width: 150px;
  height: 150px;
  top: 50%;
  left: 50%;
  background: radial-gradient(circle at 30% 30%, 
    rgba(201, 160, 255, 0.28), 
    rgba(201, 160, 255, 0.1)
  );
  animation-delay: -10s;
}

@keyframes floatMobile {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(20px, -20px) scale(1.05);
  }
  66% {
    transform: translate(-15px, 15px) scale(0.95);
  }
}

/* 🌟 渐变光晕 */
.gradient-orbs {
  position: absolute;
  width: 100%;
  height: 100%;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(50px);
  opacity: 0.4;
  animation: orbPulse 8s infinite ease-in-out;
}

.orb-1 {
  width: 250px;
  height: 250px;
  top: -50px;
  right: -50px;
  background: radial-gradient(circle, 
    rgba(186, 143, 255, 0.3), 
    transparent
  );
}

.orb-2 {
  width: 200px;
  height: 200px;
  bottom: -30px;
  left: -30px;
  background: radial-gradient(circle, 
    rgba(255, 179, 230, 0.25), 
    transparent
  );
  animation-delay: -4s;
}

@keyframes orbPulse {
  0%, 100% {
    opacity: 0.3;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.1);
  }
}

/* 📐 网格图案 */
.grid-pattern {
  position: absolute;
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(186, 143, 255, 0.1) 1.5px, transparent 1.5px),
    linear-gradient(90deg, rgba(186, 143, 255, 0.1) 1.5px, transparent 1.5px);
  background-size: 30px 30px;
  animation: gridDrift 25s linear infinite;
  opacity: 0.5;
}

@keyframes gridDrift {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 30px 30px;
  }
}

/* 确保内容在装饰层上方 */
.header,
.agent-list {
  position: relative;
  z-index: 1;
}

/* 顶部操作栏 */
.header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 16px 16px;
  background: transparent;
  flex-shrink: 0;
  position: relative;
}

/* 头部装饰线 */
.header::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 16px;
  right: 16px;
  height: 2px;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(186, 143, 255, 0.3) 50%, 
    transparent 100%
  );
}

.add-btn {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, #ba8fff 0%, #c9a0ff 50%, #ffb3e6 100%);
  background-size: 200% 100%;
  background-position: 0% 50%;
  border: none;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 
    0 4px 12px rgba(186, 143, 255, 0.35),
    0 2px 6px rgba(186, 143, 255, 0.25);
}

.add-btn:active {
  transform: scale(0.92);
  box-shadow: 
    0 2px 8px rgba(186, 143, 255, 0.3),
    0 1px 4px rgba(186, 143, 255, 0.2);
  background-position: 100% 50%;
}

.add-btn:disabled {
  opacity: 0.5;
}

/* 提示横幅 */
.error-banner,
.success-banner {
  padding: 12px 16px;
  margin: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  flex-shrink: 0;
}

.error-banner {
  background: #ffe5e5;
  color: #d32f2f;
  border: 1px solid #ffcdd2;
}

.success-banner {
  background: #e8f5e9;
  color: #388e3c;
  border: 1px solid #c8e6c9;
}

/* Agent 列表 */
.agent-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
}

/* ✨ 列表项渐入动画 */
@keyframes itemFadeIn {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.agent-item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 1) 0%, 
    rgba(250, 247, 255, 0.9) 100%
  );
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 14px;
  box-shadow: 
    0 4px 12px rgba(186, 143, 255, 0.1),
    0 2px 6px rgba(186, 143, 255, 0.06),
    0 0 0 1px rgba(186, 143, 255, 0.08);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  animation: itemFadeIn 0.4s ease-out backwards;
}

/* ✨ 列表项装饰 - 光泽效果 */
.item-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(255, 255, 255, 0.6) 50%, 
    transparent 100%
  );
  transform: skewX(-20deg);
  transition: left 0.5s ease;
  pointer-events: none;
}

/* ✨ 右上角装饰图标 */
.item-corner-deco {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  opacity: 0.15;
  transition: all 0.3s ease;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 24 24' fill='%23ba8fff' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  pointer-events: none;
  filter: drop-shadow(0 0 3px rgba(186, 143, 255, 0.4));
}

/* 列表项序号延迟 */
.agent-item:nth-child(1) { animation-delay: 0s; }
.agent-item:nth-child(2) { animation-delay: 0.05s; }
.agent-item:nth-child(3) { animation-delay: 0.1s; }
.agent-item:nth-child(4) { animation-delay: 0.15s; }
.agent-item:nth-child(5) { animation-delay: 0.2s; }

/* 左侧彩色条 */
.agent-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(180deg, 
    #ba8fff 0%,
    #c9a0ff 50%,
    #ffb3e6 100%
  );
  transform: scaleY(0);
  transition: transform 0.3s ease;
}

/* 背景光晕 */
.agent-item::after {
  content: '';
  position: absolute;
  top: 50%;
  left: -50%;
  width: 150%;
  height: 150%;
  background: radial-gradient(
    circle,
    rgba(186, 143, 255, 0.1) 0%,
    transparent 70%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.agent-item:active {
  transform: scale(0.98);
  box-shadow: 
    0 2px 8px rgba(186, 143, 255, 0.15),
    0 1px 4px rgba(186, 143, 255, 0.1);
}

.agent-item:active .item-shine {
  left: 100%;
}

.agent-item:active::before {
  transform: scaleY(1);
}

.agent-item:active::after {
  opacity: 1;
}

.agent-item:active .item-corner-deco {
  opacity: 0.5;
  transform: rotate(20deg) scale(1.4);
}

.agent-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.agent-avatar {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, 
    rgba(186, 143, 255, 0.15), 
    rgba(255, 179, 230, 0.15)
  );
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.2);
}

.agent-avatar svg {
  display: block;
  filter: drop-shadow(0 2px 4px rgba(186, 143, 255, 0.3));
}

.agent-details {
  flex: 1;
  min-width: 0;
}

.agent-name {
  margin: 0 0 6px 0;
  font-size: 17px;
  font-weight: 700;
  background: linear-gradient(135deg, #1e293b, #475569);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: -0.01em;
}

.agent-info-compact {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #8b7ea8;
  overflow: hidden;
}

.info-item {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.info-divider {
  flex-shrink: 0;
  color: #ccc;
}

.agent-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  position: relative;
}

.status-dot::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  animation: pulseMobile 2s ease infinite;
}

.status-dot.online {
  background: #22c55e;
  box-shadow: 0 0 8px rgba(34, 197, 94, 0.6);
}

.status-dot.online::before {
  background: #22c55e;
}

.status-dot.offline {
  background: #94a3b8;
  box-shadow: 0 0 4px rgba(148, 163, 184, 0.3);
}

@keyframes pulseMobile {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.4);
  }
}

.menu-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: transparent;
  border: none;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.menu-btn:active {
  background: rgba(0,0,0,0.05);
}

/* 操作菜单弹窗 */
.action-menu-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.action-menu-sheet {
  width: 100%;
  max-width: 500px;
  background: #fff;
  border-radius: 20px 20px 0 0;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.action-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid #f0f0f0;
}

.action-menu-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-right: 12px;
}

.close-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: #f5f5f5;
  color: #666;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.close-icon-btn:active {
  background: #e0e0e0;
  transform: scale(0.95);
}

.action-menu-body {
  padding: 8px 0 calc(8px + env(safe-area-inset-bottom));
}

.action-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border: none;
  background: #fff;
  color: #333;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.action-menu-item svg {
  flex-shrink: 0;
  color: #666;
}

.action-menu-item span {
  flex: 1;
}

.action-menu-item:active {
  background: #f5f5f5;
}

.action-menu-item.delete-item {
  color: #d32f2f;
}

.action-menu-item.delete-item svg {
  color: #d32f2f;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 8px 0;
  font-size: 16px;
  color: #666;
}

.empty-hint {
  font-size: 14px;
  color: #999;
}

/* 加载状态 */
.loading-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255,153,204,0.2);
  border-top-color: #FF99CC;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-state p {
  margin: 0;
  font-size: 14px;
  color: #999;
}

/* 创建 Agent 弹窗 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.dialog-content {
  background: #fff;
  border-radius: 16px;
  width: 100%;
  max-width: 500px;
  max-height: 85vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  flex-shrink: 0;
}

.dialog-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: #fff;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  line-height: 1;
  transition: all 0.2s;
}

.close-btn:active {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(0.95);
}

.dialog-body {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 20px;
  position: relative;
  min-height: 0;
  -webkit-overflow-scrolling: touch;
}

/* 错误提示样式 */
.error-message {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #fff0f0 0%, #ffe6e6 100%);
  border: 1px solid #ffcccc;
  border-radius: 8px;
  color: #d32f2f;
  font-size: 14px;
  margin-bottom: 16px;
  animation: slideDown 0.3s ease-out;
}

.error-message svg {
  flex-shrink: 0;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.form-group {
  margin-bottom: 20px;
  position: relative;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.form-input,
.form-textarea,
.form-select {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid rgba(255, 153, 204, 0.25);
  border-radius: 10px;
  font-size: 15px;
  transition: all 0.3s ease;
  font-family: inherit;
  box-sizing: border-box;
  background: white;
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.08);
}

.form-input:hover,
.form-textarea:hover {
  border-color: rgba(255, 153, 204, 0.4);
  box-shadow: 0 3px 10px rgba(255, 153, 204, 0.12);
  transform: translateY(-1px);
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #FF99CC;
  background: rgba(255, 250, 253, 0.5);
  box-shadow: 0 0 0 4px rgba(255, 153, 204, 0.15), 0 4px 16px rgba(255, 153, 204, 0.2);
  transform: translateY(0);
}

/* 移动端触摸优化 */
@media (hover: none) {
  .form-input:hover,
  .form-textarea:hover {
    transform: translateY(0);
  }
}

/* 自定义下拉选择器 */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  width: 100%;
  padding: 14px 48px 14px 16px;
  border: 2px solid rgba(255, 153, 204, 0.25);
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.08);
  user-select: none;
}

.custom-select:active {
  transform: scale(0.99);
}

.custom-select.is-open {
  border-color: #FF99CC;
  background: rgba(255, 250, 253, 0.5);
  box-shadow: 0 0 0 4px rgba(255, 153, 204, 0.15), 0 4px 16px rgba(255, 153, 204, 0.2);
}

.selected-text {
  flex: 1;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-arrow {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  transition: transform 0.3s ease;
  pointer-events: none;
}

.dropdown-arrow.is-open {
  transform: translateY(-50%) rotate(180deg);
}

.custom-options {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  max-height: 240px;
  background: white;
  border: 2px solid rgba(255, 153, 204, 0.25);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(255, 153, 204, 0.2);
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 1001;
}

/* 隐藏滚动条但保持滚动功能 */
.custom-options {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
}

.custom-options::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}

.custom-option {
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
  background: white;
  border-bottom: 1px solid rgba(255, 153, 204, 0.08);
}

.custom-option:first-child {
  border-radius: 10px 10px 0 0;
}

.custom-option:last-child {
  border-bottom: none;
  border-radius: 0 0 10px 10px;
}

.custom-option:active {
  transform: scale(0.98);
}

.custom-option.is-selected {
  background: linear-gradient(135deg, rgba(255, 153, 204, 0.1), rgba(255, 179, 230, 0.1));
}

.custom-option:not(.is-selected):hover {
  background: rgba(255, 153, 204, 0.05);
}

.option-text {
  flex: 1;
  font-size: 15px;
  font-weight: 500;
  color: #333;
}

.custom-option.is-selected .option-text {
  color: #FF99CC;
  font-weight: 600;
}

.check-icon {
  flex-shrink: 0;
  margin-left: 8px;
}

/* 下拉动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: top;
}

.dropdown-enter-from {
  opacity: 0;
  transform: scaleY(0.8) translateY(-10px);
}

.dropdown-leave-to {
  opacity: 0;
  transform: scaleY(0.9) translateY(-5px);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
  max-height: 150px;
  font-family: inherit;
  line-height: 1.6;
}

.form-input-disabled {
  background: rgba(255, 153, 204, 0.05);
  color: #999;
  cursor: not-allowed;
}

.optional {
  font-size: 12px;
  font-weight: 400;
  color: #999;
  margin-left: 4px;
}

.char-count {
  position: absolute;
  right: 0;
  bottom: -20px;
  font-size: 12px;
  color: #999;
}

.dialog-footer {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #e5e5e5;
}

/* 详情内容样式 */
.detail-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-item label {
  font-size: 14px;
  font-weight: 600;
  color: #666;
}

.detail-item p {
  margin: 0;
  font-size: 15px;
  color: #333;
  line-height: 1.6;
}

.detail-prompt {
  background: #f8f8f8;
  padding: 12px;
  border-radius: 8px;
  white-space: pre-wrap;
  word-break: break-word;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.error-text {
  color: #e74c3c;
  font-size: 14px;
}

.btn {
  flex: 1;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-cancel {
  background: #f5f5f5;
  color: #666;
}

.btn-cancel:active {
  background: #e0e0e0;
}

.btn-confirm {
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
}

.btn-confirm:active {
  transform: scale(0.98);
  opacity: 0.9;
}

.btn-confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-active .dialog-content,
.fade-leave-active .dialog-content {
  transition: transform 0.3s;
}

.fade-enter-from .dialog-content {
  transform: scale(0.9);
}

.fade-leave-to .dialog-content {
  transform: scale(0.9);
}
</style>
