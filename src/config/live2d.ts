// Live2D 配置工具：支持从本地/环境变量/默认外网加载模型
// 优先级：props 指定 > localStorage('live2d_model_url') > 环境变量(VITE_LIVE2D_MODEL_URL) > 默认本地模型 > 默认外网

// 添加时间戳破坏缓存（修复后可以移除 ?v= 参数）
export const LIVE2D_DEFAULT_LOCAL_URL = '/live2d/xuan9.0/xuan9.0.model3.json?v=20251115'
export const LIVE2D_DEFAULT_REMOTE_URL =
  'https://cdn.jsdelivr.net/gh/guansss/pixi-live2d-display/test/assets/shizuku/shizuku.model.json'

export const LIVE2D_LOCALSTORAGE_KEY = 'live2d_model_url'

/**
 * 解析最终模型 URL
 * @param explicit 可显式传入的模型地址(组件 prop)
 */
export function resolveModelUrl(explicit?: string): string {
  // 如果显式传入,需要判断是否为完整URL
  if (explicit) {
    // 如果是完整URL(http/https)或已经是路径(/开头),直接返回
    if (explicit.startsWith('http') || explicit.startsWith('/')) {
      return explicit
    }
    // 否则,假定是模型名称,拼接为本地路径
    return `/live2d/${explicit}/${explicit}.model3.json?v=20251115`
  }

  // 本地优先:localStorage(可在运行时随时切换)
  try {
    if (typeof window !== 'undefined') {
      const fromLS = window.localStorage.getItem(LIVE2D_LOCALSTORAGE_KEY)
      if (fromLS) return fromLS
    }
  } catch {}

  // 其次:环境变量(编译时配置)
  const fromEnv = import.meta.env?.VITE_LIVE2D_MODEL_URL
  if (fromEnv) return fromEnv as string

  // 新增:默认使用本地构建的 xuan9.0 模型
  return LIVE2D_DEFAULT_LOCAL_URL

  // 最后:默认外网示例模型(注释掉,不再作为默认选项)
  // return LIVE2D_DEFAULT_REMOTE_URL
}

/** 设置/清除本地模型地址（供业务层使用） */
export function setLocalModelUrl(url: string | null) {
  try {
    if (typeof window === 'undefined') return
    if (url) {
      window.localStorage.setItem(LIVE2D_LOCALSTORAGE_KEY, url)
    } else {
      window.localStorage.removeItem(LIVE2D_LOCALSTORAGE_KEY)
    }
  } catch {}
}