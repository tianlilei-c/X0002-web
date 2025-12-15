/**
 * 错误追踪和分析工具
 * 提供错误统计、分析和导出功能
 */

import { enhancedErrorHandler, ErrorLogEntry } from './enhancedErrorHandler'
import { ErrorCategory, ErrorSeverity } from './errorCodes'

export interface ErrorStats {
  total: number
  byCategory: Record<ErrorCategory, number>
  bySeverity: Record<ErrorSeverity, number>
  byComponent: Record<string, number>
  byOperation: Record<string, number>
  recent: ErrorLogEntry[]
}

export class ErrorTracker {
  /**
   * 获取错误统计信息
   */
  getStats(): ErrorStats {
    const logs = enhancedErrorHandler.getErrorLogs()
    
    const stats: ErrorStats = {
      total: logs.length,
      byCategory: {
        [ErrorCategory.NETWORK]: 0,
        [ErrorCategory.AUTH]: 0,
        [ErrorCategory.VALIDATION]: 0,
        [ErrorCategory.BUSINESS]: 0,
        [ErrorCategory.SYSTEM]: 0,
        [ErrorCategory.RESOURCE]: 0
      },
      bySeverity: {
        [ErrorSeverity.INFO]: 0,
        [ErrorSeverity.WARNING]: 0,
        [ErrorSeverity.ERROR]: 0,
        [ErrorSeverity.CRITICAL]: 0
      },
      byComponent: {},
      byOperation: {},
      recent: logs.slice(-10).reverse() // 最近10条错误
    }

    // 统计各维度数据
    logs.forEach(log => {
      // 按类别统计
      stats.byCategory[log.category]++
      
      // 按严重程度统计
      stats.bySeverity[log.severity]++
      
      // 按组件统计
      if (log.context?.component) {
        stats.byComponent[log.context.component] = 
          (stats.byComponent[log.context.component] || 0) + 1
      }
      
      // 按操作统计
      if (log.context?.operation) {
        stats.byOperation[log.context.operation] = 
          (stats.byOperation[log.context.operation] || 0) + 1
      }
    })

    return stats
  }

  /**
   * 获取最频繁的错误
   */
  getMostFrequentErrors(limit: number = 5): Array<{ code: string; count: number; message: string }> {
    const logs = enhancedErrorHandler.getErrorLogs()
    const errorCounts = new Map<string, { count: number; message: string }>()

    logs.forEach(log => {
      const existing = errorCounts.get(log.errorCode)
      if (existing) {
        existing.count++
      } else {
        errorCounts.set(log.errorCode, { count: 1, message: log.message })
      }
    })

    return Array.from(errorCounts.entries())
      .map(([code, data]) => ({ code, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
  }

  /**
   * 获取严重错误列表
   */
  getCriticalErrors(): ErrorLogEntry[] {
    return enhancedErrorHandler.getErrorLogs()
      .filter(log => log.severity === ErrorSeverity.CRITICAL)
  }

  /**
   * 导出错误日志为JSON
   */
  exportAsJSON(): string {
    const stats = this.getStats()
    const frequentErrors = this.getMostFrequentErrors()
    const criticalErrors = this.getCriticalErrors()

    const exportData = {
      exportTime: new Date().toISOString(),
      userAgent: navigator.userAgent,
      stats,
      frequentErrors,
      criticalErrors,
      allLogs: enhancedErrorHandler.getErrorLogs()
    }

    return JSON.stringify(exportData, null, 2)
  }

  /**
   * 导出错误日志为CSV
   */
  exportAsCSV(): string {
    const logs = enhancedErrorHandler.getErrorLogs()
    
    const headers = [
      '时间',
      '错误代码',
      '类别',
      '严重程度',
      '错误消息',
      '技术消息',
      '组件',
      '操作',
      '追踪ID'
    ]

    const rows = logs.map(log => [
      new Date(log.timestamp).toISOString(),
      log.errorCode,
      log.category,
      log.severity,
      `"${log.message}"`,
      `"${log.technicalMessage || ''}"`,
      log.context?.component || '',
      log.context?.operation || '',
      log.trackingId || ''
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    return csv
  }

  /**
   * 下载错误日志文件
   */
  downloadLogs(format: 'json' | 'csv' = 'json') {
    const content = format === 'json' ? this.exportAsJSON() : this.exportAsCSV()
    const blob = new Blob([content], { 
      type: format === 'json' ? 'application/json' : 'text/csv' 
    })
    
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `error-logs-${Date.now()}.${format}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  /**
   * 清除错误日志
   */
  clearLogs() {
    enhancedErrorHandler.clearErrorLogs()
  }

  /**
   * 打印错误统计报告
   */
  printReport() {
    const stats = this.getStats()
    const frequentErrors = this.getMostFrequentErrors()
    const criticalErrors = this.getCriticalErrors()

    console.group('📊 错误统计报告')
    console.log('总错误数:', stats.total)
    
    console.group('按类别统计:')
    Object.entries(stats.byCategory).forEach(([category, count]) => {
      if (count > 0) {
        console.log(`${category}: ${count}`)
      }
    })
    console.groupEnd()
    
    console.group('按严重程度统计:')
    Object.entries(stats.bySeverity).forEach(([severity, count]) => {
      if (count > 0) {
        console.log(`${severity}: ${count}`)
      }
    })
    console.groupEnd()

    if (Object.keys(stats.byComponent).length > 0) {
      console.group('按组件统计:')
      Object.entries(stats.byComponent)
        .sort((a, b) => b[1] - a[1])
        .forEach(([component, count]) => {
          console.log(`${component}: ${count}`)
        })
      console.groupEnd()
    }

    if (frequentErrors.length > 0) {
      console.group('最频繁错误:')
      frequentErrors.forEach(({ code, count, message }) => {
        console.log(`${code} (${count}次): ${message}`)
      })
      console.groupEnd()
    }

    if (criticalErrors.length > 0) {
      console.group('⚠️ 严重错误:')
      criticalErrors.forEach(error => {
        console.log(`[${error.errorCode}] ${error.message}`, error.trackingId)
      })
      console.groupEnd()
    }

    console.groupEnd()
  }

  /**
   * 发送错误报告到服务器
   * @param endpoint - 上报API端点
   */
  async reportToServer(endpoint: string = '/api/error-report') {
    const stats = this.getStats()
    const frequentErrors = this.getMostFrequentErrors()
    const criticalErrors = this.getCriticalErrors()

    const report = {
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      stats,
      frequentErrors,
      criticalErrors: criticalErrors.map(err => ({
        errorCode: err.errorCode,
        message: err.message,
        trackingId: err.trackingId,
        timestamp: err.timestamp
      }))
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(report)
      })

      return response.ok
    } catch (error) {
      console.error('上报错误统计失败:', error)
      return false
    }
  }
}

// 导出单例
export const errorTracker = new ErrorTracker()

// 在开发环境中暴露到window对象，方便调试
if (import.meta.env.MODE === 'development') {
  (window as any).errorTracker = errorTracker
  console.log('💡 错误追踪工具已就绪，使用 window.errorTracker 访问')
  console.log('常用命令:')
  console.log('  - errorTracker.printReport() - 打印错误报告')
  console.log('  - errorTracker.downloadLogs("json") - 下载JSON日志')
  console.log('  - errorTracker.downloadLogs("csv") - 下载CSV日志')
  console.log('  - errorTracker.clearLogs() - 清除日志')
}

export default errorTracker
