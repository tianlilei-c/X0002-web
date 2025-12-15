/**
 * 基于 WebSocket 的语音录音器
 * 对齐 fff 项目已验证的录音实现
 * 使用 AudioContext + ScriptProcessor 手动采集音频并生成 WAV 格式
 */

export interface VoiceRecorderOptions {
  wsUrl: string
  onResult?: (text: string, sessionId?: string) => void
  onError?: (error: string) => void
  onStart?: () => void
  onStop?: () => void
  onConnected?: () => void
  onDisconnected?: () => void
  onReconnecting?: (attempt: number, maxAttempts: number) => void // 重连状态回调
  onReconnectFailed?: () => void // 重连失败回调
  sampleRate?: number
  channels?: number
  preConnect?: boolean // 是否预连接 WebSocket
  autoReconnect?: boolean // 是否自动重连
  reconnectInterval?: number // 重连间隔(毫秒)
  maxReconnectAttempts?: number // 最大重连次数
}

export class VoiceRecorder {
  private mediaStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private processor: ScriptProcessorNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private websocket: WebSocket | null = null
  private options: VoiceRecorderOptions
  private isRecording = false
  private sessionId?: string
  private audioData: Float32Array[] = []
  private stopRecordingAndProcess: (() => Promise<void>) | null = null
  private isConnected = false
  private reconnectAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private isManualClose = false // 标记是否手动关闭
  private networkOnlineHandler: (() => void) | null = null // 网络恢复监听器
  private networkOfflineHandler: (() => void) | null = null // 网络断开监听器

  constructor(options: VoiceRecorderOptions) {
    this.options = {
      sampleRate: 16000,
      channels: 1,
      preConnect: false,
      autoReconnect: true, // 默认开启自动重连
      reconnectInterval: 3000, // 默认3秒重连间隔
      maxReconnectAttempts: 5, // 默认最多重连5次
      ...options
    }
    
    // 设置网络状态监听
    this.setupNetworkListeners()
    
    // 如果启用预连接，立即建立 WebSocket 连接
    if (this.options.preConnect) {
      this.connectWebSocket().catch(err => {
        console.error('[VoiceRecorder] 预连接失败:', err)
        if (this.options.onError) {
          this.options.onError('语音服务连接失败')
        }
      })
    }
  }

  /**
   * 设置网络状态监听器
   */
  private setupNetworkListeners(): void {
    // 网络恢复时的处理
    this.networkOnlineHandler = () => {
      console.log('[VoiceRecorder] 网络已恢复，检查连接状态...')
      
      // 如果 WebSocket 未连接且未手动关闭，立即尝试重连
      if (!this.isConnected && !this.isManualClose && this.options.autoReconnect) {
        console.log('[VoiceRecorder] 网络恢复，立即尝试重连...')
        // 重置重连次数，给网络恢复后更多机会
        this.reconnectAttempts = 0
        this.clearReconnectTimer()
        
        this.connectWebSocket().catch(err => {
          console.error('[VoiceRecorder] 网络恢复后重连失败:', err)
          // 如果失败，继续正常重连流程
          this.attemptReconnect()
        })
      }
    }
    
    // 网络断开时的处理
    this.networkOfflineHandler = () => {
      console.log('[VoiceRecorder] 网络已断开')
      
      // 停止重连尝试
      this.clearReconnectTimer()
      
      if (this.options.onDisconnected) {
        this.options.onDisconnected()
      }
    }
    
    // 注册事件监听
    window.addEventListener('online', this.networkOnlineHandler)
    window.addEventListener('offline', this.networkOfflineHandler)
    
    console.log('[VoiceRecorder] 网络状态监听已启用')
  }

  /**
   * 移除网络状态监听器
   */
  private removeNetworkListeners(): void {
    if (this.networkOnlineHandler) {
      window.removeEventListener('online', this.networkOnlineHandler)
      this.networkOnlineHandler = null
    }
    
    if (this.networkOfflineHandler) {
      window.removeEventListener('offline', this.networkOfflineHandler)
      this.networkOfflineHandler = null
    }
    
    console.log('[VoiceRecorder] 网络状态监听已移除')
  }

  /**
   * 检查并请求麦克风权限（不启动录音，仅用于提前请求权限）
   */
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      // 检查浏览器是否支持 getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持录音功能')
      }

      // 请求麦克风权限
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: this.options.sampleRate,
          channelCount: this.options.channels,
        }
      })

      // 立即停止，只是为了获取权限
      stream.getTracks().forEach(track => track.stop())
      console.log('[VoiceRecorder] 麦克风权限已授权')
      return true
    } catch (error: any) {
      console.error('[VoiceRecorder] 麦克风权限请求失败:', error)
      
      let errorMessage = '无法访问麦克风'
      
      // 根据错误类型提供具体提示
      if (error.name === 'NotAllowedError') {
        errorMessage = '麦克风权限被拒绝,请在浏览器设置中允许麦克风访问'
      } else if (error.name === 'NotFoundError') {
        errorMessage = '未检测到麦克风设备,请连接麦克风后重试'
      } else if (error.name === 'NotReadableError') {
        errorMessage = '麦克风正被其他应用使用,请关闭其他应用后重试'
      } else if (error.name === 'OverconstrainedError') {
        errorMessage = '麦克风设置不兼容,请检查设备设置'
      } else if (error.name === 'SecurityError') {
        errorMessage = '无法访问麦克风(安全限制),请使用HTTPS访问'
      } else if (error.message) {
        errorMessage = `麦克风初始化失败: ${error.message}`
      }
      if (error.name === 'NotAllowedError') {
        errorMessage = '麦克风权限被拒绝，请允许访问麦克风'
      } else if (error.name === 'NotFoundError') {
        errorMessage = '未找到麦克风设备'
      } else if (error.name === 'NotReadableError') {
        errorMessage = '麦克风被其他应用占用'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      throw new Error(errorMessage)
    }
  }

  /**
   * 开始录音
   * 对齐 fff 项目的实现：使用 AudioContext + ScriptProcessor
   */
  async startRecording(): Promise<void> {
    if (this.isRecording) {
      throw new Error('已在录音中')
    }

    try {
      // 1. 确保 WebSocket 已连接（复用预连接或建立新连接）
      if (!this.isConnected || !this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
        await this.connectWebSocket()
      }

      // 2. 请求麦克风权限
      // 检查浏览器是否支持 getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持录音功能')
      }

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false, // 关闭回声消除，保持原始音质
          noiseSuppression: false, // 关闭降噪
          autoGainControl: false,  // 关闭自动增益
          sampleRate: this.options.sampleRate,
          channelCount: this.options.channels,
        }
      })

      // 3. 创建 AudioContext
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext
      this.audioContext = new AudioContextClass({
        sampleRate: this.options.sampleRate
      })

      if (!this.audioContext || !this.mediaStream) {
        throw new Error('音频上下文或媒体流创建失败')
      }

      this.source = this.audioContext.createMediaStreamSource(this.mediaStream)
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1)

      this.audioData = []

      // 4. 音频处理回调
      this.processor.onaudioprocess = (e) => {
        if (!this.isRecording) return

        const inputData = e.inputBuffer.getChannelData(0)
        this.audioData.push(new Float32Array(inputData))
      }

      this.source.connect(this.processor)
      this.processor.connect(this.audioContext.destination)

      this.isRecording = true

      // 5. 定义停止录音并处理的函数
      this.stopRecordingAndProcess = async () => {
        this.isRecording = false

        // 停止音频流
        if (this.mediaStream) {
          this.mediaStream.getTracks().forEach(track => track.stop())
        }

        // 关闭 AudioContext
        if (this.audioContext) {
          await this.audioContext.close()
        }

        // 合并音频数据
        const totalLength = this.audioData.reduce(
          (sum, buffer) => sum + buffer.length,
          0
        )
        const mergedData = new Float32Array(totalLength)
        let offset = 0
        for (const buffer of this.audioData) {
          mergedData.set(buffer, offset)
          offset += buffer.length
        }

        // 创建 WAV 文件
        const wavBlob = this.createWAV(mergedData, this.options.sampleRate!)

        // 转换为 ArrayBuffer
        const arrayBuffer = await wavBlob.arrayBuffer()
        const bytes = new Uint8Array(arrayBuffer)

        // 转换为 Base64
        let binary = ''
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i])
        }
        const base64Audio = btoa(binary)

        // 发送音频消息
        const audioMessage = {
          type: 'audio',
          data: base64Audio,
          format: 'wav',
          sample_rate: this.options.sampleRate,
          channels: this.options.channels
        }

        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
          this.websocket.send(JSON.stringify(audioMessage))
          console.log(`🎤 发送了 WAV 音频消息 (${bytes.length} bytes)`)
        } else {
          const error = 'WebSocket 未连接，无法发送音频'
          console.error(error)
          if (this.options.onError) {
            this.options.onError(error)
          }
        }
      }

      // 6. 录制时间限制（30秒）
      setTimeout(() => {
        if (this.isRecording) {
          this.stopRecording()
        }
      }, 30000)

      if (this.options.onStart) {
        this.options.onStart()
      }
    } catch (error: any) {
      this.cleanup()
      
      let errorMessage = '录音失败: ' + error.message

      // 常见的错误处理
      if (error.name === 'NotAllowedError') {
        errorMessage = '麦克风权限被拒绝，请允许访问麦克风'
      } else if (error.name === 'NotFoundError') {
        errorMessage = '未找到麦克风设备'
      } else if (error.name === 'NotReadableError') {
        errorMessage = '麦克风被其他应用占用'
      }
      
      if (this.options.onError) {
        this.options.onError(errorMessage)
      }
      throw new Error(errorMessage)
    }
  }

  /**
   * 停止录音
   */
  stopRecording(): void {
    if (!this.isRecording || !this.stopRecordingAndProcess) return

    this.isRecording = false

    // 处理并发送音频
    this.stopRecordingAndProcess()

    if (this.options.onStop) {
      this.options.onStop()
    }
  }

  /**
   * 取消录音（不发送音频）
   */
  cancelRecording(): void {
    if (!this.isRecording) return

    this.isRecording = false

    // 停止音频流
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop())
      this.mediaStream = null
    }

    // 关闭 AudioContext
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
      this.audioContext = null
    }

    // 断开音频节点
    if (this.source) {
      this.source.disconnect()
      this.source = null
    }

    if (this.processor) {
      this.processor.disconnect()
      this.processor = null
    }

    // 清空音频数据
    this.audioData = []
    this.stopRecordingAndProcess = null

    console.log('[VoiceRecorder] 录音已取消，不发送音频')

    if (this.options.onStop) {
      this.options.onStop()
    }
  }

  /**
   * 创建 WAV 文件
   * 对齐 fff 项目的 WAV 编码实现
   */
  private createWAV(audioData: Float32Array, sampleRate: number): Blob {
    const length = audioData.length
    const buffer = new ArrayBuffer(44 + length * 2)
    const view = new DataView(buffer)

    // WAV 头部
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i))
      }
    }

    writeString(0, 'RIFF')                              // RIFF标识
    view.setUint32(4, 36 + length * 2, true)            // 文件长度
    writeString(8, 'WAVE')                              // WAVE标识
    writeString(12, 'fmt ')                             // fmt块标识
    view.setUint32(16, 16, true)                        // fmt块长度
    view.setUint16(20, 1, true)                         // 格式类型（PCM）
    view.setUint16(22, 1, true)                         // 声道数
    view.setUint32(24, sampleRate, true)                // 采样率
    view.setUint32(28, sampleRate * 2, true)            // 字节率
    view.setUint16(32, 2, true)                         // 块对齐
    view.setUint16(34, 16, true)                        // 位深度
    writeString(36, 'data')                             // data块标识
    view.setUint32(40, length * 2, true)                // 数据长度

    // 转换 Float32 音频数据到 Int16
    let offset = 44
    for (let i = 0; i < length; i++) {
      const sample = Math.max(-1, Math.min(1, audioData[i]))
      view.setInt16(offset, sample * 0x7fff, true)
      offset += 2
    }

    return new Blob([buffer], { type: 'audio/wav' })
  }

  /**
   * 销毁录音器
   */
  destroy(): void {
    this.isRecording = false
    this.isManualClose = true // 标记为手动关闭
    this.clearReconnectTimer() // 清除重连定时器
    this.removeNetworkListeners() // 移除网络监听器
    this.cleanup()
  }

  /**
   * 手动关闭 WebSocket 连接
   */
  closeWebSocket(): void {
    this.isManualClose = true // 标记为手动关闭
    this.clearReconnectTimer() // 清除重连定时器
    this.isConnected = false
    if (this.websocket) {
      if (this.websocket.readyState === WebSocket.OPEN) {
        this.websocket.close()
      }
      this.websocket = null
    }
  }

  /**
   * 清除重连定时器
   */
  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  /**
   * 尝试重连
   */
  private attemptReconnect(): void {
    // 如果是手动关闭或未启用自动重连，不重连
    if (this.isManualClose || !this.options.autoReconnect) {
      console.log('[VoiceRecorder] 手动关闭或未启用自动重连，不重连')
      return
    }

    // 检查网络状态
    if (!navigator.onLine) {
      console.log('[VoiceRecorder] 网络未连接，等待网络恢复...')
      // 网络断开时不重连，等待 online 事件触发
      return
    }

    // 检查重连次数
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts!) {
      console.error(`[VoiceRecorder] 已达到最大重连次数 ${this.options.maxReconnectAttempts}，停止重连`)
      
      // 触发重连失败回调
      if (this.options.onReconnectFailed) {
        this.options.onReconnectFailed()
      }
      
      if (this.options.onError) {
        this.options.onError('连接失败，已达到最大重连次数')
      }
      return
    }

    this.reconnectAttempts++
    console.log(`[VoiceRecorder] 尝试第 ${this.reconnectAttempts} 次重连...`)

    // 触发重连状态回调
    if (this.options.onReconnecting) {
      this.options.onReconnecting(this.reconnectAttempts, this.options.maxReconnectAttempts!)
    }

    // 延迟重连
    this.reconnectTimer = setTimeout(() => {
      this.connectWebSocket().catch(err => {
        console.error('[VoiceRecorder] 重连失败:', err)
        // 继续尝试重连
        this.attemptReconnect()
      })
    }, this.options.reconnectInterval)
  }

  /**
   * 连接 WebSocket
   */
  private async connectWebSocket(): Promise<void> {
    // 如果已经连接且状态正常，直接返回（避免重复连接）
    if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
      console.log('[VoiceRecorder] WebSocket 已连接，复用现有连接')
      return Promise.resolve()
    }

    // 如果正在连接中，等待连接完成
    if (this.websocket && this.websocket.readyState === WebSocket.CONNECTING) {
      console.log('[VoiceRecorder] WebSocket 正在连接中，等待连接完成...')
      return new Promise((resolve, reject) => {
        const checkInterval = setInterval(() => {
          if (this.websocket?.readyState === WebSocket.OPEN) {
            clearInterval(checkInterval)
            console.log('[VoiceRecorder] WebSocket 连接已完成')
            resolve()
          } else if (this.websocket?.readyState === WebSocket.CLOSED || 
                     this.websocket?.readyState === WebSocket.CLOSING) {
            clearInterval(checkInterval)
            reject(new Error('WebSocket 连接失败'))
          }
        }, 100)

        // 超时处理
        setTimeout(() => {
          clearInterval(checkInterval)
          reject(new Error('WebSocket 连接超时'))
        }, 10000)
      })
    }

    console.log('[VoiceRecorder] 建立新的 WebSocket 连接...')
    return new Promise((resolve, reject) => {
      try {
        // 构建 WebSocket URL，添加音频格式参数（请求 WAV 格式）
        const wsUrl = new URL(this.options.wsUrl)
        wsUrl.searchParams.set('audio_format', 'wav')

        this.websocket = new WebSocket(wsUrl.toString())

        this.websocket.onopen = () => {
          console.log('[VoiceRecorder] WebSocket 连接成功')
          this.isConnected = true
          this.reconnectAttempts = 0 // 重置重连次数
          this.clearReconnectTimer() // 清除重连定时器
          if (this.options.onConnected) {
            this.options.onConnected()
          }
          resolve()
        }

        this.websocket.onmessage = (event) => {
          try {
            // 处理文本消息
            const data = JSON.parse(event.data)
            console.log('收到消息:', data)
            
            if (data.type === 'stt') {
              // 语音识别结果
              if (this.options.onResult && data.data) {
                const text = data.data.text || ''
                const sessionId = data.data.session_id
                this.options.onResult(text, sessionId)
                console.log('📝 识别结果:', text, 'Session ID:', sessionId)
              }
              
              if (data.data?.session_id) {
                this.sessionId = data.data.session_id
              }
            } else if (data.type === 'chat') {
              // AI 回复
              console.log('🤖 AI:', data.data?.content || '')
            } else if (data.type === 'tts') {
              // TTS 信号
              if (data.state === 'start') {
                console.log('🔊 开始播放语音回复...')
              } else if (data.state === 'stop') {
                console.log('✅ 语音回复播放结束')
              }
            } else if (data.type === 'error') {
              // 错误消息
              if (this.options.onError) {
                this.options.onError(data.message || '语音处理失败,请重试')
              }
            }
          } catch (error) {
            console.error('解析消息失败:', error)
          }
        }

        this.websocket.onerror = (error) => {
          console.error('[VoiceRecorder] WebSocket 错误:', error)
          this.isConnected = false
          const errorMessage = 'WebSocket 连接失败'
          
          if (this.options.onError) {
            this.options.onError(errorMessage)
          }
          
          reject(new Error(errorMessage))
          
          // 触发重连
          this.attemptReconnect()
        }

        this.websocket.onclose = (event) => {
          console.log('[VoiceRecorder] WebSocket 连接关闭', event.code, event.reason)
          this.isConnected = false
          if (this.options.onDisconnected) {
            this.options.onDisconnected()
          }
          
          // 只有非正常关闭才触发重连 (1000 是正常关闭)
          if (event.code !== 1000 && !this.isManualClose) {
            console.log('[VoiceRecorder] 检测到异常断开，准备重连...')
            this.attemptReconnect()
          }
        }

        // 超时处理
        setTimeout(() => {
          if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
            reject(new Error('WebSocket 连接超时'))
          }
        }, 10000)
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * 清理资源
   */
  private cleanup(): void {
    // 停止媒体流
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop())
      this.mediaStream = null
    }

    // 断开音频节点
    if (this.source) {
      this.source.disconnect()
      this.source = null
    }

    if (this.processor) {
      this.processor.disconnect()
      this.processor = null
    }

    // 关闭 AudioContext
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
      this.audioContext = null
    }

    // 关闭 WebSocket（标记为手动关闭，避免触发重连）
    this.isManualClose = true
    if (this.websocket) {
      if (this.websocket.readyState === WebSocket.OPEN) {
        this.websocket.close()
      }
      this.websocket = null
    }

    this.audioData = []
    this.stopRecordingAndProcess = null
  }

  /**
   * 获取会话 ID
   */
  getSessionId(): string | undefined {
    return this.sessionId
  }
}
