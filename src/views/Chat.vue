<template>
  <div class="chat-page-wrapper" :class="{ 'cyber-theme': isCyberTheme, 'theme-changing': isThemeChanging }">
    <!-- 赛博背景层(最底层,固定到视口) -->
    <CyberBackground v-if="isCyberTheme" mode="fullscreen" class="cyber-bg-layer" />
    
    <!-- ✨ 普通主题装饰背景层 -->
    <div v-if="!isCyberTheme" class="glass-decorative-bg">
      <!-- 浮动光球 -->
      <div class="floating-orbs">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="orb orb-3"></div>
      </div>
      
      <!-- 渐变光晕 -->
      <div class="gradient-glow gradient-glow-1"></div>
      <div class="gradient-glow gradient-glow-2"></div>
      
      <!-- 🌟 流光效果 -->
      <div class="streaming-lights">
        <div class="light-beam light-beam-1"></div>
        <div class="light-beam light-beam-2"></div>
        <div class="light-beam light-beam-3"></div>
      </div>
      
      <!-- 网格背景 -->
      <div class="grid-overlay"></div>
    </div>
    
    <!-- 内容层 -->
    <div class="chat-page">

    <section class="card">
      <div class="chat-header">
        <div class="chat-title">
          <div class="agent-name-row">
            <h3>{{ agentName || '当前会话' }}</h3>
            <!-- 🌟 在线状态指示器 -->
            <span class="online-status" :class="{ 'online': isOnline }">
              <span class="status-dot"></span>
              <span class="status-text">{{ isOnline ? '在线' : '离线' }}</span>
            </span>
            <!-- 🎯 正在输入提示 -->
            <span v-if="isAgentTyping" class="typing-hint">
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              对方正在输入...
            </span>
          </div>
          <p class="chat-subtitle">
            Agent：<code>{{ agentId || '-' }}</code> · Session：<code>{{ sessionId || '-' }}</code> · <span class="ai-watermark-inline">内容由AI生成</span>
          </p>
        </div>
        <div class="chat-actions">
          <button class="btn btn-outline" @click="goBack">返回矩阵</button>
          <!-- 空间切换按钮 -->
          <button 
            class="btn btn-outline cyber-toggle-btn" 
            @click="toggleCyberTheme"
            :title="'空间切换'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 14a6 6 0 110-12 6 6 0 010 12z"/>
              <circle cx="10" cy="10" r="3"/>
            </svg>
            空间切换
          </button>
          <button
            class="btn btn-outline icon-btn"
            v-if="sideCollapsed"
            @click="expandSide"
            aria-label="展开面板"
            title="展开面板"
          ><span class="icon-chevrons" aria-hidden="true">&laquo;</span></button>
          <button
            class="btn btn-outline icon-btn"
            v-else
            @click="collapseSide"
            aria-label="折叠面板"
            title="折叠面板"
          ><span class="icon-chevrons" aria-hidden="true">&raquo;</span></button>
        </div>
      </div>

  <div class="chat-container" :class="{ 'no-side': sideCollapsed }" ref="chatContainerEl">
    <div class="chat-main" :style="leftPaneStyle">
      <!-- 移动端：Live2D 置顶显示 -->
      <div v-if="isMobileLayout" class="mobile-live2d" :style="mobileLive2dStyle">
        <Live2DPanel
          ref="live2dRef"
          :startVisible="true"
          :showToolbar="true"
          :agentId="agentId"
          :cyberTheme="isCyberTheme"
          :externalControl="true"
          @collapse-change="onCollapseChange"
          @head-pat="onHeadPat"
        />
        <div class="mobile-live2d-toolbar">
          <button type="button" class="btn btn-outline icon-btn" title="收起" @click="setLive2DHeight(28)">收起</button>
          <button type="button" class="btn btn-outline icon-btn" title="还原" @click="setLive2DHeight(36)">还原</button>
          <button type="button" class="btn btn-outline icon-btn" title="扩大" @click="setLive2DHeight(42)">扩大</button>
        </div>
      </div>
      <div class="chat-messages" ref="messagesEl">
          <div
            v-for="m in messages"
            :key="m.id"
            v-show="shouldShowMessage(m)"
            class="chat-message"
            :class="{ 
              me: m.role === 'user', 
              bot: m.role === 'assistant',
              'message-sending': m.status === 'sending',
              'message-sent': m.status === 'sent'
            }"
          >
            <div class="bubble">
              <!-- 文字内容:根据消息自己的 displayMode 决定是否显示 -->
              <!-- 🎯 优先显示 displayText,如果没有则显示 content -->
              <p v-if="shouldShowTextForMessage(m)">{{ m.displayText || m.content }}</p>
              
              <!-- 音频播放器 -->
              <div v-if="m.audioUrl && shouldShowVoiceForMessage(m)" class="audio-section">
                <AudioPlayer
                  :src="m.audioUrl"
                  :download-url="m.audioUrl"
                  :show-waveform="true"
                  :auto-play="autoPlayAudio"
                  :volume="effectiveVolume"
                  :muted="globalMuted"
                  :show-volume="false"
                  :show-mute="false"
                  @play="(el) => onAudioPlay(el, m.id)"
                  @pause="(el) => onAudioPause(el, m.id)"
                  @ended="(el) => onAudioEnded(el, m.id)"
                  @timeupdate="onAudioTimeUpdate"
                  @convertToText="() => handleConvertToText(m)"
                  class="audio-player"
                />
              </div>
              
              <!-- 🎯 转文本内容（独立显示,不受显示模式限制） -->
              <p v-if="m.audioUrl && m.showConvertedText" class="converted-text">
                {{ m.displayedText || '' }}<span v-if="m.isTyping" class="typing-cursor">|</span>
              </p>
              
              <!-- 时间戳和状态 -->
              <div class="message-footer">
                <span class="meta">{{ formatTime(m.timestamp) }}</span>
                <!-- 🌟 消息状态指示器 -->
                <div v-if="m.status && m.role === 'user'" class="message-status" :class="`status-${m.status}`">
                  <span v-if="m.status === 'sending'" class="status-icon">
                    <svg class="spinner" width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="60" stroke-dashoffset="40" stroke-linecap="round"/>
                    </svg>
                  </span>
                  <span v-else-if="m.status === 'sent'" class="status-icon">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span v-else-if="m.status === 'failed'" class="status-icon">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                    </svg>
                  </span>
                  <span class="status-text">{{ m.status === 'sending' ? '发送中' : m.status === 'sent' ? '已送达' : '发送失败' }}</span>
                </div>
              </div>
            </div>
          </div>
          </div>

          <form class="chat-input" @submit.prevent="() => sendMessage()">
          <div class="quick-suggestions" v-if="isMobileLayout && quickSuggestions.length">
            <button
              v-for="s in quickSuggestions"
              :key="s"
              type="button"
              class="btn btn-outline chip"
              @click="applySuggestion(s)"
            >{{ s }}</button>
          </div>
          <div class="input-line">
            <div class="textarea-wrapper" :class="{ 'focused': isInputFocused }">
              <textarea
                v-model="inputText"
                class="form-textarea"
                placeholder="输入消息，Enter发送，Shift+Enter换行，Ctrl+L清空"
                rows="1"
                maxlength="150"
                @keydown="handleKeydown"
                @input="handleInput"
                @focus="handleInputFocus"
                @blur="handleInputBlur"
              ></textarea>
              <span class="char-counter" :class="{ 'char-limit': inputText.length >= 150 }">
                {{ inputText.length }}/150
              </span>
            </div>
            <div class="input-actions">
              <!-- Emoji选择器 -->
              <div class="emoji-picker-container" ref="emojiPickerEl">
                <button 
                  type="button" 
                  class="btn btn-icon emoji-btn" 
                  @click="toggleEmojiPicker"
                  title="选择表情"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
                  </svg>
                </button>
                <div v-show="showEmojiPicker" class="emoji-picker-panel">
                  <div class="emoji-picker-header">
                    <span>选择表情</span>
                    <button type="button" @click="showEmojiPicker = false" class="close-emoji-btn">×</button>
                  </div>
                  <div class="emoji-grid">
                    <button
                      v-for="emoji in emojiList"
                      :key="emoji"
                      type="button"
                      class="emoji-item"
                      @click="insertEmoji(emoji)"
                    >{{ emoji }}</button>
                  </div>
                </div>
              </div>
              <div class="dropdown-container" ref="inputDropdownEl">
                <button 
                  type="button" 
                  class="btn btn-icon more-btn" 
                  @click="toggleInputMenu"
                  title="更多选项"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <circle cx="10" cy="4" r="1.5"/>
                    <circle cx="10" cy="10" r="1.5"/>
                    <circle cx="10" cy="16" r="1.5"/>
                  </svg>
                </button>
                <div v-show="showInputMenu" class="dropdown-menu">
                  <button 
                    type="button" 
                    class="dropdown-item" 
                    @click="toggleAutoPlay"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 010 1.393z"/>
                    </svg>
                    {{ autoPlayAudio ? '已开启自动播放' : '已关闭自动播放' }}
                  </button>
                  <button 
                    type="button" 
                    class="dropdown-item" 
                    @click="toggleDisplayMode"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path v-if="displayMode === 'voice'" d="M8 1c1.1 0 2 .9 2 2v5c0 1.1-.9 2-2 2s-2-.9-2-2V3c0-1.1.9-2 2-2zm4 6c0 2.21-1.79 4-4 4s-4-1.79-4-4H2c0 2.82 2.07 5.14 4.8 5.76V15h2.4v-2.24c2.73-.62 4.8-2.94 4.8-5.76h-2z"/>
                      <path v-else d="M14 1H2C1.45 1 1 1.45 1 2v12c0 .55.45 1 1 1h12c.55 0 1-.45 1-1V2c0-.55-.45-1-1-1zM4 13H3V3h1v10zm2 0H5V3h1v10zm2 0H7V3h1v10zm2 0H9V3h1v10zm2 0h-1V3h1v10zm2 0h-1V3h1v10z"/>
                    </svg>
                    {{ displayModeText }}
                  </button>
                </div>
              </div>
              <button class="btn btn-primary send-btn" type="submit" :disabled="!canSend">
                发送
                <!-- 队列数量提示 -->
                <span v-if="messageQueue.length > 0" class="queue-badge">{{ messageQueue.length }}</span>
              </button>
            </div>
          </div>
          </form>
          <p v-if="error" class="error" :class="{ retryable: shouldRetry(error) }">
            {{ error }}
            <button 
              v-if="shouldRetry(error)" 
              @click="retryLastAction" 
              class="retry-btn"
            >
              重试
            </button>
          </p>
          <!-- 隐藏的全局音频播放器，用于驱动 Live2D 口型同步 -->
          <audio ref="audioEl" style="display:none"></audio>
        </div>

        <div
          v-if="!isMobileLayout && !sideCollapsed"
          class="chat-resizer"
          @mousedown="onResizeStart"
          aria-label="拖动调整窗口比例"
          title="拖动调整窗口比例"
        ></div>
        <aside v-if="!isMobileLayout && !sideCollapsed" class="chat-side" :style="rightPaneStyle">
          <div class="live2d-clip">
            <Live2DPanel
              ref="live2dRef"
              :startVisible="true"
              :showToolbar="true"
              :agentId="agentId"
              :cyberTheme="isCyberTheme"
              :externalControl="true"
              @collapse-change="onCollapseChange"
              @head-pat="onHeadPat"
            />
          </div>
        </aside>
        <!-- 悬浮按钮已移除，避免与聊天框重叠 -->
      </div>
    </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { agentService } from '@/api/agentService'
import { sessionService } from '@/api/sessionService'
import Live2DPanel from '@/components/Live2DPanel.vue'
import AudioPlayer from '@/components/AudioPlayer.vue'
import CyberBackground from '@/components/CyberBackground.vue'
import { splitMessage, type MessageSegment } from '@/utils/messageSegmenter'
import { enhancedErrorHandler } from '@/utils/enhancedErrorHandler'

const router = useRouter()

// 聊天页面独立的赛博主题状态
const isCyberTheme = ref<boolean>(false)
const isThemeChanging = ref<boolean>(false)

// 从localStorage加载主题偏好
onMounted(() => {
  try {
    const saved = localStorage.getItem('chat_cyber_theme')
    if (saved !== null) {
      isCyberTheme.value = saved === '1'
    }
  } catch (e) {
    console.warn('Failed to load theme preference:', e)
  }
})

// 切换主题(带动画效果)
async function toggleCyberTheme() {
  if (isThemeChanging.value) return
  
  // 🎯 保存滚动百分比而不是绝对位置
  const messagesEl = document.querySelector('.chat-messages') as HTMLElement
  if (!messagesEl) return
  
  const scrollHeight = messagesEl.scrollHeight
  const scrollTop = messagesEl.scrollTop
  const clientHeight = messagesEl.clientHeight
  const maxScroll = scrollHeight - clientHeight
  const scrollPercentage = maxScroll > 0 ? scrollTop / maxScroll : 0
  const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
  
  isThemeChanging.value = true
  
  // 等待动画
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // 切换主题
  isCyberTheme.value = !isCyberTheme.value
  
  // 保存到localStorage
  try {
    localStorage.setItem('chat_cyber_theme', isCyberTheme.value ? '1' : '0')
  } catch (e) {
    console.warn('Failed to save theme preference:', e)
  }
  
  // 🎯 等待动画和DOM完全更新
  await new Promise(resolve => setTimeout(resolve, 100))
  
  // 🎯 恢复滚动位置 - 使用多次 nextTick 确保 DOM 完全渲染
  await nextTick()
  await nextTick()
  
  const updatedMessagesEl = document.querySelector('.chat-messages') as HTMLElement
  if (updatedMessagesEl) {
    if (isAtBottom) {
      // 如果之前在底部，保持在底部
      updatedMessagesEl.scrollTop = updatedMessagesEl.scrollHeight
    } else {
      // 🎯 按百分比恢复位置，适应新的高度
      const newMaxScroll = updatedMessagesEl.scrollHeight - updatedMessagesEl.clientHeight
      updatedMessagesEl.scrollTop = newMaxScroll * scrollPercentage
    }
  }
  
  await new Promise(resolve => setTimeout(resolve, 300))
  isThemeChanging.value = false
}

const sessionId = ref<string | null>(null)
const agentId = ref<string | null>(null)
const agentName = ref('')
const error = ref('')
const sending = ref(false)

// 🎯 新增：Agent 正在输入状态
const isAgentTyping = ref(false)

// 🌟 新增：在线状态
const isOnline = ref(true)

// 🌟 新增：输入框聚焦状态
const isInputFocused = ref(false)

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  // 语音播放相关（仅当后端返回音频时存在）
  audioUrl?: string
  audioType?: string
  audioFormat?: string
  // 助手回复阶段的占位：显示"对方正在输入中..."
  typing?: boolean
  // 对话情感(后端返回的emotion,用于播放时的表情动作)
  emotion?: string
  // 🎯 新增：消息创建时的显示模式（记录消息创建时用户选择的模式）
  displayMode?: DisplayMode
  // 🎯 新增：是否显示转换后的文本（控制文本的显示/隐藏）
  showConvertedText?: boolean
  // 🎯 新增：保存完整的原始内容（用于分段消息的转文字功能）
  originalContent?: string
  // 🎯 打字机效果：当前显示的文本
  displayedText?: string
  // 🎯 打字机效果：是否正在打字
  isTyping?: boolean
  // 🎯 新增：前端显示文本（与content不同，用于特殊消息的显示）
  displayText?: string
  // 🌟 新增：消息状态
  status?: 'sending' | 'sent' | 'failed'
}

const messages = ref<ChatMessage[]>([])
const inputText = ref('')
const messagesEl = ref<HTMLElement | null>(null)
const live2dRef = ref<any>(null)
const sideCollapsed = ref(false)
const audioEl = ref<HTMLAudioElement | null>(null)
const chatContainerEl = ref<HTMLElement | null>(null)
// 音频播放状态：当前播放的消息ID
const currentlyPlayingAudio = ref<string | null>(null)
// 移动端 Live2D 高度控制（以视口高度 vh 为单位）
const mobileLive2dHeight = ref(36)
const mobileLive2dStyle = computed(() => (isMobileLayout.value ? { height: `${mobileLive2dHeight.value}vh` } : {}))
function setLive2DHeight(v: number) {
  mobileLive2dHeight.value = Math.min(46, Math.max(22, Math.round(v)))
}

// 快捷建议（不改主题色，仅提供便捷入口）
const quickSuggestions = ref<string[]>(['你好', '讲个笑话', '帮我总结这段话', '翻译下面内容'])
function applySuggestion(s: string) {
  inputText.value = s
  handleInput()
}

// 输入栏三点菜单状态
const showInputMenu = ref(false)
const inputDropdownEl = ref<HTMLElement | null>(null)

// Emoji选择器状态
const showEmojiPicker = ref(false)
const emojiPickerEl = ref<HTMLElement | null>(null)

// 常用emoji列表
const emojiList = [
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
  '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩',
  '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪',
  '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨',
  '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
  '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕',
  '🤢', '🤮', '🤧', '🥵', '🥶', '😵', '🤯', '🤠',
  '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️',
  '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨',
  '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞',
  '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬',
  '👍', '👎', '👊', '✊', '🤛', '🤜', '👏', '🙌',
  '👐', '🤲', '🙏', '✌️', '🤞', '🤟', '🤘', '👌',
  '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
  '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘'
]

// 🎯 新增：显示模式控制（voice: 仅语音, text: 仅文字）
type DisplayMode = 'voice' | 'text'
const displayMode = ref<DisplayMode>(
  (localStorage.getItem('chat_display_mode') as DisplayMode) || 'voice' // 默认仅语音
)

function toggleInputMenu() {
  showInputMenu.value = !showInputMenu.value
}

function closeInputMenu() {
  showInputMenu.value = false
}

// Emoji选择器控制
function toggleEmojiPicker() {
  showEmojiPicker.value = !showEmojiPicker.value
  if (showEmojiPicker.value) {
    showInputMenu.value = false // 关闭其他菜单
  }
}

function insertEmoji(emoji: string) {
  // 插入emoji到光标位置
  const textarea = document.querySelector('.form-textarea') as HTMLTextAreaElement
  if (textarea) {
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const text = inputText.value
    inputText.value = text.substring(0, start) + emoji + text.substring(end)
    
    // 恢复光标位置
    nextTick(() => {
      textarea.focus()
      const newPos = start + emoji.length
      textarea.setSelectionRange(newPos, newPos)
    })
  } else {
    // 如果找不到textarea,直接追加到末尾
    inputText.value += emoji
  }
  
  // 不关闭emoji面板,方便连续选择
  // showEmojiPicker.value = false
}

// 🎯 新增：切换显示模式
function toggleDisplayMode() {
  // 在仅语音和仅文字之间切换
  displayMode.value = displayMode.value === 'voice' ? 'text' : 'voice'
  
  // 保存到本地存储
  try {
    localStorage.setItem('chat_display_mode', displayMode.value)
  } catch (e) {
    console.warn('保存显示模式失败:', e)
  }
  
  closeInputMenu()
}

// 🎯 新增：获取显示模式文本
const displayModeText = computed(() => {
  return displayMode.value === 'voice' ? '仅语音模式' : '仅文字模式'
})

// 🎯 新增：判断是否显示文字/语音
const shouldShowText = computed(() => displayMode.value === 'text')
const shouldShowVoice = computed(() => displayMode.value === 'voice')

// 🎯 新增：判断单条消息是否显示文字/语音（基于消息自己的 displayMode）
function shouldShowTextForMessage(msg: ChatMessage): boolean {
  // 🎯 用户消息始终显示文字
  if (msg.role === 'user') return true
  
  // AI 消息根据 displayMode 决定
  if (!msg.displayMode) return true
  return msg.displayMode === 'text'
}

function shouldShowVoiceForMessage(msg: ChatMessage): boolean {
  // 🎯 用户消息始终显示音频（如果有）
  if (msg.role === 'user') return true
  
  // AI 消息根据 displayMode 决定
  if (!msg.displayMode) return false
  return msg.displayMode === 'voice'
}

// 🎯 新增：判断是否应该显示整个消息（至少有文字或语音其中一项）
function shouldShowMessage(msg: ChatMessage): boolean {
  // 🎯 用户消息始终显示
  if (msg.role === 'user') return true
  
  // AI 消息需要判断是否有可显示内容
  const showText = shouldShowTextForMessage(msg)
  const showVoice = msg.audioUrl && shouldShowVoiceForMessage(msg)
  return showText || showVoice
}

// 🎯 新增：通用打字机效果函数
function startTypingEffect(msgIndex: number, text: string, speed: number = 30): Promise<void> {
  return new Promise((resolve) => {
    if (msgIndex < 0 || msgIndex >= messages.value.length) {
      console.error('[Chat] ❌ 无效的消息索引:', msgIndex)
      resolve()
      return
    }
    
    console.log('[Chat] ⌨️ 开始打字机效果，索引:', msgIndex, '文本长度:', text.length)
    
    // 初始化打字机状态
    messages.value[msgIndex].displayText = ''
    messages.value[msgIndex].isTyping = true
    
    let currentIndex = 0
    
    const typeNextChar = () => {
      if (currentIndex < text.length) {
        messages.value[msgIndex].displayText = text.substring(0, currentIndex + 1)
        currentIndex++
        setTimeout(typeNextChar, speed)
      } else {
        messages.value[msgIndex].isTyping = false
        messages.value[msgIndex].displayText = text // 确保最终显示完整文本
        console.log('[Chat] ✅ 打字机效果完成')
        resolve() // 打字机完成后resolve
      }
    }
    
    typeNextChar()
  })
}

// 🎯 新增：处理语音转文本（切换文本显示状态）
function handleConvertToText(msg: ChatMessage, forceShow = false) {
  console.log('[Chat] 🎯 handleConvertToText 被调用:', { 
    msgId: msg.id, 
    forceShow, 
    currentShowConvertedText: msg.showConvertedText,
    hasOriginalContent: !!msg.originalContent,
    hasContent: !!msg.content
  })
  
  // 🎯 关键修复：找到消息在数组中的索引，确保响应式更新
  const msgIndex = messages.value.findIndex(m => m.id === msg.id)
  if (msgIndex === -1) {
    console.error('[Chat] ❌ 未找到消息:', msg.id)
    return
  }
  
  // 如果是强制显示模式(自动触发),直接设置为true;否则切换
  const shouldShow = forceShow ? true : !msg.showConvertedText
  console.log('[Chat] 🎯 设置 showConvertedText =', shouldShow)
  
  // 🎯 使用响应式更新
  messages.value[msgIndex].showConvertedText = shouldShow
  
  // 如果是展开状态，启动打字机效果
  if (shouldShow) {
    const fullText = msg.originalContent || msg.content
    console.log('[Chat] 🎯 开始打字机效果，文本长度:', fullText.length, '内容:', fullText.substring(0, 50))
    
    messages.value[msgIndex].displayedText = ''
    messages.value[msgIndex].isTyping = true
    
    let currentIndex = 0
    const typingSpeed = 30 // 每个字符的延迟(ms)
    
    const typeNextChar = () => {
      if (currentIndex < fullText.length) {
        messages.value[msgIndex].displayedText = fullText.substring(0, currentIndex + 1)
        currentIndex++
        setTimeout(typeNextChar, typingSpeed)
      } else {
        messages.value[msgIndex].isTyping = false
        console.log('[Chat] ✅ 打字机效果完成')
      }
    }
    
    typeNextChar()
  } else {
    // 收起时清空打字机状态
    messages.value[msgIndex].displayedText = ''
    messages.value[msgIndex].isTyping = false
    console.log('[Chat] 🎯 收起转文本')
  }
}


// 响应式判断是否处于移动端布局（<=768px）
const isMobileLayout = ref<boolean>(typeof window !== 'undefined' ? window.innerWidth <= 768 : false)
const updateIsMobile = () => {
  isMobileLayout.value = window.innerWidth <= 768
}

// 新增状态管理
const isLoadingMore = ref(false)
const hasMoreMessages = ref(true)
const currentPage = ref(1)
const pageSize = ref(20)

// 助手回复阶段的"正在输入中"占位消息ID
const assistantTypingId = ref<string | null>(null)

// 全局音量与静音（持久化到本地存储）
const globalVolume = ref<number>((() => {
  const v = parseFloat(localStorage.getItem('global_audio_volume') || '1')
  return Number.isNaN(v) ? 1 : Math.min(1, Math.max(0, v))
})())
const globalMuted = ref<boolean>((localStorage.getItem('global_audio_muted') || '0') === '1')
const effectiveVolume = computed(() => (globalMuted.value ? 0 : globalVolume.value))

// 音频自动播放开关（持久化到本地存储）
const autoPlayAudio = ref<boolean>((localStorage.getItem('auto_play_audio') || '1') === '1')

// 切换音频自动播放
function toggleAutoPlay() {
  autoPlayAudio.value = !autoPlayAudio.value
  closeInputMenu()
}

watch(globalVolume, (v) => {
  try { localStorage.setItem('global_audio_volume', String(v)) } catch {}
})
watch(globalMuted, (m) => {
  try { localStorage.setItem('global_audio_muted', m ? '1' : '0') } catch {}
})
watch(autoPlayAudio, (ap) => {
  try { localStorage.setItem('auto_play_audio', ap ? '1' : '0') } catch {}
})

// 右侧（Live2D）所占比例，默认 32%，可拖拽调整并持久化
const rightRatio = ref<number>((() => {
  const v = parseFloat(localStorage.getItem('chat_live2d_ratio') || '0.32')
  if (Number.isNaN(v)) return 0.32
  return Math.min(0.85, Math.max(0.15, v))
})())

/* 桌面布局使用左右分栏，移动端栈式布局 */
const rightPaneStyle = computed(() => {
  const pct = Math.max(0, Math.min(1, rightRatio.value)) * 100
  return { flex: `0 0 ${pct}%` }
})

const leftPaneStyle = computed(() => {
  // 移动端使用栈式布局，主区占满剩余空间
  if (isMobileLayout.value) return { flex: '1 1 auto' }
  if (sideCollapsed.value) return { flex: '1 1 auto' }
  const pct = Math.max(0, Math.min(1, 1 - rightRatio.value)) * 100
  return { flex: `0 0 ${pct}%` }
})

function onResizeStart(e: MouseEvent) {
  e.preventDefault()
  if (sideCollapsed.value) return
  const container = chatContainerEl.value
  if (!container) return
  const rect = container.getBoundingClientRect()
  try { document.body.style.cursor = 'col-resize' } catch {}
  const onMove = (ev: MouseEvent) => {
    const x = ev.clientX
    let leftPx = x - rect.left
    // 最小/最大像素限制，确保两侧可用
    const minLeft = 320
    const minRight = 280
    if (leftPx < minLeft) leftPx = minLeft
    if (leftPx > rect.width - minRight) leftPx = rect.width - minRight
    const rightPx = rect.width - leftPx
    const ratio = rightPx / rect.width
    rightRatio.value = Math.min(0.85, Math.max(0.15, ratio))
  }
  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
    try { document.body.style.cursor = '' } catch {}
    try { localStorage.setItem('chat_live2d_ratio', String(rightRatio.value)) } catch {}
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

const canSend = computed(() => !!inputText.value && !!sessionId.value)

function goBack() {
  router.push('/dashboard/matrix')
}

function formatTime(ts: number) {
  const d = new Date(ts)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// 分页加载历史消息
async function loadMoreMessages() {
  if (isLoadingMore.value || !hasMoreMessages.value || !sessionId.value) return
  
  isLoadingMore.value = true
  try {
    const nextPage = currentPage.value + 1
    const res = await sessionService.getMessages(sessionId.value, nextPage, pageSize.value)
    const rawMessages = Array.isArray(res.data) ? res.data : []
    
    if (rawMessages.length < pageSize.value) {
      hasMoreMessages.value = false
    }
    
    if (rawMessages.length > 0) {
      // 🎯 处理新加载的消息（分段展示）
      const processedMessages = processHistoryMessages(rawMessages)
      
      // 将新消息添加到列表开头
      messages.value.unshift(...processedMessages.reverse())
      currentPage.value = nextPage
      
      // 保持滚动位置
      nextTick(() => {
        if (messagesEl.value) {
          const firstNewMessage = messagesEl.value.children[processedMessages.length]
          if (firstNewMessage) {
            firstNewMessage.scrollIntoView({ behavior: 'instant', block: 'start' })
          }
        }
      })
    }
  } catch (err) {
    console.error('加载更多消息失败:', err)
    error.value = '加载历史消息失败'
  } finally {
    isLoadingMore.value = false
  }
}

// 监听滚动事件，实现虚拟滚动
function handleScroll() {
  const el = messagesEl.value
  if (!el) return
  
  // 滚动到顶部时加载更多消息
  if (el.scrollTop <= 2 && hasMoreMessages.value && !isLoadingMore.value) {
    loadMoreMessages()
  }
  
  // 保存草稿
  saveDraft()
}

// 输入状态管理
function handleInput() {
  // 不展示"正在输入中"，仅保存草稿
  saveDraft()
}

// 🌟 输入框聚焦/失焦处理
function handleInputFocus() {
  isInputFocused.value = true
}

function handleInputBlur() {
  isInputFocused.value = false
}

// 保存草稿到本地存储
function saveDraft() {
  if (sessionId.value && inputText.value.trim()) {
    localStorage.setItem(`draft_${sessionId.value}`, inputText.value)
  }
}

// 加载草稿（预留功能）
// function loadDraft() {
//   if (sessionId.value) {
//     const draft = localStorage.getItem(`draft_${sessionId.value}`)
//     if (draft) {
//       inputText.value = draft
//     }
//   }
// }

// 清除草稿
function clearDraft() {
  if (sessionId.value) {
    localStorage.removeItem(`draft_${sessionId.value}`)
  }
}

async function loadAgentName() {
  if (!agentId.value) return
  try {
    const res = await agentService.getAgentDetail(agentId.value)
    agentName.value = res.data?.name || ''
  } catch {}
}

function scrollToBottom() {
  nextTick(() => {
    const el = messagesEl.value
    if (!el) return
    el.scrollTop = el.scrollHeight
  })
}

function createAudioUrl(base64: string, mimeType: string): string {
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)
  const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' })
  return URL.createObjectURL(blob)
}

// 🎯 消息队列系统
type QueuedMessage = {
  content: string
  customDisplayText?: string
}
const messageQueue = ref<QueuedMessage[]>([])
const isProcessingQueue = ref(false)

// 🎯 新增：待发送消息缓存(用于合并)
const pendingMessages = ref<QueuedMessage[]>([])
// 🎯 新增：消息ID与待发送消息的映射(用于更新状态)
const messageIdMap = ref<Map<string, string>>(new Map()) // key: content, value: msgId
let sendTimer: ReturnType<typeof setTimeout> | null = null
let inputMonitorTimer: ReturnType<typeof setTimeout> | null = null
const lastInputTime = ref<number>(0)

// 🎯 监听输入框变化(任何编辑操作都算作输入活动)
watch(inputText, (newVal, oldVal) => {
  // 只有当输入框有内容时,才更新lastInputTime
  if (newVal.trim()) {
    const newLen = newVal.trim().length
    const oldLen = oldVal.trim().length
    
    lastInputTime.value = Date.now()
    
    if (newLen > oldLen) {
      console.log('[Chat] ⌨️ 输入框新增内容:', {
        时间: new Date().toLocaleTimeString(),
        变化: `${oldLen} → ${newLen} 字符`,
        内容预览: newVal.substring(0, 20) + (newVal.length > 20 ? '...' : '')
      })
    } else if (newLen < oldLen) {
      console.log('[Chat] ⌫ 输入框删除内容:', {
        时间: new Date().toLocaleTimeString(),
        变化: `${oldLen} → ${newLen} 字符`,
        说明: '删除也会重置计时器'
      })
    } else {
      console.log('[Chat] ✏️ 输入框修改内容:', {
        时间: new Date().toLocaleTimeString(),
        长度: newLen
      })
    }
  } else if (oldVal.trim() && !newVal.trim()) {
    console.log('[Chat] 🗑️ 输入框被清空(不更新lastInputTime)')
  }
})

// 🎯 合并并发送待发送的消息
async function flushPendingMessages() {
  if (pendingMessages.value.length === 0) {
    console.log('[Chat] ⚠️ 无待发送消息,取消发送')
    return
  }
  
  // 🎯 先清除所有定时器
  if (sendTimer) {
    clearTimeout(sendTimer)
    sendTimer = null
    console.log('[Chat] 🛑 清除发送定时器')
  }
  if (inputMonitorTimer) {
    clearTimeout(inputMonitorTimer)
    inputMonitorTimer = null
    console.log('[Chat] 🛑 清除输入监听定时器')
  }
  
  console.log('[Chat] ═══════════════════════════════════════')
  console.log('[Chat] 🔄 开始合并发送流程')
  console.log('[Chat] ═══════════════════════════════════════')
  console.log('[Chat] 📊 待发送消息数量:', pendingMessages.value.length)
  console.log('[Chat] 📝 待发送消息列表:', pendingMessages.value.map((msg, idx) => ({
    序号: idx + 1,
    内容: msg.content.substring(0, 30) + (msg.content.length > 30 ? '...' : ''),
    显示文本: msg.customDisplayText?.substring(0, 20) || '(无)',
    完整内容长度: msg.content.length
  })))
  
  // 合并所有待发送消息的内容
  const mergedContent = pendingMessages.value
    .map(msg => msg.content)
    .join('\
')
  
  const mergedDisplayText = pendingMessages.value
    .map(msg => msg.customDisplayText || msg.content)
    .join('\
')
  
  console.log('[Chat] 📦 合并后内容:')
  console.log('[Chat]   - 总长度:', mergedContent.length, '字符')
  console.log('[Chat]   - 内容预览:', mergedContent.substring(0, 100) + (mergedContent.length > 100 ? '...' : ''))
  
  // 清空待发送列表
  pendingMessages.value = []
  console.log('[Chat] ✅ 待发送队列已清空')
  
  // 实际发送合并后的消息
  console.log('[Chat] 🚀 开始发送到后端...')
  await sendMessageInternal(mergedContent, mergedDisplayText)
  console.log('[Chat] ✅ 发送完成')
  console.log('[Chat] ═══════════════════════════════════════')
}

// 🎯 处理消息队列
async function processMessageQueue() {
  if (isProcessingQueue.value || messageQueue.value.length === 0) return
  
  console.log('[Chat] 🔄 开始处理消息队列，队列长度:', messageQueue.value.length)
  isProcessingQueue.value = true
  
  while (messageQueue.value.length > 0) {
    const msg = messageQueue.value.shift()
    if (msg) {
      console.log('[Chat] 📤 处理队列消息:', msg.content)
      await sendMessageInternal(msg.content, msg.customDisplayText)
    }
  }
  
  console.log('[Chat] ✅ 队列处理完成')
  isProcessingQueue.value = false
}

// 🎯 添加消息到队列(改造:支持延迟和合并)
function addMessageToQueue(content: string, customDisplayText?: string) {
  console.log('[Chat] ┌─────────────────────────────────────────')
  console.log('[Chat] │ 📨 新消息加入待发送队列')
  console.log('[Chat] ├─────────────────────────────────────────')
  console.log('[Chat] │ 时间:', new Date().toLocaleTimeString())
  console.log('[Chat] │ 内容:', content.substring(0, 50) + (content.length > 50 ? '...' : ''))
  console.log('[Chat] │ 显示文本:', customDisplayText?.substring(0, 30) || '(与内容相同)')
  console.log('[Chat] │ 内容长度:', content.length, '字符')
  
  // 添加到待发送列表
  pendingMessages.value.push({ content, customDisplayText })
  console.log('[Chat] │ ✅ 已添加到待发送队列')
  console.log('[Chat] │ 当前队列长度:', pendingMessages.value.length)
  
  // 清除之前的定时器
  if (sendTimer) {
    clearTimeout(sendTimer)
    sendTimer = null
    console.log('[Chat] │ ⏹️ 清除旧的发送定时器')
  }
  if (inputMonitorTimer) {
    clearTimeout(inputMonitorTimer)
    inputMonitorTimer = null
    console.log('[Chat] │ ⏹️ 清除旧的输入监听定时器')
  }
  
  console.log('[Chat] │ ⏰ 启动新的监听定时器(500ms间隔)')
  console.log('[Chat] └─────────────────────────────────────────')
  
  let checkCount = 0
  
  // 启动输入监听定时器(每500ms检查一次)
  const checkInputAndSend = () => {
    checkCount++
    const now = Date.now()
    const timeSinceLastInput = now - lastInputTime.value
    
    console.log('[Chat] ⏱️ 监听检查 #' + checkCount + ':', {
      当前时间: new Date().toLocaleTimeString(),
      输入框有内容: !!inputText.value.trim(),
      输入框内容长度: inputText.value.length,
      距上次输入: timeSinceLastInput + 'ms',
      待发送消息数: pendingMessages.value.length
    })
    
    // 如果输入框有内容且最后输入时间在5秒内,继续等待
    if (inputText.value.trim() && timeSinceLastInput < 5000) {
      console.log('[Chat] ⏳ 检测到输入框有内容且用户可能还在输入')
      console.log('[Chat]    - 输入框: "' + inputText.value.substring(0, 30) + (inputText.value.length > 30 ? '...' : '') + '"')
      console.log('[Chat]    - 距上次输入: ' + timeSinceLastInput + 'ms (< 5000ms)')
      console.log('[Chat]    - 决策: 延迟发送,继续监听')
      inputMonitorTimer = setTimeout(checkInputAndSend, 500)
      return
    }
    
    // 如果3秒内没有新输入,合并发送
    if (timeSinceLastInput >= 3000) {
      console.log('[Chat] ⏰ 触发条件满足:')
      console.log('[Chat]    - 距上次输入: ' + timeSinceLastInput + 'ms (≥ 3000ms)')
      console.log('[Chat]    - 输入框状态: ' + (inputText.value.trim() ? '有内容(但超时)' : '空'))
      console.log('[Chat]    - 决策: 立即合并发送')
      console.log('[Chat] ')
      flushPendingMessages()
    } else {
      const remaining = 3000 - timeSinceLastInput
      console.log('[Chat] ⏳ 继续等待...')
      console.log('[Chat]    - 剩余等待时间: ' + remaining + 'ms')
      console.log('[Chat]    - 下次检查: 500ms后')
      // 继续等待
      inputMonitorTimer = setTimeout(checkInputAndSend, 500)
    }
  }
  
  // 开始检查
  inputMonitorTimer = setTimeout(checkInputAndSend, 500)
}

// 发送消息（外部调用入口）
async function sendMessage(customContent?: string, customDisplayText?: string) {
  const content = customContent || inputText.value.trim()
  if (!content || !sessionId.value) return
  
  console.log('[Chat] ')
  console.log('[Chat] ╔═══════════════════════════════════════════╗')
  console.log('[Chat] ║   📤 用户点击发送按钮                    ║')
  console.log('[Chat] ╚═══════════════════════════════════════════╝')
  console.log('[Chat] 📍 当前状态:')
  console.log('[Chat]    - 时间:', new Date().toLocaleTimeString())
  console.log('[Chat]    - 待发送队列长度:', pendingMessages.value.length)
  console.log('[Chat]    - 本次消息内容:', content.substring(0, 50) + (content.length > 50 ? '...' : ''))
  console.log('[Chat]    - 本次消息长度:', content.length, '字符')
  
  // 🎯 立即在前端显示当前这一条消息（不合并）
  const userMsg: ChatMessage = {
    id: Math.random().toString(36).slice(2),
    role: 'user',
    content: content,
    timestamp: Date.now(),
    displayText: customDisplayText,
    status: 'sending' // 🌟 初始状态为发送中
  }
  messages.value.push(userMsg)
  scrollToBottom()
  console.log('[Chat] ✅ 用户消息已显示在界面（独立显示）, ID:', userMsg.id)
  
  // 只有在非自定义消息时才清空输入框和草稿
  if (!customContent) {
    inputText.value = ''
    clearDraft() // 清除草稿
    console.log('[Chat] 🗑️ 输入框已清空')
  }
  
  // 🎯 记录消息ID与内容的映射关系
  messageIdMap.value.set(content, userMsg.id)
  console.log('[Chat] 📝 记录消息映射:', content.substring(0, 30), '→', userMsg.id)
  
  // 添加到队列（后台合并处理）
  console.log('[Chat] ➡️ 添加到待发送队列...')
  addMessageToQueue(content, customDisplayText)
}

// 🎯 内部实际发送消息的函数（只发送到后端，不显示用户消息）
async function sendMessageInternal(content: string, customDisplayText?: string) {
  if (!content || !sessionId.value) return
  error.value = ''

  // 🎯 不在这里显示用户消息（已经在sendMessage中显示了）
  console.log('[Chat] 🚀 发送合并消息到后端:', content.substring(0, 100) + (content.length > 100 ? '...' : ''))

  // 调用后端：发送消息并显示助手回复
  try {
    sending.value = true
    isAgentTyping.value = true // 🎯 显示"正在输入"

    let reply = ''
    let audioUrl: string | undefined
    let mime = ''
    let audioFormat = ''

    // 🎯 后端更新：调用新接口，只返回文本、情感和message_id
    const res = await sessionService.sendMessage(sessionId.value!, agentId.value || '', content)
    console.log('[Chat] 📥 后端返回数据:', res?.data)
    
    // 🌟 接口调用成功,100ms后更新所有相关消息的状态为已送达
    console.log('[Chat] 🎯 接口调用成功,准备更新消息状态')
    setTimeout(() => {
      const contentParts = content.split('\n') // 合并的消息用换行符分隔
      contentParts.forEach(part => {
        const msgId = messageIdMap.value.get(part)
        if (msgId) {
          const msg = messages.value.find(m => m.id === msgId)
          if (msg) {
            msg.status = 'sent'
            console.log('[Chat] ✅ 更新消息状态为已送达:', msgId, '内容:', part.substring(0, 30))
          }
          // 清理映射
          messageIdMap.value.delete(part)
        }
      })
    }, 100)
    
    reply = res?.data?.content ?? ''
    const messageId = (res?.data as any)?.message_id
    const emotionFromBackend = String(res?.data?.emotion || '').toLowerCase().trim()
    console.log('[Chat] 🎭 提取到的情感值:', emotionFromBackend, '原始值:', res?.data?.emotion, 'Type:', typeof res?.data?.emotion)
    
    // 🎯 根据显示模式决定是否调用音频接口
    // 仅语音模式：需要音频（用于播放）+ 文本（用于转文本功能）
    // 仅文本模式：只需要文本，不调用音频接口
    if (displayMode.value === 'voice' && messageId && sessionId.value) {
      try {
        const audioRes = await sessionService.getAudio(sessionId.value, messageId)
        console.log('[Chat] 🎵 音频接口返回:', audioRes?.data)
        
        const audioType = String(audioRes?.data?.audio_type || '').toLowerCase()
        audioFormat = String(audioRes?.data?.audio_format || '').toLowerCase()
        const audioData = audioRes?.data?.audio_data
        
        mime = audioType || (audioFormat === 'wav' ? 'audio/wav' : (audioFormat === 'mp3' ? 'audio/mpeg' : ''))
        
        if (audioData && mime) {
          try { 
            audioUrl = createAudioUrl(audioData, mime) 
          } catch (e) {
            console.error('[Chat] 创建音频URL失败:', e)
          }
        }
      } catch (audioErr) {
        console.error('[Chat] 获取音频失败:', audioErr)
        // 音频获取失败不影响文本显示，继续执行
      }
    } else {
      console.log('[Chat] 📝 仅文本模式，跳过音频接口调用')
    }
    
    // 🎭 新增:50%概率触发情感响应
    let triggeredEmotion: string | null = null
    if (emotionFromBackend) {
      triggeredEmotion = triggerEmotionResponseWithProbability(emotionFromBackend, 0.5)
    }

    // 🎯 新增：使用分段显示
    const replyContent = reply || '（无返回内容）'
    await displaySegmentedMessage(replyContent, audioUrl, mime, audioFormat, triggeredEmotion)
    
  } catch (e: any) {
    isAgentTyping.value = false // 🎯 隐藏"正在输入"
    
    // 🌟 接口调用失败,更新所有相关消息的状态为失败
    console.log('[Chat] ❌ 接口调用失败,准备更新消息状态为失败')
    const contentParts = content.split('\n')
    contentParts.forEach(part => {
      const msgId = messageIdMap.value.get(part)
      if (msgId) {
        const msg = messages.value.find(m => m.id === msgId)
        if (msg) {
          msg.status = 'failed'
          console.log('[Chat] ⚠️ 更新消息状态为失败:', msgId)
        }
        // 清理映射
        messageIdMap.value.delete(part)
      }
    })
    
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(e, {
      operation: '发送消息',
      component: 'Chat'
    }, true) // 静默模式
    
    error.value = errorCode.message + (errorCode.action ? ` ${errorCode.action}` : '')
    
    // 失败时清理占位消息
    if (assistantTypingId.value) {
      const idx = messages.value.findIndex(m => m.id === assistantTypingId.value)
      if (idx !== -1) messages.value.splice(idx, 1)
      assistantTypingId.value = null
    }
    // 智能重试机制
    if (shouldRetry(e)) {
      setTimeout(() => {
        if (confirm('发送失败，是否重试？')) {
          // 重新发送最后一条消息
          const lastUserMsg = messages.value.filter(m => m.role === 'user').pop()
          if (lastUserMsg) {
            inputText.value = lastUserMsg.content
            sendMessage()
          }
        }
      }, 1000)
    }
  } finally {
    sending.value = false
  }
}

// 🎯 新增：处理历史消息，将长消息分段展示
function processHistoryMessages(rawMessages: ChatMessage[]): ChatMessage[] {
  const processed: ChatMessage[] = []
  
  // 🎯 读取设置：是否开启自动分段
  const enableSegment = localStorage.getItem('enable_message_segment') !== 'false'
  
  for (const msg of rawMessages) {
    // 用户消息直接保留
    if (msg.role === 'user') {
      processed.push(msg)
      continue
    }
    
    // Assistant 消息：根据设置决定是否分段
    if (enableSegment && msg.role === 'assistant' && msg.content && msg.content.length > 15) {
      const segments = splitMessage(msg.content)
      
      // 如果只有一段，直接保留原消息
      if (segments.length === 1) {
        processed.push(msg)
      } else {
        // 多段：创建多个消息气泡
        segments.forEach((seg, idx) => {
          const isLast = idx === segments.length - 1
          processed.push({
            ...msg,
            id: `${msg.id}_seg_${idx}`,
            content: seg.text,
            // 🎯 保存完整的原始内容（用于转文字功能）
            originalContent: msg.content,
            // 只有最后一段保留音频和情感
            audioUrl: isLast ? msg.audioUrl : undefined,
            audioType: isLast ? msg.audioType : undefined,
            audioFormat: isLast ? msg.audioFormat : undefined,
            emotion: isLast ? msg.emotion : undefined,
          })
        })
      }
    } else {
      // 短消息或其他类型直接保留
      processed.push(msg)
    }
  }
  
  return processed
}

// 🎯 新增：分段显示消息
async function displaySegmentedMessage(
  content: string,
  audioUrl?: string,
  audioType?: string,
  audioFormat?: string,
  emotion?: string | null
) {
  console.log('[Chat] 📨 开始分段显示消息，内容长度:', content.length)
  
  // 🎯 记录当前显示模式（用于所有分段）
  const currentMode = displayMode.value
  
  // 🎯 读取设置：是否开启自动分段
  const enableSegment = localStorage.getItem('enable_message_segment') !== 'false'
  
  // 使用分段器（如果开启）
  const segments = enableSegment && content.length > 15 
    ? splitMessage(content) 
    : [{ text: content, delay: 0, type: 'conclusion' as const }]
  console.log('[Chat] 📊 分段结果:', segments.length, '段', segments)
  
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const isLast = i === segments.length - 1
    
    // 🎯 不再使用固定延迟，而是等待上一段打字机完成
    // if (seg.delay > 0) {
    //   await new Promise(resolve => setTimeout(resolve, seg.delay))
    // }
    
    // 添加实际消息（不再使用typing气泡）
    const botMsg: ChatMessage = {
      id: `segment_${Date.now()}_${i}`,
      role: 'assistant',
      content: seg.text,
      timestamp: Date.now(),
      // 🎯 保存完整的原始内容（用于转文字功能）
      originalContent: content,
      // 只在最后一段显示音频
      audioUrl: isLast ? audioUrl : undefined,
      audioType: isLast ? audioType : undefined,
      audioFormat: isLast ? audioFormat : undefined,
      emotion: isLast ? emotion || undefined : undefined,
      displayMode: currentMode, // 🎯 记录消息创建时的显示模式
      // 🎯 初始化转文本相关字段
      showConvertedText: false,
      displayedText: '',
      isTyping: false,
      // 🎯 初始化打字机效果字段
      displayText: '', // 初始为空,打字机效果会逐步填充
    }
    const msgId = botMsg.id
    const msgIndex = messages.value.length // 记录即将插入的索引
    messages.value.push(botMsg)
    scrollToBottom()
    
    // 🎯 启动打字机效果并等待完成(速度20ms/字符)
    await nextTick() // 等待DOM更新
    console.log('[Chat] 📝 分段 #' + (i + 1) + ' 开始打字机效果...')
    await startTypingEffect(msgIndex, seg.text, 20) // 等待打字机完成
    console.log('[Chat] ✅ 分段 #' + (i + 1) + ' 打字机效果完成，准备下一段')
    
    // 🎯 自动语音转文本:如果开启了设置且是最后一段且有音频,自动展开文本
    if (isLast && audioUrl) {
      const autoConvert = localStorage.getItem('enable_auto_voice_to_text') === 'true'
      console.log('[Chat] 🎯 检查自动转文本:', { 
        isLast, 
        audioUrl, 
        currentMode, 
        autoConvert,
        msgId,
        originalContent: content
      })
      
      if (autoConvert) {
        // 延迟一下再触发,确保消息已渲染
        setTimeout(() => {
          console.log('[Chat] 🎯 准备触发自动转文本，消息ID:', msgId)
          // 🎯 通过 ID 查找消息，确保获取到数组中的实际引用
          const targetMsg = messages.value.find(m => m.id === msgId)
          if (targetMsg) {
            console.log('[Chat] 🎯 找到目标消息，开始转文本:', {
              id: targetMsg.id,
              hasAudioUrl: !!targetMsg.audioUrl,
              hasOriginalContent: !!targetMsg.originalContent,
              content: targetMsg.content
            })
            handleConvertToText(targetMsg, true) // 传入true表示强制显示
          } else {
            console.error('[Chat] ❌ 未找到目标消息:', msgId)
          }
        }, 300)
      }
    }
    
    // 触发 Live2D 动作(每段都触发,更自然)
    if (seg.text.trim()) {
      const cue = pickCue(seg.text)
      live2dRef.value?.playCue?.(cue)
    }
  }
  
  // 🎯 所有分段完成后，隐藏"正在输入"
  isAgentTyping.value = false
  
  console.log('[Chat] ✅ 分段显示完成')
}

// 判断是否应该重试
function shouldRetry(error: any): boolean {
  const errorMsg = error?.message || ''
  const retryableErrors = ['网络', 'timeout', '连接', '断开', 'failed']
  return retryableErrors.some(keyword => errorMsg.includes(keyword))
}

// 重试最后的操作
function retryLastAction() {
  // 重新发送最后一条用户消息
  const lastUserMsg = messages.value.filter(m => m.role === 'user').pop()
  if (lastUserMsg) {
    inputText.value = lastUserMsg.content
    nextTick(() => {
      sendMessage()
    })
  }
}

// 处理输入框快捷键
function handleKeydown(event: KeyboardEvent) {
  // Enter 发送消息（Shift+Enter 换行）
  if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault()
    if (canSend.value) {
      sendMessage()
    }
  }
  
  // Ctrl+L 清空输入
  if (event.key === 'l' && event.ctrlKey) {
    event.preventDefault()
    inputText.value = ''
    clearDraft()
  }
  
  // 上箭头恢复上一条消息
  if (event.key === 'ArrowUp' && !inputText.value.trim()) {
    const lastUserMsg = messages.value.filter(m => m.role === 'user').pop()
    if (lastUserMsg) {
      inputText.value = lastUserMsg.content
    }
  }
}

onMounted(async () => {
  // 从本地存储读取会话与Agent信息
  sessionId.value = localStorage.getItem('current_session_id')
  agentId.value = localStorage.getItem('current_agent_id')
  await loadAgentName()
  // 进入页面：刷新一次情感
  try { live2dRef.value?.refreshEmotionOnce?.() } catch {}

  // 加载历史消息（如果有会话）
  if (sessionId.value) {
    try {
      const res = await sessionService.getMessages(sessionId.value)
      const rawMessages = Array.isArray(res.data) ? res.data : []
      
      // 🎯 处理历史消息：将长的 assistant 消息分段展示
      messages.value = processHistoryMessages(rawMessages)
      
      scrollToBottom()
      // 初始空闲动作
      live2dRef.value?.playCue?.('idle')
      // 载入历史后再刷新一次情感（兜底）
      try { live2dRef.value?.refreshEmotionOnce?.() } catch {}
    } catch (e: any) {
      error.value = e?.message || '加载历史消息失败'
    }
  }
  // 初始判断并监听窗口大小，确保移动端布局实时切换
  try {
    updateIsMobile()
    window.addEventListener('resize', updateIsMobile)
  } catch {}
  // 绑定消息区滚动监听
  nextTick(() => {
    const el = messagesEl.value
    if (el) {
      el.addEventListener('scroll', handleScroll)
    }
  })
  
  // 点击外部关闭输入菜单和emoji选择器
  const handleClickOutside = (e: MouseEvent) => {
    if (inputDropdownEl.value && !inputDropdownEl.value.contains(e.target as Node)) {
      closeInputMenu()
    }
    if (emojiPickerEl.value && !emojiPickerEl.value.contains(e.target as Node)) {
      showEmojiPicker.value = false
    }
  }
  document.addEventListener('click', handleClickOutside)
  onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside)
  })
})

onUnmounted(() => {
  try { window.removeEventListener('resize', updateIsMobile) } catch {}
  const el = messagesEl.value
  if (el) {
    el.removeEventListener('scroll', handleScroll)
  }
  
  // 🎯 清理定时器
  if (sendTimer) {
    clearTimeout(sendTimer)
    sendTimer = null
    console.log('[Chat] 🧹 组件卸载: 清理发送定时器')
  }
  if (inputMonitorTimer) {
    clearTimeout(inputMonitorTimer)
    inputMonitorTimer = null
    console.log('[Chat] 🧹 组件卸载: 清理输入监听定时器')
  }
  
  if (pendingMessages.value.length > 0) {
    console.warn('[Chat] ⚠️ 组件卸载时仍有', pendingMessages.value.length, '条待发送消息未发送')
  }
})

// 当消息列表发生变化时，捕捉最新的助手回复触发 Live2D
watch(messages, (list) => {
  const last = list[list.length - 1]
  if (last && last.role === 'assistant' && !last.typing) {
    const cue = pickCue(last.content)
    live2dRef.value?.playCue?.(cue)
    // 每次对话后刷新一次情感
    try { live2dRef.value?.refreshEmotionOnce?.() } catch {}
  }
}, { deep: true })

function pickCue(text: string): 'talk' | 'think' | 'happy' {
  const t = (text || '').toLowerCase()
  if (/[?？]/.test(t)) return 'think'
  if (/[!！]/.test(t) || /(太棒|好耶|哈哈|开心)/.test(t)) return 'happy'
  return 'talk'
}

/**
 * 50%概率触发情感响应
 * @param emotion 后端返回的情感类型
 * @param probability 触发概率(0-1),默认0.5
 * @returns 返回触发的情感分类,未触发返回null
 */
function triggerEmotionResponseWithProbability(emotion: string, probability: number = 0.5): string | null {
  // 随机判断是否触发
  const shouldTrigger = Math.random() < probability
  
  if (!shouldTrigger) {
    console.log(`[Chat] 🎭 情感响应跳过 (概率: ${(probability * 100).toFixed(0)}%, 情感: ${emotion})`)
    return null
  }
  
  // 情感类型映射到分类(后端返回10种标准情感)
  const EMOTION_CATEGORY_MAP: Record<string, string> = {
    // 开心类
    'happy': 'happy',      // 开心 -> 眯眼表情
    'excited': 'happy',    // 兴奋 -> 眯眼表情
    
    // 伤心类
    'sad': 'sad',          // 伤心 -> 哭哭 + 对手指
    
    // 愤怒类
    'angry': 'angry',      // 愤怒 -> 黑脸 + 叉腰
    
    // 红脸类
    'surprise': 'blush',   // 惊讶 -> 脸红 + 对手指
    
    // 平静类(不触发情感响应)
    'calm': 'neutral',     // 平静 -> 保持待机
    'neutral': 'neutral',  // 中性 -> 保持待机
    
    // 其他负面情感 -> 伤心类
    'fear': 'sad',         // 恐惧 -> 哭哭 + 对手指
    'disgust': 'sad',      // 厌恶 -> 哭哭 + 对手指
    'confused': 'sad'      // 困惑 -> 哭哭 + 对手指
  }
  
  const category = EMOTION_CATEGORY_MAP[emotion] || 'neutral'
  
  // 平静类情感保持默认待机状态,不触发
  if (category === 'neutral') {
    console.log(`[Chat] 🎭 平静类情感,保持待机状态 (情感: ${emotion})`)
    return null
  }
  
  console.log(`[Chat] 🎭 触发对话情感响应 (概率: ${(probability * 100).toFixed(0)}%, 情感: ${emotion} -> ${category})`)
  
  // 🆕 使用新API: playDialogEmotion (临时播放,不改变AI主要情感)
  try {
    live2dRef.value?.playDialogEmotion?.(category)
  } catch (e) {
    console.error('[Chat] 播放对话情感失败:', e)
  }
  
  return category
}

function onAudioPlay(el: HTMLAudioElement, messageId: string) {
  try { 
    live2dRef.value?.attachAudioElement?.(el) 
    
    // 🎯 优先使用消息保存的对话情感,没有则使用AI主要情感(兜底)
    const message = messages.value.find(m => m.id === messageId)
    let category = null
    
    if (message?.emotion) {
      // 使用对话情感(50%触发时保存的)
      category = message.emotion
      console.log(`[Chat] 🎵 使用对话情感: ${category}`)
    } else {
      // 兜底:使用AI主要情感
      category = live2dRef.value?.getCurrentEmotionCategory?.()
      console.log(`[Chat] 🎵 使用AI主要情感: ${category}`)
      
      // 💾 保存实际使用的情感到消息对象,确保onAudioEnded时能获取到相同的情感
      if (message && category) {
        message.emotion = category
        console.log(`[Chat] 💾 保存播放时情感: ${category}`)
      }
    }
    
    // 🎯 直接获取情感响应配置(不调用setEmotionCategory,避免重置表情)
    const emotionResponse = live2dRef.value?.getEmotionResponse?.(category)
    
    if (emotionResponse && emotionResponse.gesture) {
      // 如果有手势,播放组合动作(不自动释放)
      live2dRef.value?.playEmotionAction?.(
        emotionResponse.expression, 
        undefined, 
        emotionResponse.gesture, 
        false
      )
      console.log(`[Chat] 🎵 音频播放开始 - 情感: ${category}, 表情: ${emotionResponse.expression}, 手势: ${emotionResponse.gesture}`)
    } else {
      // 无手势,仅播放表情
      // 如果定义了playExpression,使用播放时专用表情(如开心类的眯眼)
      const targetExpression = emotionResponse?.playExpression || emotionResponse?.expression
      if (targetExpression && targetExpression !== 'default') {
        live2dRef.value?.playExpression?.(targetExpression, 0)
        console.log(`[Chat] 🎵 音频播放开始 - 情感: ${category}, 表情: ${targetExpression}`)
      }
    }
  } catch (e) {
    console.error('[Chat] 播放情感动作失败:', e)
  }
  
  // 记录当前播放的音频消息ID
  currentlyPlayingAudio.value = messageId
}

function onAudioPause(el: HTMLAudioElement, messageId: string) {
  try { live2dRef.value?.detachAudioElement?.(el) } catch {}
  
  // 清除当前播放状态
  if (currentlyPlayingAudio.value === messageId) {
    currentlyPlayingAudio.value = null
  }
}

function onAudioEnded(el: HTMLAudioElement, messageId: string) {
  try { 
    live2dRef.value?.detachAudioElement?.(el) 
    
    // 🎯 优先使用消息保存的对话情感(与onAudioPlay保持一致)
    const message = messages.value.find(m => m.id === messageId)
    let category = null
    
    if (message?.emotion) {
      category = message.emotion
    } else {
      category = live2dRef.value?.getCurrentEmotionCategory?.()
    }
    
    // 🎯 直接获取情感响应配置
    const emotionResponse = live2dRef.value?.getEmotionResponse?.(category)
    
    if (emotionResponse && emotionResponse.gesture) {
      // 释放手势动画
      live2dRef.value?.releaseEmotionAction?.(emotionResponse.gesture, undefined)
      console.log(`[Chat] 🎵 音频结束 - 释放手势: ${emotionResponse.gesture}, 保持表情: ${emotionResponse.keepExpression}`)
    } else {
      // 开心类情感:恢复默认表情
      if (!emotionResponse?.keepExpression) {
        live2dRef.value?.resetExpression?.()
        console.log(`[Chat] 🎵 音频结束 - 恢复默认表情`)
      }
    }
  } catch (e) {
    console.error('[Chat] 释放情感动作失败:', e)
  }
  
  // 清除当前播放状态
  if (currentlyPlayingAudio.value === messageId) {
    currentlyPlayingAudio.value = null
  }
}

function onAudioTimeUpdate(_data: { currentTime: number; duration: number }) {
  // 可以在这里添加音频播放进度的实时更新逻辑
  // 例如：显示播放进度、同步字幕等
}

function onCollapseChange(collapsed: boolean) {
  sideCollapsed.value = collapsed
}

// 🎯 摸头事件处理
function onHeadPat() {
  console.log('[Chat] 🤗 收到摸头事件,发送特殊消息')
  // 发送消息: content 是"用户摸了摸你的头", displayText 是"摸一摸"
  sendMessage('用户摸了摸你的头', '摸一摸')
}

function expandSide() {
  sideCollapsed.value = false
  try { live2dRef.value?.setVisible?.(true) } catch {}
}

function collapseSide() {
  sideCollapsed.value = true
  try { live2dRef.value?.setVisible?.(false) } catch {}
}
</script>

<style scoped>
/* ========== 包裹层:提供主题背景和动画容器 ========== */
.chat-page-wrapper {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden; /* 🎯 关键:禁止外层滚动 */
  /* 渐变背景 */
  background: linear-gradient(135deg, 
    #f8f9fa 0%, 
    #fef5f8 50%, 
    #f5f7fa 100%
  );
}

/* ✨ 玻璃拟态装饰背景层 */
.glass-decorative-bg {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

/* 浮动光球 */
.floating-orbs {
  position: absolute;
  width: 100%;
  height: 100%;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.4;
  animation: orbFloat 20s infinite ease-in-out;
}

.orb-1 {
  width: 400px;
  height: 400px;
  top: -100px;
  left: -100px;
  background: radial-gradient(circle, 
    rgba(186, 143, 255, 0.3), 
    rgba(186, 143, 255, 0.05)
  );
  animation-delay: 0s;
}

.orb-2 {
  width: 350px;
  height: 350px;
  bottom: -80px;
  right: -80px;
  background: radial-gradient(circle, 
    rgba(255, 179, 230, 0.28), 
    rgba(255, 179, 230, 0.05)
  );
  animation-delay: -7s;
}

.orb-3 {
  width: 300px;
  height: 300px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, 
    rgba(201, 160, 255, 0.25), 
    rgba(201, 160, 255, 0.05)
  );
  animation-delay: -14s;
}

@keyframes orbFloat {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  25% {
    transform: translate(30px, -30px) scale(1.1);
  }
  50% {
    transform: translate(-20px, 20px) scale(0.9);
  }
  75% {
    transform: translate(25px, 25px) scale(1.05);
  }
}

/* 渐变光晕 */
.gradient-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.25;
  animation: glowPulse 8s infinite ease-in-out;
}

.gradient-glow-1 {
  width: 500px;
  height: 500px;
  top: 20%;
  right: 10%;
  background: radial-gradient(circle, 
    rgba(186, 143, 255, 0.2), 
    transparent
  );
}

.gradient-glow-2 {
  width: 450px;
  height: 450px;
  bottom: 15%;
  left: 15%;
  background: radial-gradient(circle, 
    rgba(255, 179, 230, 0.18), 
    transparent
  );
  animation-delay: -4s;
}

@keyframes glowPulse {
  0%, 100% {
    opacity: 0.2;
    transform: scale(1);
  }
  50% {
    opacity: 0.35;
    transform: scale(1.1);
  }
}

/* 网格叠加 */
.grid-overlay {
  position: absolute;
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(186, 143, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(186, 143, 255, 0.03) 1px, transparent 1px);
  background-size: 40px 40px;
  animation: gridSlide 30s linear infinite;
  opacity: 0.5;
}

@keyframes gridSlide {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 40px 40px;
  }
}

/* 🌟 流光效果 */
.streaming-lights {
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.light-beam {
  position: absolute;
  width: 2px;
  height: 100%;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(186, 143, 255, 0.6) 50%,
    transparent 100%
  );
  filter: blur(2px);
  animation: streamDown 4s linear infinite;
}

.light-beam-1 {
  left: 20%;
  animation-delay: 0s;
  opacity: 0.7;
}

.light-beam-2 {
  left: 50%;
  animation-delay: 1.3s;
  opacity: 0.5;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(255, 179, 230, 0.6) 50%,
    transparent 100%
  );
}

.light-beam-3 {
  left: 80%;
  animation-delay: 2.6s;
  opacity: 0.6;
}

@keyframes streamDown {
  0% {
    transform: translateY(-100%);
  }
  100% {
    transform: translateY(100%);
  }
}

/* 赛博背景层 */
.cyber-bg-layer {
  position: fixed !important;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  pointer-events: none;
}

/* ========== 内容层 ========== */
.chat-page {
  position: relative;
  padding: 16px;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden; /* 🎯 关键:禁止内容层滚动 */
  /* 内容在背景之上 */
  z-index: 1;
  /* 移除默认背景,让赛博背景透出 */
  background: transparent;
}

/* ========== 主题切换动画(仅限当前页面) ========== */
.chat-page-wrapper.theme-changing {
  animation: themeFlash 0.7s ease-out;
}

@keyframes themeFlash {
  0% {
    filter: brightness(1);
  }
  15% {
    filter: brightness(1.5) saturate(0.3);
  }
  30% {
    filter: brightness(0.5) hue-rotate(180deg) contrast(1.3);
  }
  45% {
    filter: brightness(1.3) saturate(1.5);
  }
  60% {
    filter: brightness(0.8) hue-rotate(-90deg);
  }
  75% {
    filter: brightness(1.2) contrast(1.1);
  }
  100% {
    filter: brightness(1);
  }
}

/* 扫描线效果 */
.chat-page-wrapper.theme-changing::after {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(
    0deg,
    rgba(138, 43, 226, 0.1) 0px,
    transparent 2px,
    transparent 4px
  );
  z-index: 999999;
  pointer-events: none;
  animation: scanLines 0.7s linear;
}

@keyframes scanLines {
  0% {
    opacity: 0;
    transform: translateY(-100%);
  }
  50% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
    transform: translateY(100%);
  }
}

/* 脉冲波效果 */
.chat-page-wrapper.theme-changing::before {
  content: '';
  position: fixed;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(138, 43, 226, 0.6) 0%,
    rgba(0, 217, 255, 0.3) 50%,
    transparent 100%
  );
  z-index: 999998;
  pointer-events: none;
  animation: pulseWave 0.7s ease-out;
}

@keyframes pulseWave {
  0% {
    width: 0;
    height: 0;
    margin-left: 0;
    margin-top: 0;
    opacity: 0;
  }
  30% {
    opacity: 0.8;
  }
  100% {
    width: 200vw;
    height: 200vw;
    margin-left: -100vw;
    margin-top: -100vw;
    opacity: 0;
  }
}

/* ========== 赛博朋克主题样式 ========== */
/* 移除.chat-page的背景色,改为完全依赖CyberBackground组件 */
.chat-page-wrapper.cyber-theme {
  /* 背景由CyberBackground组件提供,这里不设置背景 */
}

.cyber-theme .section-title {
  color: #00d9ff;
  text-shadow: 
    0 0 10px rgba(0, 217, 255, 0.5),
    0 0 20px rgba(138, 43, 226, 0.3);
  animation: cyberGlow 2s ease-in-out infinite alternate;
}

@keyframes cyberGlow {
  from {
    text-shadow: 
      0 0 10px rgba(0, 217, 255, 0.5),
      0 0 20px rgba(138, 43, 226, 0.3);
  }
  to {
    text-shadow: 
      0 0 20px rgba(0, 217, 255, 0.8),
      0 0 30px rgba(138, 43, 226, 0.5),
      0 0 40px rgba(147, 112, 219, 0.3);
  }
}

.cyber-theme .card {
  background: linear-gradient(
    160deg,
    rgba(26, 26, 46, 0.85) 0%,
    rgba(22, 33, 62, 0.75) 100%
  );
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: 
    0 0 20px rgba(138, 43, 226, 0.2),
    inset 0 0 30px rgba(0, 217, 255, 0.05);
  backdrop-filter: blur(20px);
}

.cyber-theme .chat-header {
  background: linear-gradient(
    180deg,
    rgba(138, 43, 226, 0.15) 0%,
    rgba(0, 217, 255, 0.1) 100%
  );
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: 0 0 15px rgba(138, 43, 226, 0.2);
}

.cyber-theme .chat-title h3 {
  color: #00d9ff;
  text-shadow: 0 0 10px rgba(0, 217, 255, 0.6);
}

.cyber-theme .chat-subtitle {
  color: #9d7bff;
}

.cyber-theme .chat-subtitle code {
  background: rgba(138, 43, 226, 0.2);
  border: 1px solid rgba(138, 43, 226, 0.4);
  color: #ba8fff;
  padding: 2px 6px;
  border-radius: 4px;
}

.cyber-theme .ai-watermark-inline {
  color: rgba(0, 255, 255, 0.4);
  text-shadow: 0 0 8px rgba(0, 255, 255, 0.3);
}

.cyber-theme .btn-outline {
  border-color: rgba(138, 43, 226, 0.5);
  color: #ba8fff;
  background: rgba(138, 43, 226, 0.1);
  box-shadow: 0 0 10px rgba(138, 43, 226, 0.2);
  transition: all 0.3s ease;
}

.cyber-theme .btn-outline:hover {
  border-color: #ba8fff;
  color: #00d9ff;
  background: rgba(138, 43, 226, 0.25);
  box-shadow: 0 0 20px rgba(138, 43, 226, 0.4);
  transform: translateY(-2px);
}

.cyber-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.cyber-theme .cyber-toggle-btn {
  animation: pulseGlow 2s ease-in-out infinite;
}

@keyframes pulseGlow {
  0%, 100% {
    box-shadow: 0 0 10px rgba(138, 43, 226, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(138, 43, 226, 0.6);
  }
}

.cyber-theme .chat-messages {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 46, 0.6) 0%,
    rgba(22, 33, 62, 0.4) 100%
  );
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: 
    inset 0 0 20px rgba(0, 217, 255, 0.05),
    0 4px 16px rgba(0, 0, 0, 0.3);
}

/* 赛博主题下的AI生成水印 */
.cyber-theme .chat-messages::before {
  color: rgba(0, 255, 255, 0.25);
  text-shadow: 0 0 8px rgba(0, 255, 255, 0.4);
}

.cyber-theme .chat-messages::-webkit-scrollbar-track {
  background: rgba(26, 26, 46, 0.8);
}

.cyber-theme .chat-messages::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #ba8fff, #8a2be2);
  box-shadow: 0 0 6px rgba(138, 43, 226, 0.5);
}

.cyber-theme .chat-message.me .bubble {
  background: linear-gradient(
    160deg,
    rgba(0, 217, 255, 0.25) 0%,
    rgba(100, 149, 237, 0.15) 100%
  );
  border-color: rgba(0, 217, 255, 0.4);
  /* 左侧代码线条 */
  border-left: 3px solid rgba(0, 217, 255, 0.6);
  box-shadow: 
    0 0 15px rgba(0, 217, 255, 0.2),
    inset 3px 0 8px rgba(0, 217, 255, 0.15);
  padding-left: 16px;
}

.cyber-theme .chat-message.me .bubble::after {
  border-left-color: rgba(0, 217, 255, 0.4);
}

.cyber-theme .chat-message.bot .bubble {
  background: linear-gradient(
    160deg,
    rgba(138, 43, 226, 0.25) 0%,
    rgba(147, 112, 219, 0.15) 100%
  );
  border-color: rgba(138, 43, 226, 0.4);
  /* 左侧代码线条 */
  border-left: 3px solid rgba(138, 43, 226, 0.6);
  box-shadow: 
    0 0 15px rgba(138, 43, 226, 0.2),
    inset 3px 0 8px rgba(138, 43, 226, 0.15);
  padding-left: 16px;
}

.cyber-theme .chat-message.bot .bubble::before {
  border-right-color: rgba(138, 43, 226, 0.4);
}

.cyber-theme .bubble p {
  color: #e0e0ff;
  /* 伪代码样式 */
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
  letter-spacing: 0.3px;
  /* 文字换行处理 */
  word-wrap: break-word;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  margin: 0;
}

/* 伪代码前缀符号 */
.cyber-theme .chat-message.me .bubble p::before {
  content: '> ';
  color: rgba(0, 217, 255, 0.8);
  font-weight: bold;
  margin-right: 4px;
}

.cyber-theme .chat-message.bot .bubble p::before {
  content: '>> ';
  color: rgba(138, 43, 226, 0.8);
  font-weight: bold;
  margin-right: 4px;
}

.cyber-theme .bubble .meta {
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.5px;
}

.cyber-theme .chat-input {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 46, 0.9) 0%,
    rgba(22, 33, 62, 0.85) 100%
  );
  border-top: 1px solid rgba(138, 43, 226, 0.4);
  box-shadow: 0 -4px 20px rgba(138, 43, 226, 0.2);
}

.cyber-theme .form-textarea {
  background: rgba(26, 26, 46, 0.95);
  border-color: rgba(138, 43, 226, 0.5);
  /* 深紫色文字 */
  color: #9d7bff;
  font-weight: 500;
  box-shadow: inset 0 0 10px rgba(0, 217, 255, 0.1);
  /* 等宽字体 */
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  letter-spacing: 0.3px;
  /* 紫色辉光效果 */
  text-shadow: 0 0 8px rgba(138, 43, 226, 0.4);
}

.cyber-theme .form-textarea::placeholder {
  color: #7b68ee;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  opacity: 0.6;
}

.cyber-theme .form-textarea:focus {
  border-color: #ba8fff;
  box-shadow: 
    0 0 0 3px rgba(138, 43, 226, 0.3),
    inset 0 0 15px rgba(0, 217, 255, 0.15);
  background: rgba(26, 26, 46, 0.98);
  /* 聚焦时稍亮 */
  color: #ba8fff;
  text-shadow: 0 0 12px rgba(138, 43, 226, 0.6);
}

/* 赛博主题字符计数器 */
.cyber-theme .char-counter {
  background: rgba(26, 26, 46, 0.9);
  color: #9d7bff;
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: 0 0 10px rgba(138, 43, 226, 0.2);
}
.cyber-theme .char-counter.char-limit {
  background: rgba(138, 43, 226, 0.2);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.5);
  box-shadow: 0 0 15px rgba(255, 107, 107, 0.3);
}

.cyber-theme .send-btn.btn-primary {
  background: linear-gradient(135deg, #8a2be2 0%, #ba8fff 100%);
  box-shadow: 
    0 4px 15px rgba(138, 43, 226, 0.4),
    0 0 20px rgba(138, 43, 226, 0.3);
}

.cyber-theme .send-btn.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #9d4edd 0%, #c9a0ff 100%);
  box-shadow: 
    0 6px 20px rgba(138, 43, 226, 0.6),
    0 0 30px rgba(138, 43, 226, 0.4);
  transform: translateY(-2px);
}

.cyber-theme .chat-resizer {
  background: linear-gradient(
    180deg,
    rgba(138, 43, 226, 0.3) 0%,
    rgba(0, 217, 255, 0.2) 100%
  );
  border-left: 1px solid rgba(138, 43, 226, 0.5);
  border-right: 1px solid rgba(0, 217, 255, 0.3);
  box-shadow: 
    inset 0 0 10px rgba(138, 43, 226, 0.2),
    0 0 15px rgba(138, 43, 226, 0.15);
}

.cyber-theme .chat-resizer::before {
  background: linear-gradient(180deg, #ba8fff 0%, #00d9ff 100%);
  box-shadow: 
    0 0 0 1px rgba(138, 43, 226, 0.6) inset,
    0 0 10px rgba(138, 43, 226, 0.5);
}

.cyber-theme .dropdown-menu {
  background: rgba(26, 26, 46, 0.95);
  border-color: rgba(138, 43, 226, 0.5);
  box-shadow: 
    0 4px 20px rgba(138, 43, 226, 0.3),
    0 0 30px rgba(0, 217, 255, 0.2);
  backdrop-filter: blur(20px);
}

.cyber-theme .dropdown-item {
  color: #e0e0ff;
}

.cyber-theme .dropdown-item:hover {
  background: rgba(138, 43, 226, 0.3);
  box-shadow: inset 0 0 10px rgba(0, 217, 255, 0.2);
}

.cyber-theme .mobile-live2d {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 46, 0.7) 0%,
    rgba(22, 33, 62, 0.6) 100%
  );
  border: 1px solid rgba(138, 43, 226, 0.4);
  box-shadow: 
    0 0 20px rgba(138, 43, 226, 0.2),
    inset 0 0 30px rgba(0, 217, 255, 0.05);
}

/* Emoji选择器样式 */
.emoji-picker-container {
  position: relative;
  z-index: 1000;
}

.emoji-btn {
  min-width: 44px;
  height: 44px;
  padding: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: all 0.2s ease;
}

.emoji-btn:hover {
  color: var(--primary-purple);
  transform: scale(1.05);
}

.emoji-picker-panel {
  position: absolute;
  bottom: calc(100% + 12px);
  right: 0;
  background: #fff;
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.12);
  width: 320px;
  max-width: 90vw;
  max-height: 360px;
  z-index: 1001;
  overflow: hidden;
  animation: emojiPanelIn 0.2s ease-out;
}

@keyframes emojiPanelIn {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.emoji-picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  font-weight: 600;
  font-size: 14px;
}

.close-emoji-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-emoji-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(1.05);
}

.emoji-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
  padding: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.emoji-grid::-webkit-scrollbar {
  width: 6px;
}

.emoji-grid::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
}

.emoji-grid::-webkit-scrollbar-thumb {
  background: rgba(186, 143, 255, 0.3);
  border-radius: 3px;
}

.emoji-grid::-webkit-scrollbar-thumb:hover {
  background: rgba(186, 143, 255, 0.5);
}

.emoji-item {
  width: 100%;
  aspect-ratio: 1;
  border: none;
  background: transparent;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.15s ease;
}

.emoji-item:hover {
  background: rgba(186, 143, 255, 0.1);
  transform: scale(1.15);
}

.emoji-item:active {
  transform: scale(1.05);
}

/* 赛博主题emoji选择器 */
.cyber-theme .emoji-picker-panel {
  background: rgba(26, 26, 46, 0.95);
  border-color: rgba(138, 43, 226, 0.5);
  box-shadow: 
    0 8px 32px rgba(138, 43, 226, 0.3),
    0 0 40px rgba(0, 217, 255, 0.15);
  backdrop-filter: blur(20px);
}

.cyber-theme .emoji-picker-header {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.8), rgba(100, 149, 237, 0.7));
  color: #00d9ff;
  text-shadow: 0 0 10px rgba(0, 217, 255, 0.6);
}

.cyber-theme .emoji-grid::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #ba8fff, #8a2be2);
  box-shadow: 0 0 6px rgba(138, 43, 226, 0.5);
}

.cyber-theme .emoji-item:hover {
  background: rgba(138, 43, 226, 0.2);
  box-shadow: 0 0 12px rgba(0, 217, 255, 0.2);
}

/* ========== 主题切换动画 ========== */
:global(body.theme-changing) {
  animation: themeTransition 0.7s ease-out;
}

@keyframes themeTransition {
  0% {
    filter: brightness(1);
  }
  20% {
    filter: brightness(1.3) saturate(0.5);
  }
  40% {
    filter: brightness(0.7) hue-rotate(30deg);
  }
  60% {
    filter: brightness(1.2) contrast(1.2);
  }
  80% {
    filter: brightness(0.9);
  }
  100% {
    filter: brightness(1);
  }
}

:global(body.theme-changing::before) {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(
    circle at center,
    rgba(138, 43, 226, 0.3) 0%,
    transparent 70%
  );
  z-index: 9999;
  pointer-events: none;
  animation: scanEffect 0.7s ease-out;
}

@keyframes scanEffect {
  0% {
    opacity: 0;
    transform: translateY(-100%);
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(100%);
  }
}

/* ========== 原有基础样式保持不变 ========== */

.card {
  /* 🎨 玻璃拟态效果 */
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.7) 0%, 
    rgba(255, 255, 255, 0.5) 100%
  );
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 20px;
  box-shadow: 
    0 8px 32px rgba(186, 143, 255, 0.15),
    0 4px 16px rgba(0, 0, 0, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
  padding: 16px;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  height: auto;
  min-height: 0;
  overflow: hidden;
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  z-index: 1;
}

/* 卡片装饰元素 */
.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, 
    rgba(186, 143, 255, 0.6), 
    rgba(255, 179, 230, 0.6)
  );
  border-radius: 20px 20px 0 0;
}

.card::after {
  content: '';
  position: absolute;
  top: -100px;
  right: -100px;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, 
    rgba(186, 143, 255, 0.1), 
    transparent 70%
  );
  border-radius: 50%;
  pointer-events: none;
}

.section-title {
  margin: 0 0 8px 2px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.2px;
  color: var(--text-primary);
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  background: linear-gradient(180deg, rgba(255,255,255,0.65), rgba(255,255,255,0.45));
  border: 1px solid rgba(255,255,255,0.35);
  border-radius: 12px;
  padding: 10px 12px;
}

.chat-title h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

/* 🌟 在线状态指示器 */
.agent-name-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.online-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.online-status.online {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
  animation: statusPulse 2s ease-in-out infinite;
}

.online-status.online .status-dot {
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.6);
}

@keyframes statusPulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.6;
    transform: scale(0.85);
  }
}

.status-text {
  font-weight: 500;
}

.chat-subtitle {
  margin: 4px 0 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.ai-watermark-inline {
  font-size: 11px;
  font-weight: 500;
  color: rgba(0, 0, 0, 0.25);
  letter-spacing: 0.5px;
}

.chat-actions { display: flex; gap: 8px; }
.chat-actions .btn { border-radius: 10px; }
.chat-actions .icon-btn { min-width: 36px; }

.chat-container {
  display: flex;
  gap: 12px;
  position: relative;
  align-items: stretch;
  padding: 6px 12px 6px 6px; /* 右侧留出内边距，避免与父容器圆角重叠 */
  flex: 1 1 auto;
  height: auto;
  min-height: 0;
  overflow: visible; /* 改为 visible，避免裁剪右侧圆角 */
}

.chat-container.no-side .chat-resizer,
.chat-container.no-side .chat-side {
  display: none;
}

.chat-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 0;
}

.chat-side {
  height: auto;
  max-height: none;
  align-self: stretch;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: 12px; /* 子容器也设置圆角，避免直角覆盖父容器 */
  /* 关键：右侧留空隙，避免与.card右边框有合适间距 */
  margin-right: 8px;
  flex: 0 0 calc(42.7% - 8px);   /* 减去右侧边距 */
}
.chat-side > * { height: 100%; box-sizing: border-box; }

/* 额外包裹层，确保右侧圆角裁剪一定生效 */
.live2d-clip {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  overflow: hidden;
  /* 双保险：在某些 GPU/transform 情况下 clip-path 更稳定 */
  clip-path: inset(0 round 12px);
  /* 关键：左右留出对称间距，右侧12px与左侧保持一致 */
  padding: 0 18px 0 0;
  box-sizing: border-box;
}

.chat-resizer {
  width: 12px;
  cursor: col-resize;
  /* 🎨 玻璃拟态效果 */
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.7), 
    rgba(255, 255, 255, 0.5)
  );
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-left: 1.5px solid rgba(255, 255, 255, 0.8);
  border-right: 1.5px solid rgba(186, 143, 255, 0.2);
  border-radius: 10px;
  box-shadow: 
    0 2px 12px rgba(186, 143, 255, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  align-self: stretch;
  z-index: 14;
  position: relative;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.chat-resizer:hover { 
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.85), 
    rgba(255, 255, 255, 0.65)
  );
  box-shadow: 
    0 4px 16px rgba(186, 143, 255, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}
.chat-resizer::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 4px;
  height: 32px;
  border-radius: 2px;
  background: linear-gradient(180deg, #ba8fff, #ffb3e6);
  box-shadow: 
    0 0 0 1px rgba(255,255,255,0.8) inset, 
    0 2px 8px rgba(186,143,255,0.3);
}
/* 拖拽按下态：稍微加深对比以强化反馈 */
.chat-resizer:active { 
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.95), 
    rgba(255, 255, 255, 0.75)
  );
  box-shadow: 
    0 2px 8px rgba(186, 143, 255, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}

/* 通过 v-if 直接移除侧栏，无需 collapsed 样式 */

.chat-messages {
  /* 🎨 增强版玻璃拟态 - 多层次纹理 */
  background: 
    /* 微妙的光点装饰 */
    radial-gradient(circle at 10% 20%, rgba(255, 245, 250, 0.6) 0%, transparent 50%),
    radial-gradient(circle at 90% 80%, rgba(245, 240, 255, 0.5) 0%, transparent 50%),
    /* 主渐变背景 */
    linear-gradient(135deg, 
      rgba(255, 255, 255, 0.75) 0%, 
      rgba(255, 250, 252, 0.6) 50%,
      rgba(250, 245, 255, 0.65) 100%
    );
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.5);
  border-radius: 18px;
  padding: 20px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  box-shadow: 
    0 4px 24px rgba(0, 0, 0, 0.06),
    0 8px 32px rgba(186, 143, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  position: relative;
}

/* 虚拟滚动优化 */
.chat-messages::-webkit-scrollbar {
  width: 8px;
}
.chat-messages::-webkit-scrollbar-track {
  background: linear-gradient(to bottom, 
    rgba(255, 230, 245, 0.3), 
    rgba(240, 230, 255, 0.3)
  );
  border-radius: 4px;
  margin: 4px 0;
}
.chat-messages::-webkit-scrollbar-thumb {
  background: linear-gradient(to bottom, 
    rgba(255, 153, 204, 0.5), 
    rgba(186, 143, 255, 0.5)
  );
  border-radius: 4px;
  transition: background 0.3s ease;
}
.chat-messages::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(to bottom, 
    rgba(255, 153, 204, 0.7), 
    rgba(186, 143, 255, 0.7)
  );
}

/* 加载更多指示器 */
.load-more-indicator {
  text-align: center;
  padding: 1rem;
  color: #6b7280;
  font-size: 0.9rem;
}

.load-more-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-right: 0.5rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.chat-message {
  display: flex;
  margin: 10px 0;
  /* 🎬 消息入场动画 */
  animation: messageSlideIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

@keyframes messageSlideIn {
  0% {
    opacity: 0;
    transform: translateY(12px) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.chat-message.me { justify-content: flex-end; }
.chat-message.bot { justify-content: flex-start; }

.bubble {
  position: relative;
  max-width: 70%;
  /* 🎨 玻璃拟态气泡 */
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.9) 0%, 
    rgba(255, 250, 255, 0.85) 100%
  );
  backdrop-filter: blur(15px) saturate(150%);
  -webkit-backdrop-filter: blur(15px) saturate(150%);
  border: 2px solid rgba(186, 143, 255, 0.25);
  border-radius: 18px;
  padding: 14px 16px;
  box-shadow: 
    0 8px 32px rgba(186, 143, 255, 0.18),
    0 4px 16px rgba(255, 179, 230, 0.12),
    0 2px 8px rgba(0, 0, 0, 0.08),
    inset 0 1px 2px rgba(255, 255, 255, 0.8);
  /* 文字换行处理 */
  word-wrap: break-word;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  position: relative;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 🌟 消息状态指示器 */
/* 消息底部（时间+状态） */
.message-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.message-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}

.status-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-text {
  color: #94a3b8;
  font-size: 11px;
}

.status-sending .status-icon {
  color: #3b82f6;
}

.status-sending .status-text {
  color: #3b82f6;
}

.status-sent .status-icon {
  color: #10b981;
}

.status-sent .status-text {
  color: #10b981;
}

/* 发送失败样式 */
.status-failed .status-icon {
  color: #ef4444;
}

.status-failed .status-text {
  color: #ef4444;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 消息发送中动画 */
.message-sending {
  opacity: 0.8;
}

.message-sent {
  animation: messageSent 0.3s ease;
}

@keyframes messageSent {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.02);
  }
  100% {
    transform: scale(1);
  }
}

/* 🌟 AI消息气泡专属样式 */
.chat-message.bot .bubble {
  /* 左侧装饰线 */
  border-left: 3px solid rgba(199, 116, 255, 0.7);
  
  /* 🎨 AI气泡渐变背景 */
  background: linear-gradient(135deg, 
    rgba(230, 210, 255, 0.95) 0%,
    rgba(245, 230, 255, 0.9) 50%,
    rgba(255, 240, 250, 0.92) 100%
  );
  
  /* 增强阴影效果 */
  box-shadow: 
    0 8px 32px rgba(199, 116, 255, 0.2),
    0 4px 16px rgba(186, 143, 255, 0.15),
    0 2px 8px rgba(0, 0, 0, 0.08),
    inset 0 1px 2px rgba(255, 255, 255, 0.9);
}



/* 🌟 用户消息气泡专属样式 */
.chat-message.me .bubble {
  /* 右侧装饰线 */
  border-right: 3px solid rgba(255, 153, 204, 0.7);
  
  /* 🎨 用户气泡渐变背景 */
  background: linear-gradient(135deg, 
    rgba(255, 245, 250, 0.95) 0%,
    rgba(255, 240, 250, 0.9) 50%,
    rgba(255, 235, 245, 0.92) 100%
  );
  
  /* 增强阴影效果 */
  box-shadow: 
    0 8px 32px rgba(255, 153, 204, 0.2),
    0 4px 16px rgba(255, 179, 230, 0.15),
    0 2px 8px rgba(0, 0, 0, 0.08),
    inset 0 1px 2px rgba(255, 255, 255, 0.9);
}



@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* 包含转换文本时，扩大气泡宽度到几乎全屏 */
.bubble:has(.converted-text) {
  max-width: 95%;
}

.bubble.typing {
  display: flex;
  align-items: center;
  min-height: 32px;
}

/* ⌨️ 打字机时的边框微光效果 */
.bubble.typing::before {
  opacity: 1;
  animation: shimmer 2s linear infinite, pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}

.bubble .meta {
  font-size: 0.8rem;
  color: rgba(0, 0, 0, 0.5);
  font-weight: 500;
  letter-spacing: 0.2px;
}

/* 音频区域布局 */
.audio-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

/* 转换后的文本样式 */
.converted-text {
  margin: 8px 0 0 0;
  padding: 10px 12px;
  background: transparent;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  line-height: 1.6;
  color: #333;
  width: 100%;
  box-sizing: border-box;
  /* 不换行，允许气泡向下拉伸 */
  white-space: normal;
  word-wrap: break-word;
  word-break: break-word;
  overflow-wrap: break-word;
}

/* 🎯 打字机光标动画 - 增强版 */
.typing-cursor {
  display: inline-block;
  margin-left: 2px;
  animation: blink 0.8s infinite, colorShift 2s ease-in-out infinite;
  font-weight: 400;
  /* 渐变彩色光标 */
  background: linear-gradient(90deg, 
    rgba(199, 116, 255, 0.9) 0%,
    rgba(255, 153, 204, 0.9) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

@keyframes colorShift {
  0%, 100% {
    filter: hue-rotate(0deg);
  }
  50% {
    filter: hue-rotate(30deg);
  }
}

.chat-input {
  padding: 1rem 1.5rem;
  border-top: 1.5px solid rgba(255, 255, 255, 0.6);
  /* 🎨 玻璃拟态效果 */
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.7) 0%, 
    rgba(255, 255, 255, 0.5) 100%
  );
  backdrop-filter: blur(15px) saturate(150%);
  -webkit-backdrop-filter: blur(15px) saturate(150%);
  flex: 0 0 auto;
  border-radius: 16px;
  overflow: visible;
  position: relative;
  z-index: 10;
  box-shadow: 
    0 -4px 20px rgba(186, 143, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}
.chat-input .form-textarea {
  width: 100%;
  padding: 1rem 1.1rem;
  border: 2px solid rgba(186, 143, 255, 0.3);
  border-radius: 16px;
  font-size: 0.95rem;
  outline: none;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  resize: none;
  min-height: 3rem;
  max-height: 8rem;
  font-family: inherit;
  /* 🎨 增强玻璃拟态效果 */
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 
    0 2px 12px rgba(186, 143, 255, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  overflow-y: auto;
}

.chat-input .form-textarea:focus {
  border-color: rgba(186, 143, 255, 0.7);
  transform: translateY(-2px);
  box-shadow: 
    0 6px 24px rgba(186, 143, 255, 0.2),
    0 0 0 4px rgba(186, 143, 255, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  background: #fff;
}

/* 🌟 输入框聚焦光晕效果 */
.textarea-wrapper {
  position: relative;
  flex: 1;
  transition: all 0.3s ease;
}

.textarea-wrapper.focused {
  filter: drop-shadow(0 0 20px rgba(186, 143, 255, 0.4));
}

.textarea-wrapper.focused::before {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 20px;
  background: linear-gradient(
    45deg,
    rgba(186, 143, 255, 0.4),
    rgba(255, 179, 230, 0.4),
    rgba(201, 160, 255, 0.4)
  );
  filter: blur(8px);
  opacity: 0.6;
  z-index: -1;
  animation: glowRotate 3s linear infinite;
}

@keyframes glowRotate {
  0% {
    filter: blur(8px) hue-rotate(0deg);
  }
  100% {
    filter: blur(8px) hue-rotate(360deg);
  }
}

/* 隐藏滚动条 */
.chat-input .form-textarea::-webkit-scrollbar {
  display: none;
}
.chat-input .form-textarea {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE 10+ */
}
.chat-input .form-textarea:disabled {
  background-color: var(--gray-light);
  cursor: not-allowed;
}
.input-line {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}
/* 输入框包裹容器 */
.textarea-wrapper {
  flex: 1 1 auto;
  position: relative;
}
.input-line .form-textarea {
  width: 100%;
  padding-right: 60px; /* 为字符计数器留出空间 */
  padding-top: 12px; /* 上下对称的内边距 */
  padding-bottom: 12px;
  min-height: 44px; /* 与按钮高度一致 */
  line-height: 1.5;
}
/* 字符计数器 */
.textarea-wrapper .char-counter {
  position: absolute;
  right: 12px;
  bottom: 12px; /* 调整到与 padding-bottom 一致 */
  font-size: 11px;
  color: var(--text-secondary);
  opacity: 0.6;
  pointer-events: none;
  user-select: none;
  transition: all 0.2s;
  background: rgba(255, 255, 255, 0.8);
  padding: 2px 6px;
  border-radius: 8px;
  backdrop-filter: blur(4px);
  z-index: 1; /* 确保在输入框上方 */
}
.char-counter.char-limit {
  color: #ff6b6b;
  opacity: 1;
  font-weight: 600;
  background: rgba(255, 107, 107, 0.1);
}
.input-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.dropdown-container {
  position: relative;
  z-index: 1000;
}
.btn-icon {
  min-width: 44px;
  height: 44px;
  padding: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}
.btn-icon:hover {
  color: var(--primary-purple);
  transform: scale(1.1);
}
.dropdown-menu {
  position: absolute;
  bottom: calc(100% + 8px);
  right: 0;
  background: #fff;
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  min-width: 160px;
  z-index: 1001;
  overflow: hidden;
}
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 16px;
  background: transparent;
  border: none;
  font-size: 14px;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 0.2s ease;
  text-align: left;
}
.dropdown-item:hover {
  background: rgba(186, 143, 255, 0.1);
}
.dropdown-item svg {
  flex-shrink: 0;
}
.send-btn {
  min-width: 88px;
  height: 44px;
  padding: 12px 24px;
  border-radius: 22px;
  font-size: 15px;
  font-weight: 600;
  box-shadow: var(--shadow-button);
  flex-shrink: 0;
}
.send-btn.btn-primary {
  background: linear-gradient(135deg, var(--primary-purple) 0%, var(--primary-purple-dark) 100%);
  color: #fff;
  border: none;
}
.send-btn.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(186, 143, 255, 0.4);
}

/* 🎯 发送按钮处理中状态 */
.send-btn.is-processing {
  position: relative;
  animation: pulse-glow 1.5s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 4px 12px rgba(186, 143, 255, 0.3);
  }
  50% {
    box-shadow: 0 8px 24px rgba(186, 143, 255, 0.6);
  }
}

/* 🎯 队列数量徽章 */
.queue-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  min-width: 20px;
  height: 20px;
  background: #ff4757;
  color: white;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  box-shadow: 0 2px 8px rgba(255, 71, 87, 0.4);
  animation: badge-pop 0.3s ease-out;
}

@keyframes badge-pop {
  0% {
    transform: scale(0);
  }
  60% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

.send-btn.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.typing-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  animation: typing-pulse 1.5s ease-in-out infinite;
}
@keyframes typing-pulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}

.empty-hint {
  text-align: center;
  color: var(--text-secondary);
}

.error {
  color: #dc2626;
  font-size: 0.9rem;
  margin-top: 0.5rem;
  padding: 0.75rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.error::before {
  content: "⚠️";
  font-size: 1rem;
}

.error.retryable {
  background: #fffbeb;
  border-color: #fbbf24;
  color: #d97706;
}

.error.retryable::before {
    content: "🔄";
  }
  
  .retry-btn {
    margin-left: auto;
    padding: 0.25rem 0.5rem;
    background: #f59e0b;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background 0.2s;
  }
  
  .retry-btn:hover {
    background: #d97706;
  }

/* 悬浮按钮样式移除 */

/* 标题栏图标按钮样式 */
.icon-btn {
  min-width: 40px;
  padding: 6px 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.icon-chevrons {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -1px;
}

/* 右侧 Live2D 容器：圆角裁剪 canvas */
.chat-side {
  overflow: hidden !important;
  border-radius: 12px;
  position: relative;
  /* 强制裁剪所有内容 */
  clip-path: inset(0 round 12px);
  contain: strict;
  /* 确保右侧有合适的边距 */
  margin-right: 8px;
}

@media (max-width: 768px) {
  .chat-page-wrapper { 
    /* 确保wrapper完全覆盖视口 */
    position: fixed;
    top: 0;
    left: 0;
    width: 100dvw;
    height: 100dvh;
  }
  .chat-page { 
    height: 100%; 
    overflow: hidden; 
  }
  .card { height: 100%; overflow: hidden; flex: 1 1 auto; }
  .chat-container { display: flex; flex-direction: column; height: 100%; }
  .chat-resizer, .chat-side { display: none; }
  .mobile-live2d {
  height: 36vh;
  min-height: 220px;
  margin-bottom: 10px;
  background: linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.35));
  border: 1px solid rgba(255,255,255,0.35);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.05);
  overflow: hidden; /* 关键：裁剪内部 canvas 直角 */
}
  .mobile-live2d > * { height: 100%; }
  /* 使用栅格将 Live2D / 消息 / 输入分为三行：auto / 1fr / auto */
  .chat-main { display: grid; grid-template-rows: auto 1fr auto; min-height: 0; height: 100%; }
  .chat-messages { max-height: none; flex: 1 1 auto; min-height: 0; overflow-y: auto; position: relative !important; }
  /* 移动端水印位置调整 - 确保显示 */
  .chat-messages::after {
    right: 12px !important;
    bottom: 12px !important;
    font-size: 10px !important;
    z-index: 10 !important;
    opacity: 1 !important;
  }
  /* 保持原主题配色，仅保留吸底行为与安全区适配 */
  .chat-input { position: sticky; bottom: 0; z-index: 100; padding-bottom: env(safe-area-inset-bottom); border-radius: 12px; overflow: visible; }
}
/* 区分"我"与"AI"消息气泡的配色与尾巴 */
.chat-message.me .bubble {
  background: linear-gradient(135deg, 
    rgba(168, 216, 234, 0.6) 0%, 
    rgba(168, 216, 234, 0.45) 100%
  );
  backdrop-filter: blur(12px);
  border: 1.5px solid rgba(168, 216, 234, 0.6);
  border-left: 3px solid rgba(124, 178, 255, 0.75);
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 4px 16px rgba(124, 178, 255, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.chat-message.me .bubble:hover {
  transform: translateY(-1px);
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.06),
    0 6px 20px rgba(124, 178, 255, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}
.chat-message.me .bubble::after {
  content: '';
  position: absolute;
  right: -7px;
  top: 14px;
  border-left: 7px solid rgba(168, 216, 234, 0.5);
  border-top: 7px solid transparent;
  border-bottom: 7px solid transparent;
}
.chat-message.bot .bubble {
  background: linear-gradient(135deg, 
    rgba(255, 179, 230, 0.6) 0%, 
    rgba(255, 179, 230, 0.45) 100%
  );
  backdrop-filter: blur(12px);
  border: 1.5px solid rgba(255, 179, 230, 0.6);
  border-left: 3px solid rgba(255, 153, 204, 0.75);
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 4px 16px rgba(255, 153, 204, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.chat-message.bot .bubble:hover {
  transform: translateY(-1px);
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.06),
    0 6px 20px rgba(255, 153, 204, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}
.chat-message.bot .bubble::before {
  content: '';
  position: absolute;
  left: -7px;
  top: 14px;
  border-right: 7px solid rgba(255, 179, 230, 0.5);
  border-top: 7px solid transparent;
  border-bottom: 6px solid transparent;
}

/* 全局音量控制样式 */
.global-audio-controls {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 8px;
}
.global-audio-controls .mute-btn {
  min-width: 36px;
  padding: 6px 8px;
}
.global-audio-controls .volume-range {
  width: 120px;
}
.global-audio-controls .volume-value {
  min-width: 28px;
  text-align: right;
  font-size: 12px;
  color: #6b7280;
}

/* 🎯 音频控件在气泡内 - 微信风格 */
.bubble .audio-player {
  width: auto;
  max-width: 220px;
}

.bubble .audio-player-wrapper.wechat-style {
  margin-top: 4px;
}

.bubble :deep(.audio-info) {
  min-width: 60px;
}

.bubble .audio-controls {
  flex-wrap: nowrap;
}

/* ========== 赛博主题音频播放器样式 ========== */
.cyber-theme .bubble .audio-player {
  margin-top: 8px;
  background: rgba(10, 14, 39, 0.4);
  border: 1px solid rgba(138, 43, 226, 0.3);
  border-radius: 8px;
  padding: 8px;
  backdrop-filter: blur(10px);
}

/* 赛博主题音频控制按钮 */
.cyber-theme .bubble :deep(.audio-btn) {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.3), rgba(100, 149, 237, 0.2));
  border: 1px solid rgba(138, 43, 226, 0.4);
  color: #e0e0ff;
  box-shadow: 0 0 8px rgba(138, 43, 226, 0.2);
  transition: all 0.3s ease;
}

.cyber-theme .bubble :deep(.audio-btn:hover) {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.5), rgba(100, 149, 237, 0.3));
  border-color: rgba(138, 43, 226, 0.6);
  box-shadow: 0 0 12px rgba(138, 43, 226, 0.4);
  transform: translateY(-1px);
}

.cyber-theme .bubble :deep(.play-btn) {
  background: linear-gradient(135deg, rgba(0, 217, 255, 0.3), rgba(100, 149, 237, 0.2));
  border-color: rgba(0, 217, 255, 0.5);
}

.cyber-theme .bubble :deep(.play-btn:hover) {
  background: linear-gradient(135deg, rgba(0, 217, 255, 0.5), rgba(100, 149, 237, 0.3));
  box-shadow: 0 0 15px rgba(0, 217, 255, 0.4);
}

.cyber-theme .bubble :deep(.play-btn.playing) {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.5), rgba(147, 112, 219, 0.3));
  border-color: rgba(138, 43, 226, 0.6);
  box-shadow: 0 0 15px rgba(138, 43, 226, 0.5);
  animation: audioPulse 2s ease-in-out infinite;
}

@keyframes audioPulse {
  0%, 100% {
    box-shadow: 0 0 15px rgba(138, 43, 226, 0.5);
  }
  50% {
    box-shadow: 0 0 25px rgba(138, 43, 226, 0.8);
  }
}

/* 赛博主题进度条 */
.cyber-theme .bubble :deep(.progress-bar) {
  background: rgba(26, 26, 46, 0.6);
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.3);
}

.cyber-theme .bubble :deep(.progress-fill) {
  background: linear-gradient(90deg, #8a2be2, #00d9ff);
  box-shadow: 0 0 10px rgba(138, 43, 226, 0.6);
}

.cyber-theme .bubble :deep(.progress-handle) {
  background: #e0e0ff;
  border: 2px solid rgba(0, 217, 255, 0.8);
  box-shadow: 
    0 0 10px rgba(0, 217, 255, 0.6),
    0 2px 4px rgba(0, 0, 0, 0.3);
}

.cyber-theme .bubble :deep(.progress-handle:hover) {
  border-color: rgba(0, 217, 255, 1);
  box-shadow: 
    0 0 15px rgba(0, 217, 255, 0.8),
    0 2px 6px rgba(0, 0, 0, 0.4);
}

/* 赛博主题时间显示 */
.cyber-theme .bubble :deep(.time-display) {
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 11px;
  letter-spacing: 0.5px;
  text-shadow: 0 0 5px rgba(138, 43, 226, 0.5);
}

/* 赛博主题波形图 */
.cyber-theme .bubble :deep(.waveform-canvas) {
  background: rgba(10, 14, 39, 0.3);
  border: 1px solid rgba(138, 43, 226, 0.2);
  border-radius: 4px;
}

/* 赛博主题下载按钮 */
.cyber-theme .bubble :deep(.download-btn) {
  background: linear-gradient(135deg, rgba(147, 112, 219, 0.3), rgba(138, 43, 226, 0.2));
  border-color: rgba(147, 112, 219, 0.4);
}

.cyber-theme .bubble :deep(.download-btn:hover) {
  background: linear-gradient(135deg, rgba(147, 112, 219, 0.5), rgba(138, 43, 226, 0.3));
  box-shadow: 0 0 12px rgba(147, 112, 219, 0.4);
}

/* 自动播放开关样式 */

/* —— 移动端新增交互样式（保持原主题色） —— */
.mobile-live2d { position: relative; }
.mobile-live2d-toolbar {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: flex;
  gap: 8px;
  z-index: 2;
}

.quick-suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.quick-suggestions .chip {
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 14px;
}

/* —— 底部工具栏按钮尺寸统一 —— */

/* 🎯 Agent 名字行（包含正在输入提示） */
.agent-name-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 正在输入提示 */
.typing-hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #9370db;
  font-weight: normal;
}

.typing-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: #9370db;
  animation: typing-bounce 1.4s infinite ease-in-out both;
}

.typing-dot:nth-child(1) {
  animation-delay: -0.32s;
}

.typing-dot:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes typing-bounce {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1.2);
    opacity: 1;
  }
}

</style>
