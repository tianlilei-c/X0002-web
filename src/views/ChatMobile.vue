<template>
  <div class="chat-mobile-wrapper" :class="{ 'cyber-theme': isCyberTheme, 'theme-changing': isThemeChanging }">
    <!-- 赛博背景层(最底层) -->
    <CyberBackground v-if="isCyberTheme" mode="fullscreen" class="cyber-bg-layer" />
    
    <!-- ✨ 普通主题装饰背景层 -->
    <div v-if="!isCyberTheme" class="glass-decorative-bg-mobile">
      <div class="floating-orbs-mobile">
        <div class="orb-mobile orb-mobile-1"></div>
        <div class="orb-mobile orb-mobile-2"></div>
      </div>
      <div class="grid-overlay-mobile"></div>
    </div>
    
    <!-- 内容层 -->
    <div class="chat-mobile">
    <!-- 顶部标题栏 -->
    <div class="chat-header">
      <button @click="goBack" class="back-btn">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
        </svg>
      </button>
      <div class="header-title">
        <h2>{{ agentName || 'AI 聊天' }}</h2>
        <!-- 🎯 正在输入提示 -->
        <span v-if="isAgentTyping" class="typing-hint-mobile">
          <span class="typing-dots">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </span>
          对方正在输入...
        </span>
      </div>
      <button @click="showSettings = !showSettings" class="settings-btn">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
        </svg>
      </button>
    </div>

    <!-- 设置菜单弹出层 -->
    <transition name="fade">
      <div v-if="showSettings" class="settings-overlay" @click="showSettings = false">
        <div class="settings-menu" @click.stop>
          <div class="settings-header">
            <h3>聊天设置</h3>
            <button @click="showSettings = false" class="close-btn">×</button>
          </div>
          <div class="settings-content">
            <button @click="toggleCyberTheme" class="settings-item">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="currentColor" d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 14a6 6 0 110-12 6 6 0 010 12z"/>
                <circle cx="10" cy="10" r="3"/>
              </svg>
              <span>空间切换</span>
            </button>
            <button @click="toggleDisplayMode" class="settings-item">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path v-if="displayMode === 'voice'" fill="currentColor" d="M12 1c1.1 0 2 .9 2 2v5c0 1.1-.9 2-2 2s-2-.9-2-2V3c0-1.1.9-2 2-2zm4 6c0 2.21-1.79 4-4 4s-4-1.79-4-4H4c0 2.82 2.07 5.14 4.8 5.76V19h2.4v-2.24c2.73-.62 4.8-2.94 4.8-5.76h-2z"/>
                <path v-else fill="currentColor" d="M20 2H4C2.9 2 2 2.9 2 4v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM8 20H4v-4h4v4zm0-6H4v-4h4v4zm0-6H4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4z"/>
              </svg>
              <span>{{ displayModeText }}</span>
            </button>
            <button @click="handleClearMessages" class="settings-item">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
              <span>清空聊天记录</span>
            </button>
            <button @click="handleToggleAutoPlay" class="settings-item">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
              </svg>
              <span>{{ autoPlayAudio ? '关闭' : '开启' }}自动播放</span>
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Live2D 区域 -->
    <div class="live2d-section" :class="{ collapsed: live2dCollapsed }" :style="live2dCollapsed ? {} : { height: live2dHeight + 'vh' }">
      <Live2DPanel
        v-show="!live2dCollapsed"
        ref="live2dRef"
        :startVisible="true"
        :showToolbar="false"
        :agentId="agentId"
        :cyberTheme="isCyberTheme"
        :externalControl="true"
        @head-pat="onHeadPat"
      />
      <!-- 控制按钮（展开状态） -->
      <div v-show="!live2dCollapsed" class="live2d-controls">
        <!-- 快速折叠按钮 -->
        <button @click="toggleLive2d" class="control-btn toggle-btn" title="折叠">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M19 13H5v-2h14v2z"/>
          </svg>
        </button>
        <!-- 微调按钮 -->
        <button @click="adjustLive2dHeight(-5)" class="control-btn" :disabled="live2dHeight <= 5">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/>
          </svg>
        </button>
        <button @click="adjustLive2dHeight(5)" class="control-btn" :disabled="live2dHeight >= 60">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/>
          </svg>
        </button>
      </div>
    </div>
    
    <!-- 折叠状态下的展开标签（独立在外层） -->
    <div v-show="live2dCollapsed" class="live2d-expand-tab" @click="toggleLive2d">
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/>
      </svg>
    </div>

    <!-- 聊天消息区域 - 🎯 虚拟滚动优化 -->
    <div 
      class="messages-section" 
      ref="messagesEl" 
      @scroll="handleScroll"
      :style="{ paddingTop: live2dCollapsed ? '68px' : `calc(68px + ${live2dHeight}vh + 12px)` }"
    >
      <!-- 加载更多提示 -->
      <div v-if="isLoadingMore" class="loading-indicator">
        <div class="spinner"></div>
        <span>加载中...</span>
      </div>

      <!-- 🎯 普通消息列表 -->
      <div v-if="messages.length > 0" class="message-list">
        <div
          v-for="msg in messages"
          :key="msg.id"
          v-show="shouldShowMessage(msg)"
          class="message-item"
          :class="{ 'message-self': msg.role === 'user', 'message-other': msg.role === 'assistant' }"
        >
          <!-- 消息气泡 -->
          <div class="message-bubble">
            <!-- 文本内容 -->
            <div class="message-content">
              <p v-if="shouldShowTextForMessage(msg)">{{ msg.displayText || msg.content }}</p>
              
              <!-- 音频播放器 - 懒加载 -->
              <div v-if="msg.audioUrl && shouldShowVoiceForMessage(msg)" class="audio-section">
                <Suspense>
                  <template #default>
                    <AudioPlayer
                      :src="msg.audioUrl"
                      :download-url="msg.audioUrl"
                      :show-waveform="false"
                      :auto-play="autoPlayAudio"
                      :volume="effectiveVolume"
                      :muted="globalMuted"
                      :show-volume="false"
                      :show-mute="false"
                      @play="(el) => onAudioPlay(el, msg.id)"
                      @pause="(el) => onAudioPause(el, msg.id)"
                      @ended="(el) => onAudioEnded(el, msg.id)"
                      @convertToText="() => handleConvertToText(msg)"
                      class="audio-player-mobile"
                    />
                  </template>
                  <template #fallback>
                    <div class="audio-loading">
                      <div class="spinner-small"></div>
                    </div>
                  </template>
                </Suspense>
              </div>
              
              <!-- 🎯 转文本内容 -->
              <p v-if="msg.audioUrl && msg.showConvertedText" class="converted-text">
                {{ msg.displayedText || '' }}<span v-if="msg.isTyping" class="typing-cursor">|</span>
              </p>
            </div>

            <!-- 时间戳和状态 -->
            <div class="message-footer">
              <span class="message-time">{{ formatTime(msg.timestamp) }}</span>
              <div v-if="msg.status && msg.role === 'user'" class="message-status" :class="`status-${msg.status}`">
                <span v-if="msg.status === 'sending'" class="status-icon">
                  <svg class="spinner-icon" width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="60" stroke-dashoffset="40" stroke-linecap="round"/>
                  </svg>
                </span>
                <span v-else-if="msg.status === 'sent'" class="status-icon">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                  </svg>
                </span>
                <span v-else-if="msg.status === 'failed'" class="status-icon">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                  </svg>
                </span>
                <span class="status-text">{{ msg.status === 'sending' ? '发送中' : msg.status === 'sent' ? '已送达' : '发送失败' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态提示 -->
      <div v-else class="message-list">
        <div class="empty-hint">
          <svg viewBox="0 0 24 24" width="48" height="48">
            <path fill="currentColor" opacity="0.3" d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
          </svg>
          <p>开始与 AI 对话吧～</p>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="input-section">
      <!-- 输入栏 -->
      <div class="input-bar">
        <!-- 语音/键盘切换按钮 -->
        <button @click="toggleVoice" class="voice-btn" :class="{ active: isVoiceMode }">
          <svg v-if="!isVoiceMode" viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
            <path fill="currentColor" d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
          </svg>
          <svg v-else viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/>
          </svg>
        </button>

        <!-- 语音模式：录音按钮 -->
        <div v-if="isVoiceMode" class="input-wrapper">
          <VoiceRecorder
            :ws-url="voiceWebSocketUrl"
            :cyber-theme="isCyberTheme"
            @transcribed="handleVoiceTranscribed"
            @error="handleVoiceError"
          />
        </div>

        <!-- 文字模式：输入框 -->
        <div v-else class="input-wrapper">
          <textarea
            ref="inputEl"
            v-model="inputText"
            @input="handleInput"
            @keydown="handleKeydown"
            @focus="onInputFocus"
            @blur="onInputBlur"
            placeholder="请输入消息..."
            rows="1"
            maxlength="150"
            class="message-input"
          ></textarea>
          <span class="char-counter" :class="{ 'char-limit': inputText.length >= 150 }">
            {{ inputText.length }}/150
          </span>
        </div>

        <!-- Emoji按钮(文字模式) -->
        <button
          v-if="!isVoiceMode"
          @click="toggleEmojiPicker"
          class="emoji-btn-mobile"
          type="button"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
          </svg>
        </button>

        <!-- 发送按钮（文字模式常驻显示） -->
        <button
          v-if="!isVoiceMode"
          @click="() => sendMessage()"
          :disabled="!inputText.trim()"
          class="send-btn"
          :class="{ 'has-content': inputText.trim() }"
        >
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
          </svg>
        </button>
      </div>

      <!-- 快捷回复已移除 -->
    </div>

    <!-- Emoji选择器面板 -->
    <transition name="slide-up">
      <div v-show="showEmojiPicker" class="emoji-picker-mobile" ref="emojiPickerEl">
        <div class="emoji-picker-header-mobile">
          <span>选择表情</span>
          <button @click="showEmojiPicker = false" class="close-emoji-btn-mobile">×</button>
        </div>
        <div class="emoji-grid-mobile">
          <button
            v-for="emoji in emojiList"
            :key="emoji"
            type="button"
            class="emoji-item-mobile"
            @click="insertEmoji(emoji)"
          >{{ emoji }}</button>
        </div>
      </div>
    </transition>

    <!-- 错误提示 -->
    <transition name="fade">
      <div v-if="error" class="error-toast">
        <span>{{ error }}</span>
        <button @click="error = ''" class="close-btn">×</button>
      </div>
    </transition>
  </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sessionService } from '@/api/sessionService'
import { agentService } from '@/api/agentService'
import { API_CONFIG } from '@/api/config'
import Live2DPanel from '@/components/Live2DPanel.vue'
import CyberBackground from '@/components/CyberBackground.vue'
import VoiceRecorder from '@/components/VoiceRecorder.vue'
import { splitMessage, type MessageSegment } from '@/utils/messageSegmenter'
import { enhancedErrorHandler } from '@/utils/enhancedErrorHandler'
import { defineAsyncComponent } from 'vue'

// 🎯 组件懒加载优化
const AudioPlayer = defineAsyncComponent(() => import('@/components/AudioPlayer.vue'))

const router = useRouter()

// 赛博主题状态
const isCyberTheme = ref<boolean>(false)
const isThemeChanging = ref<boolean>(false)

// 从localStorage加载主题偏好
onMounted(() => {
  try {
    const saved = localStorage.getItem('chat_cyber_theme_mobile')
    if (saved !== null) {
      isCyberTheme.value = saved === '1'
    }
  } catch (e) {
    console.warn('Failed to load theme preference:', e)
  }
})

// 主题切换函数
const toggleCyberTheme = async () => {
  if (isThemeChanging.value) return
  
  // 🎯 保存滚动百分比而不是绝对位置
  const messagesEl = document.querySelector('.messages-section') as HTMLElement
  if (!messagesEl) return
  
  const scrollHeight = messagesEl.scrollHeight
  const scrollTop = messagesEl.scrollTop
  const clientHeight = messagesEl.clientHeight
  const maxScroll = scrollHeight - clientHeight
  const scrollPercentage = maxScroll > 0 ? scrollTop / maxScroll : 0
  const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
  
  isThemeChanging.value = true
  
  // 等待动画完成
  await new Promise(resolve => setTimeout(resolve, 300))
  
  isCyberTheme.value = !isCyberTheme.value
  
  try {
    localStorage.setItem('chat_cyber_theme_mobile', isCyberTheme.value ? '1' : '0')
  } catch (e) {
    console.warn('Failed to save theme preference:', e)
  }
  
  // 🎯 等待动画和DOM完全更新
  await new Promise(resolve => setTimeout(resolve, 100))
  
  // 🎯 恢复滚动位置 - 使用多次 nextTick 确保 DOM 完全渲染
  await nextTick()
  await nextTick()
  
  const updatedMessagesEl = document.querySelector('.messages-section') as HTMLElement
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
  
  // 重置动画状态
  await new Promise(resolve => setTimeout(resolve, 300))
  isThemeChanging.value = false
}

// 基础状态
const sessionId = ref<string | null>(null)
const agentId = ref<string | null>(null)
const agentName = ref('')
const error = ref('')
const sending = ref(false)
const showSettings = ref(false)

// 🎯 新增：显示模式控制（voice: 仅语音, text: 仅文字）
type DisplayMode = 'voice' | 'text'
const displayMode = ref<DisplayMode>(
  (localStorage.getItem('chat_display_mode') as DisplayMode) || 'voice' // 默认仅语音
)

// 🎯 新增：Agent 正在输入状态
const isAgentTyping = ref(false)

// 返回上一页
function goBack() {
  router.push('/dashboard/matrix')
}

// 设置菜单功能
function handleClearMessages() {
  if (confirm('确定要清空所有聊天记录吗?')) {
    messages.value = []
    showSettings.value = false
    alert('聊天记录已清空')
  }
}

function handleToggleAutoPlay() {
  autoPlayAudio.value = !autoPlayAudio.value
  localStorage.setItem('auto_play_audio', autoPlayAudio.value ? '1' : '0')
  showSettings.value = false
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
  
  showSettings.value = false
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
function startTypingEffect(msgIndex: number, text: string, speed: number = 30) {
  if (msgIndex < 0 || msgIndex >= messages.value.length) {
    console.error('[ChatMobile] ❌ 无效的消息索引:', msgIndex)
    return
  }
  
  console.log('[ChatMobile] ⌨️ 开始打字机效果，索引:', msgIndex, '文本长度:', text.length)
  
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
      console.log('[ChatMobile] ✅ 打字机效果完成')
    }
  }
  
  typeNextChar()
}

// 🎯 新增：处理语音转文本（切换文本显示状态）
function handleConvertToText(msg: ChatMessage, forceShow = false) {
  console.log('[ChatMobile] 🎯 handleConvertToText 被调用:', { 
    msgId: msg.id, 
    forceShow, 
    currentShowConvertedText: msg.showConvertedText,
    hasOriginalContent: !!msg.originalContent,
    hasContent: !!msg.content
  })
  
  // 🎯 关键修复：找到消息在数组中的索引，确保响应式更新
  const msgIndex = messages.value.findIndex(m => m.id === msg.id)
  if (msgIndex === -1) {
    console.error('[ChatMobile] ❌ 未找到消息:', msg.id)
    return
  }
  
  // 如果是强制显示模式(自动触发),直接设置为true;否则切换
  const shouldShow = forceShow ? true : !msg.showConvertedText
  console.log('[ChatMobile] 🎯 设置 showConvertedText =', shouldShow)
  
  // 🎯 使用响应式更新
  messages.value[msgIndex].showConvertedText = shouldShow
  
  // 如果是展开状态，启动打字机效果
  if (shouldShow) {
    const fullText = msg.originalContent || msg.content
    console.log('[ChatMobile] 🎯 开始打字机效果，文本长度:', fullText.length, '内容:', fullText.substring(0, 50))
    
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
        console.log('[ChatMobile] ✅ 打字机效果完成')
      }
    }
    
    typeNextChar()
  } else {
    // 收起时清空打字机状态
    messages.value[msgIndex].displayedText = ''
    messages.value[msgIndex].isTyping = false
    console.log('[ChatMobile] 🎯 收起转文本')
  }
}

// Live2D 高度控制
const live2dHeight = ref(40) // vh - 增加到40vh让模型更大
const live2dCollapsed = ref(false) // 是否折叠

// UI 状态
const showQuickReplies = ref(true)
const isVoiceMode = ref(false)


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

// 常用表情（已移除，保留空数组）
// @ts-ignore - 保留用于未来功能
const commonEmojis: string[] = []

// 消息相关
type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  audioUrl?: string
  audioType?: string
  audioFormat?: string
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
  // 🎯 消息状态：sending(发送中), sent(已送达), failed(发送失败)
  status?: 'sending' | 'sent' | 'failed'
  // 🎯 性能优化：预计算属性
  _shouldShow?: boolean
  _shouldShowText?: boolean
  _shouldShowVoice?: boolean
  _formattedTime?: string
}

const messages = ref<ChatMessage[]>([])

const inputText = ref('')
const messagesEl = ref<HTMLElement | null>(null)
const inputEl = ref<HTMLTextAreaElement | null>(null)
const live2dRef = ref<any>(null)

// 加载状态
const isLoadingMore = ref(false)
const hasMoreMessages = ref(true)
const currentPage = ref(1)
const pageSize = ref(20)

// 音频控制
const globalVolume = ref<number>(parseFloat(localStorage.getItem('global_audio_volume') || '1'))
const globalMuted = ref<boolean>(localStorage.getItem('global_audio_muted') === '1')
const autoPlayAudio = ref<boolean>(localStorage.getItem('auto_play_audio') !== '0')
const effectiveVolume = computed(() => globalMuted.value ? 0 : globalVolume.value)

// 语音 WebSocket URL (带 token 和 session_id)
const voiceWebSocketUrl = computed(() => {
  const token = localStorage.getItem('access_token')
  const currentSessionId = localStorage.getItem('current_session_id')
  if (!token || !currentSessionId) return ''
  return `${API_CONFIG.WS_URL}?token=${token}&session_id=${currentSessionId}`
})

// 快捷回复
// 快捷回复已移除
// const quickReplies = ref(['你好', '讲个笑话', '今天天气如何？', '帮我写首诗'])

// 调整 Live2D 高度
function adjustLive2dHeight(delta: number) {
  live2dHeight.value = Math.max(5, Math.min(60, live2dHeight.value + delta))
}

// 快速折叠/展开 Live2D
function toggleLive2d() {
  live2dCollapsed.value = !live2dCollapsed.value
}

// 🎯 摸头事件处理
function onHeadPat() {
  console.log('[ChatMobile] 🤗 收到摸头事件,发送特殊消息')
  // 发送消息: content 是"用户摸了摸你的头", displayText 是"摸一摸"
  sendMessage('用户摸了摸你的头', '摸一摸')
}

// 格式化时间
function formatTime(ts: number) {
  const d = new Date(ts)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 🎯 用户是否正在手动滚动
const isUserScrolling = ref(false)
let scrollTimeout: ReturnType<typeof setTimeout> | null = null

// 🎯 滚动到底部（智能判断）
function scrollToBottom(force: boolean = false) {
  nextTick(() => {
    if (!messagesEl.value) return
    
    // 如果用户正在滚动且不是强制滚动，跳过
    if (isUserScrolling.value && !force) {
      console.log('[ChatMobile] ⏸️ 用户正在滚动，跳过自动滚动到底部')
      return
    }
    
    messagesEl.value.scrollTop = messagesEl.value.scrollHeight
  })
}

// 🎯 处理滚动（优化版）
function handleScroll() {
  const el = messagesEl.value
  if (!el) return

  // 🎯 标记用户正在滚动
  isUserScrolling.value = true
  
  // 清除之前的定时器
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }
  
  // 500ms 后认为用户停止滚动
  scrollTimeout = setTimeout(() => {
    isUserScrolling.value = false
    console.log('[ChatMobile] ✅ 用户停止滚动')
  }, 500)

  // 🎯 优化:只在显示了全部消息且还有更多历史消息时才加载
  const scrollTop = el.scrollTop
  const shouldLoadMore = scrollTop <= 100 && 
                        hasMoreMessages.value && 
                        !isLoadingMore.value

  if (shouldLoadMore) {
    loadMoreMessages()
  }
}

async function loadMoreMessages() {
  if (isLoadingMore.value || !hasMoreMessages.value || !sessionId.value) return

  isLoadingMore.value = true
  console.log('[ChatMobile] 📥 加载第', currentPage.value + 1, '页历史消息')
  
  try {
    const nextPage = currentPage.value + 1
    const res = await sessionService.getMessages(sessionId.value, nextPage, pageSize.value)
    const rawMessages = Array.isArray(res.data) ? res.data : []
    
    console.log('[ChatMobile] 📊 后端返回', rawMessages.length, '条消息')

    if (rawMessages.length < pageSize.value) {
      hasMoreMessages.value = false
    }

    if (rawMessages.length > 0) {
      const scrollHeight = messagesEl.value?.scrollHeight || 0
      
      // 🎯 处理新加载的消息(分段展示)
      const processedMessages = processHistoryMessages(rawMessages)
      
      // 🎯 去重:过滤掉已存在的消息(基于ID)
      const existingIds = new Set(messages.value.map(m => m.id))
      const newMessages = processedMessages.filter(msg => !existingIds.has(msg.id))
      
      console.log('[ChatMobile] ✅ 去重后新消息:', newMessages.length, '条')
      
      if (newMessages.length === 0) {
        console.log('[ChatMobile] ⚠️ 去重后无新消息,停止加载')
        hasMoreMessages.value = false
        return
      }
      
      // 🎯 后端返回的消息是按时间倒序的(新的在前),需要反转后插入到开头
      // 例如: 后端返回 [msg5, msg4, msg3], 反转为 [msg3, msg4, msg5], 插入到数组开头
      messages.value.unshift(...newMessages.reverse())
      currentPage.value = nextPage

      // 保持滚动位置
      nextTick(() => {
        if (messagesEl.value) {
          const newScrollHeight = messagesEl.value.scrollHeight
          const heightDiff = newScrollHeight - scrollHeight
          messagesEl.value.scrollTop = heightDiff
          console.log('[ChatMobile] 📍 滚动位置已调整:', heightDiff, 'px')
        }
      })
    }
  } catch (e: any) {
    console.error('[ChatMobile] ❌ 加载历史消息失败:', e)
    error.value = '加载历史消息失败'
  } finally {
    isLoadingMore.value = false
  }
}

// 处理输入
function handleInput() {
  // 自动调整输入框高度
  if (inputEl.value) {
    inputEl.value.style.height = 'auto'
    inputEl.value.style.height = Math.min(inputEl.value.scrollHeight, 100) + 'px'
  }
}

// 处理键盘事件
function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

// 输入框焦点事件
function onInputFocus() {
  showQuickReplies.value = false
  
  // 🎯 移动端键盘弹出优化：确保输入框可见
  setTimeout(() => {
    try {
      // 方案1: 使用 scrollIntoView 滚动到输入框
      if (inputEl.value) {
        inputEl.value.scrollIntoView({
          behavior: 'smooth',
          block: 'center', // 居中显示，确保完全可见
          inline: 'nearest'
        })
      }
      
      // 方案2: 额外保险 - 监听 visualViewport 变化
      if (window.visualViewport) {
        const handleViewportChange = () => {
          if (inputEl.value) {
            // 获取输入框的位置
            const inputRect = inputEl.value.getBoundingClientRect()
            const viewportHeight = window.visualViewport!.height
            
            // 如果输入框被键盘遮挡（底部超出视口）
            if (inputRect.bottom > viewportHeight) {
              const scrollAmount = inputRect.bottom - viewportHeight + 20 // 额外20px边距
              window.scrollBy({
                top: scrollAmount,
                behavior: 'smooth'
              })
            }
          }
        }
        
        // 延迟执行，等待键盘完全弹出
        setTimeout(handleViewportChange, 100)
        setTimeout(handleViewportChange, 300)
        setTimeout(handleViewportChange, 500) // 多次检查确保成功
      }
      
      // 方案3: 强制滚动到输入区域
      const inputSection = document.querySelector('.input-section') as HTMLElement
      if (inputSection) {
        setTimeout(() => {
          inputSection.scrollIntoView({
            behavior: 'smooth',
            block: 'end', // 底部对齐
            inline: 'nearest'
          })
        }, 350)
      }
    } catch (e) {
      console.warn('[ChatMobile] 滚动输入框失败:', e)
    }
  }, 100) // 立即开始，不等待
}

function onInputBlur() {
  // 延迟显示快捷回复，避免点击快捷回复时失效
  setTimeout(() => {
    if (!inputText.value.trim()) {
      showQuickReplies.value = true
    }
  }, 200)
  
  // 移动端键盘收起后触发resize（延迟缩短，依赖Live2D内部节流）
  setTimeout(() => {
    try {
      window.dispatchEvent(new Event('resize'))
    } catch {}
  }, 200)
}

// 创建音频 URL
function createAudioUrl(base64: string, mimeType: string): string {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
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
      console.log('[ChatMobile] ⌨️ 输入框新增内容:', {
        时间: new Date().toLocaleTimeString(),
        变化: `${oldLen} → ${newLen} 字符`,
        内容预览: newVal.substring(0, 20) + (newVal.length > 20 ? '...' : '')
      })
    } else if (newLen < oldLen) {
      console.log('[ChatMobile] ⌫ 输入框删除内容:', {
        时间: new Date().toLocaleTimeString(),
        变化: `${oldLen} → ${newLen} 字符`,
        说明: '删除也会重置计时器'
      })
    } else {
      console.log('[ChatMobile] ✏️ 输入框修改内容:', {
        时间: new Date().toLocaleTimeString(),
        长度: newLen
      })
    }
  } else if (oldVal.trim() && !newVal.trim()) {
    console.log('[ChatMobile] 🗑️ 输入框被清空(不更新lastInputTime)')
  }
})

// 🎯 合并并发送待发送的消息
async function flushPendingMessages() {
  if (pendingMessages.value.length === 0) {
    console.log('[ChatMobile] ⚠️ 无待发送消息,取消发送')
    return
  }
  
  // 🎯 先清除所有定时器
  if (sendTimer) {
    clearTimeout(sendTimer)
    sendTimer = null
    console.log('[ChatMobile] 🛑 清除发送定时器')
  }
  if (inputMonitorTimer) {
    clearTimeout(inputMonitorTimer)
    inputMonitorTimer = null
    console.log('[ChatMobile] 🛑 清除输入监听定时器')
  }
  
  console.log('[ChatMobile] ═══════════════════════════════════════')
  console.log('[ChatMobile] 🔄 开始合并发送流程')
  console.log('[ChatMobile] ═══════════════════════════════════════')
  console.log('[ChatMobile] 📊 待发送消息数量:', pendingMessages.value.length)
  console.log('[ChatMobile] 📝 待发送消息列表:', pendingMessages.value.map((msg, idx) => ({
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
  
  console.log('[ChatMobile] 📦 合并后内容:')
  console.log('[ChatMobile]   - 总长度:', mergedContent.length, '字符')
  console.log('[ChatMobile]   - 内容预览:', mergedContent.substring(0, 100) + (mergedContent.length > 100 ? '...' : ''))
  
  // 清空待发送列表
  pendingMessages.value = []
  console.log('[ChatMobile] ✅ 待发送队列已清空')
  
  // 实际发送合并后的消息
  console.log('[ChatMobile] 🚀 开始发送到后端...')
  await sendMessageInternal(mergedContent, mergedDisplayText)
  console.log('[ChatMobile] ✅ 发送完成')
  console.log('[ChatMobile] ═══════════════════════════════════════')
}

// 🎯 处理消息队列
async function processMessageQueue() {
  if (isProcessingQueue.value || messageQueue.value.length === 0) return
  
  console.log('[ChatMobile] 🔄 开始处理消息队列，队列长度:', messageQueue.value.length)
  isProcessingQueue.value = true
  
  while (messageQueue.value.length > 0) {
    const msg = messageQueue.value.shift()
    if (msg) {
      console.log('[ChatMobile] 📤 处理队列消息:', msg.content)
      await sendMessageInternal(msg.content, msg.customDisplayText)
    }
  }
  
  console.log('[ChatMobile] ✅ 队列处理完成')
  isProcessingQueue.value = false
}

// 🎯 添加消息到队列(改造:支持延迟和合并)
function addMessageToQueue(content: string, customDisplayText?: string) {
  console.log('[ChatMobile] ┌─────────────────────────────────────────')
  console.log('[ChatMobile] │ 📨 新消息加入待发送队列')
  console.log('[ChatMobile] ├─────────────────────────────────────────')
  console.log('[ChatMobile] │ 时间:', new Date().toLocaleTimeString())
  console.log('[ChatMobile] │ 内容:', content.substring(0, 50) + (content.length > 50 ? '...' : ''))
  console.log('[ChatMobile] │ 显示文本:', customDisplayText?.substring(0, 30) || '(与内容相同)')
  console.log('[ChatMobile] │ 内容长度:', content.length, '字符')
  
  // 添加到待发送列表
  pendingMessages.value.push({ content, customDisplayText })
  console.log('[ChatMobile] │ ✅ 已添加到待发送队列')
  console.log('[ChatMobile] │ 当前队列长度:', pendingMessages.value.length)
  
  // 清除之前的定时器
  if (sendTimer) {
    clearTimeout(sendTimer)
    sendTimer = null
    console.log('[ChatMobile] │ ⏹️ 清除旧的发送定时器')
  }
  if (inputMonitorTimer) {
    clearTimeout(inputMonitorTimer)
    inputMonitorTimer = null
    console.log('[ChatMobile] │ ⏹️ 清除旧的输入监听定时器')
  }
  
  console.log('[ChatMobile] │ ⏰ 启动新的监听定时器(500ms间隔)')
  console.log('[ChatMobile] └─────────────────────────────────────────')
  
  let checkCount = 0
  
  // 启动输入监听定时器(每500ms检查一次)
  const checkInputAndSend = () => {
    checkCount++
    const now = Date.now()
    const timeSinceLastInput = now - lastInputTime.value
    
    console.log('[ChatMobile] ⏱️ 监听检查 #' + checkCount + ':', {
      当前时间: new Date().toLocaleTimeString(),
      输入框有内容: !!inputText.value.trim(),
      输入框内容长度: inputText.value.length,
      距上次输入: timeSinceLastInput + 'ms',
      待发送消息数: pendingMessages.value.length
    })
    
    // 如果输入框有内容且最后输入时间在5秒内,继续等待
    if (inputText.value.trim() && timeSinceLastInput < 5000) {
      console.log('[ChatMobile] ⏳ 检测到输入框有内容且用户可能还在输入')
      console.log('[ChatMobile]    - 输入框: "' + inputText.value.substring(0, 30) + (inputText.value.length > 30 ? '...' : '') + '"')
      console.log('[ChatMobile]    - 距上次输入: ' + timeSinceLastInput + 'ms (< 5000ms)')
      console.log('[ChatMobile]    - 决策: 延迟发送,继续监听')
      inputMonitorTimer = setTimeout(checkInputAndSend, 500)
      return
    }
    
    // 如果3秒内没有新输入,合并发送
    if (timeSinceLastInput >= 3000) {
      console.log('[ChatMobile] ⏰ 触发条件满足:')
      console.log('[ChatMobile]    - 距上次输入: ' + timeSinceLastInput + 'ms (≥ 3000ms)')
      console.log('[ChatMobile]    - 输入框状态: ' + (inputText.value.trim() ? '有内容(但超时)' : '空'))
      console.log('[ChatMobile]    - 决策: 立即合并发送')
      console.log('[ChatMobile] ')
      flushPendingMessages()
    } else {
      const remaining = 3000 - timeSinceLastInput
      console.log('[ChatMobile] ⏳ 继续等待...')
      console.log('[ChatMobile]    - 剩余等待时间: ' + remaining + 'ms')
      console.log('[ChatMobile]    - 下次检查: 500ms后')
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
  
  console.log('[ChatMobile] ')
  console.log('[ChatMobile] ╔═══════════════════════════════════════════╗')
  console.log('[ChatMobile] ║   📤 用户点击发送按钮                    ║')
  console.log('[ChatMobile] ╚═══════════════════════════════════════════╝')
  console.log('[ChatMobile] 📍 当前状态:')
  console.log('[ChatMobile]    - 时间:', new Date().toLocaleTimeString())
  console.log('[ChatMobile]    - 待发送队列长度:', pendingMessages.value.length)
  console.log('[ChatMobile]    - 本次消息内容:', content.substring(0, 50) + (content.length > 50 ? '...' : ''))
  console.log('[ChatMobile]    - 本次消息长度:', content.length, '字符')
  
  // 🎯 立即在前端显示当前这一条消息（不合并）
  const userMsg: ChatMessage = {
    id: 'user_' + Date.now(),
    role: 'user',
    content: content,
    timestamp: Date.now(),
    displayText: customDisplayText,
    status: 'sending' // 初始状态：发送中
  }
  messages.value.push(userMsg)
  const msgIndex = messages.value.length - 1
  scrollToBottom(true) // 🎯 强制滚动到底部（用户主动发送消息）
  console.log('[ChatMobile] ✅ 用户消息已显示在界面（独立显示）')
  
  // 🎯 100ms后更新状态为"已送达"
  setTimeout(() => {
    if (messages.value[msgIndex]) {
      messages.value[msgIndex].status = 'sent'
      console.log('[ChatMobile] ✅ 消息状态更新为已送达')
    }
  }, 100)
  
  // 只有在非自定义消息时才清空输入框
  if (!customContent) {
    inputText.value = ''
    handleInput()
    console.log('[ChatMobile] 🗑️ 输入框已清空')
  }
  
  // 添加到队列（后台合并处理）
  console.log('[ChatMobile] ➡️ 添加到待发送队列...')
  addMessageToQueue(content, customDisplayText)
}

// 🎯 内部实际发送消息的函数
async function sendMessageInternal(content: string, customDisplayText?: string) {
  if (!content || !sessionId.value) return

  error.value = ''
  
  // 🎯 不再在这里添加用户消息（已在sendMessage中添加）

  try {
    sending.value = true
    isAgentTyping.value = true // 🎯 显示"正在输入"

    let reply = ''
    let audioUrl: string | undefined
    let mime = ''
    let audioFormat = ''

    // 🎯 后端更新：调用新接口，只返回文本、情感和message_id
    const res = await sessionService.sendMessage(sessionId.value, agentId.value || '', content)
    console.log('[ChatMobile] 📥 后端返回数据:', res?.data)
    
    reply = res?.data?.content ?? ''
    const messageId = (res?.data as any)?.message_id
    const emotionFromBackend = String(res?.data?.emotion || '').toLowerCase().trim()
    console.log('[ChatMobile] 🎭 提取到的情感值:', emotionFromBackend, '原始值:', res?.data?.emotion, 'Type:', typeof res?.data?.emotion)
    
    // 🎯 根据显示模式决定是否调用音频接口
    // 仅语音模式：需要音频（用于播放）+ 文本（用于转文本功能）
    // 仅文本模式：只需要文本，不调用音频接口
    let audioFailed = false
    if (displayMode.value === 'voice' && messageId && sessionId.value) {
      try {
        const audioRes = await sessionService.getAudio(sessionId.value, messageId)
        console.log('[ChatMobile] 🎵 音频接口返回:', audioRes?.data)
        
        const audioType = String(audioRes?.data?.audio_type || '').toLowerCase()
        audioFormat = String(audioRes?.data?.audio_format || '').toLowerCase()
        const audioData = audioRes?.data?.audio_data
        
        mime = audioType || (audioFormat === 'wav' ? 'audio/wav' : audioFormat === 'mp3' ? 'audio/mpeg' : '')
        
        if (audioData && mime) {
          try {
            audioUrl = createAudioUrl(audioData, mime)
            console.log('[ChatMobile] ✅ 音频URL创建成功')
          } catch (e) {
            console.error('[ChatMobile] 创建音频URL失败:', e)
            audioFailed = true
          }
        } else {
          console.warn('[ChatMobile] ⚠️ 音频数据不完整')
          audioFailed = true
        }
      } catch (audioErr) {
        console.error('[ChatMobile] ❌ 获取音频失败:', audioErr)
        audioFailed = true
      }
      
      // 🎯 如果音频获取失败，回退到文本模式显示
      if (audioFailed) {
        console.warn('[ChatMobile] ⚠️ 音频获取失败，回退到文本模式显示')
        // 不修改全局 displayMode，只影响这条消息
      }
    } else {
      console.log('[ChatMobile] 📝 仅文本模式，跳过音频接口调用')
    }
    
    // 🎭 新增:50%概率触发情感响应
    let triggeredEmotion: string | null = null
    if (emotionFromBackend) {
      triggeredEmotion = triggerEmotionResponseWithProbability(emotionFromBackend, 0.5)
    }
    
    // 🎯 新增：使用分段显示
    const replyContent = reply || '（无返回内容）'
    // 如果音频失败，不传递audioUrl，强制显示文本
    await displaySegmentedMessage(
      replyContent, 
      audioFailed ? undefined : audioUrl, 
      audioFailed ? undefined : mime, 
      audioFailed ? undefined : audioFormat, 
      triggeredEmotion, 
      audioFailed
    )

  } catch (e: any) {
    isAgentTyping.value = false // 🎯 隐藏"正在输入"
    
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(e, {
      operation: '发送消息',
      component: 'ChatMobile'
    }, false) // 🎯 关闭静默模式，让 Toast 统一显示错误
    
    // 🎯 error.value 只显示简洁的错误信息（不包含追踪ID）
    error.value = errorCode.message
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

// 🎯 新增：分段显示消息（移动端）
async function displaySegmentedMessage(
  content: string,
  audioUrl?: string,
  audioType?: string,
  audioFormat?: string,
  emotion?: string | null,
  audioFailed: boolean = false
) {
  console.log('[ChatMobile] 📨 开始分段显示消息，内容长度:', content.length)
  
  // 🎯 记录当前显示模式（用于所有分段）
  // 如果音频失败，强制使用文本模式
  const currentMode = audioFailed ? 'text' : displayMode.value
  if (audioFailed) {
    console.warn('[ChatMobile] ⚠️ 音频失败，强制使用文本模式显示此消息')
  }
  
  // 🎯 读取设置：是否开启自动分段
  const enableSegment = localStorage.getItem('enable_message_segment') !== 'false'
  
  // 使用分段器（如果开启）
  const segments = enableSegment && content.length > 15 
    ? splitMessage(content) 
    : [{ text: content, delay: 0, type: 'conclusion' as const }]
  console.log('[ChatMobile] 📊 分段结果:', segments.length, '段', segments)
  
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const isLast = i === segments.length - 1
    
    // 等待延迟
    if (seg.delay > 0) {
      await new Promise(resolve => setTimeout(resolve, seg.delay))
    }
    
    // 添加实际消息（不再使用typing气泡）
    const botMsg: ChatMessage = {
      id: `bot_seg_${Date.now()}_${i}`,
      role: 'assistant',
      content: seg.text,
      timestamp: Date.now(),
      // 🎯 保存完整的原始内容(用于转文字功能)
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
    scrollToBottom() // 🎯 接收消息时自动滚动（不强制，尊重用户滚动行为）
    
    // 🎯 启动打字机效果(速度20ms/字符)
    await nextTick() // 等待DOM更新
    startTypingEffect(msgIndex, seg.text, 20)
    
    // 🎯 自动语音转文本:如果开启了设置且是最后一段且有音频,自动展开文本
    if (isLast && audioUrl) {
      const autoConvert = localStorage.getItem('enable_auto_voice_to_text') === 'true'
      console.log('[ChatMobile] 🎯 检查自动转文本:', { 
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
          console.log('[ChatMobile] 🎯 准备触发自动转文本，消息ID:', msgId)
          // 🎯 通过 ID 查找消息，确保获取到数组中的实际引用
          const targetMsg = messages.value.find(m => m.id === msgId)
          if (targetMsg) {
            console.log('[ChatMobile] 🎯 找到目标消息，开始转文本:', {
              id: targetMsg.id,
              hasAudioUrl: !!targetMsg.audioUrl,
              hasOriginalContent: !!targetMsg.originalContent,
              content: targetMsg.content
            })
            handleConvertToText(targetMsg, true) // 传入true表示强制显示
          } else {
            console.error('[ChatMobile] ❌ 未找到目标消息:', msgId)
          }
        }, 300)
      }
    }
    
    // 触发 Live2D 动作(每段都触发)
    if (seg.text.trim()) {
      const cue = pickCue(seg.text)
      live2dRef.value?.playCue?.(cue)
    }
  }
  
  // 🎯 所有分段完成后，隐藏"正在输入"
  isAgentTyping.value = false
  
  console.log('[ChatMobile] ✅ 分段显示完成')
}

// 根据内容选择动作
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
 */
function triggerEmotionResponseWithProbability(emotion: string, probability: number = 0.5): string | null {
  // 随机判断是否触发
  const shouldTrigger = Math.random() < probability
  
  if (!shouldTrigger) {
    console.log(`[ChatMobile] 🎭 情感响应跳过 (概率: ${(probability * 100).toFixed(0)}%, 情感: ${emotion})`)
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
    console.log(`[ChatMobile] 🎭 平静类情感,保持待机状态 (情感: ${emotion})`)
    return null
  }
  
  console.log(`[ChatMobile] 🎭 触发对话情感响应 (概率: ${(probability * 100).toFixed(0)}%, 情感: ${emotion} -> ${category})`)
  
  // 🆕 使用新API: playDialogEmotion (临时播放,不改变AI主要情感)
  try {
    live2dRef.value?.playDialogEmotion?.(category)
  } catch (e) {
    console.error('[ChatMobile] 播放对话情感失败:', e)
  }
  
  return category
}

// 快捷回复
// 快捷回复功能已移除
// function selectQuickReply(reply: string) {
//   inputText.value = reply
//   showQuickReplies.value = false
//   inputEl.value?.focus()
// }

// 音频播放控制
function onAudioPlay(el: HTMLAudioElement, messageId: string) {
  try {
    live2dRef.value?.attachAudioElement?.(el)
    
    // 🎯 优先使用消息保存的对话情感,没有则使用AI主要情感(兜底)
    const message = messages.value.find(m => m.id === messageId)
    let category = null
    
    if (message?.emotion) {
      // 使用对话情感(50%触发时保存的)
      category = message.emotion
      console.log(`[ChatMobile] 🎵 使用对话情感: ${category}`)
    } else {
      // 兜底:使用AI主要情感
      category = live2dRef.value?.getCurrentEmotionCategory?.()
      console.log(`[ChatMobile] 🎵 使用AI主要情感: ${category}`)
      
      // 💾 保存实际使用的情感到消息对象,确保onAudioEnded时能获取到相同的情感
      if (message && category) {
        message.emotion = category
        console.log(`[ChatMobile] 💾 保存播放时情感: ${category}`)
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
      console.log(`[ChatMobile] 🎵 音频播放开始 - 情感: ${category}, 表情: ${emotionResponse.expression}, 手势: ${emotionResponse.gesture}`)
    } else {
      // 无手势,仅播放表情
      // 如果定义了playExpression,使用播放时专用表情(如开心类的眯眼)
      const targetExpression = emotionResponse?.playExpression || emotionResponse?.expression
      if (targetExpression && targetExpression !== 'default') {
        live2dRef.value?.playExpression?.(targetExpression, 0)
        console.log(`[ChatMobile] 🎵 音频播放开始 - 情感: ${category}, 表情: ${targetExpression}`)
      }
    }
  } catch (e) {
    console.error('[ChatMobile] 播放情感动作失败:', e)
  }
}

function onAudioPause(el: HTMLAudioElement, _messageId: string) {
  try {
    live2dRef.value?.detachAudioElement?.(el)
  } catch (e) {
    console.error('音频暂停控制失败', e)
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
      console.log(`[ChatMobile] 🎵 音频结束 - 释放手势: ${emotionResponse.gesture}, 保持表情: ${emotionResponse.keepExpression}`)
    } else {
      // 开心类情感:恢复默认表情
      if (!emotionResponse?.keepExpression) {
        live2dRef.value?.resetExpression?.()
        console.log(`[ChatMobile] 🎵 音频结束 - 恢复默认表情`)
      }
    }
  } catch (e) {
    console.error('[ChatMobile] 释放情感动作失败:', e)
  }
}

// UI 控制
function toggleVoice() {
  isVoiceMode.value = !isVoiceMode.value
}

// Emoji选择器控制
function toggleEmojiPicker() {
  showEmojiPicker.value = !showEmojiPicker.value
}

function insertEmoji(emoji: string) {
  // 插入emoji到光标位置
  const textarea = inputEl.value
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
      handleInput() // 更新输入框高度
    })
  } else {
    // 如果找不到textarea,直接追加到末尾
    inputText.value += emoji
  }
  
  // 不关闭emoji面板,方便连续选择
  // showEmojiPicker.value = false
}

// 语音识别相关函数
// 处理语音识别结果
function handleVoiceTranscribed(text: string, sessionId?: string) {
  console.log('语音识别结果:', text, 'Session ID:', sessionId)
  
  if (text.trim()) {
    // 将识别的文本设置到输入框
    inputText.value = text
    
    // 保持语音模式不变，不自动切换回输入模式
    // isVoiceMode.value = false  // 已移除
    
    // 自动发送识别的文本
    nextTick(() => {
      sendMessage()
    })
  }
}

// 处理语音错误
function handleVoiceError(errorMsg: string) {
  error.value = errorMsg
  setTimeout(() => {
    error.value = ''
  }, 3000)
}

// 加载 Agent 信息
async function loadAgentName() {
  if (!agentId.value) return
  try {
    const res = await agentService.getAgentDetail(agentId.value)
    agentName.value = res.data?.name || ''
  } catch (e) {
    console.error('加载 Agent 信息失败', e)
  }
}

// 点击外部关闭emoji选择器
const handleClickOutsideEmoji = (e: Event) => {
  if (emojiPickerEl.value && !emojiPickerEl.value.contains(e.target as Node)) {
    const emojiBtn = document.querySelector('.emoji-btn-mobile')
    if (emojiBtn && !emojiBtn.contains(e.target as Node)) {
      showEmojiPicker.value = false
    }
  }
}

// 生命周期
onMounted(async () => {
  sessionId.value = localStorage.getItem('current_session_id')
  agentId.value = localStorage.getItem('current_agent_id')
  
  await loadAgentName()

  // 加载历史消息
  if (sessionId.value) {
    try {
      // 🎯 获取最近200条消息
      const res = await sessionService.getMessages(sessionId.value, 1, 200)
      const rawMessages = Array.isArray(res.data) ? res.data : []
      
      // 🎯 强制按时间戳正序排列（旧→新），确保最新消息在数组末尾
      const sortedMessages = rawMessages.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
      
      // 🎯 处理历史消息：将长的 assistant 消息分段展示
      messages.value = processHistoryMessages(sortedMessages)
      
      // 🎯 等待DOM渲染完成
      await nextTick()
      await nextTick()
      
      // 🎯 多次重试滚动到底部，确保显示最新消息
      setTimeout(() => {
        if (messagesEl.value) {
          messagesEl.value.scrollTop = messagesEl.value.scrollHeight
          console.log('[ChatMobile] 📍 第1次滚动到底部')
        }
      }, 100)
      
      setTimeout(() => {
        if (messagesEl.value) {
          messagesEl.value.scrollTop = messagesEl.value.scrollHeight
          console.log('[ChatMobile] 📍 第2次滚动到底部')
        }
      }, 300)
      
      setTimeout(() => {
        if (messagesEl.value) {
          messagesEl.value.scrollTop = messagesEl.value.scrollHeight
          console.log('[ChatMobile] 📍 第3次滚动到底部')
        }
      }, 600)
      
    } catch (e: any) {
      error.value = '加载历史消息失败'
    }
  }
  
  // 移动端音频自动播放解锁：在用户首次交互时解锁 AudioContext
  const unlockAudio = () => {
    try {
      // 创建一个静音音频并播放，解锁浏览器的音频策略
      const audio = new Audio()
      audio.volume = 0
      const playPromise = audio.play()
      if (playPromise !== undefined) {
        playPromise.then(() => {
          audio.pause()
          console.log('[ChatMobile] 音频上下文已解锁')
        }).catch(() => {
          // 静默失败
        })
      }
    } catch {
      // 静默失败
    }
  }
  
  // 监听用户首次交互（touchstart 或 click）
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true })
  document.addEventListener('click', unlockAudio, { once: true, passive: true })
  
  // 添加emoji选择器点击外部监听
  nextTick(() => {
    document.addEventListener('click', handleClickOutsideEmoji)
  })
})

onUnmounted(() => {
  // 🎯 清理定时器
  if (sendTimer) clearTimeout(sendTimer)
  if (inputMonitorTimer) clearTimeout(inputMonitorTimer)
  if (scrollTimeout) clearTimeout(scrollTimeout)
  // VoiceRecorder 组件会自己管理 WebSocket 连接的清理
  
  // 清理emoji选择器点击外部监听
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', handleClickOutsideEmoji as EventListener)
  }
})

// 🎯 移除自动滚动的 watch，改为在需要时主动调用
// 原因：watch 会在用户滚动时也触发自动滚动，导致体验不佳
// watch(messages, () => {
//   nextTick(() => {
//     scrollToBottom()
//   })
// }, { deep: true })
</script>

<style scoped>
.chat-mobile {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  max-width: 100vw;
  background: linear-gradient(135deg, #f5f7fa 0%, #fef5f8 100%);
  overflow: hidden; /* 🎯 关键:禁止内容层滚动 */
  position: relative;
}

/* 顶部标题栏 */
.chat-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  padding: 12px 16px;
  padding-top: calc(12px + env(safe-area-inset-top, 0));
  padding-top: calc(12px + constant(safe-area-inset-top, 0)); /* iOS 11兼容 */
  /* 🎯 最小高度保证按钮不被覆盖 */
  min-height: 64px;
  /* 🎨 纯色背景 - 移除毛玻璃效果 */
  background: linear-gradient(135deg, #BA8FFF 0%, #FFB3E6 100%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  z-index: 100;
  /* iOS键盘弹出时保持固定 */
  -webkit-transform: translate3d(0, 0, 0);
  transform: translate3d(0, 0, 0);
  will-change: transform;
}

.back-btn,
.settings-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  border: none;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s;
}

.back-btn:active,
.settings-btn:active {
  background: rgba(255,255,255,0.3);
  transform: scale(0.95);
}

.header-title {
  flex: 1;
  text-align: center;
  padding: 0 12px;
}

.header-title h2 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 设置菜单弹出层 */
.settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 9999;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding-top: calc(56px + env(safe-area-inset-top));
  padding-right: 8px;
}

.settings-menu {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  min-width: 200px;
  max-width: 280px;
  overflow: hidden;
  animation: slideDown 0.2s ease-out;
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

.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: white;
}

.settings-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.settings-header .close-btn {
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

.settings-header .close-btn:active {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(0.95);
}

.settings-content {
  padding: 8px 0;
}

.settings-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: none;
  border: none;
  text-align: left;
  font-size: 15px;
  color: #333;
  cursor: pointer;
  transition: all 0.2s;
}

.settings-item:active {
  background: #f5f5f5;
}

.settings-item svg {
  flex-shrink: 0;
  opacity: 0.7;
}

.settings-item span {
  flex: 1;
}

/* Live2D 区域 */
.live2d-section {
  position: fixed;
  top: 56px; /* 紧贴头栏下方 */
  top: calc(56px + env(safe-area-inset-top, 0)); /* 考虑安全区域 */
  top: calc(56px + constant(safe-area-inset-top, 0)); /* iOS 11兼容 */
  left: 0;
  right: 0;
  width: 100%;
  max-width: 100%;
  background: transparent; /* 折叠时透明 */
  border-bottom: none;
  box-shadow: none;
  overflow: hidden;
  transition: all 0.3s ease;
  z-index: 90; /* 低于头栏但高于消息区域 */
  /* GPU加速优化 */
  will-change: height;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  /* 防止子元素撑开 */
  contain: layout size style;
  /* iOS键盘弹出时保持固定 */
  -webkit-transform: translate3d(0, 0, 0);
  transform: translate3d(0, 0, 0);
}

/* 展开状态时显示白色背景 */
.live2d-section:not(.collapsed) {
  background: #fff;
  border-bottom: 1px solid rgba(0,0,0,0.05);
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

/* 折叠状态 */
.live2d-section.collapsed {
  height: 0 !important; /* 折叠后完全隐藏 */
}

.live2d-controls {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  gap: 8px;
  z-index: 20;
  pointer-events: auto; /* 确保可点击 */
}

.control-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255,255,255,0.9);
  border: none;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.control-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.control-btn.toggle-btn {
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  box-shadow: 0 2px 12px rgba(186, 143, 255, 0.4);
}

.control-btn:active:not(:disabled) {
  transform: scale(0.95);
  background: rgba(255,255,255,1);
}

.control-btn.toggle-btn:active {
  background: linear-gradient(135deg, #A87FEE 0%, #FF88BB 100%);
}

/* 展开标签 - 半圆胶囊样式（仅图标）*/
.live2d-expand-tab {
  position: fixed;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  border-radius: 0 0 12px 12px;
  cursor: pointer;
  user-select: none;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.3);
  z-index: 95;
}

.live2d-expand-tab:hover {
  background: linear-gradient(135deg, #FF88BB 0%, #FFAAD5 100%);
  box-shadow: 0 3px 10px rgba(255, 153, 204, 0.4);
  transform: translateY(1px);
}

.live2d-expand-tab:active {
  background: linear-gradient(135deg, #FF77AA 0%, #FF99C4 100%);
  transform: translateY(2px) scale(0.98);
  box-shadow: 0 1px 4px rgba(255, 153, 204, 0.25);
}

.live2d-expand-tab svg {
  flex-shrink: 0;
}

/* 消息区域 */
.messages-section {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding-left: 12px;
  padding-right: 12px;
  padding-top: calc(56px + env(safe-area-inset-top, 0px)); /* 为fixed的头部留出空间 */
  padding-bottom: 20px;
  -webkit-overflow-scrolling: touch;
  /* 滚动性能优化 */
  will-change: scroll-position;
  transform: translateZ(0);
  /* 🎨 纯色背景 - 移除毛玻璃效果 */
  background: linear-gradient(135deg, #f5f7fa 0%, #fef5f8 100%);
}

.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  gap: 8px;
  color: #999;
  font-size: 14px;
}

/* 🎯 隐藏消息提示(加载更多按钮) */
.hidden-messages-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 12px;
  margin-bottom: 12px;
}

.load-more-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, 
    rgba(186, 143, 255, 0.12) 0%, 
    rgba(255, 153, 204, 0.12) 100%
  );
  border: 1.5px solid rgba(186, 143, 255, 0.3);
  border-radius: 24px;
  color: #BA8FFF;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.15);
  backdrop-filter: blur(10px);
}

.load-more-btn:hover {
  background: linear-gradient(135deg, 
    rgba(186, 143, 255, 0.18) 0%, 
    rgba(255, 153, 204, 0.18) 100%
  );
  border-color: rgba(186, 143, 255, 0.5);
  box-shadow: 0 4px 12px rgba(186, 143, 255, 0.25);
  transform: translateY(-2px);
}

.load-more-btn:active {
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(186, 143, 255, 0.2);
}

.load-more-btn svg {
  transition: transform 0.3s ease;
}

.load-more-btn:hover svg {
  transform: translateY(-2px);
}

/* 赛博主题下的加载更多按钮 */
.cyber-theme .load-more-btn {
  background: linear-gradient(135deg, 
    rgba(138, 43, 226, 0.2) 0%, 
    rgba(100, 149, 237, 0.15) 100%
  );
  border-color: rgba(138, 43, 226, 0.4);
  color: #00d9ff;
  box-shadow: 0 2px 8px rgba(138, 43, 226, 0.2), 0 0 15px rgba(138, 43, 226, 0.1);
  text-shadow: 0 0 8px rgba(0, 217, 255, 0.5);
}

.cyber-theme .load-more-btn:hover {
  background: linear-gradient(135deg, 
    rgba(138, 43, 226, 0.3) 0%, 
    rgba(100, 149, 237, 0.25) 100%
  );
  border-color: rgba(138, 43, 226, 0.6);
  box-shadow: 0 4px 12px rgba(138, 43, 226, 0.3), 0 0 20px rgba(138, 43, 226, 0.2);
}

/* 虚拟滚动容器样式 */
.virtual-scroller {
  height: 100%;
  width: 100%;
}

/* 虚拟滚动内的消息列表 */
.virtual-scroller .message-list {
  padding: 0;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #999;
  text-align: center;
}

.empty-hint svg {
  margin-bottom: 12px;
}

.message-item {
  display: flex;
  animation: messageIn 0.3s ease;
  margin-bottom: 8px;
}

@keyframes messageIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message-self {
  justify-content: flex-end;
}

.message-other {
  justify-content: flex-start;
}

.message-bubble {
  max-width: 75%;
  position: relative;
  /* 文字换行处理 */
  word-wrap: break-word;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}

/* 包含转换文本时，扩大气泡宽度到几乎全屏 */
.message-bubble:has(.converted-text) {
  max-width: 95%;
}

.message-self .message-bubble {
  /* 🎨 增强玻璃拟态 */
  background: linear-gradient(135deg, 
    rgba(168, 216, 234, 0.6) 0%, 
    rgba(168, 216, 234, 0.45) 100%
  );
  backdrop-filter: blur(12px) saturate(150%);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  border: 1.5px solid rgba(168, 216, 234, 0.5);
  border-left: 3px solid rgba(124, 178, 255, 0.7);
  border-radius: 16px;
  padding: 10px 14px;
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 4px 16px rgba(124, 178, 255, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.message-other .message-bubble {
  /* 🎨 增强玻璃拟态 */
  background: linear-gradient(135deg, 
    rgba(255, 179, 230, 0.6) 0%, 
    rgba(255, 179, 230, 0.45) 100%
  );
  backdrop-filter: blur(12px) saturate(150%);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  border: 1.5px solid rgba(255, 179, 230, 0.5);
  border-left: 3px solid rgba(255, 153, 204, 0.7);
  border-radius: 16px;
  padding: 10px 14px;
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 4px 16px rgba(255, 153, 204, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.typing-indicator {
  display: flex;
  gap: 3px;
  padding: 6px 0;
  align-items: center;
}

.typing-indicator span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #bbb;
  animation: typing 1.2s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.15s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  30% {
    transform: scale(1.1);
    opacity: 1;
  }
}

.message-content p {
  margin: 0;
  line-height: 1.4;
  font-size: 14px;
  color: #333;
  word-wrap: break-word;
}

.message-self .message-content p {
  color: #fff;
}

/* 音频区域布局 */
.audio-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

/* 🎯 音频组件加载中状态 */
.audio-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  min-height: 40px;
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

.message-self .converted-text {
  background: transparent;
  border: none;
  color: #fff;
}

/* 🎯 打字机光标动画 */
.typing-cursor {
  display: inline-block;
  margin-left: 2px;
  animation: blink 0.8s infinite;
  font-weight: 300;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* 🎯 消息底部：时间戳 + 状态 */
.message-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.message-time {
  font-size: 11px;
  color: rgba(0, 0, 0, 0.48);
  font-weight: 500;
  letter-spacing: 0.2px;
}

/* 🌟 消息状态指示器 */
.message-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(0, 0, 0, 0.48);
  font-weight: 500;
}

.message-status .status-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
}

.message-status .status-text {
  white-space: nowrap;
}

/* 发送中状态 */
.message-status.status-sending .status-icon {
  color: rgba(0, 0, 0, 0.35);
}

.message-status.status-sending .status-text {
  color: rgba(0, 0, 0, 0.35);
}

/* 已送达状态 */
.message-status.status-sent .status-icon {
  color: rgba(0, 200, 83, 0.8);
}

.message-status.status-sent .status-text {
  color: rgba(0, 0, 0, 0.4);
}

/* 发送失败状态 */
.message-status.status-failed .status-icon {
  color: rgba(255, 59, 48, 0.8);
}

.message-status.status-failed .status-text {
  color: rgba(255, 59, 48, 0.8);
}

/* 旋转动画（发送中图标） */
.spinner-icon {
  animation: spin-status 1s linear infinite;
}

@keyframes spin-status {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.audio-player-mobile {
  margin-top: 0;
  background: transparent;
  border-radius: 0;
  padding: 0;
  overflow: visible;
}

.message-self .audio-player-mobile {
  background: transparent;
}

/* 🎯 移动端使用微信风格 - 保持原有颜色 */
.audio-player-mobile :deep(.audio-player-wrapper.wechat-style) {
  margin-top: 4px;
  max-width: 160px;
  padding: 6px 10px;
}

.audio-player-mobile :deep(.audio-controls) {
  gap: 8px;
}

.audio-player-mobile :deep(.audio-btn) {
  width: 28px;
  height: 28px;
  font-size: 11px;
}

.audio-player-mobile :deep(.time-display) {
  font-size: 12px;
}

.audio-player-mobile :deep(.voice-wave) {
  height: 14px;
}

.audio-player-mobile :deep(.wave-bar) {
  width: 2.5px;
}

.audio-player-mobile :deep(.wave-bar:nth-child(1)) {
  height: 6px;
}

.audio-player-mobile :deep(.wave-bar:nth-child(2)) {
  height: 12px;
}

.audio-player-mobile :deep(.wave-bar:nth-child(3)) {
  height: 8px;
}

/* 输入区域 */
.input-section {
  /* 🎨 玻璃拟态效果 */
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.85) 0%, 
    rgba(255, 255, 255, 0.7) 100%
  );
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  border-top: 1.5px solid rgba(255, 255, 255, 0.8);
  padding: 10px 14px;
  padding-bottom: calc(10px + env(safe-area-inset-bottom));
  /* 🎯 不使用fixed,让输入框跟随键盘自然上移 */
  flex-shrink: 0;
  z-index: 100;
  box-shadow: 
    0 -4px 20px rgba(186, 143, 255, 0.12),
    0 -2px 8px rgba(0, 0, 0, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 1);
  
  /* 🎯 移动端键盘优化 - 确保输入框始终可见 */
  position: relative;
  /* 确保在键盘弹出时保持在可见区域 */
  min-height: 60px;
  /* 防止被键盘遮挡 */
  scroll-margin-bottom: 20px;
  -webkit-scroll-margin-bottom: 20px;
}

/* AI生成水印 - 在输入框上方 */
.input-section::before {
  content: '内容由AI生成';
  position: absolute;
  right: 12px;
  top: -18px;
  font-size: 10px;
  font-weight: 500;
  color: rgba(0, 0, 0, 0.15);
  pointer-events: none;
  user-select: none;
  letter-spacing: 1px;
  z-index: 101; /* 高于输入框的 z-index: 100 */
}

.quick-replies {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  overflow-x: auto;
  padding: 4px 0;
  -webkit-overflow-scrolling: touch;
}

.quick-replies::-webkit-scrollbar {
  display: none;
}

.quick-reply-btn {
  flex-shrink: 0;
  padding: 6px 14px;
  background: linear-gradient(135deg, #FFB3BA 0%, #FFC8DD 100%);
  color: #fff;
  border: none;
  border-radius: 16px;
  font-size: 13px;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(255,179,186,0.3);
  cursor: pointer;
  transition: all 0.2s;
}

.quick-reply-btn:active {
  transform: scale(0.95);
}

.input-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.voice-btn,
.send-btn {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.voice-btn.active {
  color: #666;
}

.send-btn {
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.4);
}

.send-btn:active {
  transform: scale(0.95);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Emoji按钮(移动端) */
.emoji-btn-mobile {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.emoji-btn-mobile:active {
  color: #FF99CC;
  transform: scale(0.95);
}

/* Emoji选择器面板(移动端) */
.emoji-picker-mobile {
  position: fixed;
  bottom: calc(60px + env(safe-area-inset-bottom));
  left: 0;
  right: 0;
  background: #fff;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
  max-height: 50vh;
  display: flex;
  flex-direction: column;
  z-index: 200;
}

.emoji-picker-header-mobile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  color: #fff;
  font-weight: 600;
  font-size: 15px;
  flex-shrink: 0;
}

.close-emoji-btn-mobile {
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

.close-emoji-btn-mobile:active {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(0.95);
}

.emoji-grid-mobile {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 8px;
  padding: 16px;
  overflow-y: auto;
  flex: 1;
  -webkit-overflow-scrolling: touch;
}

.emoji-grid-mobile::-webkit-scrollbar {
  width: 4px;
}

.emoji-grid-mobile::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
}

.emoji-grid-mobile::-webkit-scrollbar-thumb {
  background: rgba(186, 143, 255, 0.3);
  border-radius: 2px;
}

.emoji-item-mobile {
  width: 100%;
  aspect-ratio: 1;
  border: none;
  background: transparent;
  font-size: 28px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.15s ease;
}

.emoji-item-mobile:active {
  background: rgba(186, 143, 255, 0.15);
  transform: scale(1.1);
}

/* 赛博主题emoji选择器(移动端) */
.cyber-theme .emoji-picker-mobile {
  background: rgba(26, 26, 46, 0.98);
  border-top: 1px solid rgba(138, 43, 226, 0.4);
  box-shadow: 0 -4px 20px rgba(138, 43, 226, 0.3);
  backdrop-filter: blur(20px);
}

.cyber-theme .emoji-picker-header-mobile {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.8), rgba(100, 149, 237, 0.7));
  color: #00d9ff;
  text-shadow: 0 0 10px rgba(0, 217, 255, 0.6);
}

.cyber-theme .emoji-grid-mobile::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #ba8fff, #8a2be2);
  box-shadow: 0 0 6px rgba(138, 43, 226, 0.5);
}

.cyber-theme .emoji-item-mobile:active {
  background: rgba(138, 43, 226, 0.25);
  box-shadow: 0 0 15px rgba(0, 217, 255, 0.2);
}

.cyber-theme .emoji-btn-mobile {
  color: #ba8fff;
}

.cyber-theme .emoji-btn-mobile:active {
  color: #00d9ff;
}

/* 🎯 发送按钮处理中状态 */
.send-btn.is-processing {
  animation: pulse-glow 1.5s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 2px 8px rgba(255,153,204,0.4);
  }
  50% {
    box-shadow: 0 4px 16px rgba(255,153,204,0.7);
  }
}

/* 🎯 队列数量徽章 */
.queue-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  background: #ff4757;
  color: white;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  box-shadow: 0 2px 6px rgba(255, 71, 87, 0.4);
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

.input-wrapper {
  flex: 1;
  background: #f5f5f5;
  border-radius: 18px;
  overflow: hidden;
  position: relative;
}

.message-input {
  width: 100%;
  border: none;
  background: transparent;
  outline: none;
  font-size: 15px;
  resize: none;
  max-height: 100px;
  font-family: inherit;
  line-height: 1.4;
  padding: 8px 12px;
  padding-right: 60px; /* 为字符计数器留出空间 */
  
  /* 🎯 移动端键盘优化 - 防止输入时页面缩放 */
  font-size: 16px; /* iOS 16px以下会自动缩放页面 */
  -webkit-text-size-adjust: 100%;
  /* 确保输入框在焦点时可见 */
  scroll-margin-bottom: 20px;
  -webkit-scroll-margin-bottom: 20px;
}

/* 字符计数器 */
.char-counter {
  position: absolute;
  right: 12px;
  bottom: 10px;
  font-size: 11px;
  color: #999;
  opacity: 0.7;
  pointer-events: none;
  user-select: none;
  transition: all 0.2s;
  z-index: 1;
}
.char-counter.char-limit {
  color: #ff6b6b;
  opacity: 1;
  font-weight: 600;
}

.message-input:disabled {
  color: #999;
}

/* 错误提示 */
.error-toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0,0,0,0.85);
  color: #fff;
  padding: 12px 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 1000;
  max-width: 80%;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}

.close-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  border: none;
  color: #fff;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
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

/* ========== 赛博朋克主题样式 ========== */
.chat-mobile-wrapper {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden; /* 🎯 关键:禁止外层滚动 */
  /* 渐变背景 */
  background: linear-gradient(135deg, 
    #f8f9fa 0%, 
    #fef5f8 50%, 
    #f5f7fa 100%
  );
  /* iOS键盘弹出修复 - 固定视口高度 */
  height: 100vh;
  height: 100dvh; /* 现代浏览器动态视口 */
  max-height: -webkit-fill-available; /* Safari iOS */
  -webkit-overflow-scrolling: touch;
}

/* ✨ 移动端玻璃拟态装饰背景 */
.glass-decorative-bg-mobile {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

.floating-orbs-mobile {
  position: absolute;
  width: 100%;
  height: 100%;
}

.orb-mobile {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.35;
  animation: orbFloatMobile 18s infinite ease-in-out;
}

.orb-mobile-1 {
  width: 250px;
  height: 250px;
  top: -50px;
  left: -50px;
  background: radial-gradient(circle, 
    rgba(186, 143, 255, 0.3), 
    rgba(186, 143, 255, 0.05)
  );
}

.orb-mobile-2 {
  width: 220px;
  height: 220px;
  bottom: -40px;
  right: -40px;
  background: radial-gradient(circle, 
    rgba(255, 179, 230, 0.28), 
    rgba(255, 179, 230, 0.05)
  );
  animation-delay: -9s;
}

@keyframes orbFloatMobile {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  50% {
    transform: translate(20px, -20px) scale(1.1);
  }
}

.grid-overlay-mobile {
  position: absolute;
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(186, 143, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(186, 143, 255, 0.04) 1px, transparent 1px);
  background-size: 30px 30px;
  animation: gridSlideMobile 25s linear infinite;
  opacity: 0.5;
}

@keyframes gridSlideMobile {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 30px 30px;
  }
}

.cyber-bg-layer {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  z-index: -1;
}

.chat-mobile-wrapper.cyber-theme .chat-mobile {
  background: transparent;
  position: relative;
  z-index: 1;
}

/* 主题切换动画 */
.chat-mobile-wrapper.theme-changing {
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
    filter: brightness(1.8) saturate(1.5);
  }
  60% {
    filter: brightness(0.7) contrast(1.2);
  }
  75% {
    filter: brightness(1.2) contrast(1.1);
  }
  100% {
    filter: brightness(1);
  }
}

/* 扫描线效果 */
.chat-mobile-wrapper.theme-changing::after {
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
  pointer-events: none;
  z-index: 10000;
  animation: scanline 0.7s linear;
}

@keyframes scanline {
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
.chat-mobile-wrapper.theme-changing::before {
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
  pointer-events: none;
  z-index: 9999;
  animation: pulse 0.7s ease-out;
}

@keyframes pulse {
  0% {
    width: 0;
    height: 0;
    margin-left: 0;
    margin-top: 0;
    opacity: 1;
  }
  100% {
    width: 200vmax;
    height: 200vmax;
    margin-left: -100vmax;
    margin-top: -100vmax;
    opacity: 0;
  }
}

/* 头部栏 */
.cyber-theme .chat-header {
  /* 🎯 最小高度保证按钮不被覆盖 */
  min-height: 64px;
  background: linear-gradient(
    180deg,
    rgba(138, 43, 226, 0.15) 0%,
    rgba(100, 149, 237, 0.1) 100%
  );
  border-bottom: 1px solid rgba(138, 43, 226, 0.3);
  backdrop-filter: blur(20px);
}

.cyber-theme .header-title h2 {
  color: #00d9ff;
  text-shadow: 0 0 10px rgba(0, 217, 255, 0.6);
}

.cyber-theme .back-btn,
.cyber-theme .settings-btn {
  color: #ba8fff;
}

/* Live2D区域 */
.cyber-theme .live2d-section {
  background: rgba(26, 26, 46, 0.6);
  border-bottom: 1px solid rgba(138, 43, 226, 0.3);
}

/* Live2D控制按钮 */
.cyber-theme .control-btn {
  background: rgba(26, 26, 46, 0.8);
  border: 1px solid rgba(138, 43, 226, 0.4);
  color: #ba8fff;
  box-shadow: 0 2px 8px rgba(138, 43, 226, 0.3);
}

.cyber-theme .control-btn.toggle-btn {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.8), rgba(100, 149, 237, 0.7));
  border-color: rgba(138, 43, 226, 0.6);
  color: #00d9ff;
  box-shadow: 0 2px 12px rgba(138, 43, 226, 0.5), 0 0 20px rgba(138, 43, 226, 0.3);
}

.cyber-theme .control-btn:active:not(:disabled) {
  background: rgba(26, 26, 46, 0.95);
  border-color: rgba(138, 43, 226, 0.6);
}

.cyber-theme .control-btn.toggle-btn:active {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.9), rgba(100, 149, 237, 0.8));
  box-shadow: 0 3px 15px rgba(138, 43, 226, 0.6), 0 0 25px rgba(138, 43, 226, 0.4);
}

/* Live2D展开标签 */
.cyber-theme .live2d-expand-tab {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.85), rgba(100, 149, 237, 0.75));
  border: 1px solid rgba(138, 43, 226, 0.5);
  color: #00d9ff;
  box-shadow: 0 2px 8px rgba(138, 43, 226, 0.4), 0 0 15px rgba(138, 43, 226, 0.2);
}

.cyber-theme .live2d-expand-tab:hover {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.9), rgba(100, 149, 237, 0.8));
  box-shadow: 0 3px 10px rgba(138, 43, 226, 0.5), 0 0 20px rgba(138, 43, 226, 0.3);
}

.cyber-theme .live2d-expand-tab:active {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.95), rgba(100, 149, 237, 0.85));
  box-shadow: 0 1px 4px rgba(138, 43, 226, 0.4), 0 0 10px rgba(138, 43, 226, 0.2);
}

/* 消息区域 */
.cyber-theme .messages-section {
  background: transparent;
}

.cyber-theme .messages-section::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #ba8fff, #8a2be2);
  box-shadow: 0 0 6px rgba(138, 43, 226, 0.5);
}

/* 消息气泡 */
.cyber-theme .message-self .message-bubble {
  background: linear-gradient(
    160deg,
    rgba(0, 217, 255, 0.25) 0%,
    rgba(100, 149, 237, 0.15) 100%
  );
  border: 1px solid rgba(0, 217, 255, 0.4);
  border-left: 3px solid rgba(0, 217, 255, 0.6);
  box-shadow: 
    0 0 15px rgba(0, 217, 255, 0.2),
    inset 3px 0 8px rgba(0, 217, 255, 0.15);
  padding-left: 14px;
}

.cyber-theme .message-other .message-bubble {
  background: linear-gradient(
    160deg,
    rgba(138, 43, 226, 0.25) 0%,
    rgba(147, 112, 219, 0.15) 100%
  );
  border: 1px solid rgba(138, 43, 226, 0.4);
  border-left: 3px solid rgba(138, 43, 226, 0.6);
  box-shadow: 
    0 0 15px rgba(138, 43, 226, 0.2),
    inset 3px 0 8px rgba(138, 43, 226, 0.15);
  padding-left: 14px;
}

/* 消息文字 - 伪代码风格 */
.cyber-theme .message-bubble p {
  color: #e0e0ff;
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

/* 伪代码前缀 */
.cyber-theme .message-self .message-bubble p::before {
  content: '> ';
  color: rgba(0, 217, 255, 0.8);
  font-weight: bold;
  margin-right: 4px;
}

.cyber-theme .message-other .message-bubble p::before {
  content: '>> ';
  color: rgba(138, 43, 226, 0.8);
  font-weight: bold;
  margin-right: 4px;
}

/* 时间戳和状态 */
.cyber-theme .message-time {
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.5px;
}

/* 赛博主题消息状态 */
.cyber-theme .message-status {
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

.cyber-theme .message-status.status-sending .status-icon,
.cyber-theme .message-status.status-sending .status-text {
  color: rgba(157, 123, 255, 0.5);
}

.cyber-theme .message-status.status-sent .status-icon {
  color: rgba(0, 217, 255, 0.9);
}

.cyber-theme .message-status.status-sent .status-text {
  color: rgba(157, 123, 255, 0.7);
}

.cyber-theme .message-status.status-failed .status-icon,
.cyber-theme .message-status.status-failed .status-text {
  color: rgba(255, 107, 107, 0.9);
}

/* 输入区域 */
.cyber-theme .input-section {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 46, 0.9) 0%,
    rgba(22, 33, 62, 0.85) 100%
  );
  border-top: 1px solid rgba(138, 43, 226, 0.4);
  box-shadow: 0 -4px 20px rgba(138, 43, 226, 0.2);
  backdrop-filter: blur(20px);
}

/* 赛博主题下的AI生成水印 */
.cyber-theme .input-section::before {
  color: rgba(0, 255, 255, 0.25);
  text-shadow: 0 0 8px rgba(0, 255, 255, 0.4);
}

/* 🎯 赛博主题下的正在输入提示 */
.cyber-theme .typing-hint-mobile {
  color: #00d9ff;
  background: rgba(0, 217, 255, 0.1);
  border: 1px solid rgba(0, 217, 255, 0.3);
  box-shadow: 0 0 10px rgba(0, 217, 255, 0.2);
  text-shadow: 0 0 5px rgba(0, 217, 255, 0.5);
}

.cyber-theme .typing-dot {
  background-color: #00d9ff;
  box-shadow: 0 0 6px rgba(0, 217, 255, 0.6);
}

.cyber-theme .input-wrapper {
  background: transparent;
  border: none;
}

.cyber-theme .message-input {
  background: transparent;
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  letter-spacing: 0.3px;
  text-shadow: 0 0 8px rgba(138, 43, 226, 0.4);
}

.cyber-theme .message-input::placeholder {
  color: #7b68ee;
  opacity: 0.6;
}

.cyber-theme .message-input:focus {
  border-color: #ba8fff;
  box-shadow: 
    0 0 0 2px rgba(138, 43, 226, 0.3),
    inset 0 0 10px rgba(0, 217, 255, 0.15);
  background: rgba(26, 26, 46, 0.98);
  color: #ba8fff;
  text-shadow: 0 0 12px rgba(138, 43, 226, 0.6);
}

/* 赛博主题字符计数器 */
.cyber-theme .char-counter {
  background: rgba(26, 26, 46, 0.9);
  color: #9d7bff;
  border: 1px solid rgba(138, 43, 226, 0.3);
  box-shadow: 0 0 10px rgba(138, 43, 226, 0.2);
  padding: 2px 6px;
  border-radius: 8px;
}
.cyber-theme .char-counter.char-limit {
  background: rgba(138, 43, 226, 0.2);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.5);
  box-shadow: 0 0 15px rgba(255, 107, 107, 0.3);
}

/* 发送按钮 */
.cyber-theme .send-btn {
  background: linear-gradient(135deg, #8a2be2 0%, #ba8fff 100%);
  box-shadow: 
    0 4px 15px rgba(138, 43, 226, 0.4),
    0 0 20px rgba(138, 43, 226, 0.3);
}

.cyber-theme .send-btn:active:not(:disabled) {
  background: linear-gradient(135deg, #9d4edd 0%, #c9a0ff 100%);
  box-shadow: 
    0 6px 20px rgba(138, 43, 226, 0.6),
    0 0 30px rgba(138, 43, 226, 0.4);
}

.cyber-theme .voice-btn {
  color: #ba8fff;
}

.cyber-theme .voice-btn.active {
  color: #00d9ff;
}

/* 音频播放器 */
.cyber-theme .audio-player-mobile {
  background: rgba(10, 14, 39, 0.4);
  border: 1px solid rgba(138, 43, 226, 0.3);
  backdrop-filter: blur(10px);
}

.cyber-theme .audio-player-mobile :deep(.audio-btn) {
  background: linear-gradient(135deg, rgba(138, 43, 226, 0.3), rgba(100, 149, 237, 0.2));
  border: 1px solid rgba(138, 43, 226, 0.4);
  color: #e0e0ff;
}

.cyber-theme .audio-player-mobile :deep(.play-btn) {
  background: linear-gradient(135deg, rgba(0, 217, 255, 0.3), rgba(100, 149, 237, 0.2));
  border-color: rgba(0, 217, 255, 0.5);
}

.cyber-theme .audio-player-mobile :deep(.time-display) {
  color: #9d7bff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  text-shadow: 0 0 5px rgba(138, 43, 226, 0.5);
}

/* 设置菜单 */
.cyber-theme .settings-menu {
  background: rgba(26, 26, 46, 0.95);
  border: 1px solid rgba(138, 43, 226, 0.4);
  box-shadow: 0 8px 32px rgba(138, 43, 226, 0.3);
  backdrop-filter: blur(20px);
}

.cyber-theme .settings-header h3 {
  color: #00d9ff;
  text-shadow: 0 0 10px rgba(0, 217, 255, 0.6);
}

.cyber-theme .settings-item {
  color: #e0e0ff;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

.cyber-theme .settings-item:active {
  background: rgba(138, 43, 226, 0.2);
}

.cyber-theme .settings-item svg {
  color: #ba8fff;
}

/* 错误提示 */
.cyber-theme .error-toast {
  background: rgba(255, 0, 100, 0.2);
  border: 1px solid rgba(255, 0, 100, 0.5);
  color: #ff6b9d;
  backdrop-filter: blur(10px);
}


.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(20px);
  opacity: 0;
}

/* Spinner */
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #999;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.spinner-small {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top: 2px solid #fff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 滚动条样式 */
.messages-section::-webkit-scrollbar {
  width: 6px;
}

.messages-section::-webkit-scrollbar-track {
  background: linear-gradient(to bottom,
    rgba(255, 230, 245, 0.2),
    rgba(240, 230, 255, 0.2)
  );
  border-radius: 3px;
}

.messages-section::-webkit-scrollbar-thumb {
  background: linear-gradient(to bottom,
    rgba(255, 153, 204, 0.4),
    rgba(186, 143, 255, 0.4)
  );
  border-radius: 3px;
}

.messages-section::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(to bottom,
    rgba(255, 153, 204, 0.6),
    rgba(186, 143, 255, 0.6)
  );
}

/* 🎯 移动端正在输入提示 */
.header-title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  flex: 1;
  overflow: hidden;
  /* 🎯 防止标题文本+输入提示溢出 */
  max-width: calc(100% - 100px); /* 减去左右按钮宽度 */
}

.header-title h2 {
  font-size: 16px;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.typing-hint-mobile {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  backdrop-filter: blur(10px);
  animation: fadeIn 0.3s ease-in-out;
  white-space: nowrap;
  /* 🎯 确保不会挤压标题 */
  flex-shrink: 0;
}

.typing-dots {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 2px;
}

.typing-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.95);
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

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-2px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

