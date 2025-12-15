<template>
  <div class="voice-recorder-wechat" :class="{ 'cyber-mode': cyberTheme }">
    <!-- 微信风格录音按钮 -->
    <button 
      class="wechat-voice-btn"
      :class="{ 
        recording: isRecording, 
        canceling: isCanceling,
        disabled: loading 
      }"
      @touchstart.prevent="startPress"
      @touchmove.prevent="handleTouchMove"
      @touchend.prevent="endPress"
      @touchcancel.prevent="endPress"
      @mousedown.prevent="startPress"
      @mousemove.prevent="handleMouseMove"
      @mouseup.prevent="endPress"
      @mouseleave="endPress"
    >
      <span class="btn-text">{{ buttonText }}</span>
    </button>

    <!-- 录音浮层提示 - 使用 teleport 传送到 body -->
    <teleport to="body">
      <transition name="fade">
        <div v-if="isRecording" class="recording-overlay">
          <div class="recording-modal">
            <!-- 音量动画 -->
            <div class="volume-animation">
              <svg viewBox="0 0 24 24" width="48" height="48" class="mic-icon">
                <path fill="currentColor" d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path fill="currentColor" d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
              <div class="volume-bars">
                <div class="bar" v-for="i in 7" :key="i"></div>
              </div>
            </div>
            
            <!-- 提示文字 -->
            <p class="tip-text">{{ isCanceling ? '松开手指，取消发送' : '松开发送，上划取消' }}</p>
            
            <!-- 录音时长 -->
            <p class="time-text">{{ recordingTime }}</p>
          </div>
        </div>
      </transition>
    </teleport>

    <!-- 错误提示 - 使用 teleport 传送到 body -->
    <teleport to="body">
      <transition name="fade">
        <div v-if="errorMessage" class="error-toast">
          {{ errorMessage }}
        </div>
      </transition>
    </teleport>

    <!-- 重连状态提示 - 使用 teleport 传送到 body -->
    <teleport to="body">
      <transition name="fade">
        <div v-if="reconnectStatus" class="reconnect-toast">
          <div class="reconnect-content">
            <div class="reconnect-spinner"></div>
            <span>{{ reconnectStatus }}</span>
          </div>
        </div>
      </transition>
    </teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { VoiceRecorder } from '@/utils/voiceRecorder'
import { API_CONFIG } from '@/api/config'

// Props
interface Props {
  wsUrl?: string
  cyberTheme?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  wsUrl: API_CONFIG.WS_URL,
  cyberTheme: false
})

// Emits
const emit = defineEmits<{
  transcribed: [text: string, sessionId?: string]
  error: [error: string]
  start: []
  stop: []
}>()

// 状态
const isRecording = ref(false)
const isCanceling = ref(false)
const loading = ref(false)
const recognizedText = ref('')
const errorMessage = ref('')
const reconnectStatus = ref('') // 重连状态提示
const recordingStartTime = ref(0)
const touchStartY = ref(0)
const cancelThreshold = 80 // 上滑多少像素取消录音
const longPressDelay = 500 // 长按延迟(毫秒)
const isPressing = ref(false) // 是否正在按压
const hasPermission = ref(false) // 是否已获得麦克风权限

let touchTimer: ReturnType<typeof setTimeout> | null = null
let isLongPress = ref(false)
let reconnectToastTimer: ReturnType<typeof setTimeout> | null = null // 重连提示定时器

// 录音时间显示（使用 ref 而非 computed，便于强制更新）
const recordingTime = ref('00:00')
const recordingTimerTick = ref(0) // 用于强制更新的计数器

function updateRecordingTime() {
  if (!isRecording.value || recordingStartTime.value === 0) {
    recordingTime.value = '00:00'
    return
  }
  const elapsed = Math.floor((Date.now() - recordingStartTime.value) / 1000)
  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60
  recordingTime.value = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const buttonText = computed(() => {
  if (loading.value) {
    return hasPermission.value ? '初始化中...' : '请求权限中...'
  }
  if (isRecording.value) return '松开 结束'
  return '按住 说话'
})

let recorder: VoiceRecorder | null = null
let timeInterval: ReturnType<typeof setInterval> | null = null

// 组件挂载时创建录音器实例并预连接
onMounted(() => {
  // 检查 WebSocket URL
  if (!props.wsUrl) {
    console.error('WebSocket URL 未配置')
    return
  }

  console.log('[VoiceRecorder] 初始化录音器并预连接 WebSocket')

  // 创建录音器实例（预连接模式 + 自动重连）
  recorder = new VoiceRecorder({
    wsUrl: props.wsUrl,
    preConnect: true, // 启用预连接
    autoReconnect: true, // 启用自动重连
    reconnectInterval: 3000, // 3秒重连间隔
    maxReconnectAttempts: 5, // 最多重连5次
    onConnected: () => {
      console.log('[VoiceRecorder] WebSocket 预连接成功')
      // 清除错误提示和重连状态
      errorMessage.value = ''
      reconnectStatus.value = ''
      
      // 清除重连提示定时器
      if (reconnectToastTimer) {
        clearTimeout(reconnectToastTimer)
        reconnectToastTimer = null
      }
    },
    onDisconnected: () => {
      console.log('[VoiceRecorder] WebSocket 连接已断开')
    },
    onReconnecting: (attempt: number, maxAttempts: number) => {
      console.log(`[VoiceRecorder] 正在重连 (${attempt}/${maxAttempts})`)
      reconnectStatus.value = `连接断开，正在重连 (${attempt}/${maxAttempts})...`
      
      // 清除之前的定时器
      if (reconnectToastTimer) {
        clearTimeout(reconnectToastTimer)
      }
      
      // 重连提示 10 秒后自动隐藏
      reconnectToastTimer = setTimeout(() => {
        reconnectStatus.value = ''
      }, 10000)
    },
    onReconnectFailed: () => {
      console.error('[VoiceRecorder] 重连失败，已达到最大重连次数')
      reconnectStatus.value = ''
      errorMessage.value = '连接失败，请检查网络后刷新页面'
      
      // 清除重连提示定时器
      if (reconnectToastTimer) {
        clearTimeout(reconnectToastTimer)
        reconnectToastTimer = null
      }
    },
    onResult: (text: string, sessionId?: string) => {
      console.log('[VoiceRecorder] 识别结果:', text, '会话ID:', sessionId)
      recognizedText.value = text
      emit('transcribed', text, sessionId)
    },
    onError: (error: string) => {
      console.error('[VoiceRecorder] 识别错误:', error)
      errorMessage.value = error
      emit('error', error)
      isRecording.value = false
      if (timeInterval) {
        clearInterval(timeInterval)
        timeInterval = null
      }
    },
    onStart: () => {
      isRecording.value = true
      recordingStartTime.value = Date.now()
      recordingTime.value = '00:00'
      emit('start')
      
      // 启动计时器，每秒更新一次时间显示
      timeInterval = setInterval(() => {
        updateRecordingTime()
        recordingTimerTick.value++ // 强制触发响应式更新
      }, 1000)
      
      // 立即更新一次
      updateRecordingTime()
    },
    onStop: () => {
      isRecording.value = false
      recordingTime.value = '00:00'
      recordingStartTime.value = 0
      emit('stop')
      if (timeInterval) {
        clearInterval(timeInterval)
        timeInterval = null
      }
    }
  })
})

// 开始录音（复用已有的 recorder 实例）
async function startRecording() {
  if (loading.value || isRecording.value || !recorder) return

  try {
    loading.value = true
    errorMessage.value = ''
    recognizedText.value = ''
    isCanceling.value = false

    // 如果是首次录音，先请求权限
    if (!hasPermission.value) {
      console.log('[VoiceRecorder] 首次录音，请求麦克风权限...')
      try {
        await recorder.requestMicrophonePermission()
        hasPermission.value = true
        console.log('[VoiceRecorder] 麦克风权限已授权，开始录音')
      } catch (error: any) {
        console.error('[VoiceRecorder] 麦克风权限请求失败:', error)
        errorMessage.value = error.message || '无法获取麦克风权限'
        emit('error', errorMessage.value)
        loading.value = false
        isPressing.value = false // 重置按压状态
        isLongPress.value = false
        return
      }
    }

    await recorder.startRecording()
  } catch (error: any) {
    console.error('[VoiceRecorder] 启动录音失败:', error)
    errorMessage.value = error.message || '启动录音失败'
    emit('error', errorMessage.value)
    isRecording.value = false
  } finally {
    loading.value = false
  }
}

// 停止录音并发送
function stopRecording() {
  if (recorder && isRecording.value) {
    console.log('[VoiceRecorder] 正常释放，停止录音并发送音频')
    recorder.stopRecording() // 发送音频
  }
}

// 取消录音（不发送音频）
function cancelRecording() {
  if (recorder && isRecording.value) {
    console.log('[VoiceRecorder] 上滑取消，取消录音不发送音频')
    recorder.cancelRecording() // 不发送音频
  }
  isRecording.value = false
  isCanceling.value = false
  recordingTime.value = '00:00'
  recordingStartTime.value = 0
  if (timeInterval) {
    clearInterval(timeInterval)
    timeInterval = null
  }
}

// ========== 长按事件处理（统一移动端和PC端） ==========

function startPress(e: TouchEvent | MouseEvent) {
  console.log('[VoiceRecorder] 开始按下, isPressing:', isPressing.value, 'loading:', loading.value, 'isRecording:', isRecording.value)
  
  // 如果已经在按压中或正在录音，忽略
  if (isPressing.value || loading.value) return
  
  isPressing.value = true // 标记开始按压
  
  // 获取初始Y坐标
  if (e instanceof TouchEvent) {
    touchStartY.value = e.touches[0].clientY
  } else {
    touchStartY.value = e.clientY
  }
  
  isCanceling.value = false
  isLongPress.value = false
  
  // 清除之前的定时器
  if (touchTimer) {
    clearTimeout(touchTimer)
    touchTimer = null
  }
  
  // 延迟判定长按（500ms后才开始录音）
  touchTimer = setTimeout(() => {
    isLongPress.value = true
    console.log('[VoiceRecorder] 检测到长按，开始录音')
    startRecording()
  }, longPressDelay)
}

function handleTouchMove(e: TouchEvent) {
  if (!isRecording.value) return
  
  const currentY = e.touches[0].clientY
  const deltaY = touchStartY.value - currentY
  
  // 上滑超过阈值，显示取消提示
  if (deltaY > cancelThreshold) {
    isCanceling.value = true
  } else {
    isCanceling.value = false
  }
}

function handleMouseMove(e: MouseEvent) {
  if (!isRecording.value) return
  
  const currentY = e.clientY
  const deltaY = touchStartY.value - currentY
  
  // 上移超过阈值，显示取消提示
  if (deltaY > cancelThreshold) {
    isCanceling.value = true
  } else {
    isCanceling.value = false
  }
}

function endPress() {
  console.log('[VoiceRecorder] 结束按压, isPressing:', isPressing.value, 'isLongPress:', isLongPress.value, 'isRecording:', isRecording.value)
  
  // 如果没有在按压中，直接返回
  if (!isPressing.value) {
    console.log('[VoiceRecorder] 未在按压状态，忽略')
    return
  }
  
  isPressing.value = false // 标记结束按压
  
  // 清除长按定时器
  if (touchTimer) {
    clearTimeout(touchTimer)
    touchTimer = null
  }
  
  // 如果是长按
  if (isLongPress.value) {
    // 等待录音真正开始的情况：延迟一点检查
    if (!isRecording.value) {
      console.log('[VoiceRecorder] 录音尚未开始，等待...')
      setTimeout(() => {
        if (isRecording.value) {
          // 录音已开始，执行停止或取消
          if (isCanceling.value) {
            console.log('[VoiceRecorder] 取消录音')
            cancelRecording()
          } else {
            console.log('[VoiceRecorder] 发送录音')
            stopRecording()
          }
        }
      }, 100)
    } else {
      // 录音已经开始
      if (isCanceling.value) {
        console.log('[VoiceRecorder] 取消录音')
        cancelRecording()
      } else {
        console.log('[VoiceRecorder] 发送录音')
        stopRecording()
      }
    }
  } else {
    // 短按,不处理
    console.log('[VoiceRecorder] 短按,不录音')
  }
  
  // 重置状态
  isLongPress.value = false
  isCanceling.value = false
}

// 组件卸载时清理
onUnmounted(() => {
  console.log('[VoiceRecorder] 组件卸载，清理资源')
  
  // 清除长按定时器
  if (touchTimer) {
    clearTimeout(touchTimer)
    touchTimer = null
  }
  
  // 清除重连提示定时器
  if (reconnectToastTimer) {
    clearTimeout(reconnectToastTimer)
    reconnectToastTimer = null
  }
  
  if (recorder) {
    recorder.closeWebSocket() // 关闭 WebSocket 连接
    recorder.destroy() // 销毁录音器
    recorder = null
  }
  if (timeInterval) {
    clearInterval(timeInterval)
    timeInterval = null
  }
})
</script>

<style scoped>
.voice-recorder-wechat {
  width: 100%;
  position: relative;
}

/* 微信风格录音按钮 */
.wechat-voice-btn {
  width: 100%;
  height: auto;
  min-height: 24px;
  padding: 10px 16px;
  background: linear-gradient(135deg, #F5EBFF 0%, #FFF0F7 100%);
  border: 2px solid #BA8FFF;
  border-radius: 18px;
  font-size: 15px;
  color: #BA8FFF;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.2s ease;
  touch-action: none;
  font-weight: 600;
  line-height: 1.4;
  box-shadow: 0 2px 6px rgba(255, 153, 204, 0.15);
  letter-spacing: 0.3px;
  box-sizing: border-box;
}

.wechat-voice-btn:active:not(.disabled) {
  background: linear-gradient(135deg, #e8e8e8 0%, #f0f0f0 100%);
  border-color: #c0c0c0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1) inset;
  transform: scale(0.98);
}

.wechat-voice-btn.recording {
  background: linear-gradient(135deg, #BA8FFF 0%, #FF99CC 100%);
  border-color: #BA8FFF;
  color: #fff;
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.4);
}

.wechat-voice-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f5f5f5;
}

.btn-text {
  pointer-events: none;
}

/* 录音浮层 */
.recording-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  pointer-events: none;
}

.recording-modal {
  background: rgba(0, 0, 0, 0.8);
  border-radius: 16px;
  padding: 28px 36px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  min-width: 200px;
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}

/* 移动端优化 - 确保居中 */
@media (max-width: 768px) {
  .recording-overlay {
    position: fixed;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important; /* 动态视口高度，兼容移动端键盘 */
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  
  .recording-modal {
    position: relative;
    margin: auto;
  }
}

/* 音量动画 */
.volume-animation {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.mic-icon {
  color: #fff;
  filter: drop-shadow(0 2px 8px rgba(255, 255, 255, 0.3));
}

.volume-bars {
  display: flex;
  gap: 4px;
  align-items: flex-end;
  height: 32px;
}

.bar {
  width: 4px;
  background: #fff;
  border-radius: 2px;
  animation: volume-wave 1.2s ease-in-out infinite;
}

.bar:nth-child(1) { animation-delay: 0s; }
.bar:nth-child(2) { animation-delay: 0.1s; }
.bar:nth-child(3) { animation-delay: 0.2s; }
.bar:nth-child(4) { animation-delay: 0.3s; }
.bar:nth-child(5) { animation-delay: 0.2s; }
.bar:nth-child(6) { animation-delay: 0.1s; }
.bar:nth-child(7) { animation-delay: 0s; }

@keyframes volume-wave {
  0%, 100% {
    height: 8px;
  }
  50% {
    height: 28px;
  }
}

/* 提示文字 */
.tip-text {
  margin: 0;
  font-size: 14px;
  color: #fff;
  font-weight: 500;
  text-align: center;
}

.time-text {
  margin: 0;
  font-family: 'Courier New', monospace;
  font-size: 16px;
  color: #fff;
  font-weight: 600;
}

/* 错误提示 */
.error-toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  z-index: 10001;
  pointer-events: none;
}

/* 重连状态提示 */
.reconnect-toast {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 20px;
  background: rgba(255, 153, 51, 0.95);
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  z-index: 10001;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(255, 153, 51, 0.3);
}

.reconnect-content {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reconnect-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 淡入淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 防止移动端长按选中文本 */
.wechat-voice-btn,
.wechat-voice-btn * {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  -khtml-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .wechat-voice-btn {
    min-height: 20px;
    padding: 8px 14px;
    font-size: 14px;
  }
}

/* 赛博模式样式 */
.cyber-mode .wechat-voice-btn {
  background: linear-gradient(135deg, rgba(10, 10, 26, 0.9), rgba(26, 10, 46, 0.8));
  border: 2px solid rgba(0, 255, 255, 0.5);
  color: #00ffff;
  box-shadow: 0 2px 6px rgba(0, 255, 255, 0.2), 0 0 10px rgba(0, 255, 255, 0.1);
  text-shadow: 0 0 5px rgba(0, 255, 255, 0.5);
}

.cyber-mode .wechat-voice-btn:active:not(.disabled) {
  background: linear-gradient(135deg, rgba(0, 20, 40, 0.95), rgba(10, 10, 30, 0.9));
  border-color: rgba(0, 255, 255, 0.8);
  box-shadow: 0 1px 4px rgba(0, 255, 255, 0.3) inset, 0 0 15px rgba(0, 255, 255, 0.2);
  transform: scale(0.98);
}

.cyber-mode .wechat-voice-btn.recording {
  background: linear-gradient(135deg, #00ffff 0%, #ff00ff 100%);
  border-color: #00ffff;
  color: #0a0a1a;
  box-shadow: 0 2px 8px rgba(0, 255, 255, 0.5), 0 0 20px rgba(0, 255, 255, 0.3);
  text-shadow: none;
  font-weight: 700;
}

.cyber-mode .wechat-voice-btn.disabled {
  opacity: 0.4;
  background: rgba(10, 10, 26, 0.5);
  border-color: rgba(0, 255, 255, 0.2);
  color: rgba(0, 255, 255, 0.4);
}
</style>
