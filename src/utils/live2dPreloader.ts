/**
 * Live2D 模型预加载器
 * 在应用启动时预加载模型资源,减少首次渲染延迟
 */

import { logger } from './logger'

interface PreloadProgress {
  loaded: number
  total: number
  percentage: number
  currentFile?: string
}

type ProgressCallback = (progress: PreloadProgress) => void

/**
 * Live2D 模型预加载器类
 */
class Live2DPreloader {
  private isPreloading = false
  private isPreloaded = false
  private preloadPromise: Promise<void> | null = null
  private cache: Map<string, any> = new Map()

  /**
   * 预加载 Live2D 模型及其资源
   * @param modelUrl 模型 JSON 文件 URL
   * @param onProgress 进度回调
   */
  async preload(modelUrl: string, onProgress?: ProgressCallback): Promise<void> {
    // 如果已经预加载过,直接返回
    if (this.isPreloaded && this.cache.has(modelUrl)) {
      logger.info('[Live2D Preloader] 模型已预加载,跳过')
      return
    }

    // 如果正在预加载,等待完成
    if (this.isPreloading && this.preloadPromise) {
      logger.info('[Live2D Preloader] 等待现有预加载完成')
      return this.preloadPromise
    }

    this.isPreloading = true

    this.preloadPromise = (async () => {
      try {
        logger.info('[Live2D Preloader] 开始预加载模型:', modelUrl)
        const startTime = performance.now()

        // 1. 加载模型配置文件
        const modelConfig = await this.loadJSON(modelUrl)
        
        if (!modelConfig) {
          throw new Error('模型配置加载失败')
        }

        // 2. 解析模型目录 (从 URL 中提取)
        const modelDir = modelUrl.substring(0, modelUrl.lastIndexOf('/'))

        // 3. 收集需要预加载的资源
        const resourcesToLoad: string[] = []

        // 添加 .moc3 文件 (模型数据)
        if (modelConfig.FileReferences?.Moc) {
          resourcesToLoad.push(`${modelDir}/${modelConfig.FileReferences.Moc}`)
        }

        // 添加纹理文件
        if (modelConfig.FileReferences?.Textures) {
          modelConfig.FileReferences.Textures.forEach((texture: string) => {
            resourcesToLoad.push(`${modelDir}/${texture}`)
          })
        }

        // 添加物理文件
        if (modelConfig.FileReferences?.Physics) {
          resourcesToLoad.push(`${modelDir}/${modelConfig.FileReferences.Physics}`)
        }

        // 添加动作文件
        if (modelConfig.FileReferences?.Motions) {
          Object.values(modelConfig.FileReferences.Motions).forEach((motionGroup: any) => {
            if (Array.isArray(motionGroup)) {
              motionGroup.forEach((motion: any) => {
                if (motion.File) {
                  resourcesToLoad.push(`${modelDir}/${motion.File}`)
                }
              })
            }
          })
        }

        // 添加表情文件
        if (modelConfig.FileReferences?.Expressions) {
          modelConfig.FileReferences.Expressions.forEach((expression: any) => {
            if (expression.File) {
              resourcesToLoad.push(`${modelDir}/${expression.File}`)
            }
          })
        }

        logger.info(`[Live2D Preloader] 找到 ${resourcesToLoad.length} 个资源文件`)

        // 4. 预加载所有资源
        let loaded = 0
        const total = resourcesToLoad.length

        await Promise.all(
          resourcesToLoad.map(async (url) => {
            try {
              await this.loadResource(url)
              loaded++
              
              // 触发进度回调
              if (onProgress) {
                onProgress({
                  loaded,
                  total,
                  percentage: Math.round((loaded / total) * 100),
                  currentFile: url.split('/').pop()
                })
              }
            } catch (error) {
              logger.warn(`[Live2D Preloader] 资源加载失败: ${url}`, error)
            }
          })
        )

        // 缓存模型配置
        this.cache.set(modelUrl, modelConfig)

        const endTime = performance.now()
        const duration = Math.round(endTime - startTime)

        logger.info(`[Live2D Preloader] ✅ 预加载完成,耗时 ${duration}ms`)
        
        this.isPreloaded = true
      } catch (error) {
        logger.error('[Live2D Preloader] 预加载失败:', error)
        throw error
      } finally {
        this.isPreloading = false
      }
    })()

    return this.preloadPromise
  }

  /**
   * 加载 JSON 文件
   */
  private async loadJSON(url: string): Promise<any> {
    try {
      const response = await fetch(url, {
        cache: 'force-cache'  // 优先使用缓存
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      return await response.json()
    } catch (error) {
      logger.error(`[Live2D Preloader] JSON 加载失败: ${url}`, error)
      throw error
    }
  }

  /**
   * 加载资源文件 (图片、二进制等)
   */
  private async loadResource(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // 判断资源类型
      const ext = url.split('.').pop()?.toLowerCase()

      if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
        // 图片资源
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = reject
        img.src = url
      } else {
        // 其他资源使用 fetch
        fetch(url, { cache: 'force-cache' })
          .then(() => resolve())
          .catch(reject)
      }
    })
  }

  /**
   * 检查模型是否已预加载
   */
  isModelPreloaded(modelUrl: string): boolean {
    return this.cache.has(modelUrl)
  }

  /**
   * 清除预加载缓存
   */
  clearCache(): void {
    this.cache.clear()
    this.isPreloaded = false
    logger.info('[Live2D Preloader] 缓存已清除')
  }

  /**
   * 获取预加载状态
   */
  getStatus() {
    return {
      isPreloading: this.isPreloading,
      isPreloaded: this.isPreloaded,
      cachedModels: Array.from(this.cache.keys())
    }
  }
}

// 导出单例
export const live2dPreloader = new Live2DPreloader()

/**
 * 在应用启动时自动预加载默认模型
 */
export async function preloadDefaultModel(
  modelUrl: string,
  onProgress?: ProgressCallback
): Promise<void> {
  try {
    await live2dPreloader.preload(modelUrl, onProgress)
  } catch (error) {
    logger.error('[Live2D Preloader] 自动预加载失败,将在首次渲染时加载', error)
  }
}
