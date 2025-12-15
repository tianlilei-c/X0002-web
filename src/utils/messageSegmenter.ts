/**
 * 现代聊天风格消息分段器
 * 模拟真人逐句发送消息的行为
 */

export interface MessageSegment {
  text: string
  delay: number
  type: 'standalone' | 'continuation' | 'conclusion'
}

export interface ModernChatConfig {
  enabled: boolean
  split: {
    byComma: boolean
    byConjunction: boolean
    byMood: boolean
    maxSegmentLength: number
    minSegmentLength: number
  }
  delay: {
    base: number
    short: number
    normal: number
    medium: number
    long: number
    punctuationBonus: Record<string, number>
    typeBonus: Record<string, number>
    randomFactor: number
    range: [number, number]
  }
  special: {
    protectCodeBlock: boolean
    protectList: boolean
    moodWordsAlone: boolean
    conjunctionBehavior: 'smart' | 'alone' | 'with-next'
  }
}

export const DEFAULT_CONFIG: ModernChatConfig = {
  enabled: true,
  split: {
    byComma: true,
    byConjunction: true,
    byMood: true,
    maxSegmentLength: 30,
    minSegmentLength: 2,
  },
  delay: {
    base: 600,       // 基础延迟 1200 -> 600ms (减半)
    short: 400,      // 短文本 1000 -> 400ms
    normal: 700,     // 正常 1400 -> 700ms
    medium: 900,     // 中等 1800 -> 900ms
    long: 1100,      // 长文本 2200 -> 1100ms
    punctuationBonus: {
      '？': 250,     // 问号额外延迟 500 -> 250ms
      '?': 250,
      '！': 100,     // 感叹号额外延迟 200 -> 100ms
      '!': 100,
      '。': 0,
      '.': 0,
    },
    typeBonus: {
      standalone: 150,    // 独立句 300 -> 150ms
      continuation: 0,
      conclusion: 0,
    },
    randomFactor: 0.15,
    range: [300, 1200],  // 延迟范围 [800, 2500] -> [300, 1200] (更快)
  },
  special: {
    protectCodeBlock: true,
    protectList: false,
    moodWordsAlone: true,
    conjunctionBehavior: 'smart',
  }
}

// 连词列表
const CONJUNCTIONS = [
  '但是', '不过', '然而', '可是', '只是',
  '所以', '因此', '于是', '那么',
  '而且', '另外', '此外', '并且',
  '然后', '接着', '随后',
  '总之', '反正', '总而言之',
  '首先', '其次', '最后', '再者',
]

// 语气词模式
const MOOD_PATTERNS = [
  /^(哈哈+|呜呜+|嘿嘿+|嘻嘻+|哼+)[，。！？,.!?]*/,
  /^(好的|明白|收到|懂了|了解|OK|ok)[，。！？,.!?]*/,
  /^(嗯+|啊+|呀+|哦+|唉+|嗷+)[，。！？,.!?]*/,
]

/**
 * 主函数：将消息分段
 */
export function splitMessage(
  content: string,
  config: ModernChatConfig = DEFAULT_CONFIG
): MessageSegment[] {
  if (!config.enabled || content.length < 15) {
    return [{ text: content, delay: 0, type: 'conclusion' }]
  }

  // 提取并保护代码块
  const { cleanText, codeBlocks } = extractCodeBlocks(content, config)
  
  // 按换行分割
  const lines = cleanText.split(/[\n]+/g).filter(l => l.trim())
  
  const segments: MessageSegment[] = []
  
  for (const line of lines) {
    const lineSegments = splitLine(line.trim(), config)
    segments.push(...lineSegments)
  }
  
  // 恢复代码块
  const restored = restoreCodeBlocks(segments, codeBlocks)
  
  // 计算延迟
  return addDelays(restored, config)
}

/**
 * 提取代码块和引用内容
 */
function extractCodeBlocks(
  text: string,
  config: ModernChatConfig
): { cleanText: string; codeBlocks: string[] } {
  if (!config.special.protectCodeBlock) {
    return { cleanText: text, codeBlocks: [] }
  }

  const codeBlocks: string[] = []
  const placeholder = '___CODE_BLOCK___'
  
  // 提取 ``` 代码块
  let cleanText = text.replace(/```[\s\S]*?```/g, (match) => {
    codeBlocks.push(match)
    return placeholder
  })
  
  // 提取行内代码
  cleanText = cleanText.replace(/`[^`]+`/g, (match) => {
    codeBlocks.push(match)
    return placeholder
  })
  
  // 提取引号内容（中英文引号）
  const quotePatterns = [
    /'[^']*'/g,      // 英文单引号（包括引号）
    /"[^"]*"/g,      // 英文双引号（包括引号）
    /'[^']*'/g,      // 中文单引号（包括引号）
    /"[^"]*"/g,      // 中文双引号（包括引号）
    /「[^」]*」/g,     // 日文方括号引号
    /『[^』]*』/g,     // 日文书名号引号
  ]
  
  for (const pattern of quotePatterns) {
    cleanText = cleanText.replace(pattern, (match) => {
      codeBlocks.push(match)
      return placeholder
    })
  }
  
  return { cleanText, codeBlocks }
}

/**
 * 恢复代码块
 */
function restoreCodeBlocks(
  segments: MessageSegment[],
  codeBlocks: string[]
): MessageSegment[] {
  if (codeBlocks.length === 0) return segments
  
  let blockIndex = 0
  return segments.map(seg => ({
    ...seg,
    text: seg.text.replace(/___CODE_BLOCK___/g, () => {
      return codeBlocks[blockIndex++] || ''
    })
  }))
}

/**
 * 分割单行
 */
function splitLine(line: string, config: ModernChatConfig): MessageSegment[] {
  const result: MessageSegment[] = []
  let remaining = line.trim()
  
  while (remaining.length > 0) {
    // 🎯 跳过开头的所有标点符号（包括逗号、句号等）
    remaining = remaining.replace(/^[，,。.！!？?；;：:\s]+/, '').trim()
    if (remaining.length === 0) break
    
    // 1. 检查语气词
    if (config.split.byMood) {
      const moodMatch = checkMoodWord(remaining)
      if (moodMatch) {
        result.push({
          text: moodMatch.text,
          delay: 0,
          type: 'standalone'
        })
        remaining = moodMatch.remaining
        continue
      }
    }
    
    // 2. 检查连词
    if (config.split.byConjunction) {
      const conjMatch = checkConjunction(remaining)
      if (conjMatch) {
        const behavior = config.special.conjunctionBehavior
        
        if (behavior === 'alone') {
          // 连词单独
          result.push({
            text: conjMatch.word,
            delay: 0,
            type: 'standalone'
          })
          remaining = conjMatch.remaining
          continue
        } else if (behavior === 'smart') {
          // 智能判断：如果后面很短就带上
          const nextPart = getNextClause(conjMatch.remaining, config, 20)
          
          if (nextPart.length <= 8 && nextPart.length > 0) {
            result.push({
              text: conjMatch.word + nextPart,
              delay: 0,
              type: 'continuation'
            })
            remaining = conjMatch.remaining.slice(nextPart.length).trim()
          } else {
            result.push({
              text: conjMatch.word,
              delay: 0,
              type: 'standalone'
            })
            remaining = conjMatch.remaining
          }
          continue
        }
      }
    }
    
    // 3. 获取下一个分句
    const clause = getNextClause(remaining, config)
    if (clause.length > 0) {
      // 🎯 检查内容是否只有标点符号
      const cleanContent = clause.replace(/[，,。.！!？?；;：:\s]+/g, '').trim()
      if (cleanContent.length === 0) {
        // 只有标点，跳过
        remaining = remaining.slice(clause.length).trim()
        continue
      }
      
      result.push({
        text: clause,
        delay: 0,
        type: 'continuation'
      })
      
      // 移除已处理的部分
      remaining = remaining.slice(clause.length).trim()
      
      // 🎯 跳过后续的所有标点符号
      remaining = remaining.replace(/^[，,。.！!？?；;：:\s]+/, '').trim()
    } else {
      // 兜底：剩余内容全部加入（如果不是纯标点）
      const cleanRemaining = remaining.replace(/[，,。.！!？?；;：:\s]+/g, '').trim()
      if (cleanRemaining.length > 0) {
        result.push({
          text: remaining,
          delay: 0,
          type: 'continuation'
        })
      }
      break
    }
  }
  
  // 🎯 最终过滤：移除所有只包含标点符号的分段
  const filtered = result.filter(seg => {
    const clean = seg.text.replace(/[，,。.！!？?；;：:\s]+/g, '').trim()
    return clean.length > 0
  })
  
  // 🎯 额外过滤：移除只包含单个标点符号的分段
  const finalFiltered = filtered.filter(seg => {
    const trimmed = seg.text.trim()
    // 如果整个分段只是一个或多个标点符号，跳过
    if (trimmed.length <= 2 && /^[，,。.！!？?；;：:\s]+$/.test(trimmed)) {
      return false
    }
    return true
  })
  
  // 标记最后一句
  if (finalFiltered.length > 0) {
    finalFiltered[finalFiltered.length - 1].type = 'conclusion'
  }
  
  return finalFiltered
}

/**
 * 检查连词
 */
function checkConjunction(text: string): { word: string; remaining: string } | null {
  for (const conj of CONJUNCTIONS) {
    if (text.startsWith(conj)) {
      let remaining = text.slice(conj.length).trim()
      // 去掉连词后的逗号
      remaining = remaining.replace(/^[，,]\s*/, '')
      return { word: conj, remaining }
    }
  }
  return null
}

/**
 * 检查语气词
 */
function checkMoodWord(text: string): { text: string; remaining: string } | null {
  for (const pattern of MOOD_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      return {
        text: match[0].trim(),
        remaining: text.slice(match[0].length).trim()
      }
    }
  }
  return null
}

/**
 * 获取下一个分句
 */
function getNextClause(
  text: string,
  config: ModernChatConfig,
  maxLen: number = config.split.maxSegmentLength
): string {
  if (text.length === 0) return ''
  
  // 定义分隔符（包括逗号）
  const separatorPattern = config.split.byComma
    ? '[，,。！？!?.；;：:\n—]'
    : '[。！？!?.；;：:\n—]'
  const separators = new RegExp(separatorPattern)
  
  // 查找最近的分隔符
  for (let i = 0; i < text.length && i < maxLen; i++) {
    if (separators.test(text[i])) {
      const separator = text[i]
      let endPos = i + 1
      
      // 🎯 特殊处理:如果是破折号,检查下一个字符是否也是破折号(中文标准破折号是两个连着的——)
      if (separator === '—' && i + 1 < text.length && text[i + 1] === '—') {
        endPos = i + 2  // 包含两个破折号
      }
      
      // 🎯 如果截取的内容为空或只有空格，跳过这个分隔符
      const beforeSeparator = text.slice(0, i).trim()
      if (beforeSeparator.length === 0) {
        continue
      }
      
      // 如果太短且是逗号，尝试往后找
      if (i < config.split.minSegmentLength && /[，,]/.test(separator)) {
        continue
      }
      
      // 🎯 逗号和句号隐藏,破折号、问号、感叹号保留
      if (/[，,。.]/.test(separator)) {
        // 逗号、句号作为分段点时,不显示(只返回前面的内容)
        return beforeSeparator
      } else {
        // 其他标点(破折号、问号、感叹号等)保留
        return text.slice(0, endPos).trim()
      }
    }
  }
  
  // 没找到分隔符
  if (text.length <= maxLen) {
    return text.trim()
  }
  
  // 超长，在空格处截断
  const spaceIdx = text.slice(0, maxLen).lastIndexOf(' ')
  if (spaceIdx > 0) {
    return text.slice(0, spaceIdx).trim()
  }
  
  // 实在没办法，强制截断
  return text.slice(0, maxLen).trim()
}

/**
 * 计算延迟
 */
function addDelays(
  segments: MessageSegment[],
  config: ModernChatConfig
): MessageSegment[] {
  return segments.map((seg, idx) => {
    if (idx === 0) {
      return { ...seg, delay: 0 }
    }
    
    const prevSeg = segments[idx - 1]
    const length = seg.text.length
    let delay = config.delay.base
    
    // 根据长度调整
    if (length <= 5) {
      delay = config.delay.short
    } else if (length <= 15) {
      delay = config.delay.normal
    } else if (length <= 25) {
      delay = config.delay.medium
    } else {
      delay = config.delay.long
    }
    
    // 根据类型调整
    delay += config.delay.typeBonus[seg.type] || 0
    
    // 根据上一句的结尾标点调整
    const lastChar = prevSeg.text.trim().slice(-1)
    const bonus = config.delay.punctuationBonus[lastChar]
    if (bonus !== undefined) {
      delay += bonus
    }
    
    // 添加随机波动
    const factor = config.delay.randomFactor
    const randomOffset = delay * factor * (Math.random() * 2 - 1)
    delay += randomOffset
    
    // 限制在范围内
    const [min, max] = config.delay.range
    delay = Math.max(min, Math.min(delay, max))
    
    return { ...seg, delay: Math.round(delay) }
  })
}

/**
 * 简化版：快速分割（用于调试）
 */
export function quickSplit(content: string): MessageSegment[] {
  const segments = content
    .split(/[，,。！？!?.\n]+/)
    .filter(s => s.trim().length > 0)
    .map((text, idx) => ({
      text: text.trim(),
      delay: idx === 0 ? 0 : 500 + Math.random() * 400,
      type: 'continuation' as 'continuation' | 'conclusion'
    }))
  
  if (segments.length > 0) {
    segments[segments.length - 1].type = 'conclusion'
  }
  
  return segments
}
