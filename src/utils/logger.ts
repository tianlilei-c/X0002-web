/**
 * 日志工具类
 * 在生产环境自动禁用日志输出
 */

const isDevelopment = import.meta.env.MODE === 'development'
const isDebug = import.meta.env.VITE_DEBUG === 'true'

class Logger {
  private enabled: boolean

  constructor() {
    this.enabled = isDevelopment || isDebug
  }

  log(...args: any[]) {
    if (this.enabled) {
      console.log(...args)
    }
  }

  info(...args: any[]) {
    if (this.enabled) {
      console.info(...args)
    }
  }

  warn(...args: any[]) {
    if (this.enabled) {
      console.warn(...args)
    }
  }

  error(...args: any[]) {
    // 错误日志始终输出
    console.error(...args)
  }

  debug(...args: any[]) {
    if (this.enabled) {
      console.debug(...args)
    }
  }

  table(data: any) {
    if (this.enabled && console.table) {
      console.table(data)
    }
  }
}

// 导出单例
export const logger = new Logger()

// 兼容旧代码的默认导出
export default logger
