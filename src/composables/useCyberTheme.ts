/**
 * 赛博朋克主题状态管理
 * 全局单例,支持主题切换和动画效果
 */
import { ref, watch } from 'vue'

// 全局主题状态
const isCyberTheme = ref<boolean>(false)
const isThemeChanging = ref<boolean>(false)

// 从localStorage加载主题偏好
const loadThemePreference = () => {
  try {
    const saved = localStorage.getItem('cyber_theme_enabled')
    if (saved !== null) {
      isCyberTheme.value = saved === '1'
    }
  } catch (e) {
    console.warn('Failed to load theme preference:', e)
  }
}

// 初始化时加载
loadThemePreference()

/**
 * 赛博朋克主题Hook
 */
export function useCyberTheme() {
  /**
   * 切换主题(带动画效果)
   */
  const toggleTheme = async () => {
    if (isThemeChanging.value) return
    
    isThemeChanging.value = true
    
    // 触发切换动画
    document.body.classList.add('theme-changing')
    
    // 等待动画准备阶段(闪烁效果)
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // 切换主题
    isCyberTheme.value = !isCyberTheme.value
    
    // 保存到localStorage
    try {
      localStorage.setItem('cyber_theme_enabled', isCyberTheme.value ? '1' : '0')
    } catch (e) {
      console.warn('Failed to save theme preference:', e)
    }
    
    // 等待切换完成动画
    await new Promise(resolve => setTimeout(resolve, 400))
    
    document.body.classList.remove('theme-changing')
    isThemeChanging.value = false
  }
  
  /**
   * 设置主题(不带动画)
   */
  const setTheme = (enabled: boolean) => {
    isCyberTheme.value = enabled
    try {
      localStorage.setItem('cyber_theme_enabled', enabled ? '1' : '0')
    } catch (e) {
      console.warn('Failed to save theme preference:', e)
    }
  }
  
  return {
    isCyberTheme,
    isThemeChanging,
    toggleTheme,
    setTheme
  }
}

// 监听主题变化,同步到body class
watch(isCyberTheme, (newValue) => {
  if (newValue) {
    document.body.classList.add('cyber-theme')
  } else {
    document.body.classList.remove('cyber-theme')
  }
}, { immediate: true })
