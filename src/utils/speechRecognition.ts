/**
 * 语音识别工具
 * 提供多种语音转文字方案
 */

// Web Speech API 语音识别
export class WebSpeechRecognizer {
  private recognition: any
  private isRecognizing = false

  constructor(lang = 'zh-CN') {
    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      throw new Error('浏览器不支持语音识别')
    }

    this.recognition = new SpeechRecognition()
    this.recognition.lang = lang
    this.recognition.interimResults = true  // 返回临时结果
    this.recognition.maxAlternatives = 1
    this.recognition.continuous = false  // 单次识别
  }

  // 开始识别
  start(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (this.isRecognizing) {
        reject(new Error('正在识别中'))
        return
      }

      let finalTranscript = ''

      this.recognition.onstart = () => {
        this.isRecognizing = true
      }

      this.recognition.onresult = (event: any) => {
        let interimTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          
          if (event.results[i].isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }

        // 可以通过事件发送临时结果
        console.log('临时结果:', interimTranscript)
      }

      this.recognition.onend = () => {
        this.isRecognizing = false
        resolve(finalTranscript || '')
      }

      this.recognition.onerror = (event: any) => {
        this.isRecognizing = false
        
        const errorMessages: Record<string, string> = {
          'no-speech': '未检测到语音',
          'audio-capture': '无法捕获音频',
          'not-allowed': '麦克风权限被拒绝',
          'network': '网络错误',
          'aborted': '识别被中止'
        }

        const message = errorMessages[event.error] || `识别错误: ${event.error}`
        reject(new Error(message))
      }

      try {
        this.recognition.start()
      } catch (error) {
        this.isRecognizing = false
        reject(error)
      }
    })
  }

  // 停止识别
  stop() {
    if (this.recognition && this.isRecognizing) {
      this.recognition.stop()
    }
  }

  // 中止识别
  abort() {
    if (this.recognition && this.isRecognizing) {
      this.recognition.abort()
    }
  }
}

// 从音频 Blob 识别（需要配合录音使用）
export async function recognizeFromAudioBlob(_audioBlob: Blob, _lang = 'zh-CN'): Promise<string> {
  // 注意：Web Speech API 不直接支持从 Blob 识别
  // 这里需要实时识别，在录音时同时进行
  // 或者上传到服务器进行识别
  
  console.warn('Web Speech API 不支持从 Blob 识别，建议在录音时实时识别')
  
  // 如果需要从 Blob 识别，可以：
  // 1. 上传到服务器（如百度 API、讯飞 API）
  // 2. 使用本地模型（如 Whisper.js）
  
  return ''
}

// 实时语音识别（持续监听）
export class ContinuousSpeechRecognizer {
  private recognition: any
  private isRecognizing = false
  private onResult?: (text: string, isFinal: boolean) => void

  constructor(lang = 'zh-CN') {
    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      throw new Error('浏览器不支持语音识别')
    }

    this.recognition = new SpeechRecognition()
    this.recognition.lang = lang
    this.recognition.interimResults = true
    this.recognition.maxAlternatives = 1
    this.recognition.continuous = true  // 持续识别
  }

  // 开始持续识别
  start(onResult: (text: string, isFinal: boolean) => void) {
    if (this.isRecognizing) {
      console.warn('已在识别中')
      return
    }

    this.onResult = onResult

    this.recognition.onstart = () => {
      this.isRecognizing = true
      console.log('开始持续识别')
    }

    this.recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        const isFinal = event.results[i].isFinal
        
        if (this.onResult) {
          this.onResult(transcript, isFinal)
        }
      }
    }

    this.recognition.onend = () => {
      // 如果还在识别状态，自动重启
      if (this.isRecognizing) {
        this.recognition.start()
      }
    }

    this.recognition.onerror = (event: any) => {
      console.error('识别错误:', event.error)
      
      // 某些错误可以忽略并继续
      if (event.error === 'no-speech') {
        // 没有语音输入，继续监听
        return
      }
      
      this.isRecognizing = false
    }

    this.recognition.start()
  }

  // 停止持续识别
  stop() {
    this.isRecognizing = false
    if (this.recognition) {
      this.recognition.stop()
    }
  }
}

// 语音唤醒（检测特定唤醒词）
export class VoiceWakeup {
  private recognizer: ContinuousSpeechRecognizer
  private wakeupWords: string[]
  private isListening = false
  private onWakeup?: () => void

  constructor(wakeupWords: string[] = ['你好', '小助手', 'hey'], lang = 'zh-CN') {
    this.wakeupWords = wakeupWords.map(w => w.toLowerCase())
    this.recognizer = new ContinuousSpeechRecognizer(lang)
  }

  // 开始监听唤醒词
  start(onWakeup: () => void) {
    if (this.isListening) {
      console.warn('已在监听中')
      return
    }

    this.onWakeup = onWakeup
    this.isListening = true

    this.recognizer.start((text, isFinal) => {
      if (!isFinal) return

      const normalizedText = text.toLowerCase().trim()
      
      // 检查是否包含唤醒词
      for (const word of this.wakeupWords) {
        if (normalizedText.includes(word)) {
          console.log('检测到唤醒词:', word)
          if (this.onWakeup) {
            this.onWakeup()
          }
          break
        }
      }
    })
  }

  // 停止监听
  stop() {
    this.isListening = false
    this.recognizer.stop()
  }
}

// 检查浏览器支持
export function checkSpeechRecognitionSupport(): boolean {
  return !!(
    (window as any).SpeechRecognition || 
    (window as any).webkitSpeechRecognition
  )
}

// 获取支持的语言列表
export function getSupportedLanguages(): string[] {
  return [
    'zh-CN',  // 中文（简体）
    'zh-TW',  // 中文（繁体）
    'en-US',  // 英语（美国）
    'en-GB',  // 英语（英国）
    'ja-JP',  // 日语
    'ko-KR',  // 韩语
    'fr-FR',  // 法语
    'de-DE',  // 德语
    'es-ES',  // 西班牙语
    'ru-RU',  // 俄语
  ]
}

// 使用示例导出
export const speechRecognitionExample = `
// 示例 1: 单次识别
import { WebSpeechRecognizer } from '@/utils/speechRecognition'

const recognizer = new WebSpeechRecognizer('zh-CN')

try {
  const text = await recognizer.start()
  console.log('识别结果:', text)
} catch (error) {
  console.error('识别失败:', error)
}

// 示例 2: 持续识别
import { ContinuousSpeechRecognizer } from '@/utils/speechRecognition'

const recognizer = new ContinuousSpeechRecognizer('zh-CN')

recognizer.start((text, isFinal) => {
  if (isFinal) {
    console.log('最终结果:', text)
  } else {
    console.log('临时结果:', text)
  }
})

// 停止识别
recognizer.stop()

// 示例 3: 语音唤醒
import { VoiceWakeup } from '@/utils/speechRecognition'

const wakeup = new VoiceWakeup(['你好小助手', 'hey'])

wakeup.start(() => {
  console.log('检测到唤醒词！')
  // 执行唤醒后的操作
})

// 停止监听
wakeup.stop()
`
