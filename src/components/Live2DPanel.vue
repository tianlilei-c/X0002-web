<template>
  <div class="live2d-panel" ref="panelRef" @mousemove="handleMouseMove" @mouseleave="resetParallax">
    <!-- 🎨 纵深视差背景系统 -->
    <div class="depth-background" :style="parallaxStyle">
      <!-- 远景层 - 最慢移动,模糊效果 -->
      <div class="depth-layer depth-far">
        <div class="depth-orb depth-orb-1"></div>
        <div class="depth-orb depth-orb-2"></div>
        <div class="depth-gradient-overlay"></div>
      </div>
      
      <!-- 中景层 - 中速移动 -->
      <div class="depth-layer depth-mid">
        <div class="depth-particle" v-for="i in 12" :key="i" :style="getParticleStyle(i)"></div>
        <div class="depth-glow depth-glow-1"></div>
        <div class="depth-glow depth-glow-2"></div>
      </div>
    </div>
    
    <!-- 赛博朋克背景 - 受父组件控制 -->
    <CyberBackground v-if="effectiveCyberBg" mode="container" />
    
    <!-- 背景切换按钮（右上角）- 仅在独立模式显示 -->
    <button 
      v-if="!externalControl"
      class="bg-toggle-btn" 
      @click="toggleBackground"
      :title="showCyberBackground ? '切换至简约模式' : '切换至赛博模式'"
      type="button"
    >
      <span class="toggle-icon" :class="{ active: showCyberBackground }"></span>
    </button>
    
    <!-- 摸头按钮（右上角，纵向中心与情感卡片折叠按钮对齐） -->
    <button 
      class="head-pat-btn" 
      @click="triggerHeadPat"
      :disabled="isHeadPatting"
      title="摸摸头"
      type="button"
    >
      <img src="/svg/摸灰.svg" alt="摸摸头" class="head-pat-icon" />
    </button>
    
    <!-- 复位按钮（右上角） -->
    <button 
      class="reset-position-btn" 
      @click="resetModelPosition"
      title="复位人物位置"
      type="button"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
        <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/>
      </svg>
    </button>
    
    <!-- 情感信息 Overlay（左上角） -->
    <transition name="emotion-slide">
      <div class="emotion-overlay" v-if="emotionPrimary && !emotionCollapsed">
        <div class="emotion-primary">
          <span class="emotion-title">情感</span>
          <span class="emotion-name">{{ emotionPrimaryCN }}</span>
          <span class="emotion-intensity">{{ emotionIntensity.toFixed(2) }}</span>
          <button class="emotion-toggle" type="button" @click="toggleEmotion" title="隐藏情感卡片">折叠</button>
        </div>
        <div class="emotion-bars" v-if="emotionList.length">
          <div class="emotion-bar" v-for="e in emotionList" :key="e.key">
            <span class="bar-label">{{ toCnEmotion(e.key) }}</span>
            <span class="bar-track"><span class="bar-fill" :style="{ width: Math.round(e.value * 100) + '%' }"></span></span>
            <span class="bar-value">{{ Math.round(e.value * 100) }}%</span>
          </div>
        </div>
      </div>
    </transition>
    
    <!-- 展开按钮（当情感卡片完全折叠时显示） -->
    <transition name="fade">
      <button 
        v-if="emotionPrimary && emotionCollapsed" 
        class="emotion-expand-btn" 
        type="button" 
        @click="toggleEmotion"
        title="显示情感卡片"
      >
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
          <path fill="currentColor" d="M12 7c-2.76 0-5 2.24-5 5h2c0-1.66 1.34-3 3-3s3 1.34 3 3h2c0-2.76-2.24-5-5-5z" opacity="0.6"/>
          <path fill="currentColor" d="M12 5c-3.87 0-7 3.13-7 7h1.5c0-3.03 2.47-5.5 5.5-5.5s5.5 2.47 5.5 5.5H19c0-3.87-3.13-7-7-7z" opacity="0.4"/>
        </svg>
      </button>
    </transition>
    
    <div
      ref="host"
      class="canvas-host"
      :class="{ hidden: !visible }"
      :style="{ height: '100%' }"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch, defineProps, defineExpose, nextTick, defineEmits, computed } from 'vue'
import CyberBackground from './CyberBackground.vue'
// 模块化 Pixi（适配 Vite ESM）
import { Application } from '@pixi/app'
import { Ticker, TickerPlugin } from '@pixi/ticker'
import { Renderer } from '@pixi/core'
import { Rectangle } from '@pixi/math'
import { InteractionManager } from '@pixi/interaction'
import { Live2DModel } from 'pixi-live2d-display'
import { resolveModelUrl } from '@/config/live2d'

// 注册 Ticker 与交互管理，确保模型自动更新与交互可用
Live2DModel.registerTicker(Ticker)
Application.registerPlugin(TickerPlugin)
Renderer.registerPlugin('interaction', InteractionManager)

type Cue = 'idle' | 'talk' | 'think' | 'happy'

const props = defineProps<{
  modelUrl?: string
  cue?: Cue
  autoPlayIdle?: boolean
  startVisible?: boolean
  showToolbar?: boolean
  agentId?: string | null
  // 新增: 由父组件控制赛博背景
  cyberTheme?: boolean
  externalControl?: boolean // 是否由外部控制主题
}>()

const host = ref<HTMLElement | null>(null)
const visible = ref(props.startVisible ?? true)
let app: Application | null = null
let model: any | null = null
let ro: ResizeObserver | null = null
const emit = defineEmits(['collapse-change', 'head-pat'])
// 拖拽与缩放状态
let isDragging = false
let dragStartX = 0
let dragStartY = 0
let modelStartX = 0
let modelStartY = 0
let initialFitScale = 0.25 // 记录初始适配缩放值
let minScale = 0.25 // 动态最小缩放（初始化后会更新为 initialFitScale）
const maxScale = 3
let resizeTimer: any = null
let handleViewportResize: (() => void) | null = null
let handleVisibilityChange: (() => void) | null = null
let lastResizeTime = 0
let lastWidth = 0
let lastHeight = 0
let isResizing = false // 防止重复触发 resize
let modelOffsetRatioX = 0.5 // 模型在容器中的相对 X 位置 (0-1)
let modelOffsetRatioY = 1.0 // 模型在容器中的相对 Y 位置 (0-1)

// 口型同步（Lipsync）相关
let audioCtx: any | null = null
let analyser: any | null = null
let audioSource: any | null = null
let silentGain: any | null = null
let lipTicker: ((delta: number) => void) | null = null
let lipParamId: string | null = null
// 记录每个音频元素的 MediaElementAudioSourceNode，避免重复创建导致浏览器抛错
const sourceMap: WeakMap<HTMLAudioElement, MediaElementAudioSourceNode> = new WeakMap()
// 可调节的口型同步参数
const lipGain = ref<number>(5)
const lipSmooth = ref<number>(0.05)
// 反鼠标跟随:每帧将角度参数重置为 0,阻止人物随鼠标旋转
let antiFocusTicker: ((delta: number) => void) | null = null

// ------- l2dtest 集成:表情和手势系统 -------
// 参数状态管理
let savedParameterValues: Float32Array | null = null
// @ts-ignore - 变量用于表情状态追踪
let currentExpression: string | null = null
let expressionTimer: number | null = null
let parameterAnimations = new Map<string, { rafId: number; progress: number }>()
let activeGestureParams = new Set<string>()

// ------- 情感信息(Emotion) -------
import { agentService } from '@/api/agentService'
import { API_CONFIG } from '@/api/config'
import type { AgentEmotionData } from '@/types'
const emotionData = ref<AgentEmotionData | null>(null)
const emotionPrimary = computed(() => emotionData.value?.primary_emotion || '')
const emotionCollapsed = ref(true) // 情感卡片折叠状态（完全隐藏）- 默认折叠
function toggleEmotion() { 
  emotionCollapsed.value = !emotionCollapsed.value
  // 保存用户偏好
  try {
    localStorage.setItem('live2d_emotion_collapsed', emotionCollapsed.value ? '1' : '0')
  } catch {}
}

// 摸头动作状态
const isHeadPatting = ref(false)
async function triggerHeadPat() {
  if (isHeadPatting.value || !model) return
  
  isHeadPatting.value = true
  console.log('[Live2D] 🤗 触发摸头动作')
  
  // 🎯 发送事件到父组件,让其发送消息
  emit('head-pat')
  
  try {
    // 播放摸头动作，自动恢复
    await playMotion('head pat', true)
  } catch (e) {
    console.error('[Live2D] 摸头动作失败:', e)
  } finally {
    // 动作完整时长后恢复按钮状态(淡出在最后1秒内完成)
    const motionDuration = 3000
    setTimeout(() => {
      isHeadPatting.value = false
    }, motionDuration)
  }
}

// 背景切换功能
const showCyberBackground = ref(true) // 本地状态,仅在独立模式使用

// 🎨 视差效果状态
const panelRef = ref<HTMLElement | null>(null)
const parallaxX = ref(0)
const parallaxY = ref(0)

// 计算视差样式
const parallaxStyle = computed(() => ({
  '--parallax-x': `${parallaxX.value}px`,
  '--parallax-y': `${parallaxY.value}px`
}))

// 鼠标移动处理 - 视差效果
function handleMouseMove(e: MouseEvent) {
  if (!panelRef.value) return
  const rect = panelRef.value.getBoundingClientRect()
  const x = (e.clientX - rect.left) / rect.width - 0.5 // -0.5 to 0.5
  const y = (e.clientY - rect.top) / rect.height - 0.5
  
  // 最大移动距离
  const maxMove = 30
  parallaxX.value = x * maxMove
  parallaxY.value = y * maxMove
}

// 鼠标离开时重置
function resetParallax() {
  parallaxX.value = 0
  parallaxY.value = 0
}

// 生成粒子样式
function getParticleStyle(index: number) {
  const size = 2 + Math.random() * 4
  const left = (index * 8.3) % 100
  const top = (index * 13.7) % 100
  const delay = index * 0.3
  const duration = 3 + Math.random() * 2
  
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${left}%`,
    top: `${top}%`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`
  }
}

// 计算实际显示的背景状态
const effectiveCyberBg = computed(() => {
  // 如果由外部控制,使用外部传入的值
  if (props.externalControl) {
    return props.cyberTheme
  }
  // 否则使用本地状态
  return showCyberBackground.value
})

function toggleBackground() {
  // 仅在独立模式允许切换
  if (!props.externalControl) {
    showCyberBackground.value = !showCyberBackground.value
    // 保存用户偏好到localStorage
    try {
      localStorage.setItem('live2d_cyber_background', showCyberBackground.value ? '1' : '0')
    } catch {}
  }
}

// 从localStorage恢复用户偏好(仅独立模式)
onMounted(() => {
  if (!props.externalControl) {
    try {
      const saved = localStorage.getItem('live2d_cyber_background')
      if (saved !== null) {
        showCyberBackground.value = saved === '1'
      }
    } catch {}
  }
  // 恢复情感卡片折叠状态
  try {
    const emotionSaved = localStorage.getItem('live2d_emotion_collapsed')
    if (emotionSaved !== null) {
      emotionCollapsed.value = emotionSaved === '1'
    }
  } catch {}
})

// ============================================================
// 情感响应系统配置
// ============================================================
/**
 * 情感分类映射
 * 后端返回的情感类型 -> 分类(happy/sad/angry/blush/neutral)
 */
const EMOTION_CATEGORY_MAP: Record<string, string> = {
  // 开心类(快乐、兴奋、好奇、俏皮、满足)
  'joy': 'happy',
  'happy': 'happy',
  'excitement': 'happy',
  'excited': 'happy',
  'curiosity': 'happy',
  'curious': 'happy',
  'playful': 'happy',
  'satisfaction': 'happy',
  'satisfied': 'happy',
  
  // 伤心类(忧郁、关心、共情)
  'melancholy': 'sad',
  'sadness': 'sad',
  'sad': 'sad',
  'concern': 'sad',
  'caring': 'sad',
  'empathy': 'sad',
  
  // 愤怒类
  'anger': 'angry',
  'angry': 'angry',
  
  // 红脸类(惊讶、热情、期待)
  'surprise': 'blush',
  'surprised': 'blush',
  'enthusiasm': 'blush',
  'enthusiastic': 'blush',
  'anticipation': 'blush',
  'expectation': 'blush',
  
  // 其他(平静、深思)
  'calm': 'neutral',
  'neutral': 'neutral',
  'contemplation': 'neutral',
  'thoughtful': 'neutral'
}

/**
 * 情感响应配置
 * 每种情感分类对应的表情、手势
 */
interface EmotionResponse {
  expression: string       // 默认表情(待机状态)
  playExpression?: string  // 音频播放时的表情(可选,如果不设置则使用expression)
  gesture?: string         // 音频播放时的手势(可选)
  keepExpression: boolean  // 音频结束后是否保持表情
}

const EMOTION_RESPONSES: Record<string, EmotionResponse> = {
  'happy': {
    expression: 'default',   // 默认待机(待机动画)
    playExpression: 'miyan', // 音频播放时的表情
    gesture: undefined,      // 无手势
    keepExpression: false    // 不保持,返回待机
  },
  'sad': {
    expression: 'kuku',      // 哭哭
    gesture: 'Param23',      // 对手指
    keepExpression: true     // 保持哭哭表情
  },
  'angry': {
    expression: 'heilian',   // 黑脸
    gesture: 'Param24',      // 叉腰
    keepExpression: true     // 保持黑脸表情
  },
  'blush': {
    expression: 'lianhong',  // 脸红
    gesture: 'Param23',      // 对手指
    keepExpression: true     // 保持脸红表情
  },
  'neutral': {
    expression: 'default',   // 默认
    gesture: undefined,      // 无手势
    keepExpression: false    // 不保持,返回待机
  }
}

// 当前情感状态
const currentEmotionCategory = ref<string>('neutral')
const currentEmotionResponse = computed(() => 
  EMOTION_RESPONSES[currentEmotionCategory.value] || EMOTION_RESPONSES['neutral']
)

/**
 * 根据情感类型更新Live2D表情
 * 在情感数据更新时自动调用
 */
async function updateEmotionExpression() {
  const primaryEmotion = emotionPrimary.value.toLowerCase()
  if (!primaryEmotion) return
  
  // 🎯 情感强度阈值:低于此值时保持中性待机状态
  const INTENSITY_THRESHOLD = 0.4  // 可调整:0.3-0.5之间
  const intensity = emotionIntensity.value
  
  // 映射到分类
  let category = EMOTION_CATEGORY_MAP[primaryEmotion] || 'neutral'
  
  // 🎯 强度判定:如果情感强度不足,强制为neutral
  if (category !== 'neutral' && intensity < INTENSITY_THRESHOLD) {
    console.log(`[Live2D] 🎭 情感强度不足: ${primaryEmotion}(${intensity.toFixed(2)}) < 阈值(${INTENSITY_THRESHOLD}), 保持待机状态`)
    category = 'neutral'
  }
  
  // 如果分类没变,不重复设置
  if (category === currentEmotionCategory.value) return
  
  currentEmotionCategory.value = category
  const response = EMOTION_RESPONSES[category]
  
  console.log(`[Live2D] 🎭 情感变化: ${primaryEmotion} -> ${category}, 表情: ${response.expression}`)
  
  // 设置默认表情
  try {
    if (response.expression === 'default') {
      await resetExpression()
    } else {
      await playExpression(response.expression, 0) // 持续保持,不自动重置
    }
  } catch (e) {
    console.error('[Live2D] 设置情感表情失败:', e)
  }
}

// 中文标签映射
const EMOTION_LABELS: Record<string, string> = {
  happy: '开心', happiness: '开心', joy: '喜悦',
  sad: '悲伤', sadness: '悲伤',
  anger: '愤怒', angry: '愤怒',
  fear: '恐惧',
  surprise: '惊讶', surprised: '惊讶',
  disgust: '厌恶', disgusted: '厌恶',
  neutral: '平静', calm: '平静',
  tired: '疲惫', sleepy: '困倦',
  excited: '兴奋', joyful: '喜悦',
  embarrassed: '害羞', shy: '害羞',
  pride: '自豪', shame: '羞愧', guilt: '内疚',
  love: '喜爱', hate: '厌恶',
  trust: '信任', anticipation: '期待',
  boredom: '无聊', bored: '无聊',
  confusion: '困惑', confused: '困惑',
  frustration: '挫败', frustrated: '挫败',
  satisfaction: '满足', content: '满足',
  relaxation: '放松', relaxed: '放松',
  anxiety: '焦虑', anxious: '焦虑',
  afraid: '恐惧',
  disappointed: '失望', nervous: '紧张', lonely: '孤独'
}
function toCnEmotion(key: string) {
  const k = String(key || '').toLowerCase()
  return EMOTION_LABELS[k] || key
}
const emotionPrimaryCN = computed(() => toCnEmotion(emotionPrimary.value))
const emotionIntensity = computed(() => Number(emotionData.value?.intensity || 0))
// 统一同义情感到规范键，避免出现两个"平静"等重复项
const EMOTION_CANONICAL: Record<string, string> = {
  happiness: 'happy', joy: 'happy', joyful: 'happy',
  angry: 'anger',
  calm: 'neutral', content: 'neutral',
  disgusted: 'disgust',
  surprised: 'surprise',
  sleepy: 'tired',
  shy: 'embarrassed',
  bored: 'boredom',
  confused: 'confusion', frustrated: 'frustration', relaxed: 'relaxation', anxious: 'anxiety'
}
const emotionList = computed(() => {
  const em = emotionData.value?.emotions || {}
  const merged: Record<string, number> = {}
  for (const [rawKey, rawVal] of Object.entries(em as Record<string, any>)) {
    const k = String(rawKey || '').toLowerCase()
    const canonical = EMOTION_CANONICAL[k] || k
    const v = Number(rawVal) || 0
    merged[canonical] = Math.min(1, (merged[canonical] || 0) + v)
  }
  const arr = Object.keys(merged).map((k) => ({ key: k, value: merged[k] }))
  arr.sort((a, b) => b.value - a.value)
  return arr
})
let emotionTimer: any = null
let isPollingActive = false // 添加轮询状态标记
let isFetching = false // 🎯 添加请求进行中标记，避免并发请求
let lastFetchTime = 0 // 🎯 记录上次请求时间

async function fetchEmotionOnce() {
  if (!isPollingActive) return // 如果轮询已停止,不执行请求
  
  // 🎯 防抖：如果正在请求中或距离上次请求不足2秒，跳过
  const now = Date.now()
  if (isFetching || (now - lastFetchTime < 2000)) {
    console.log('[Live2D] 请求太频繁，跳过本次情感拉取')
    return
  }
  
  isFetching = true
  lastFetchTime = now
  
  try {
    const id = props.agentId
    if (!id) return
    
    const res = await agentService.getEmotion(String(id))
    if (res && (res as any).data) {
      emotionData.value = (res as any).data as AgentEmotionData
      // 情感数据更新后,自动更新表情
      await updateEmotionExpression()
    }
  } catch (e: any) {
    // 忽略请求中止错误(组件卸载时触发)
    if (e?.message?.includes('abort') || e?.name === 'AbortError') {
      return
    }
    // 其他错误静默失败,避免打扰 UI
    if (API_CONFIG.DEBUG) {
      console.warn('[Live2D] 情感获取失败:', e?.message)
    }
  } finally {
    isFetching = false
  }
}
// 暴露:手动刷新一次情感
function refreshEmotionOnce() { fetchEmotionOnce() }
function startEmotionPolling() {
  stopEmotionPolling()
  if (!props.agentId) return
  
  isPollingActive = true // 启动轮询标记
  // 立即拉取一次,然后每 5s 轮询
  fetchEmotionOnce()
  emotionTimer = setInterval(() => { fetchEmotionOnce() }, 20000)
}
function stopEmotionPolling() {
  isPollingActive = false // 停止轮询标记
  if (emotionTimer) { 
    try { clearInterval(emotionTimer) } catch {} 
    emotionTimer = null 
  }
}

function detectLipParamId() {
  if (!model) return
  try {
    const core = model.internalModel?.coreModel
    // 兼容不同模型的嘴型参数命名
    const candidates = ['ParamMouthOpen', 'ParamMouthOpenY', 'MouthOpen', 'ParamMouthY', 'ParamMouth']
    for (const id of candidates) {
      const idx = core?.getParameterIndex?.(id)
      if (typeof idx === 'number' && idx >= 0) {
        lipParamId = id
        return
      }
    }
  } catch {}
}

function startLipTicker() {
  if (!app || !model || !analyser || lipTicker) return
  
  // 使用频域数据进行频谱分析
  const fftSize = analyser.fftSize
  const frequencyData = new Uint8Array(analyser.frequencyBinCount)
  
  // 平滑参数：各元音参数的当前值
  let smoothA = 0
  let smoothI = 0
  let smoothU = 0
  let smoothE = 0
  let smoothO = 0
  let smoothMouth = 0
  
  lipTicker = () => {
    try {
      // 获取频域数据（FFT）
      analyser.getByteFrequencyData(frequencyData)
      
      // 计算总能量（用于判断是否在说话）
      let totalEnergy = 0
      for (let i = 0; i < frequencyData.length; i++) {
        totalEnergy += frequencyData[i]
      }
      const avgEnergy = totalEnergy / frequencyData.length
      
      // 如果能量太低，认为静音，所有元音参数归零
      if (avgEnergy < 5) {
        smoothA = smoothI = smoothU = smoothE = smoothO = 0
        smoothMouth = 0
      } else {
        // 采样率（通常是 44100 或 48000）
        const sampleRate = audioCtx?.sampleRate || 44100
        const binWidth = sampleRate / fftSize
        
        // 辅助函数：获取指定频率范围的平均能量
        const getEnergyInRange = (freqLow: number, freqHigh: number): number => {
          const binLow = Math.floor(freqLow / binWidth)
          const binHigh = Math.ceil(freqHigh / binWidth)
          let sum = 0
          let count = 0
          for (let i = binLow; i <= binHigh && i < frequencyData.length; i++) {
            sum += frequencyData[i]
            count++
          }
          return count > 0 ? sum / count : 0
        }
        
        // ============================================================
        // 元音识别：基于真实音频文件的FFT频谱分析结果
        // 自动分析自: test/voice/a.wav, e.wav, i.wav, o.wav, u.wav
        // 分析工具: test/analyze_vowels.py
        // ============================================================
        
        // A (啊): F1中心=797Hz, F2中心=1184Hz
        // 第一共振峰: 703-891Hz, 第二共振峰: 1066-1301Hz
        const energyA = (getEnergyInRange(632, 979) + getEnergyInRange(959, 1430)) / 2
        
        // E (诶): F1中心=914Hz, F2中心=1371Hz  
        // 第一共振峰: 832-1008Hz, 第二共振峰: 1254-1453Hz
        const energyE = (getEnergyInRange(748, 1108) + getEnergyInRange(1128, 1598)) / 2
        
        // I (依): F1中心=340Hz, F2中心=715Hz
        // 第一共振峰: 270-410Hz, 第二共振峰: 621-797Hz
        const energyI = (getEnergyInRange(242, 451) + getEnergyInRange(558, 876)) / 2
        
        // O (哦): F1中心=773Hz, F2中心=1102Hz
        // 注意: 实际音频的F1和F2范围重叠严重(都是645-1336Hz)
        // 这里取F1中心附近的较窄范围，避免与A/E混淆
        const energyO = (getEnergyInRange(650, 900) + getEnergyInRange(900, 1200)) / 2
        
        // U (乌): F1中心=434Hz, F2中心=820Hz
        // 第一共振峰: 352-527Hz, 第二共振峰: 750-984Hz
        const energyU = (getEnergyInRange(316, 580) + getEnergyInRange(675, 1082)) / 2
        
        // 将能量值从 [0, 255] 归一化到 [0, 1]
        const normalizedA = energyA / 255
        const normalizedI = energyI / 255
        const normalizedU = energyU / 255
        const normalizedE = energyE / 255
        const normalizedO = energyO / 255
        
        // 改用绝对阈值法：每个元音独立判断激活程度
        const minThreshold = 0.01
        
        // 找到所有元音中的最大能量（用于自适应增益）
        const maxVowelEnergy = Math.max(normalizedA, normalizedI, normalizedU, normalizedE, normalizedO, 0.01)
        
        // 自适应增益：能量低时放大，但不要过度
        const energyBoost = Math.min(3, 0.2 / Math.max(maxVowelEnergy, 0.05))
        
        // 应用增益，但每个元音独立计算（不做相对归一化）
        const gain = lipGain.value || 3
        let targetA = Math.min(1, Math.max(0, (normalizedA - minThreshold) * energyBoost * gain))
        let targetI = Math.min(1, Math.max(0, (normalizedI - minThreshold) * energyBoost * gain))
        let targetU = Math.min(1, Math.max(0, (normalizedU - minThreshold) * energyBoost * gain))
        let targetE = Math.min(1, Math.max(0, (normalizedE - minThreshold) * energyBoost * gain))
        let targetO = Math.min(1, Math.max(0, (normalizedO - minThreshold) * energyBoost * gain))
        
        // ============================================================
        // 互斥抑制算法：解决频率重叠问题
        // 由于O的频率范围与A/E重叠，需要根据频率特征区分
        // ============================================================
        
        // 策略1: O的特征是F1(773Hz)和F2(1102Hz)能量都很强且接近
        const oF1Energy = getEnergyInRange(650, 900) / 255
        const oF2Energy = getEnergyInRange(900, 1200) / 255
        const oBalance = Math.min(oF1Energy, oF2Energy) / Math.max(oF1Energy, oF2Energy, 0.01)
        
        // 策略2: A的特征是F2(1184Hz)能量远强于F1(797Hz)，比例约3:1
        const aF1Energy = getEnergyInRange(632, 979) / 255
        const aF2Energy = getEnergyInRange(959, 1430) / 255
        const aF2Ratio = aF2Energy / Math.max(aF1Energy, 0.01)
        
        // 如果O的两个共振峰能量平衡(比例>0.7)，且A的F2/F1比例不高(<2)，判定为O
        if (oBalance > 0.7 && aF2Ratio < 2 && normalizedO > 0.05) {
          // 是O音：提升O，抑制A和E
          targetO *= 1.5  // 提升O
          targetA *= 0.4  // 大幅降低A
          targetE *= 0.5  // 降低E
        }
        // 如果A的F2能量明显强于F1(比例>2.5)，判定为A
        else if (aF2Ratio > 2.5 && normalizedA > 0.05) {
          // 是A音：提升A，抑制O
          targetA *= 1.3  // 提升A
          targetO *= 0.5  // 降低O
        }
        
        // 限制最大值
        targetA = Math.min(1, targetA)
        targetO = Math.min(1, targetO)
        targetE = Math.min(1, targetE)
        
        // 嘴部张开程度：使用平均能量
        const targetMouth = Math.min(1, (avgEnergy / 128) * gain)
        
        // 平滑过渡（非常快的响应）
        const alpha = Math.min(0.95, Math.max(0.5, lipSmooth.value || 0.8))
        smoothA = smoothA * (1 - alpha) + targetA * alpha
        smoothI = smoothI * (1 - alpha) + targetI * alpha
        smoothU = smoothU * (1 - alpha) + targetU * alpha
        smoothE = smoothE * (1 - alpha) + targetE * alpha
        smoothO = smoothO * (1 - alpha) + targetO * alpha
        smoothMouth = smoothMouth * (1 - alpha) + targetMouth * alpha
      }
      
      // 应用到 Live2D 参数
      const core = model.internalModel?.coreModel
      if (core) {
        // 设置 AEIOU 元音参数
        core.setParameterValueById?.('ParamA', smoothA)
        core.setParameterValueById?.('ParamI', smoothI)
        core.setParameterValueById?.('ParamU', smoothU)
        core.setParameterValueById?.('ParamE', smoothE)
        core.setParameterValueById?.('ParamO', smoothO)
        
        // 设置嘴部张开参数（作为基础控制）
        const mouthParam = lipParamId || 'ParamMouthOpen'
        core.setParameterValueById?.(mouthParam, smoothMouth)
      }
    } catch (e) {
      // 静默错误，避免日志污染
    }
  }
  
  app.ticker.add(lipTicker as any)
}

function stopLipTicker() {
  try { app?.ticker?.remove?.(lipTicker as any) } catch {}
  lipTicker = null
}

function detachAudioElement() {
  stopLipTicker()
  try { audioSource?.disconnect?.() } catch {}
  try { analyser?.disconnect?.() } catch {}
  try { silentGain?.disconnect?.() } catch {}
  try {
    const core = model?.internalModel?.coreModel
    if (core) {
      // 重置所有元音参数
      core.setParameterValueById?.('ParamA', 0)
      core.setParameterValueById?.('ParamI', 0)
      core.setParameterValueById?.('ParamU', 0)
      core.setParameterValueById?.('ParamE', 0)
      core.setParameterValueById?.('ParamO', 0)
      // 重置嘴部张开参数
      const pid = lipParamId || 'ParamMouthOpen'
      core.setParameterValueById?.(pid, 0)
    }
  } catch {}
  // 不删除 sourceMap 中的缓存，也不置空 audioSource，以便同一元素可再次播放时复用
  analyser = null
  silentGain = null
}

function attachAudioElement(el: HTMLAudioElement) {
  if (!el) return
  try {
    // 共享全局 AudioContext，避免 HMR/多组件实例导致重复创建
    const win: any = window as any
    if (!win.__live2dAudioContext) {
      try { win.__live2dAudioContext = new (window as any).AudioContext() } catch {}
    }
    audioCtx = win.__live2dAudioContext || audioCtx || new (window as any).AudioContext()
    try { audioCtx.resume?.() } catch {}
    analyser = audioCtx.createAnalyser()
    analyser.fftSize = 2048
    // 若此前已绑定，先拆除
    try { audioSource?.disconnect?.() } catch {}
    // 复用已有的 Source；若不存在则创建并缓存，避免对同一元素重复创建导致 InvalidStateError
    const cached = sourceMap.get(el) || (el as any).__mediaSourceNode
    if (cached) {
      audioSource = cached
    } else {
      try {
        audioSource = audioCtx.createMediaElementSource(el)
        sourceMap.set(el, audioSource as MediaElementAudioSourceNode)
        ;(el as any).__mediaSourceNode = audioSource
      } catch (err) {
        // 若因之前其他实例已创建导致异常，直接读取元素上缓存的 node 并复用
        const prev = (el as any).__mediaSourceNode
        if (prev) {
          audioSource = prev
        } else {
          throw err
        }
      }
    }
    // 只连接到分析器，避免重复播放（audio元素本身已输出到系统）
    audioSource.connect(analyser)
    // 为确保分析器节点被拉动，接入一个静音增益到 destination，避免产生第二路声音
    // 输出增益设为 1，确保音频正常播放；分析器仍可获取数据
    silentGain = audioCtx.createGain()
    silentGain.gain.value = 1
    analyser.connect(silentGain)
    silentGain.connect(audioCtx.destination)
    detectLipParamId()
    startLipTicker()
  } catch (e) {
    console.warn('绑定音频源失败', e)
  }
}

function setVisible(v: boolean) {
  if (visible.value === v) return
  visible.value = v
  emit('collapse-change', !visible.value)
  if (v) {
    nextTick(() => {
      try {
        const w = host.value!.clientWidth
        const h = host.value!.clientHeight
        if (w > 0 && h > 0) (app as any)?.renderer?.resize?.(w, h)
      } catch {}
      fitModel()
    })
  }
}

// 🔄 复位人物位置和缩放
function resetModelPosition() {
  if (!model || !host.value) {
    console.warn('[Live2D] 无法复位：模型或容器未初始化')
    return
  }
  
  console.log('[Live2D] 🔄 复位人物位置和缩放...')
  
  // 重新计算适配并重置位置和缩放
  fitModel(true, true)
  
  console.log('[Live2D] ✅ 人物位置已复位')
}

function fitModel(resetScale = true, resetPosition = true) {
  if (!app || !model || !host.value) return
  const w = host.value.clientWidth
  const h = host.value.clientHeight
  // 如果容器尺寸为 0，跳过适配，避免把缩放设为 0
  if (w <= 0 || h <= 0) return
  // 使用本地边界（不受缩放影响），避免隐藏时 scale=0 导致除以 0
  const local = typeof (model as any).getLocalBounds === 'function' ? (model as any).getLocalBounds() : model.getBounds()
  const baseW = local.width
  const baseH = local.height
  const margin = 0.95 // 留出 5% 边距，避免贴边或被裁切
  const scale = Math.min((w * margin) / baseW, (h * margin) / baseH)
  if (!isFinite(scale) || scale <= 0) return
  
  // 记录初始适配缩放值作为最小缩放
  if (initialFitScale === 0.25 || resetScale) {
    initialFitScale = scale
    minScale = scale
  }
  
  // 只在需要时重置缩放
  if (resetScale) {
    model.scale.set(scale)
  }
  
  // 只在需要时重置位置（初始化时）
  if (resetPosition) {
    // 居中并贴近底部显示
    model.x = (w - model.width) * 0.5
    model.y = h - model.height
    
    // 记录初始相对位置比例
    modelOffsetRatioX = model.x / w
    modelOffsetRatioY = model.y / h
  }
}

// 🔄 在 resize 时按比例调整模型位置（保持相对位置不变）
function adjustModelPositionOnResize(oldWidth: number, oldHeight: number, newWidth: number, newHeight: number) {
  if (!model || oldWidth <= 0 || oldHeight <= 0 || newWidth <= 0 || newHeight <= 0) return
  
  // 计算当前模型在旧容器中的相对位置
  const currentRatioX = model.x / oldWidth
  const currentRatioY = model.y / oldHeight
  
  // 按比例应用到新容器尺寸
  model.x = currentRatioX * newWidth
  model.y = currentRatioY * newHeight
  
  console.log('[Live2D] 位置调整:', {
    old: { w: oldWidth, h: oldHeight, x: model.x / newWidth * oldWidth, y: model.y / newHeight * oldHeight },
    new: { w: newWidth, h: newHeight, x: model.x, y: model.y },
    ratio: { x: currentRatioX.toFixed(3), y: currentRatioY.toFixed(3) }
  })
}

async function init() {
  if (!host.value) return
  // 高清渲染配置
  const dpr = window.devicePixelRatio || 1
  app = new Application({
    backgroundAlpha: 0,
    // ❌ 移除 resizeTo 选项,避免 PixiJS 自动监听 resize 导致重复渲染
    // resizeTo: host.value,
    width: host.value.clientWidth,
    height: host.value.clientHeight,
    antialias: true,
    resolution: dpr,
    autoDensity: true
  })
  host.value.appendChild(app.view as HTMLCanvasElement)
  try { 
    const canvas = app.view as HTMLCanvasElement
    canvas.style.touchAction = 'none'
    // 强制设置 canvas 圆角和溢出隐藏，确保覆盖内联样式
    canvas.style.borderRadius = '12px'
    canvas.style.overflow = 'hidden'
    // 确保 canvas 的 CSS 尺寸限制在容器内
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.maxWidth = '100%'
    canvas.style.display = 'block'
    // 使用 setProperty 确保优先级
    canvas.style.setProperty('border-radius', '12px', 'important')
  } catch {}

  const url = resolveModelUrl(props.modelUrl)
  console.log('[Live2D] 开始加载模型:', url)
  
  try {
    model = await Live2DModel.from(url)
    console.log('[Live2D] ✅ 模型加载成功')
    
    // 等待一帧,确保所有管理器初始化完成
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // 诊断信息:检查模型结构
    const im = (model as any).internalModel
    console.log('[Live2D] 📊 模型诊断信息:')
    console.log('  - internalModel:', im ? '✅' : '❌')
    console.log('  - coreModel:', im?.coreModel ? '✅' : '❌')
    console.log('  - motionManager:', im?.motionManager ? '✅' : '❌')
    console.log('  - expressionManager:', im?.expressionManager ? '✅' : '❌')
    
    if (im?.expressionManager) {
      const em = im.expressionManager
      console.log('  - 表情定义数量:', em.definitions?.length || 0)
      if (em.definitions) {
        console.log('  - 表情列表:', em.definitions.map((d: any) => d.Name || d.name).join(', '))
      }
    } else {
      console.warn('[Live2D] ⚠️ expressionManager 未初始化,表情功能可能受限')
      // 不再抛出警告,因为有些模型可能不包含表情
    }
    
    if (im?.motionManager) {
      const mm = im.motionManager
      console.log('  - 动作组:', Object.keys(mm.definitions || {}))
    }
    
    // 优化纹理质量（高清显示）
    try {
      const textures = (model as any).internalModel?.textures || []
      textures.forEach((texture: any) => {
        if (texture && texture.baseTexture) {
          texture.baseTexture.scaleMode = 1 // LINEAR
          texture.baseTexture.mipmap = true
        }
      })
    } catch (e) {
      console.warn('[Live2D] 纹理优化失败', e)
    }
    
    app.stage.addChild(model)
    console.log('[Live2D] 模型已添加到舞台')
    fitModel()
    
    // 🔄 初始化 resize 追踪变量
    if (host.value) {
      lastWidth = host.value.clientWidth
      lastHeight = host.value.clientHeight
      console.log('[Live2D] 初始化尺寸追踪:', { lastWidth, lastHeight })
    }
    
    // 禁用鼠标跟随（焦点控制器），防止模型随鼠标转动
    try {
      // 不同版本的 pixi-live2d-display 可能挂载位置不同，全部尝试
      if ((model as any).focusController) {
        (model as any).focusController.enabled = false
        if (typeof (model as any).focusController.update === 'function') {
          // 强制禁用更新，避免后续重新写入角度
          (model as any).focusController.update = () => {}
        }
      }
      const im = (model as any).internalModel
      if (im?.focusController) {
        im.focusController.enabled = false
        if (typeof im.focusController.update === 'function') im.focusController.update = () => {}
      }
      if (im?.motionManager?.focusController) {
        im.motionManager.focusController.enabled = false
        if (typeof im.motionManager.focusController.update === 'function') im.motionManager.focusController.update = () => {}
      }
      // 保留点击命中事件以触发动画
      (model as any).interactive = true
      // 显式设置命中区域，确保容器可被点击命中
      try {
        const w0 = (model as any).internalModel?.width || (model as any).width || 0
        const h0 = (model as any).internalModel?.height || (model as any).height || 0
        if (w0 > 0 && h0 > 0) {
          ;(model as any).hitArea = new Rectangle(0, 0, w0, h0)
        }
        // 允许舞台向下分发交互事件
        ;(app as any).stage.interactiveChildren = true
      } catch {}
    } catch {}
    // 显式覆盖角度参数以屏蔽鼠标带来的旋转（当无动作播放时才重置）
    try { startAntiFocusTicker() } catch {}
    // 交互：仅保留拖拽与缩放；不再触发任何动画
    try {
      // 开始拖拽：记录起点与模型初始位置
      const setCanvasCursor = (cursor: string) => {
        try {
          const view = app?.view as HTMLCanvasElement | undefined
          if (view) view.style.cursor = cursor
        } catch {}
      }
      model.on('pointerdown', (e: any) => {
        try {
          const g = e?.data?.global
          if (!g) return
          isDragging = true
          dragStartX = g.x
          dragStartY = g.y
          modelStartX = (model as any).x || 0
          modelStartY = (model as any).y || 0
          setCanvasCursor('grabbing')
          console.log('[Live2D] drag start', dragStartX, dragStartY)

          // 🎭 Happy类情感时,拖动播放miyan表情
          const primaryEmotion = emotionPrimary.value.toLowerCase()
          const intensity = emotionIntensity.value
          const category = EMOTION_CATEGORY_MAP[primaryEmotion] || 'neutral'
          
          console.log('[Live2D] 🔍 拖动检测 - AI情感:', primaryEmotion, '强度:', intensity.toFixed(2), '分类:', category)
          
          if (category === 'happy') {
            console.log('[Live2D] ✅ 检测到Happy类情感,准备播放miyan表情...')
            playExpression('miyan', 0) // 持续播放,直到拖动结束
            console.log('[Live2D] 😊 Happy类情感拖动 -> 已调用playExpression("miyan", 0)')
          } else {
            console.log('[Live2D] ℹ️ 非Happy类情感,跳过拖动表情播放')
          }
        } catch (err) {
          console.error('[Live2D] ❌ pointerdown事件处理出错:', err)
        }
      })
      // 拖拽移动：跟随指针
      const stage = app?.stage
      if (stage) stage.interactive = true
      stage?.on('pointermove', (e: any) => {
        if (!isDragging) return
        try {
          const g = e?.data?.global
          if (!g) return
          const dx = g.x - dragStartX
          const dy = g.y - dragStartY
          ;(model as any).x = modelStartX + dx
          ;(model as any).y = modelStartY + dy
        } catch {}
      })
      // 结束拖拽
      const endDrag = () => {
        if (!isDragging) return
        isDragging = false
        setCanvasCursor('default')
        console.log('[Live2D] drag end')
        
        // 🔄 更新模型相对位置比例（用于 resize 时保持位置）
        if (host.value && model) {
          const w = host.value.clientWidth
          const h = host.value.clientHeight
          if (w > 0 && h > 0) {
            modelOffsetRatioX = model.x / w
            modelOffsetRatioY = model.y / h
            console.log('[Live2D] 拖拽结束，更新位置比例:', {
              x: modelOffsetRatioX.toFixed(3),
              y: modelOffsetRatioY.toFixed(3)
            })
          }
        }
        
        // 🎭 Happy类情感时,拖动结束重置表情
        const primaryEmotion = emotionPrimary.value.toLowerCase()
        const intensity = emotionIntensity.value
        const category = EMOTION_CATEGORY_MAP[primaryEmotion] || 'neutral'
        
        console.log('[Live2D] 🔍 拖动结束 - AI情感:', primaryEmotion, '强度:', intensity.toFixed(2), '分类:', category)
        
        if (category === 'happy') {
          console.log('[Live2D] ✅ 检测到Happy类情感,准备重置表情...')
          resetExpression()
          console.log('[Live2D] 😊 Happy类情感拖动结束 -> 已调用resetExpression()')
        } else {
          console.log('[Live2D] ℹ️ 非Happy类情感,跳过表情重置')
        }
      }
      model.on('pointerup', endDrag)
      model.on('pointerupoutside', endDrag)
      stage?.on('pointerup', endDrag)
      stage?.on('pointerupoutside', endDrag)
      // 滚轮缩放：以模型中心为基准缩放
      try {
        const view = app?.view as HTMLCanvasElement | undefined
        view?.addEventListener('wheel', (ev) => {
          try { ev.preventDefault() } catch {}
          const dir = (ev.deltaY || 0) > 0 ? -1 : 1
          const factor = dir > 0 ? 1.1 : 0.9
          const cur = (model as any).scale?.x || 1
          const next = Math.min(maxScale, Math.max(minScale, cur * factor))
          const cx = (model as any).x + (model as any).width / 2
          const cy = (model as any).y + (model as any).height / 2
          ;(model as any).scale.set(next)
          const nw = (model as any).width
          const nh = (model as any).height
          ;(model as any).x = cx - nw / 2
          ;(model as any).y = cy - nh / 2
          console.log('[Live2D] zoom', next.toFixed(2))
        }, { passive: false } as any)
      } catch {}
      
      // 双指捏合缩放（移动端）
      try {
        const view = app?.view as HTMLCanvasElement | undefined
        if (!view) throw new Error('no view')
        
        let isPinching = false
        let initialPinchDistance = 0
        let initialPinchScale = 1
        let pinchCenterX = 0
        let pinchCenterY = 0
        let pinchStartModelX = 0
        let pinchStartModelY = 0
        
        const getTouchDistance = (t1: Touch, t2: Touch) => {
          const dx = t2.clientX - t1.clientX
          const dy = t2.clientY - t1.clientY
          return Math.sqrt(dx * dx + dy * dy)
        }
        
        view.addEventListener('touchstart', (ev: TouchEvent) => {
          if (ev.touches.length === 2) {
            ev.preventDefault()
            isPinching = true
            isDragging = false
            const t1 = ev.touches[0]
            const t2 = ev.touches[1]
            initialPinchDistance = getTouchDistance(t1, t2)
            initialPinchScale = (model as any).scale?.x || 1
            
            const rect = view.getBoundingClientRect()
            pinchCenterX = ((t1.clientX + t2.clientX) / 2 - rect.left)
            pinchCenterY = ((t1.clientY + t2.clientY) / 2 - rect.top)
            
            // 记录模型当前位置
            pinchStartModelX = (model as any).x || 0
            pinchStartModelY = (model as any).y || 0
            
            console.log('[Live2D] pinch start', initialPinchDistance.toFixed(0), initialPinchScale.toFixed(2))
          }
        }, { passive: false })
        
        view.addEventListener('touchmove', (ev: TouchEvent) => {
          if (isPinching && ev.touches.length === 2) {
            ev.preventDefault()
            const t1 = ev.touches[0]
            const t2 = ev.touches[1]
            const currentDistance = getTouchDistance(t1, t2)
            const scaleFactor = currentDistance / initialPinchDistance
            const newScale = Math.min(maxScale, Math.max(minScale, initialPinchScale * scaleFactor))
            
            // 计算缩放中心点相对于模型原点的位置（在初始缩放下）
            const relX = (pinchCenterX - pinchStartModelX) / initialPinchScale
            const relY = (pinchCenterY - pinchStartModelY) / initialPinchScale
            
            // 应用新缩放
            ;(model as any).scale.set(newScale)
            
            // 调整模型位置，使缩放中心点保持不变
            ;(model as any).x = pinchCenterX - relX * newScale
            ;(model as any).y = pinchCenterY - relY * newScale
          }
        }, { passive: false })
        
        view.addEventListener('touchend', () => {
          if (isPinching) {
            isPinching = false
            console.log('[Live2D] pinch end')
          }
        }, { passive: true })
        
        view.addEventListener('touchcancel', () => {
          if (isPinching) {
            isPinching = false
            console.log('[Live2D] pinch cancel')
          }
        }, { passive: true })
      } catch (e) {
        console.warn('[Live2D] 双指缩放初始化失败', e)
      }
      
      // 不再监听画布点击触发动画
    } catch {}
    // 键盘：不再触发任何动画
    try { /* no keyboard animation bindings */ } catch {}
    // 不自动播放 Idle，也不注入 Idle 分组
    
    // ============================================================
    // l2dtest集成: 模型加载完成后立即保存初始参数状态
    // ============================================================
    saveInitialParameters()
    console.log('[Live2D] ✅ 初始参数状态已保存')
    
  } catch (e) {
    console.warn('Live2D 模型加载失败', e)
  }

  // 监听容器尺寸变化（不重置缩放和位置，让用户自定义保持）
  try {
    ro = new ResizeObserver(() => {
      // 防止重复触发
      if (isResizing) return
      
      // 防抖处理，避免频繁触发导致闪烁
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        requestAnimationFrame(() => {
          try {
            if (!app || !host.value) return
            
            const w = host.value.clientWidth
            const h = host.value.clientHeight
            
            // 尺寸未变化则跳过
            if (w === lastWidth && h === lastHeight) return
            
            isResizing = true
            
            console.log('[Live2D] ResizeObserver: 容器尺寸变化', { 
              old: { w: lastWidth, h: lastHeight },
              new: { w, h }
            })
            
            if (w > 0 && h > 0) {
              // ✅ 按比例调整模型位置，保持相对位置不变
              if (lastWidth > 0 && lastHeight > 0) {
                adjustModelPositionOnResize(lastWidth, lastHeight, w, h)
              }
              
              // ✅ 只调整 canvas 尺寸，不触发任何模型重新计算
              // PixiJS 的 ticker 会自动继续渲染，无需手动触发
              const renderer = (app as any).renderer
              if (renderer && renderer.resize) {
                renderer.resize(w, h)
              }
            }
            
            lastWidth = w
            lastHeight = h
          } catch (e) {
            console.warn('[Live2D] ResizeObserver error:', e)
          } finally {
            // 延迟重置标志,避免立即触发
            setTimeout(() => {
              isResizing = false
            }, 100)
          }
        })
      }, 150) // 增加防抖时间到150ms,减少触发频率
    })
    ro.observe(host.value!)
  } catch {}

  // 移动端虚拟键盘兼容：监听 visualViewport 变化
  try {
    handleViewportResize = () => {
      // 防止重复触发
      if (isResizing) return
      
      const now = Date.now()
      // 节流：300ms内只处理一次 (增加节流时间)
      if (now - lastResizeTime < 300) return
      lastResizeTime = now
      
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        requestAnimationFrame(() => {
          try {
            if (!app || !host.value) return
            
            const w = host.value.clientWidth
            const h = host.value.clientHeight
            
            // 尺寸未变化则跳过
            if (w === lastWidth && h === lastHeight) return
            
            isResizing = true
            
            console.log('[Live2D] Viewport resize: 视口变化', { 
              old: { w: lastWidth, h: lastHeight },
              new: { w, h }
            })
            
            if (w > 0 && h > 0) {
              // ✅ 按比例调整模型位置
              if (lastWidth > 0 && lastHeight > 0) {
                adjustModelPositionOnResize(lastWidth, lastHeight, w, h)
              }
              
              // ✅ 只调整 canvas 尺寸，不触发模型重新计算
              const renderer = (app as any).renderer
              if (renderer && renderer.resize) {
                renderer.resize(w, h)
              }
            }
            
            lastWidth = w
            lastHeight = h
          } catch (e) {
            console.warn('[Live2D] Viewport resize error:', e)
          } finally {
            setTimeout(() => {
              isResizing = false
            }, 100)
          }
        })
      }, 150)
    }
    
    // 优先使用 visualViewport API（移动端键盘专用）
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportResize)
    }
    
    // 兜底使用 window resize
    window.addEventListener('resize', handleViewportResize)
  } catch (e) {
    console.warn('[Live2D] Failed to add viewport listeners:', e)
  }

  // 监听页面可见性变化（某些浏览器切换应用时触发）
  try {
    handleVisibilityChange = () => {
      // 防止重复触发
      if (isResizing) return
      
      // 页面从不可见变为可见时才刷新
      if (!document.hidden && app && host.value) {
        setTimeout(() => {
          requestAnimationFrame(() => {
            try {
              const w = host.value!.clientWidth
              const h = host.value!.clientHeight
              
              // 尺寸未变化则跳过
              if (w === lastWidth && h === lastHeight) return
              
              isResizing = true
              
              console.log('[Live2D] Visibility change: 页面可见', { 
                old: { w: lastWidth, h: lastHeight },
                new: { w, h }
              })
              
              if (w > 0 && h > 0) {
                // ✅ 按比例调整模型位置
                if (lastWidth > 0 && lastHeight > 0) {
                  adjustModelPositionOnResize(lastWidth, lastHeight, w, h)
                }
                
                // ✅ 只调整 canvas 尺寸
                const renderer = (app as any).renderer
                if (renderer && renderer.resize) {
                  renderer.resize(w, h)
                }
              }
              
              lastWidth = w
              lastHeight = h
            } catch (e) {
              console.warn('[Live2D] Visibility error:', e)
            } finally {
              setTimeout(() => {
                isResizing = false
              }, 100)
            }
          })
        }, 50)
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
  } catch (e) {
    console.warn('[Live2D] Failed to add visibility listener:', e)
  }
}

function startAntiFocusTicker() {
  if (!app || !model || antiFocusTicker) return
  const ids = [
    // 头部/面部旋转
    'ParamAngleX','ParamAngleY','ParamAngleZ',
    // 身体旋转
    'ParamBodyAngleX','ParamBodyAngleY','ParamBodyAngleZ',
    // 眼球/视线
    'ParamEyeBallX','ParamEyeBallY','ParamEyeX','ParamEyeY',
    // 某些模型使用 Face 前缀
    'ParamFaceAngleX','ParamFaceAngleY','ParamFaceAngleZ'
  ]
  antiFocusTicker = () => {
    try {
      // 若有任何动作在播放（包括 Idle），不覆盖参数，避免抵消动画效果
      const mm = (model as any).internalModel?.motionManager
      if (mm?.playing) return
      const core = model.internalModel?.coreModel
      for (const id of ids) core?.setParameterValueById?.(id, 0)
    } catch {}
  }
  app.ticker.add(antiFocusTicker as any)
}

function stopAntiFocusTicker() {
  try { app?.ticker?.remove?.(antiFocusTicker as any) } catch {}
  antiFocusTicker = null
}

// 播放指定动作（仅保留接口兼容性，不执行任何动作）
function playCue(_cue: Cue) {
  // 禁用除 Lipsync 外的所有动作：忽略 cue
}

// ============================================================
// l2dtest集成: 参数状态保存与恢复
// ============================================================

/**
 * 保存模型的初始参数状态
 * 来源: l2dtest/src/App.vue - saveInitialParameters()
 * 支持多种API访问方式的fallback机制,确保兼容性
 */
function saveInitialParameters() {
  if (!model || !model.internalModel) {
    return
  }

  try {
    console.log('[Live2D] 🔧 保存初始参数状态...')
    
    const coreModel = model.internalModel.coreModel
    
    // 方法1: 尝试访问 _parameterValues (最直接的方式)
    if (coreModel && coreModel._parameterValues) {
      savedParameterValues = new Float32Array(coreModel._parameterValues.length)
      for (let i = 0; i < coreModel._parameterValues.length; i++) {
        savedParameterValues[i] = coreModel._parameterValues[i]
      }
      console.log(`[Live2D] ✅ 已保存 ${savedParameterValues.length} 个参数的初始值 (方法1)`)
      return
    }
    
    // 方法2: 尝试从 _model 访问
    if (coreModel && coreModel._model) {
      if (coreModel._model._parameterValues) {
        const paramValues = coreModel._model._parameterValues
        savedParameterValues = new Float32Array(paramValues.length)
        for (let i = 0; i < paramValues.length; i++) {
          savedParameterValues[i] = paramValues[i]
        }
        console.log(`[Live2D] ✅ 已保存 ${savedParameterValues.length} 个参数的初始值 (方法2)`)
        return
      }
    }
    
    // 方法3: 直接从 model.internalModel 尝试
    if (model.internalModel._coreModel && model.internalModel._coreModel._parameterValues) {
      const paramValues = model.internalModel._coreModel._parameterValues
      savedParameterValues = new Float32Array(paramValues.length)
      for (let i = 0; i < paramValues.length; i++) {
        savedParameterValues[i] = paramValues[i]
      }
      console.log(`[Live2D] ✅ 已保存 ${savedParameterValues.length} 个参数的初始值 (方法3)`)
      return
    }
    
    console.warn('[Live2D] ⚠️ 无法访问参数数组，使用备用方案')
    savedParameterValues = null
  } catch (err) {
    console.error('[Live2D] ❌ 保存参数失败:', err)
    savedParameterValues = null
  }
}

/**
 * 恢复模型到初始参数状态
 * 来源: l2dtest/src/App.vue - restoreInitialParameters()
 * 用于动作/手势播放完成后的精确状态还原
 */
/**
 * 平滑恢复初始参数状态（带淡出效果）
 * @param fadeOutDuration 淡出持续时间（毫秒），默认500ms
 */
function restoreInitialParametersSmooth(fadeOutDuration = 500) {
  if (!model || !model.internalModel || !savedParameterValues) {
    console.warn('[Live2D] ⚠️ 无法恢复参数状态')
    return
  }

  try {
    console.log('[Live2D] 🔄 平滑恢复初始参数状态...')
    
    const coreModel = model.internalModel.coreModel
    const motionManager = model.internalModel.motionManager
    
    // 不停止动作,而是通过逐帧混合来实现平滑过渡
    const startTime = performance.now()
    
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / fadeOutDuration, 1)
      
      // 使用缓动函数（ease-out cubic）
      const easedProgress = 1 - Math.pow(1 - progress, 3)
      
      // 获取当前参数值数组
      let paramValues: Float32Array | null = null
      if (coreModel && coreModel._parameterValues) {
        paramValues = coreModel._parameterValues
      } else if (coreModel && coreModel._model && coreModel._model._parameterValues) {
        paramValues = coreModel._model._parameterValues
      }
      
      if (paramValues) {
        // 每帧都重新读取当前值(来自动作),然后向初始值混合
        for (let i = 0; i < Math.min(savedParameterValues.length, paramValues.length); i++) {
          const currentValue = paramValues[i]
          const targetValue = savedParameterValues[i]
          // 使用线性插值,逐渐增加初始值的权重
          paramValues[i] = currentValue * (1 - easedProgress) + targetValue * easedProgress
        }
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        // 淡出完成,停止动作并完全恢复
        if (motionManager) {
          motionManager.stopAllMotions()
        }
        if (paramValues) {
          for (let i = 0; i < Math.min(savedParameterValues.length, paramValues.length); i++) {
            paramValues[i] = savedParameterValues[i]
          }
        }
        console.log('[Live2D] ✅ 参数已平滑恢复到初始状态')
      }
    }
    
    requestAnimationFrame(animate)
    
  } catch (err) {
    console.error('[Live2D] ❌ 恢复参数状态失败:', err)
  }
}

/**
 * 立即恢复初始参数状态（原版，无淡出）
 */
function restoreInitialParameters() {
  if (!model || !model.internalModel || !savedParameterValues) {
    console.warn('[Live2D] ⚠️ 无法恢复参数状态')
    return
  }

  try {
    console.log('[Live2D] 🔄 恢复初始参数状态...')
    
    const coreModel = model.internalModel.coreModel
    
    // 停止所有动作
    if (model.internalModel.motionManager) {
      model.internalModel.motionManager.stopAllMotions()
    }
    
    // 尝试多种方式恢复参数
    let restored = false
    
    // 方法1: 直接访问 _parameterValues
    if (coreModel && coreModel._parameterValues) {
      const paramValues = coreModel._parameterValues
      for (let i = 0; i < Math.min(savedParameterValues.length, paramValues.length); i++) {
        paramValues[i] = savedParameterValues[i]
      }
      console.log('[Live2D] ✅ 参数已恢复到初始状态 (方法1)')
      restored = true
    }
    // 方法2: 从 _model 访问
    else if (coreModel && coreModel._model && coreModel._model._parameterValues) {
      const paramValues = coreModel._model._parameterValues
      for (let i = 0; i < Math.min(savedParameterValues.length, paramValues.length); i++) {
        paramValues[i] = savedParameterValues[i]
      }
      console.log('[Live2D] ✅ 参数已恢复到初始状态 (方法2)')
      restored = true
    }
    // 方法3: 从 internalModel._coreModel 访问
    else if (model.internalModel._coreModel && model.internalModel._coreModel._parameterValues) {
      const paramValues = model.internalModel._coreModel._parameterValues
      for (let i = 0; i < Math.min(savedParameterValues.length, paramValues.length); i++) {
        paramValues[i] = savedParameterValues[i]
      }
      console.log('[Live2D] ✅ 参数已恢复到初始状态 (方法3)')
      restored = true
    }
    
    if (!restored) {
      console.warn('[Live2D] ⚠️ 所有恢复方法都失败了')
    }
  } catch (err) {
    console.error('[Live2D] ❌ 恢复参数失败:', err)
  }
}

// ============================================================
// l2dtest集成: 平滑参数动画系统
// ============================================================

/**
 * 设置特定参数值(即时生效,无动画)
 * 来源: l2dtest/src/App.vue - setParameter()
 */
function setParameter(paramId: string, value: number) {
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载')
    return
  }
  
  try {
    const coreModel = model.internalModel.coreModel
    
    // 查找参数索引
    let paramIndex = -1
    
    if (coreModel && coreModel._model && coreModel._model.parameters) {
      const ids = coreModel._model.parameters.ids
      if (ids) {
        for (let i = 0; i < ids.length; i++) {
          if (ids[i] === paramId) {
            paramIndex = i
            break
          }
        }
      }
    }
    
    if (paramIndex >= 0) {
      // 直接修改参数数组
      if (coreModel._parameterValues && paramIndex < coreModel._parameterValues.length) {
        coreModel._parameterValues[paramIndex] = value
        console.log(`[Live2D] ✅ 设置参数 ${paramId} = ${value}`)
      }
      // 备用方法: 通过 _model.parameters 修改
      else if (coreModel._model && coreModel._model._parameterValues) {
        coreModel._model._parameterValues[paramIndex] = value
        console.log(`[Live2D] ✅ 设置参数 ${paramId} = ${value} (方法2)`)
      }
    } else {
      console.warn(`[Live2D] ⚠️ 未找到参数: ${paramId}`)
    }
  } catch (err) {
    console.error(`[Live2D] ❌ 设置参数失败:`, err)
  }
}

/**
 * 平滑设置参数值(带动画过渡)
 * 来源: l2dtest/src/App.vue - setParameterSmooth()
 * 使用 requestAnimationFrame + easeOutCubic 缓动函数实现丝滑动画
 */
function setParameterSmooth(paramId: string, targetValue: number, duration = 500) {
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载')
    return
  }
  
  try {
    const coreModel = model.internalModel.coreModel
    
    // 查找参数索引
    let paramIndex = -1
    
    if (coreModel && coreModel._model && coreModel._model.parameters) {
      const ids = coreModel._model.parameters.ids
      if (ids) {
        for (let i = 0; i < ids.length; i++) {
          if (ids[i] === paramId) {
            paramIndex = i
            break
          }
        }
      }
    }
    
    if (paramIndex < 0) {
      console.warn(`[Live2D] ⚠️ 未找到参数: ${paramId}`)
      return
    }
    
    // 取消该参数正在进行的动画
    if (parameterAnimations.has(paramId)) {
      cancelAnimationFrame(parameterAnimations.get(paramId)!.rafId)
    }
    
    // 获取当前值
    let currentValue = 0
    if (coreModel._parameterValues && paramIndex < coreModel._parameterValues.length) {
      currentValue = coreModel._parameterValues[paramIndex]
    } else if (coreModel._model && coreModel._model._parameterValues) {
      currentValue = coreModel._model._parameterValues[paramIndex]
    }
    
    const startValue = currentValue
    const startTime = Date.now()
    
    // 缓动函数 - easeOutCubic (l2dtest经典缓动)
    const easeOutCubic = (t: number) => {
      return 1 - Math.pow(1 - t, 3)
    }
    
    // 动画函数
    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const easedProgress = easeOutCubic(progress)
      
      const value = startValue + (targetValue - startValue) * easedProgress
      
      // 设置参数值
      if (coreModel._parameterValues && paramIndex < coreModel._parameterValues.length) {
        coreModel._parameterValues[paramIndex] = value
      } else if (coreModel._model && coreModel._model._parameterValues) {
        coreModel._model._parameterValues[paramIndex] = value
      }
      
      if (progress < 1) {
        // 继续动画
        const rafId = requestAnimationFrame(animate)
        parameterAnimations.set(paramId, { rafId, progress })
      } else {
        // 动画完成
        parameterAnimations.delete(paramId)
        console.log(`[Live2D] ✅ 参数 ${paramId} 平滑设置到 ${targetValue}`)
        
        // 如果是设置为非0值，记录为激活的手势
        if (targetValue !== 0) {
          activeGestureParams.add(paramId)
        } else {
          activeGestureParams.delete(paramId)
        }
      }
    }
    
    // 开始动画
    const rafId = requestAnimationFrame(animate)
    parameterAnimations.set(paramId, { rafId, progress: 0 })
    
  } catch (err) {
    console.error(`[Live2D] ❌ 平滑设置参数失败:`, err)
  }
}

// ============================================================
// l2dtest集成: 智能手势控制系统
// ============================================================

/**
 * 设置手势(自动重置其他手势)
 * 来源: l2dtest/src/App.vue - setGesture()
 * 智能互斥机制: 防止多个手势同时激活导致模型异常
 */
function setGesture(paramId: string, duration = 500) {
  // 先重置所有激活的手势
  activeGestureParams.forEach(activeParam => {
    if (activeParam !== paramId) {
      setParameterSmooth(activeParam, 0, duration)
    }
  })
  
  // 然后设置新手势
  setParameterSmooth(paramId, 1, duration)
}

/**
 * 重置所有参数到初始状态(平滑过渡)
 * 来源: l2dtest/src/App.vue - resetParameters()
 */
function resetParameters() {
  console.log('[Live2D] 🔄 重置所有参数...')
  
  // 平滑重置所有激活的手势参数
  activeGestureParams.forEach(paramId => {
    setParameterSmooth(paramId, 0, 500)
  })
  
  // 延迟执行完整重置,确保手势动画完成
  setTimeout(() => {
    restoreInitialParameters()
    resetExpression()
  }, 500)
}

// ============================================================
// l2dtest集成: 改进的表情播放系统
// ============================================================

/**
 * 重置表情到默认状态
 * 来源: l2dtest/src/App.vue - resetExpression()
 */
async function resetExpression() {
  console.log('[Live2D] 🔄 resetExpression 被调用')
  
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载,无法重置表情')
    return
  }
  
  try {
    // 清除表情定时器
    if (expressionTimer) {
      console.log('[Live2D] 🧹 清除表情定时器')
      clearTimeout(expressionTimer)
      expressionTimer = null
    }
    
    // 根据当前情感类别决定默认表情
    const category = currentEmotionCategory.value
    const response = EMOTION_RESPONSES[category] || EMOTION_RESPONSES['neutral']
    const targetExpression = response.expression
    
    console.log(`[Live2D] 🔄 重置表情到待机状态: ${targetExpression} (情感类别: ${category})`)
    
    // l2dtest核心逻辑: 使用表情名称重置 - 加快淡入淡出速度
    const im = (model as any).internalModel
    if (im?.expressionManager) {
      // 直接调用expressionManager设置更快的淡入淡出
      const expressionIndex = im.expressionManager.definitions?.findIndex((d: any) => 
        (d.Name || d.name) === targetExpression
      )
      if (expressionIndex >= 0) {
        im.expressionManager.setExpression(expressionIndex)
        // 手动设置淡入淡出时间为100ms
        if (im.expressionManager.reserveExpressionIndex !== undefined) {
          im.expressionManager.fadeInTime = 0.1  // 100ms
          im.expressionManager.fadeOutTime = 0.1 // 100ms
        }
      }
    } else {
      // 降级方案:使用默认API
      await (model as any).expression(targetExpression)
    }
    currentExpression = targetExpression === 'default' ? null : targetExpression
    console.log(`[Live2D] ✅ 表情已重置到: ${targetExpression} (currentExpression已更新)`)
    
  } catch (err) {
    console.error('[Live2D] ❌ 重置表情失败:', err)
  }
}

// ============================================================
// 表情和动作播放系统 (使用l2dtest逻辑重构)
// ============================================================

/**
 * 播放动作 (Motion)
 * 来源: l2dtest/src/App.vue - playMotion()
 * 改进点:
 * 1. 使用动作索引映射,直接播放指定动作
 * 2. 播放完成后自动恢复初始状态
 * 3. 支持自定义动作时长
 */
async function playMotion(motionName: string, autoRestore = true) {
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载,无法播放动作')
    return
  }
  
  try {
    console.log(`[Live2D] 🎬 播放动作: ${motionName}`)
    
    // 动作映射: 对应 TapBody 组中的索引
    const motionMap: Record<string, number> = {
      'head pat': 0,
      'cry': 1,
      'roll': 2,
      'yun': 3
    }
    
    const index = motionMap[motionName]
    if (index !== undefined) {
      // 播放 TapBody 组中的动作
      await (model as any).motion('TapBody', index, 3)
      console.log(`[Live2D] ✅ 动作已播放: ${motionName}`)
      
      // l2dtest核心: 动作完成后恢复初始状态
      if (autoRestore) {
        const motionDurations: Record<string, number> = {
          'head pat': 3000,
          'cry': 4500,
          'roll': 3000,
          'yun': 3000
        }
        
        const fadeOutDuration = 1000 // 最后1秒淡出
        const duration = motionDurations[motionName] || 3000
        
        // 在动画最后1秒开始淡出
        setTimeout(() => {
          console.log('[Live2D] 🔄 平滑恢复初始动作状态 (最后1秒淡出)...')
          restoreInitialParametersSmooth(fadeOutDuration)
          resetExpression()
        }, Math.max(0, duration - fadeOutDuration))
      }
    } else {
      // 兜底: 尝试在TapBody组中查找
      const im = (model as any).internalModel
      const mm = im?.motionManager
      
      if (mm?.definitions?.TapBody) {
        const tapBodyMotions = mm.definitions.TapBody
        const motionIndex = tapBodyMotions.findIndex((m: any) => {
          const fileName = m.File || m.file || ''
          return fileName.includes(motionName)
        })
        
        if (motionIndex >= 0) {
          await (model as any).motion('TapBody', motionIndex)
          console.log(`[Live2D] ✅ 动作已播放 (TapBody): ${motionName}`)
          
          if (autoRestore) {
            const fadeOutDuration = 1000 // 最后1秒淡出
            setTimeout(() => {
              restoreInitialParametersSmooth(fadeOutDuration)
              resetExpression()
            }, Math.max(0, 3000 - fadeOutDuration))
          }
        } else {
          console.warn(`[Live2D] ⚠️ 未找到动作: ${motionName}`)
        }
      } else {
        console.error('[Live2D] ❌ 无法播放动作,未找到定义')
      }
    }
  } catch (err) {
    console.error('[Live2D] ❌ 播放动作失败:', err)
  }
}

/**
 * 播放表情 (Expression)
 * 来源: l2dtest/src/App.vue - changeExpression()
 * 改进点:
 * 1. 自动定时器管理,避免表情残留
 * 2. 3秒后自动重置到默认表情
 * 3. 支持自定义持续时间
 */
async function playExpression(expressionName: string, duration = 3000) {
  console.log(`[Live2D] 🎬 playExpression 被调用 - 表情: ${expressionName}, 持续时间: ${duration}ms`)
  
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载,无法播放表情')
    return
  }
  
  try {
    // l2dtest核心: 清除之前的表情定时器
    if (expressionTimer) {
      console.log('[Live2D] 🧹 清除之前的表情定时器')
      clearTimeout(expressionTimer)
      expressionTimer = null
    }
    
    console.log(`[Live2D] 🎭 开始切换表情: ${expressionName}`)
    
    // 播放表情 - 加快淡入淡出速度
    // 第二个参数是fadeTime(ms),默认1000ms太慢,改为300ms
    const im = (model as any).internalModel
    if (im?.expressionManager) {
      // 直接调用expressionManager设置更快的淡入淡出
      const expressionIndex = im.expressionManager.definitions?.findIndex((d: any) => 
        (d.Name || d.name) === expressionName
      )
      if (expressionIndex >= 0) {
        im.expressionManager.setExpression(expressionIndex)
        // 手动设置淡入淡出时间为100ms
        if (im.expressionManager.reserveExpressionIndex !== undefined) {
          im.expressionManager.fadeInTime = 0.1  // 100ms
          im.expressionManager.fadeOutTime = 0.1 // 100ms
        }
      }
    } else {
      // 降级方案:使用默认API
      await (model as any).expression(expressionName)
    }
    currentExpression = expressionName
    
    console.log(`[Live2D] ✅ 表情切换成功: ${expressionName} (currentExpression已更新)`)
    
    // l2dtest核心: duration秒后自动重置表情
    if (duration > 0) {
      console.log(`[Live2D] ⏱️ 设置 ${duration}ms 后自动重置表情`)
      expressionTimer = window.setTimeout(async () => {
        console.log('[Live2D] ⏰ 自动重置表情')
        await resetExpression()
      }, duration)
    } else {
      console.log('[Live2D] ℹ️ duration=0, 表情将持续保持,不自动重置')
    }
    
  } catch (err) {
    console.error('[Live2D] ❌ 切换表情失败:', err)
  }
}

/**
 * 组合播放: 表情 + 手势/动作
 * 来源: l2dtest/src/App.vue - playComboAction()
 * 增强版: 支持表情+手势 或 表情+动作两种组合模式
 * 
 * @param expressionName 表情名称
 * @param actionName 动作名称(可选)
 * @param gestureName 手势参数ID(可选,如'Param23')
 * @param autoRelease 是否自动释放(默认true,3秒后自动释放)
 */
async function playEmotionAction(
  expressionName: string, 
  actionName?: string,
  gestureName?: string,
  autoRelease: boolean = true
) {
  if (!model || !model.internalModel) {
    console.warn('[Live2D] ⚠️ 模型未加载')
    return
  }
  
  try {
    console.log(`[Live2D] 🎭 播放组合动作: 表情=${expressionName}, 动作=${actionName || '无'}, 手势=${gestureName || '无'}, 自动释放=${autoRelease}`)
    
    // l2dtest核心: 清除之前的表情定时器
    if (expressionTimer) {
      clearTimeout(expressionTimer)
      expressionTimer = null
    }
    
    // 1. 播放表情
    if (expressionName) {
      await (model as any).expression(expressionName)
      currentExpression = expressionName
      console.log(`[Live2D] ✅ 表情切换成功: ${expressionName}`)
    }
    
    // 2. 播放手势 (l2dtest特色功能)
    if (gestureName) {
      setGesture(gestureName, 500)
      console.log(`[Live2D] ✅ 手势切换成功: ${gestureName}`)
    }
    
    // 3. 播放动作
    if (actionName) {
      await playMotion(actionName, false) // 不自动恢复,由组合动作统一控制
      console.log(`[Live2D] ✅ 动作播放成功: ${actionName}`)
    }
    
    // l2dtest核心: 3秒后同时释放表情和手势(仅当autoRelease为true时)
    if (autoRelease) {
      expressionTimer = window.setTimeout(async () => {
        console.log('[Live2D] ⏰ 自动释放组合动作')
        await releaseEmotionAction(gestureName, actionName)
      }, 3000)
    }
    
  } catch (err) {
    console.error('[Live2D] ❌ 组合动作播放失败:', err)
  }
}

/**
 * 手动释放组合动作(表情+手势)
 * 用于在音频播放结束时立即释放,而不是等待自动释放
 * 
 * @param gestureName 手势参数ID(可选)
 * @param actionName 动作名称(可选)
 */
async function releaseEmotionAction(gestureName?: string, actionName?: string) {
  console.log('[Live2D] 🔄 手动释放组合动作')
  
  // 清除定时器
  if (expressionTimer) {
    clearTimeout(expressionTimer)
    expressionTimer = null
  }
  
  // 重置表情
  await resetExpression()
  
  // 重置手势(平滑归零)
  if (gestureName) {
    setParameterSmooth(gestureName, 0, 500)
  }
  
  // 如果没有播放动作,则恢复初始状态
  if (!actionName) {
    setTimeout(() => {
      restoreInitialParameters()
    }, 500)
  }
}

function setLipGain(v: number) { lipGain.value = Number.isFinite(v) ? v : lipGain.value }
function setLipSmooth(v: number) { lipSmooth.value = Number.isFinite(v) ? v : lipSmooth.value }

/**
 * 手动设置情感分类(永久改变AI主要情感状态)
 * @param category 情感分类: happy/sad/angry/blush/neutral
 */
async function setEmotionCategory(category: string) {
  if (!EMOTION_RESPONSES[category]) {
    console.warn(`[Live2D] 未知的情感分类: ${category}`)
    return
  }
  
  currentEmotionCategory.value = category
  const response = EMOTION_RESPONSES[category]
  
  console.log(`[Live2D] 🎭 手动设置情感: ${category}, 表情: ${response.expression}`)
  
  // 设置表情
  try {
    if (response.expression === 'default') {
      await resetExpression()
    } else {
      await playExpression(response.expression, 0) // 持续保持,不自动重置
    }
  } catch (e) {
    console.error('[Live2D] 设置情感表情失败:', e)
  }
}

/**
 * 临时播放对话情感响应(不改变AI主要情感状态)
 * 用于对话中的50%概率情感触发
 * @param category 情感分类: happy/sad/angry/blush/neutral
 */
async function playDialogEmotion(category: string) {
  if (!EMOTION_RESPONSES[category]) {
    console.warn(`[Live2D] 未知的情感分类: ${category}`)
    return
  }
  
  const response = EMOTION_RESPONSES[category]
  
  console.log(`[Live2D] 💬 临时播放对话情感: ${category}, 表情: ${response.expression} (不改变主要情感)`)
  
  // 仅播放表情,不改变currentEmotionCategory
  try {
    if (response.gesture) {
      // 有手势:播放组合动作
      await playEmotionAction(response.expression, undefined, response.gesture, true)
      console.log(`[Live2D] ✅ 组合动作: 表情=${response.expression}, 手势=${response.gesture}`)
    } else {
      // 无手势:仅播放表情
      const targetExpression = response.playExpression || response.expression
      if (targetExpression !== 'default') {
        // 临时表情,3秒后自动恢复到主要情感的表情
        await playExpression(targetExpression, 3000)
        console.log(`[Live2D] ✅ 临时表情: ${targetExpression}, 3秒后自动恢复`)
      }
    }
  } catch (e) {
    console.error('[Live2D] 播放对话情感失败:', e)
  }
}

defineExpose({
  // 原有API (保留兼容性)
  playCue,
  setVisible,
  attachAudioElement,
  detachAudioElement,
  setLipGain,
  setLipSmooth,
  refreshEmotionOnce,
  playMotion,
  playExpression,
  playEmotionAction,
  releaseEmotionAction,   // 新增: 手动释放组合动作
  getModel: () => model,
  getApp: () => app,
  
  // 情感响应系统 API
  getCurrentEmotionResponse: () => currentEmotionResponse.value,  // 获取当前情感响应配置
  getCurrentEmotionCategory: () => currentEmotionCategory.value,  // 获取当前情感分类
  getEmotionResponse: (category: string) => EMOTION_RESPONSES[category] || null,  // 🆕 根据分类获取情感响应配置(不改变状态)
  updateEmotionExpression,  // 手动更新情感表情
  setEmotionCategory,       // 手动设置情感分类(永久改变)
  playDialogEmotion,        // 🆕 临时播放对话情感(不改变主要情感)
  
  // l2dtest集成: 新增API
  setParameter,           // 即时设置参数
  setParameterSmooth,     // 平滑设置参数(带动画)
  setGesture,             // 智能手势控制(自动互斥)
  resetParameters,        // 重置所有参数到初始状态
  resetExpression,        // 重置表情
  saveInitialParameters,  // 手动保存初始状态
  restoreInitialParameters, // 手动恢复初始状态
})

onMounted(() => { init(); startEmotionPolling() })
onBeforeUnmount(() => {
  stopEmotionPolling()
  try { ro?.disconnect?.() } catch {}
  try { detachAudioElement() } catch {}
  try { stopAntiFocusTicker() } catch {}
  
  // l2dtest集成: 清理表情定时器
  if (expressionTimer) {
    clearTimeout(expressionTimer)
    expressionTimer = null
  }
  
  // l2dtest集成: 清理所有参数动画
  parameterAnimations.forEach((animation) => {
    cancelAnimationFrame(animation.rafId)
  })
  parameterAnimations.clear()
  activeGestureParams.clear()
  
  // 清理视口监听器
  try {
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', handleViewportResize as any)
    }
    window.removeEventListener('resize', handleViewportResize as any)
    document.removeEventListener('visibilitychange', handleVisibilityChange as any)
  } catch {}
  
  try { model?.destroy?.() } catch {}
  try { app?.destroy?.(true) } catch {}
  app = null
  model = null
})

// 监听 agentId，启动/停止情感轮询
watch(() => props.agentId, (id) => {
  if (id) startEmotionPolling(); else stopEmotionPolling()
}, { immediate: true })
</script>

<style scoped>
.live2d-panel {
  position: relative;
  width: 100%;
  height: 100%;
  /* 根据背景模式动态切换 */
  background: var(--panel-bg);
  border: var(--panel-border);
  border-radius: 12px;
  overflow: hidden !important;
  clip-path: inset(0 round 12px);
  will-change: transform;
  transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transition: background 0.3s ease, border 0.3s ease;
  /* 强制裁剪所有子元素 */
  contain: strict;
}

/* 赛博朋克模式 */
.live2d-panel:has(.cyber-background) {
  --panel-bg: linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 50%, #0a0a1a 100%);
  --panel-border: 1px solid rgba(0, 255, 255, 0.2);
}

/* 原始浅色模式 */
.live2d-panel:not(:has(.cyber-background)) {
  --panel-bg: linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0.2));
  --panel-border: 1px solid rgba(255,255,255,0.35);
}

/* ============================================================
   🎨 纵深视差背景系统
   ============================================================ */
.depth-background {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  transition: transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.depth-layer {
  position: absolute;
  inset: 0;
  transition: transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

/* 远景层 - 最慢移动 + 景深模糊 */
.depth-far {
  transform: translate(
    calc(var(--parallax-x, 0px) * 0.3),
    calc(var(--parallax-y, 0px) * 0.3)
  ) scale(1.1);
  filter: blur(8px);
  opacity: 0.4;
}

/* 中景层 - 中速移动 */
.depth-mid {
  transform: translate(
    calc(var(--parallax-x, 0px) * 0.6),
    calc(var(--parallax-y, 0px) * 0.6)
  );
  filter: blur(2px);
  opacity: 0.6;
}

/* 远景装饰球 */
.depth-orb {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 153, 204, 0.3), rgba(199, 116, 255, 0.1));
  animation: floatOrb 8s ease-in-out infinite;
}

.depth-orb-1 {
  width: 200px;
  height: 200px;
  top: 10%;
  left: 15%;
  animation-delay: 0s;
}

.depth-orb-2 {
  width: 150px;
  height: 150px;
  bottom: 20%;
  right: 10%;
  background: radial-gradient(circle at 30% 30%, rgba(199, 116, 255, 0.3), rgba(255, 153, 204, 0.1));
  animation-delay: -4s;
}

@keyframes floatOrb {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  50% {
    transform: translate(20px, -20px) scale(1.1);
  }
}

/* 远景渐变覆盖层 - 从上到下的光照 */
.depth-gradient-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(255, 240, 255, 0.1) 0%,
    rgba(255, 255, 255, 0.05) 30%,
    rgba(255, 240, 255, 0) 60%,
    rgba(200, 120, 255, 0.08) 100%
  );
  pointer-events: none;
}

/* 中景粒子 */
.depth-particle {
  position: absolute;
  background: radial-gradient(circle, rgba(255, 153, 204, 0.6), transparent);
  border-radius: 50%;
  animation: floatParticle 5s ease-in-out infinite;
}

@keyframes floatParticle {
  0%, 100% {
    transform: translateY(0) scale(1);
    opacity: 0.3;
  }
  50% {
    transform: translateY(-15px) scale(1.2);
    opacity: 0.6;
  }
}

/* 中景光晕 */
.depth-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(40px);
  animation: pulseGlow 6s ease-in-out infinite;
}

.depth-glow-1 {
  width: 250px;
  height: 250px;
  top: 30%;
  left: 20%;
  background: radial-gradient(circle, rgba(255, 153, 204, 0.2), transparent);
  animation-delay: 0s;
}

.depth-glow-2 {
  width: 200px;
  height: 200px;
  bottom: 25%;
  right: 15%;
  background: radial-gradient(circle, rgba(199, 116, 255, 0.15), transparent);
  animation-delay: -3s;
}

@keyframes pulseGlow {
  0%, 100% {
    transform: scale(1);
    opacity: 0.4;
  }
  50% {
    transform: scale(1.3);
    opacity: 0.6;
  }
}

/* 🌙 赛博模式下的纵深效果 */
.live2d-panel:has(.cyber-background) .depth-orb {
  background: radial-gradient(circle at 30% 30%, rgba(0, 255, 255, 0.3), rgba(255, 0, 255, 0.1));
}

.live2d-panel:has(.cyber-background) .depth-orb-2 {
  background: radial-gradient(circle at 30% 30%, rgba(255, 0, 255, 0.3), rgba(0, 255, 255, 0.1));
}

.live2d-panel:has(.cyber-background) .depth-gradient-overlay {
  background: linear-gradient(
    180deg,
    rgba(0, 255, 255, 0.1) 0%,
    rgba(10, 10, 26, 0.05) 30%,
    rgba(26, 10, 46, 0) 60%,
    rgba(255, 0, 255, 0.08) 100%
  );
}

.live2d-panel:has(.cyber-background) .depth-particle {
  background: radial-gradient(circle, rgba(0, 255, 255, 0.6), transparent);
}

.live2d-panel:has(.cyber-background) .depth-glow-1 {
  background: radial-gradient(circle, rgba(0, 255, 255, 0.2), transparent);
}

.live2d-panel:has(.cyber-background) .depth-glow-2 {
  background: radial-gradient(circle, rgba(255, 0, 255, 0.15), transparent);
}

/* ============================================================
   🎨 右上角按钮组统一布局系统
   ============================================================ */
/* 背景切换按钮 - 统一尺寸 */
.bg-toggle-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 40px;  /* 统一尺寸 40x40 */
  height: 40px;
  border-radius: 8px;  /* 统一圆角 */
  border: none;
  background: rgba(255, 105, 180, 0.15);
  cursor: pointer;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(8px);
  padding: 0;
  overflow: hidden;
}

/* 切换图标 - 纯CSS实现 */
.toggle-icon {
  position: relative;
  width: 16px;
  height: 16px;
  display: block;
  transition: all 0.3s ease;
}

/* 图标样式 - 网格图标(赛博模式) */
.toggle-icon.active::before,
.toggle-icon.active::after {
  content: '';
  position: absolute;
  background: rgba(0, 255, 255, 0.7);
  transition: all 0.3s ease;
}

.toggle-icon.active::before {
  top: 0;
  left: 0;
  right: 0;
  bottom: 50%;
  background: linear-gradient(90deg, 
    rgba(0, 255, 255, 0.8) 1px, transparent 1px,
    rgba(0, 255, 255, 0.8) 2px, transparent 2px) 0 0 / 4px 100%,
    linear-gradient(0deg, 
    rgba(0, 255, 255, 0.8) 1px, transparent 1px) 0 0 / 100% 4px;
}

.toggle-icon.active::after {
  bottom: 0;
  left: 0;
  right: 0;
  top: 50%;
  background: linear-gradient(90deg, 
    rgba(255, 0, 255, 0.6) 1px, transparent 1px,
    rgba(255, 0, 255, 0.6) 2px, transparent 2px) 0 0 / 4px 100%,
    linear-gradient(0deg, 
    rgba(255, 0, 255, 0.6) 1px, transparent 1px) 0 0 / 100% 4px;
}

/* 图标样式 - 简约圆形(简约模式) */
.toggle-icon:not(.active) {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(255, 105, 180, 0.75);
  box-shadow: inset 0 0 0 2px rgba(255, 105, 180, 0.4);
}

.bg-toggle-btn:hover {
  background: rgba(255, 105, 180, 0.25);
  transform: scale(1.08);
}

.bg-toggle-btn:hover .toggle-icon.active::before {
  background: linear-gradient(90deg, 
    rgba(0, 255, 255, 1) 1px, transparent 1px,
    rgba(0, 255, 255, 1) 2px, transparent 2px) 0 0 / 4px 100%,
    linear-gradient(0deg, 
    rgba(0, 255, 255, 1) 1px, transparent 1px) 0 0 / 100% 4px;
}

.bg-toggle-btn:hover .toggle-icon.active::after {
  background: linear-gradient(90deg, 
    rgba(255, 0, 255, 0.8) 1px, transparent 1px,
    rgba(255, 0, 255, 0.8) 2px, transparent 2px) 0 0 / 4px 100%,
    linear-gradient(0deg, 
    rgba(255, 0, 255, 0.8) 1px, transparent 1px) 0 0 / 100% 4px;
}

.bg-toggle-btn:hover .toggle-icon:not(.active) {
  background: rgba(255, 105, 180, 0.95);
  box-shadow: inset 0 0 0 2px rgba(255, 105, 180, 0.6);
}

.bg-toggle-btn:active {
  transform: scale(0.95);
}

/* 摸头按钮样式 - 统一布局（圆形设计） */
.head-pat-btn {
  position: absolute;
  top: 16px;  /* 统一上边距 */
  right: 116px;  /* 统一间距: 16(边距) + 44(复位按钮) + 12(间距) = 72，加上背景按钮区域 */
  width: 44px;  /* 统一尺寸 44x44（圆形稍大一点视觉更好） */
  height: 44px;
  border-radius: 50%;  /* 完美圆形 */
  border: none;
  background: linear-gradient(135deg, rgba(255, 182, 193, 0.9), rgba(255, 153, 204, 0.85));
  cursor: pointer;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(8px);
  padding: 0;
  box-shadow: 0 4px 12px rgba(255, 153, 204, 0.3);
  color: white;
}

/* 复位按钮样式 - 统一布局（圆形设计） */
.reset-position-btn {
  position: absolute;
  top: 16px;  /* 统一上边距 */
  right: 60px;  /* 统一间距: 16(右边距) + 44(自身宽度) = 60，与摸头按钮留12px间距 */
  width: 44px;  /* 统一尺寸 44x44（与摸头按钮一致） */
  height: 44px;
  border-radius: 50%;  /* 完美圆形 */
  border: none;
  background: linear-gradient(135deg, rgba(120, 180, 255, 0.9), rgba(100, 150, 255, 0.85));
  cursor: pointer;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(8px);
  padding: 0;
  box-shadow: 0 4px 12px rgba(100, 150, 255, 0.3);
  color: white;
}

.reset-position-btn:hover {
  background: linear-gradient(135deg, rgba(100, 170, 255, 1), rgba(80, 140, 255, 1));
  transform: scale(1.1) rotate(180deg);
  box-shadow: 0 6px 16px rgba(100, 150, 255, 0.5);
}

.reset-position-btn:active {
  transform: scale(0.95) rotate(180deg);
  box-shadow: 0 2px 8px rgba(100, 150, 255, 0.3);
}

/* 赛博主题下的复位按钮 */
.live2d-panel:has(.cyber-background) .reset-position-btn {
  background: linear-gradient(135deg, rgba(0, 200, 255, 0.4), rgba(0, 150, 255, 0.4));
  box-shadow: 0 4px 12px rgba(0, 200, 255, 0.4), inset 0 0 20px rgba(0, 150, 255, 0.2);
  border: 1px solid rgba(0, 200, 255, 0.5);
  color: #00d4ff;
}

.live2d-panel:has(.cyber-background) .reset-position-btn:hover {
  background: linear-gradient(135deg, rgba(0, 220, 255, 0.6), rgba(0, 180, 255, 0.6));
  box-shadow: 0 6px 20px rgba(0, 200, 255, 0.6), inset 0 0 30px rgba(0, 150, 255, 0.3);
  border-color: rgba(0, 220, 255, 0.8);
}


/* 摸头按钮图标样式 */
.head-pat-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
  pointer-events: none;
}

.head-pat-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(255, 105, 180, 1), rgba(255, 153, 204, 1));
  transform: scale(1.1) translateY(-2px);
  box-shadow: 0 6px 16px rgba(255, 153, 204, 0.4);
}

.head-pat-btn:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.3);
}

.head-pat-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  animation: patting 0.6s ease-in-out infinite;
}

@keyframes patting {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

/* 赛博主题下的摸头按钮 */
.live2d-panel:has(.cyber-background) .head-pat-btn {
  background: linear-gradient(135deg, rgba(0, 255, 255, 0.3), rgba(255, 0, 255, 0.3));
  box-shadow: 0 4px 12px rgba(0, 255, 255, 0.4), inset 0 0 20px rgba(255, 0, 255, 0.2);
  border: 1px solid rgba(0, 255, 255, 0.5);
  color: #00ffff;
}

.live2d-panel:has(.cyber-background) .head-pat-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(0, 255, 255, 0.5), rgba(255, 0, 255, 0.5));
  box-shadow: 0 6px 20px rgba(0, 255, 255, 0.6), inset 0 0 30px rgba(255, 0, 255, 0.3);
  border-color: rgba(0, 255, 255, 0.8);
}

/* ============================================================
   📱 移动端按钮组优化 - 纵向居右排列，与情感卡片对齐
   ============================================================ */
@media (max-width: 768px) {
  /* 背景切换按钮移动端 - 保持原位置不变 */
  .bg-toggle-btn {
    top: 12px;
    right: 12px;
    width: 36px;  /* 移动端统一 36x36 */
    height: 36px;
  }
  
  .toggle-icon {
    width: 18px;
    height: 18px;
  }
  
  .toggle-icon:not(.active) {
    width: 14px;
    height: 14px;
  }
  
  /* 摸头按钮移动端 - 与情感卡片的折叠按钮水平对齐 */
  .head-pat-btn {
    top: 20px;  /* 与情感卡片 top 对齐 */
    right: 12px;  /* 居右 */
    width: 40px;  /* 移动端统一 40x40（圆形） */
    height: 40px;
  }
  
  .head-pat-icon {
    width: 20px;
    height: 20px;
  }
  
  /* 复位按钮移动端 - 位于摸头按钮下方 */
  .reset-position-btn {
    top: 72px;  /* 20(摸头按钮top) + 40(摸头按钮高度) + 12(间距) = 72px */
    right: 12px;  /* 居右，与摸头按钮对齐 */
    width: 40px;  /* 移动端统一 40x40（与摸头按钮一致） */
    height: 40px;
  }
  
  .reset-position-btn svg {
    width: 18px;
    height: 18px;
  }
}

.emotion-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  background: var(--emotion-bg);
  backdrop-filter: blur(12px) saturate(1.2);
  border: var(--emotion-border);
  border-radius: 16px;
  box-shadow: var(--emotion-shadow);
  padding: 10px 12px;
  min-width: 150px;
  max-width: 220px;
  color: var(--emotion-color);
  font-size: 10px;
  z-index: 100;
  transition: all 0.3s ease;
  overflow: hidden;
  pointer-events: auto;
  text-shadow: var(--emotion-text-shadow);
}

/* 赛博朋克模式下的情感卡片 */
.live2d-panel:has(.cyber-background) .emotion-overlay {
  --emotion-bg: linear-gradient(135deg, rgba(10, 10, 26, 0.9), rgba(26, 10, 46, 0.85));
  --emotion-border: 1.5px solid rgba(0, 255, 255, 0.5);
  --emotion-shadow: 0 8px 24px rgba(0, 255, 255, 0.25), 
                    0 2px 8px rgba(255, 0, 255, 0.15),
                    0 0 20px rgba(0, 255, 255, 0.1),
                    inset 0 1px rgba(0, 255, 255, 0.3);
  --emotion-color: #00ffff;
  --emotion-text-shadow: 0 0 5px rgba(0, 255, 255, 0.5);
}

/* 原始浅色模式下的情感卡片 */
.live2d-panel:not(:has(.cyber-background)) .emotion-overlay {
  --emotion-bg: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.75) 0%, 
    rgba(255, 250, 252, 0.7) 100%
  );
  --emotion-border: 1.5px solid rgba(255, 153, 204, 0.35);
  --emotion-shadow: 0 4px 20px rgba(255, 153, 204, 0.15), 
                    0 2px 8px rgba(0, 0, 0, 0.04),
                    inset 0 1px rgba(255, 255, 255, 0.9);
  --emotion-color: #444;
  --emotion-text-shadow: none;
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
}



.emotion-overlay:hover {
  transform: translateY(-2px);
  box-shadow: var(--emotion-shadow-hover);
  border-color: var(--emotion-border-hover);
}

/* 赛博模式悬停效果 */
.live2d-panel:has(.cyber-background) .emotion-overlay:hover {
  --emotion-shadow-hover: 0 12px 32px rgba(0, 255, 255, 0.35), 
                          0 4px 12px rgba(255, 0, 255, 0.2),
                          0 0 30px rgba(0, 255, 255, 0.2),
                          inset 0 1px rgba(0, 255, 255, 0.4);
  --emotion-border-hover: rgba(0, 255, 255, 0.8);
}

/* 原始模式悬停效果 */
.live2d-panel:not(:has(.cyber-background)) .emotion-overlay:hover {
  --emotion-shadow-hover: 0 12px 32px rgba(255,153,204,0.35), 
                          0 4px 12px rgba(199,116,255,0.2),
                          inset 0 1px rgba(255,255,255,0.9);
  --emotion-border-hover: rgba(255,153,204,0.6);
}

/* 移动端优化 - 左上角紧凑布局 */
@media (max-width: 768px) {
  .emotion-overlay {
    top: 20px; /* 增加上边距,避免与头栏贴太近 */
    left: 8px;
    right: auto;
    min-width: auto;
    max-width: calc(100% - 16px);
    padding: 6px 10px;
    font-size: 9px;
    border-radius: 20px;
    /* 使用CSS变量,跟随主题切换 */
    background: var(--emotion-bg);
    backdrop-filter: blur(10px);
    border: var(--emotion-border);
    box-shadow: var(--emotion-shadow);
  }
  
  .emotion-overlay::before {
    display: none;
  }
  
  .emotion-overlay:hover {
    transform: none;
  }
}
.emotion-primary {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  margin-top: 2px;
  padding: 6px 8px;
  background: var(--emotion-primary-bg);
  border-radius: 10px;
  border: var(--emotion-primary-border);
  transition: background 0.3s ease;
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-primary {
  --emotion-primary-bg: rgba(0, 255, 255, 0.1);
  --emotion-primary-border: 1px solid rgba(0, 255, 255, 0.2);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-primary {
  --emotion-primary-bg: rgba(255,240,248,0.7);
  --emotion-primary-border: none;
}

/* 移动端优化 - 紧凑横向样式 */
@media (max-width: 768px) {
  .emotion-primary {
    gap: 8px;
    padding: 0;
    margin-bottom: 0;
    background: transparent;
    border: none;
    flex-wrap: nowrap;
  }
}
.emotion-title { 
  font-weight: 700; 
  color: var(--emotion-title-color);
  letter-spacing: 0.3px;
  white-space: nowrap;
  font-size: 9px;
  text-transform: uppercase;
  text-shadow: var(--emotion-title-shadow);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-title {
  --emotion-title-color: #00ffff;
  --emotion-title-shadow: 0 0 5px rgba(0, 255, 255, 0.5);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-title {
  --emotion-title-color: #666;
  --emotion-title-shadow: none;
}

.emotion-name { 
  font-weight: 700; 
  font-size: 11px;
  background: var(--emotion-name-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  white-space: nowrap;
  filter: var(--emotion-name-filter);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-name {
  --emotion-name-gradient: linear-gradient(135deg, #00ffff 0%, #ff00ff 100%);
  --emotion-name-filter: drop-shadow(0 0 3px rgba(0, 255, 255, 0.5));
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-name {
  --emotion-name-gradient: linear-gradient(135deg, #FF99CC 0%, #FFB3E6 100%);
  --emotion-name-filter: none;
}
.emotion-intensity {
  margin-left: auto;
  color: var(--intensity-text-color);
  font-variant-numeric: tabular-nums;
  background: var(--intensity-bg);
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 9px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: var(--intensity-shadow);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-intensity {
  --intensity-text-color: #0a0a1a;
  --intensity-bg: linear-gradient(135deg, #00ffff, #ff00ff);
  --intensity-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-intensity {
  --intensity-text-color: #fff;
  --intensity-bg: #FFB3E6;
  --intensity-shadow: none;
}
.emotion-toggle { 
  margin-left: 6px; 
  font-size: 9px;
  font-weight: 600;
  padding: 2px 8px; 
  border-radius: 10px; 
  border: var(--toggle-border);
  background: var(--toggle-bg);
  color: var(--toggle-color);
  cursor: pointer; 
  box-shadow: var(--toggle-shadow);
  white-space: nowrap;
  line-height: 1.3;
  transition: all 0.3s ease;
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-toggle {
  --toggle-border: 1.5px solid rgba(0, 255, 255, 0.5);
  --toggle-bg: linear-gradient(135deg, rgba(10, 10, 26, 0.9), rgba(26, 10, 46, 0.9));
  --toggle-color: #00ffff;
  --toggle-shadow: 0 2px 6px rgba(0, 255, 255, 0.2),
                   0 0 10px rgba(0, 255, 255, 0.1),
                   inset 0 1px rgba(0, 255, 255, 0.3);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-toggle {
  --toggle-border: 1.5px solid rgba(255,153,204,0.35);
  --toggle-bg: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,240,248,0.9));
  --toggle-color: #FF99CC;
  --toggle-shadow: 0 2px 6px rgba(255,153,204,0.15),
                   inset 0 1px rgba(255,255,255,0.8);
}

.emotion-toggle:hover { 
  background: var(--toggle-bg-hover);
  color: var(--toggle-color-hover);
  border-color: var(--toggle-border-hover);
  box-shadow: var(--toggle-shadow-hover);
  transform: translateY(-1px);
}

/* 赛博模式悬停 */
.live2d-panel:has(.cyber-background) .emotion-toggle:hover {
  --toggle-bg-hover: linear-gradient(135deg, #00ffff, #ff00ff);
  --toggle-color-hover: #0a0a1a;
  --toggle-border-hover: #00ffff;
  --toggle-shadow-hover: 0 4px 12px rgba(0, 255, 255, 0.4),
                         0 0 20px rgba(0, 255, 255, 0.2),
                         inset 0 1px rgba(255, 255, 255, 0.5);
}

/* 原始模式悬停 */
.live2d-panel:not(:has(.cyber-background)) .emotion-toggle:hover {
  --toggle-bg-hover: linear-gradient(135deg, #FF99CC, #FFB3E6);
  --toggle-color-hover: white;
  --toggle-border-hover: #FF99CC;
  --toggle-shadow-hover: 0 4px 12px rgba(255,153,204,0.35),
                         inset 0 1px rgba(255,255,255,0.5);
}

.emotion-toggle:active { 
  background: var(--toggle-bg-active);
  transform: translateY(0) scale(0.96);
  box-shadow: var(--toggle-shadow-active);
}

/* 赛博模式点击 */
.live2d-panel:has(.cyber-background) .emotion-toggle:active {
  --toggle-bg-active: linear-gradient(135deg, #00dddd, #dd00dd);
  --toggle-shadow-active: 0 2px 6px rgba(0, 255, 255, 0.3);
}

/* 原始模式点击 */
.live2d-panel:not(:has(.cyber-background)) .emotion-toggle:active {
  --toggle-bg-active: linear-gradient(135deg, #FF88BB, #FFA3D5);
  --toggle-shadow-active: 0 2px 6px rgba(255,153,204,0.25);
}

/* 移动端优化 - 紧凑横向样式 */
@media (max-width: 768px) {
  .emotion-title { 
    display: none; /* 隐藏"情感"标签 */
  }
  .emotion-name { 
    font-size: 13px;
    font-weight: 700;
    background: linear-gradient(135deg, #FF99CC 0%, #C774FF 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    white-space: nowrap;
  }
  .emotion-intensity {
    font-size: 11px;
    padding: 2px 6px;
    background: linear-gradient(135deg, rgba(255, 153, 204, 0.15), rgba(199, 116, 255, 0.10));
    border-radius: 12px;
    color: #666;
    font-weight: 600;
    white-space: nowrap;
    border: 1px solid rgba(255, 153, 204, 0.2);
  }
  .emotion-toggle {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    margin-left: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,240,248,0.9));
    border: 1.5px solid rgba(255, 153, 204, 0.3);
    border-radius: 12px;
    color: #FF99CC;
    white-space: nowrap;
    flex-shrink: 0;
    box-shadow: 0 2px 6px rgba(255, 153, 204, 0.12);
  }
  
  .emotion-toggle:active {
    background: linear-gradient(135deg, #FF99CC, #FFB3E6);
    color: white;
    transform: scale(0.95);
  }
}

/* 移动端 - 赛博模式下的情感卡片样式 */
@media (max-width: 768px) {
  .live2d-panel:has(.cyber-background) .emotion-intensity {
    background: linear-gradient(135deg, #00ffff, #ff00ff);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    border: 1px solid rgba(0, 255, 255, 0.4);
    color: transparent;
    text-shadow: 0 0 8px rgba(0, 255, 255, 0.6);
  }
  
  .live2d-panel:has(.cyber-background) .emotion-toggle {
    background: linear-gradient(135deg, rgba(10, 10, 26, 0.9), rgba(26, 10, 46, 0.9));
    border: 1.5px solid rgba(0, 255, 255, 0.5);
    color: #00ffff;
    box-shadow: 0 2px 6px rgba(0, 255, 255, 0.2), 0 0 10px rgba(0, 255, 255, 0.1);
    text-shadow: 0 0 5px rgba(0, 255, 255, 0.5);
  }
  
  .live2d-panel:has(.cyber-background) .emotion-toggle:active {
    background: linear-gradient(135deg, #00ffff, #ff00ff);
    color: #0a0a1a;
    text-shadow: none;
  }
}

/* 展开按钮 */
.emotion-expand-btn {
  position: absolute;
  top: 20px;
  left: 8px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid var(--expand-btn-border);
  background: var(--expand-btn-bg);
  color: var(--expand-btn-color);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  padding: 0;
  box-shadow: var(--expand-btn-shadow);
  z-index: 100;
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .emotion-expand-btn {
  --expand-btn-border: rgba(0, 255, 255, 0.5);
  --expand-btn-bg: linear-gradient(135deg, rgba(10, 10, 26, 0.95), rgba(26, 10, 46, 0.9));
  --expand-btn-color: #00ffff;
  --expand-btn-shadow: 0 4px 12px rgba(0, 255, 255, 0.3), 0 0 20px rgba(0, 255, 255, 0.15);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .emotion-expand-btn {
  --expand-btn-border: rgba(255, 153, 204, 0.5);
  --expand-btn-bg: linear-gradient(135deg, rgba(255, 214, 235, 0.95), rgba(255, 240, 248, 0.95));
  --expand-btn-color: #FF99CC;
  --expand-btn-shadow: 0 4px 12px rgba(255, 153, 204, 0.3), inset 0 1px rgba(255, 255, 255, 0.8);
}

.emotion-expand-btn:hover {
  transform: scale(1.15) rotate(10deg);
  box-shadow: var(--expand-btn-shadow-hover);
}

.live2d-panel:has(.cyber-background) .emotion-expand-btn:hover {
  --expand-btn-shadow-hover: 0 6px 16px rgba(0, 255, 255, 0.5), 0 0 30px rgba(0, 255, 255, 0.25);
  border-color: #00ffff;
}

.live2d-panel:not(:has(.cyber-background)) .emotion-expand-btn:hover {
  --expand-btn-shadow-hover: 0 6px 16px rgba(255, 153, 204, 0.4), inset 0 1px rgba(255, 255, 255, 0.9);
  border-color: #FF99CC;
}

.emotion-expand-btn:active {
  transform: scale(1.05) rotate(5deg);
}

/* 动画效果 */
.emotion-slide-enter-active,
.emotion-slide-leave-active {
  transition: all 0.3s ease;
}

.emotion-slide-enter-from {
  opacity: 0;
  transform: translateX(-20px) scale(0.9);
}

.emotion-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px) scale(0.9);
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: scale(0.8) rotate(-10deg);
}

.fade-leave-to {
  opacity: 0;
  transform: scale(0.8) rotate(10deg);
}

.emotion-bars {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 200px;
  overflow-y: auto;
  padding: 4px 2px;
}

.emotion-bars::-webkit-scrollbar {
  width: 4px;
}
.emotion-bars::-webkit-scrollbar-thumb {
  background: #D8B4FE; /* 淡紫 */
  border-radius: 4px;
}
.emotion-bars::-webkit-scrollbar-track {
  background: rgba(255,153,204,0.1);
  border-radius: 2px;
}

.emotion-bar { 
  display: grid; 
  grid-template-columns: 42px 1fr 30px; 
  align-items: center; 
  gap: 6px;
  padding: 3px 0;
  transition: all 0.3s ease;
}

.emotion-bar:hover {
  transform: translateX(2px);
}

.bar-label { 
  color: var(--bar-label-color);
  font-size: 9px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: var(--bar-label-shadow);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .bar-label {
  --bar-label-color: #00ffff;
  --bar-label-shadow: 0 0 3px rgba(0, 255, 255, 0.5);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .bar-label {
  --bar-label-color: #555;
  --bar-label-shadow: none;
}

.bar-track { 
  position: relative; 
  height: 6px; 
  background: var(--bar-track-bg);
  border-radius: 3px; 
  overflow: hidden; 
  box-shadow: var(--bar-track-shadow);
  border: var(--bar-track-border);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .bar-track {
  --bar-track-bg: linear-gradient(90deg, rgba(0, 255, 255, 0.1), rgba(255, 0, 255, 0.1));
  --bar-track-shadow: inset 0 1px 2px rgba(0,0,0,0.3), 0 0 5px rgba(0, 255, 255, 0.2);
  --bar-track-border: 1px solid rgba(0, 255, 255, 0.3);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .bar-track {
  --bar-track-bg: linear-gradient(90deg, rgba(255,153,204,0.12), rgba(199,116,255,0.08));
  --bar-track-shadow: inset 0 1px 2px rgba(0,0,0,0.08), inset 0 -1px rgba(255,255,255,0.4);
  --bar-track-border: 1px solid rgba(255,153,204,0.15);
}

/* 移动端优化 - 展开列表样式 */
@media (max-width: 768px) {
  .emotion-bars {
    margin-top: 10px;
    gap: 6px;
    max-height: 140px;
    padding-top: 10px;
    border-top: 1.5px solid rgba(255, 153, 204, 0.2);
  }
  .emotion-bar { 
    grid-template-columns: 40px 1fr 26px; 
    gap: 5px;
    padding: 2px 0;
  }
  .bar-label { 
    font-size: 9px;
    font-weight: 600;
  }
  .bar-track { 
    height: 5px;
  }
}
.bar-fill { 
  position: absolute; 
  height: 100%; 
  left: 0; 
  top: 0; 
  background: var(--bar-fill-bg);
  border-radius: 3px;
  box-shadow: var(--bar-fill-shadow);
  transition: width 0.5s ease;
  border-radius: 3px;
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .bar-fill {
  --bar-fill-bg: linear-gradient(90deg, #00ffff, #ff00ff, #8a2be2);
  --bar-fill-shadow: 0 0 10px rgba(0, 255, 255, 0.6),
                     0 0 20px rgba(255, 0, 255, 0.3),
                     inset 0 1px rgba(255, 255, 255, 0.3);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .bar-fill {
  --bar-fill-bg: linear-gradient(90deg, #FF99CC, #FFB3E6, #C774FF);
  --bar-fill-shadow: 0 0 8px rgba(255,153,204,0.4),
                     inset 0 1px rgba(255,255,255,0.5),
                     inset 0 -1px rgba(199,116,255,0.3);
}

.bar-value { 
  text-align: right; 
  font-variant-numeric: tabular-nums; 
  color: var(--bar-value-color);
  font-weight: 700; 
  font-size: 9px;
  white-space: nowrap;
  background: var(--bar-value-bg);
  padding: 1px 4px;
  border-radius: 6px;
  border: var(--bar-value-border);
  text-shadow: var(--bar-value-shadow);
}

/* 赛博模式 */
.live2d-panel:has(.cyber-background) .bar-value {
  --bar-value-color: #00ffff;
  --bar-value-bg: linear-gradient(135deg, rgba(0, 255, 255, 0.15), rgba(255, 0, 255, 0.1));
  --bar-value-border: 1px solid rgba(0, 255, 255, 0.3);
  --bar-value-shadow: 0 0 3px rgba(0, 255, 255, 0.5);
}

/* 原始模式 */
.live2d-panel:not(:has(.cyber-background)) .bar-value {
  --bar-value-color: #666;
  --bar-value-bg: linear-gradient(135deg, rgba(255,153,204,0.1), rgba(199,116,255,0.05));
  --bar-value-border: 1px solid rgba(255,153,204,0.15);
  --bar-value-shadow: none;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .bar-value { 
    font-size: 9px;
    font-weight: 700;
  }
}
.canvas-host {
  width: 100%;
  height: 100%; /* 明确设置高度 */
  position: absolute; /* 改为绝对定位 */
  top: 0;
  left: 0;
  border-radius: 12px; /* 与父容器保持一致的圆角 */
  transition: opacity 0.2s ease, filter 0.4s ease, box-shadow 0.4s ease;
  /* GPU加速优化 */
  will-change: contents;
  transform: translateZ(0);
  contain: layout style paint;
  overflow: hidden !important; /* canvas 内部裁剪 */
  /* 额外使用 clip-path，确保像素内容按圆角裁剪 */
  clip-path: inset(0 round 12px);
  z-index: 1; /* 确保L2D模型在背景之上 */
  /* 强制子元素不超出 */
  box-sizing: border-box;
}

/* 赛博背景模式下的氛围光效果 */
.live2d-panel:has(.cyber-background) .canvas-host {
  filter: drop-shadow(0 0 20px rgba(0, 255, 255, 0.15))
          drop-shadow(0 0 40px rgba(255, 0, 255, 0.1))
          drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3));
  animation: cyberGlow 4s ease-in-out infinite alternate;
}

@keyframes cyberGlow {
  0% {
    filter: drop-shadow(0 0 20px rgba(0, 255, 255, 0.15))
            drop-shadow(0 0 40px rgba(255, 0, 255, 0.1))
            drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3));
  }
  50% {
    filter: drop-shadow(0 0 25px rgba(0, 255, 255, 0.2))
            drop-shadow(0 0 50px rgba(255, 0, 255, 0.15))
            drop-shadow(0 10px 20px rgba(0, 0, 0, 0.35));
  }
  100% {
    filter: drop-shadow(0 0 30px rgba(0, 255, 255, 0.25))
            drop-shadow(0 0 60px rgba(255, 0, 255, 0.2))
            drop-shadow(0 12px 24px rgba(0, 0, 0, 0.4));
  }
}

/* 确保 canvas 元素也应用圆角 - 使用多种选择器确保生效 */
.canvas-host :deep(canvas),
.canvas-host > canvas,
.live2d-panel canvas {
  border-radius: 12px !important;
  overflow: hidden;
  /* 限制 canvas 尺寸在容器内 */
  width: 100% !important;
  height: 100% !important;
  max-width: 100% !important;
  max-height: 100% !important;
  display: block;
  object-fit: contain;
}
.canvas-host.hidden { visibility: hidden; opacity: 0; }
/* 移除底部口型同步调节工具栏样式 */
</style>