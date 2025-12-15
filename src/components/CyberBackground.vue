<template>
  <canvas ref="canvasRef" class="cyber-background" :class="backgroundClass"></canvas>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'

// 接收props来控制样式模式
const props = defineProps<{
  mode?: 'fullscreen' | 'container' // fullscreen用于Chat页面，container用于Live2DPanel
}>()

const backgroundClass = computed(() => {
  return props.mode === 'fullscreen' ? 'fullscreen-mode' : 'container-mode'
})

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animationId: number | null = null
let ctx: CanvasRenderingContext2D | null = null

// 数字矩阵雨
class MatrixRain {
  private columns: number[] = []
  private columnCount = 0
  private fontSize = 14
  private chars = '01'.split('') // 只使用0和1
  private isMobile = false
  private speed = 1

  constructor(private width: number, private height: number) {
    this.isMobile = window.innerWidth <= 768
    this.speed = this.isMobile ? 0.5 : 1 // 移动端速度减半
    // 🎯 移动端增加字体大小以减少列数，提升性能
    this.fontSize = this.isMobile ? 20 : 14
    this.resize(width, height)
  }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.isMobile = window.innerWidth <= 768
    this.speed = this.isMobile ? 0.5 : 1
    // 🎯 移动端增加字体大小以减少列数，提升性能
    this.fontSize = this.isMobile ? 20 : 14
    this.columnCount = Math.floor(width / this.fontSize)
    this.columns = Array(this.columnCount).fill(1)
  }

  draw(ctx: CanvasRenderingContext2D) {
    // 半透明背景实现拖尾效果 - 移动端更淡
    const fadeAlpha = this.isMobile ? 0.08 : 0.05
    ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`
    ctx.fillRect(0, 0, this.width, this.height)

    ctx.font = `${this.fontSize}px 'Courier New', monospace`
    
    for (let i = 0; i < this.columns.length; i++) {
      const char = this.chars[Math.floor(Math.random() * this.chars.length)]
      const x = i * this.fontSize
      const y = this.columns[i] * this.fontSize

      // 渐变色:从蓝色到紫色 - 移动端更淡
      const gradient = ctx.createLinearGradient(x, y - 50, x, y)
      if (this.isMobile) {
        gradient.addColorStop(0, 'rgba(100, 149, 237, 0.05)') // 矢车菊蓝
        gradient.addColorStop(0.5, 'rgba(138, 43, 226, 0.4)') // 蓝紫色
        gradient.addColorStop(1, 'rgba(147, 112, 219, 0.15)') // 中紫色
      } else {
        gradient.addColorStop(0, 'rgba(100, 149, 237, 0.1)') // 矢车菊蓝
        gradient.addColorStop(0.5, 'rgba(138, 43, 226, 0.8)') // 蓝紫色
        gradient.addColorStop(1, 'rgba(147, 112, 219, 0.3)') // 中紫色
      }
      
      ctx.fillStyle = gradient
      ctx.fillText(char, x, y)

      // 随机重置列
      if (y > this.height && Math.random() > 0.975) {
        this.columns[i] = 0
      }
      this.columns[i] += this.speed // 使用可变速度
    }
  }
}

// 粒子系统
class Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  isMobile: boolean

  constructor(width: number, height: number) {
    this.isMobile = window.innerWidth <= 768
    this.x = Math.random() * width
    this.y = Math.random() * height
    // 移动端速度减半
    const speedFactor = this.isMobile ? 0.5 : 1
    this.vx = (Math.random() - 0.5) * 2 * speedFactor
    this.vy = (Math.random() - 0.5) * 2 * speedFactor
    this.maxLife = 100 + Math.random() * 100
    this.life = this.maxLife
    
    // 随机选择蓝紫色系配色
    const colors = [
      'rgba(100, 149, 237, ',  // 矢车菊蓝
      'rgba(138, 43, 226, ',   // 蓝紫色
      'rgba(147, 112, 219, ',  // 中紫色
      'rgba(123, 104, 238, '   // 中板岩蓝
    ]
    this.color = colors[Math.floor(Math.random() * colors.length)]
  }

  update(width: number, height: number) {
    this.x += this.vx
    this.y += this.vy
    this.life--

    // 边界回弹
    if (this.x < 0 || this.x > width) this.vx *= -1
    if (this.y < 0 || this.y > height) this.vy *= -1
  }

  draw(ctx: CanvasRenderingContext2D) {
    // 移动端透明度更低
    const baseAlpha = this.isMobile ? 0.1 : 0.3
    const alpha = this.life / this.maxLife * baseAlpha
    ctx.fillStyle = this.color + alpha + ')'
    ctx.beginPath()
    ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2)
    ctx.fill()

    // 🎯 移动端完全禁用发光效果以提升性能
    if (!this.isMobile) {
      ctx.shadowBlur = 5
      ctx.shadowColor = this.color + (alpha * 0.5) + ')'
    }
  }

  isDead() {
    return this.life <= 0
  }
}

class ParticleSystem {
  private particles: Particle[] = []
  private maxParticles = 30 // 减少粒子数量从50到30
  private isMobile = false

  constructor(private width: number, private height: number) {
    this.isMobile = window.innerWidth <= 768
    // 🎯 移动端粒子数量进一步减少到10个以提升性能
    const count = this.isMobile ? 10 : this.maxParticles
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(width, height))
    }
  }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.isMobile = window.innerWidth <= 768
  }

  update() {
    // 更新粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(this.width, this.height)
      if (this.particles[i].isDead()) {
        this.particles.splice(i, 1)
      }
    }

    // 补充粒子 - 根据设备动态调整
    const targetCount = this.isMobile ? 10 : this.maxParticles
    while (this.particles.length < targetCount) {
      this.particles.push(new Particle(this.width, this.height))
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.particles.forEach(p => p.draw(ctx))
    ctx.shadowBlur = 0 // 重置阴影
  }
}

// 扫描线效果
class ScanLine {
  private y = 0
  private speed = 2
  private isMobile = false
  private lastScanTime = 0
  private scanInterval = 8000 // 每8秒出现一次扫描线
  private isActive = false

  constructor() {
    this.isMobile = window.innerWidth <= 768
    this.speed = this.isMobile ? 0.8 : 2 // 移动端速度减慢
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.isMobile = window.innerWidth <= 768
    this.speed = this.isMobile ? 0.8 : 2
    
    const now = Date.now()
    
    // 检查是否该触发新的扫描
    if (!this.isActive && now - this.lastScanTime > this.scanInterval) {
      this.isActive = true
      this.y = 0
      this.lastScanTime = now
    }
    
    // 如果扫描已激活
    if (this.isActive) {
      this.y += this.speed
      
      // 扫描完成,重置
      if (this.y > height) {
        this.isActive = false
        return
      }

      const gradient = ctx.createLinearGradient(0, this.y - 20, 0, this.y + 20)
      // 移动端更淡
      const alpha = this.isMobile ? 0.02 : 0.05
      gradient.addColorStop(0, 'rgba(138, 43, 226, 0)')
      gradient.addColorStop(0.5, `rgba(138, 43, 226, ${alpha})`)
      gradient.addColorStop(1, 'rgba(138, 43, 226, 0)')

      ctx.fillStyle = gradient
      ctx.fillRect(0, this.y - 20, width, 40)
    }
  }
}

let matrix: MatrixRain | null = null
let particles: ParticleSystem | null = null
let scanLine: ScanLine | null = null
let resizeObserver: ResizeObserver | null = null

function initCanvas() {
  if (!canvasRef.value) return

  const canvas = canvasRef.value
  let parent = canvas.parentElement
  
  // 如果是fullscreen模式，使用viewport尺寸
  const isFullscreen = props.mode === 'fullscreen'
  
  if (!parent && !isFullscreen) return

  // 🎯 移动端降低DPI以提升性能，桌面端保持高分辨率
  const isMobile = window.innerWidth <= 768
  const dpr = isMobile ? 1 : (window.devicePixelRatio || 1)
  
  let rect: DOMRect | { width: number; height: number }
  
  if (isFullscreen) {
    // 全屏模式使用视口尺寸
    rect = {
      width: window.innerWidth,
      height: window.innerHeight
    }
  } else {
    // 容器模式使用父元素尺寸
    rect = parent!.getBoundingClientRect()
  }
  
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.scale(dpr, dpr)

  // 初始化效果
  matrix = new MatrixRain(rect.width, rect.height)
  particles = new ParticleSystem(rect.width, rect.height)
  scanLine = new ScanLine()

  animate()
}

function animate() {
  if (!ctx || !canvasRef.value) return

  const width = canvasRef.value.width / (window.devicePixelRatio || 1)
  const height = canvasRef.value.height / (window.devicePixelRatio || 1)

  // 绘制各层效果
  matrix?.draw(ctx)
  particles?.update()
  particles?.draw(ctx)
  scanLine?.draw(ctx, width, height)

  animationId = requestAnimationFrame(animate)
}

function handleResize() {
  if (!canvasRef.value) return
  
  const canvas = canvasRef.value
  const isFullscreen = props.mode === 'fullscreen'
  let rect: DOMRect | { width: number; height: number }
  
  if (isFullscreen) {
    // 全屏模式使用视口尺寸
    rect = {
      width: window.innerWidth,
      height: window.innerHeight
    }
  } else {
    // 容器模式使用父元素尺寸
    const parent = canvas.parentElement
    if (!parent) return
    rect = parent.getBoundingClientRect()
  }

  // 🎯 移动端降低DPI以提升性能
  const isMobile = window.innerWidth <= 768
  const dpr = isMobile ? 1 : (window.devicePixelRatio || 1)
  
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  if (ctx) {
    ctx.scale(dpr, dpr)
  }

  matrix?.resize(rect.width, rect.height)
  particles?.resize(rect.width, rect.height)
}

onMounted(() => {
  initCanvas()
  window.addEventListener('resize', handleResize)
  
  // 使用 ResizeObserver 监听父容器尺寸变化(仅容器模式)
  if (props.mode !== 'fullscreen' && canvasRef.value?.parentElement) {
    resizeObserver = new ResizeObserver(() => {
      handleResize()
    })
    resizeObserver.observe(canvasRef.value.parentElement)
  }
  
  // 监听方向变化(移动端)
  window.addEventListener('orientationchange', handleResize)
})

onBeforeUnmount(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('orientationchange', handleResize)
  
  // 清理 ResizeObserver
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style scoped>
.cyber-background {
  pointer-events: none;
  z-index: 0;
  display: block;
  /* 添加蓝紫色辉光背景 */
  background: radial-gradient(
    ellipse at 50% 50%,
    rgba(138, 43, 226, 0.15) 0%,
    rgba(100, 149, 237, 0.08) 25%,
    rgba(147, 112, 219, 0.05) 50%,
    rgba(10, 14, 39, 0.95) 100%
  );
  /* Safari性能优化 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
}

/* 全屏模式 - 用于Chat页面 */
.fullscreen-mode {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  /* 使用dvh确保移动端完整覆盖 */
  width: 100dvw !important;
  height: 100dvh !important;
  /* 确保覆盖底部安全区 */
  min-height: 100vh;
  min-height: 100dvh;
  /* 向下延伸，覆盖iOS底部安全区 */
  padding-bottom: env(safe-area-inset-bottom, 0);
  padding-bottom: constant(safe-area-inset-bottom, 0); /* iOS 11.0-11.2兼容 */
  margin: 0 !important;
  border-radius: 0 !important;
  /* 确保在最底层 */
  z-index: -1;
  /* 蓝紫色辉光背景(替代纯黑) */
  background: 
    /* 左上角强辉光点 */
    radial-gradient(
      circle at 15% 20%,
      rgba(138, 43, 226, 0.35) 0%,
      rgba(138, 43, 226, 0.15) 15%,
      transparent 35%
    ),
    /* 右下角强辉光点 */
    radial-gradient(
      circle at 85% 80%,
      rgba(100, 149, 237, 0.3) 0%,
      rgba(100, 149, 237, 0.12) 15%,
      transparent 35%
    ),
    /* 中央主辉光层(更明亮) */
    radial-gradient(
      ellipse 100% 80% at 50% 50%,
      rgba(147, 112, 219, 0.25) 0%,
      rgba(138, 43, 226, 0.15) 40%,
      rgba(75, 0, 130, 0.8) 75%,
      rgba(25, 25, 60, 1) 100%
    );
  /* Safari性能优化 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  will-change: transform;
}

/* 容器模式 - 用于Live2DPanel */
.container-mode {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 12px;
  /* 蓝紫色辉光背景 */
  background: 
    radial-gradient(
      ellipse 80% 60% at 30% 40%,
      rgba(138, 43, 226, 0.25) 0%,
      rgba(138, 43, 226, 0.1) 20%,
      transparent 50%
    ),
    radial-gradient(
      ellipse 100% 100% at 50% 50%,
      rgba(147, 112, 219, 0.2) 0%,
      rgba(75, 0, 130, 0.7) 70%,
      rgba(25, 25, 60, 1) 100%
    );
  /* Safari性能优化 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
}

/* 移动端优化 */
@media (max-width: 768px) {
  .fullscreen-mode {
    /* 确保在移动端正确适配视口 */
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    /* 使用dvh单位以适配移动浏览器地址栏 */
    width: 100dvw !important;
    height: 100dvh !important;
    /* 确保完全覆盖，包括底部输入框下方 */
    min-height: 100vh;
    min-height: -webkit-fill-available; /* Safari iOS兼容 */
    min-height: 100dvh;
    /* iOS底部安全区补偿 */
    padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 50px);
    padding-bottom: calc(constant(safe-area-inset-bottom, 0px) + 50px); /* iOS 11.0-11.2 */
    
    /* 🎯 移动端使用纯深色背景，完全删除辉光效果 */
    background: #0a0e27 !important;
  }
  
  .container-mode {
    /* 🎯 移动端容器模式也使用纯深色背景 */
    background: #0a0e27 !important;
  }
  
  /* 🎯 移动端完全删除辉光脉动伪元素以提升性能 */
  .fullscreen-mode::before,
  .container-mode::before {
    display: none !important;
  }
}

/* ========== 辉光脉动动画 ========== */
.fullscreen-mode::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: 
    radial-gradient(
      ellipse 100% 80% at 50% 50%,
      rgba(138, 43, 226, 0.15) 0%,
      rgba(100, 149, 237, 0.08) 40%,
      transparent 70%
    );
  animation: glowPulse 8s ease-in-out infinite;
  -webkit-animation: glowPulse 8s ease-in-out infinite; /* Safari兼容 */
  pointer-events: none;
  /* Safari性能优化 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
}

@keyframes glowPulse {
  0%, 100% {
    opacity: 0.8;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.08);
  }
}

@-webkit-keyframes glowPulse {
  0%, 100% {
    opacity: 0.8;
    -webkit-transform: scale(1);
  }
  50% {
    opacity: 1;
    -webkit-transform: scale(1.08);
  }
}

/* 容器模式也添加脉动效果 */
.container-mode::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: 
    radial-gradient(
      ellipse 100% 100% at 50% 50%,
      rgba(138, 43, 226, 0.12) 0%,
      transparent 60%
    );
  animation: glowPulse 8s ease-in-out infinite;
  -webkit-animation: glowPulse 8s ease-in-out infinite; /* Safari兼容 */
  pointer-events: none;
  border-radius: 12px;
  /* Safari性能优化 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
}

</style>
