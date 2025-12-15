<template>
  <div class="audio-player-container">
    <div 
      class="audio-player-wrapper" 
      :class="{ 'wechat-style': true, 'playing': isPlaying }"
      @click="togglePlay"
    >
      <div class="audio-controls">
        <div class="play-icon">
          <span>{{ isPlaying ? '⏸' : '▶' }}</span>
        </div>
        
        <div class="time-display">
          <span class="duration">{{ Math.floor(duration) }}"</span>
        </div>
        
        <!-- 🎯 微信风格的声波动画 -->
        <div class="voice-wave" v-if="isPlaying">
          <span class="wave-bar"></span>
          <span class="wave-bar"></span>
          <span class="wave-bar"></span>
        </div>
      </div>
      
      <!-- 隐藏的进度条 -->
      <div class="hidden-progress">
        <div class="progress-fill" :style="{ width: progressPercentage + '%' }"></div>
      </div>
    </div>
    
    <!-- 转文本按钮 -->
    <button 
      class="convert-to-text-btn"
      @click.stop="handleConvertToText"
      :disabled="converting"
      title="转文本"
    >
      <svg v-if="!converting" width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
      <span v-else class="loading-spinner"></span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'

interface Props {
  src: string
  autoPlay?: boolean
  showWaveform?: boolean
  downloadUrl?: string
  // 新增：外部控制音量与静音
  volume?: number
  muted?: boolean
  // 是否在组件内部显示音量/静音控件（默认不显示）
  showVolume?: boolean
  showMute?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  autoPlay: false,
  showWaveform: false,
  downloadUrl: '',
  volume: 1,
  muted: false,
  showVolume: false,
  showMute: false
})

const emit = defineEmits(['play', 'pause', 'ended', 'timeupdate', 'loaderror', 'convertToText'])

// 音频元素引用
const audioElement = ref<HTMLAudioElement | null>(null)

// 状态管理
const isPlaying = ref(false)
const isMuted = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const isLoading = ref(false)
const hasError = ref(false)
const converting = ref(false)

// 转文本处理
function handleConvertToText() {
  converting.value = true
  emit('convertToText')
  // 延迟重置状态，给父组件时间处理
  setTimeout(() => {
    converting.value = false
  }, 1000)
}

// 计算属性
const progressPercentage = computed(() => {
  if (duration.value === 0) return 0
  return (currentTime.value / duration.value) * 100
})

// 初始化音频元素
const initAudio = () => {
  if (audioElement.value) {
    audioElement.value.pause()
    audioElement.value = null
  }
  
  const audio = new Audio(props.src)
  audio.preload = 'metadata'
  audio.volume = Math.max(0, Math.min(1, props.volume))
  audio.muted = !!props.muted
  isMuted.value = !!props.muted
  
  // 事件监听
  audio.addEventListener('loadstart', () => {
    isLoading.value = true
  })
  
  audio.addEventListener('loadedmetadata', () => {
    duration.value = audio.duration || 0
    isLoading.value = false
    
    // 移动端自动播放：尝试立即播放，失败则静默处理
    if (props.autoPlay) {
      // 使用 nextTick 确保 DOM 更新完成后再播放
      nextTick(() => {
        play().catch((e) => {
          // 自动播放失败（浏览器策略限制），不抛出错误
          console.warn('[AudioPlayer] 自动播放被浏览器阻止（需要用户交互）', e)
        })
      })
    }
  })
  
  audio.addEventListener('play', () => {
    isPlaying.value = true
    emit('play', audio)
  })
  
  audio.addEventListener('pause', () => {
    isPlaying.value = false
    emit('pause', audio)
  })
  
  audio.addEventListener('ended', () => {
    isPlaying.value = false
    currentTime.value = 0
    emit('ended', audio)
  })
  
  audio.addEventListener('timeupdate', () => {
    currentTime.value = audio.currentTime
    emit('timeupdate', { currentTime: audio.currentTime, duration: audio.duration })
  })
  
  audio.addEventListener('error', (e) => {
    hasError.value = true
    isLoading.value = false
    emit('loaderror', e)
  })
  
  audioElement.value = audio
}

// 播放控制
const play = async () => {
  if (!audioElement.value || hasError.value) return
  
  try {
    await audioElement.value.play()
  } catch (error) {
    console.error('播放失败:', error)
    emit('loaderror', error)
  }
}

const pause = () => {
  if (audioElement.value) {
    audioElement.value.pause()
  }
}

const togglePlay = () => {
  if (isPlaying.value) {
    pause()
  } else {
    play()
  }
}

// 进度控制
const seek = (event: MouseEvent) => {
  if (!audioElement.value || duration.value === 0) return
  
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const clickX = event.clientX - rect.left
  const percentage = clickX / rect.width
  const newTime = percentage * duration.value
  
  audioElement.value.currentTime = newTime
  currentTime.value = newTime
}

// 监听属性变化
watch(() => props.src, () => {
  initAudio()
})

// 监听外部音量与静音设置
watch(() => props.volume, (v) => {
  if (!audioElement.value) return
  const val = Math.max(0, Math.min(1, Number(v)))
  audioElement.value.volume = val
})

watch(() => props.muted, (m) => {
  isMuted.value = !!m
  if (audioElement.value) {
    audioElement.value.muted = isMuted.value
  }
})

// 生命周期
onMounted(() => {
  initAudio()
})

onUnmounted(() => {
  if (audioElement.value) {
    audioElement.value.pause()
    audioElement.value = null
  }
})

// 暴露方法
const getAudioElement = () => audioElement.value
const getCurrentTime = () => currentTime.value
const getDuration = () => duration.value

defineExpose({
  play,
  pause,
  togglePlay,
  seek,
  getAudioElement,
  getCurrentTime,
  getDuration,
  isPlaying,
  currentTime,
  duration
})
</script>

<style scoped>
/* 容器布局 */
.audio-player-container {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 🎯 微信风格布局 - 精致小巧 */
.audio-player-wrapper.wechat-style {
  background: linear-gradient(160deg, rgba(255,255,255,0.65), rgba(255,255,255,0.45));
  border: 1px solid rgba(255,255,255,0.35);
  border-radius: 6px;
  padding: 6px 10px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  margin-top: 6px;
  width: auto;
  max-width: 120px;
  min-width: 80px;
  box-sizing: border-box;
  position: relative;
  cursor: pointer;
  transition: all 0.2s ease;
}

.audio-player-wrapper.wechat-style:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.audio-player-wrapper.wechat-style:active {
  transform: translateY(0);
}

.audio-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
}

/* 播放图标 - 简化为纯图标 */
.play-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #7cb2ff;
  flex-shrink: 0;
}

/* 时长显示 */
.time-display {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
}

.time-display .duration {
  font-size: 16px;
  color: #333;
  font-weight: 600;
  letter-spacing: 0.3px;
}

/* 🎯 微信风格声波动画 */
.voice-wave {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 16px;
  margin-left: auto;
  flex-shrink: 0;
}

.wave-bar {
  width: 2px;
  background: linear-gradient(180deg, #c774ff, #7cb2ff);
  border-radius: 1px;
  animation: wave 1.2s ease-in-out infinite;
}

.wave-bar:nth-child(1) {
  height: 6px;
  animation-delay: 0s;
}

.wave-bar:nth-child(2) {
  height: 12px;
  animation-delay: 0.2s;
}

.wave-bar:nth-child(3) {
  height: 8px;
  animation-delay: 0.4s;
}

@keyframes wave {
  0%, 100% {
    transform: scaleY(0.5);
    opacity: 0.6;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

/* 隐藏的进度条 */
.hidden-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: rgba(255,255,255,0.3);
  border-radius: 0 0 6px 6px;
  overflow: hidden;
}

.hidden-progress .progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #c774ff, #7cb2ff);
  transition: width 0.1s ease;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .audio-player-wrapper.wechat-style {
    max-width: 100px;
    padding: 5px 8px;
  }
  
  .play-icon {
    width: 20px;
    height: 20px;
    font-size: 12px;
  }
  
  .time-display .duration {
    font-size: 14px;
  }
  
  .audio-controls {
    gap: 6px;
  }
  
  .convert-to-text-btn {
    width: 28px;
    height: 28px;
  }
}

/* 转文本按钮 */
.convert-to-text-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.12), rgba(124, 178, 255, 0.12));
  border: 1px solid rgba(186, 143, 255, 0.25);
  color: #BA8FFF;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  flex-shrink: 0;
  padding: 0;
}

.convert-to-text-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.2), rgba(124, 178, 255, 0.2));
  border-color: rgba(186, 143, 255, 0.4);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.2);
}

.convert-to-text-btn:active:not(:disabled) {
  transform: translateY(0);
}

.convert-to-text-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.convert-to-text-btn svg {
  width: 16px;
  height: 16px;
}

/* 加载动画 */
.loading-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(186, 143, 255, 0.3);
  border-top-color: #BA8FFF;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>