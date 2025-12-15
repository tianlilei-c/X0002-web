/**
 * 字体文件优化脚本
 * 提取项目中使用的中文字符,生成字体子集
 * 
 * 功能:
 * 1. 扫描源码提取中文字符
 * 2. 生成常用字符列表
 * 3. 创建字体子集 (需要 Python fonttools)
 * 
 * 使用方法:
 * 1. 安装 Python fonttools: pip install fonttools brotli
 * 2. 运行脚本: node scripts/optimize-fonts.js
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 配置
const CONFIG = {
  // 扫描的源码目录
  scanDirs: [
    path.join(__dirname, '../src'),
    path.join(__dirname, '../public')
  ],
  // 字体文件目录
  fontDir: path.join(__dirname, '../src/assets/fonts'),
  // 输出目录
  outputDir: path.join(__dirname, '../src/assets/fonts/optimized'),
  // 扫描的文件类型
  scanExtensions: ['.vue', '.ts', '.js', '.html', '.md'],
  // 排除的目录
  excludeDirs: ['node_modules', 'dist', '.git'],
  // 常用汉字 (用于补充)
  commonChars: '的一是在不了有和人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经十三之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政四日那社义事平形相全表间样与关各重新线内数正心反你明看原又么利比或但质气第向道命此变条只没结解问意建月公无系军很情者最立代想已通并提直题党程展五果料象员革位入常文总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处队南给色光门即保治北造百规热领七海口东导器压志世金增争济阶油思术极交受联什认六共权收证改清己美再采转更单风切打白教速花带安场身车例真务具万每目至达走积示议声报斗完类八离华名确才科张信马节话米整空元况今集温传土许步群广石记需段研界拉林律叫且究观越织装影算低持音众书布复容儿须际商非验连断深难近矿千周委素技备半办青省列习响约支般史感劳便团往酸历市克何除消构府称太准精值号率族维划选标写存候毛亲快效斯院查江型眼王按格养易置派层片始却专状育厂京识适属圆包火住调满县局照参红细引听该铁价严',
  // 常用标点符号
  punctuation: '，。！？；：""''（）【】《》、·…—'
}

/**
 * 递归获取所有源文件
 */
function getAllSourceFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) {
    return fileList
  }

  const files = fs.readdirSync(dir)

  files.forEach(file => {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)

    if (stat.isDirectory()) {
      if (!CONFIG.excludeDirs.includes(file)) {
        getAllSourceFiles(filePath, fileList)
      }
    } else {
      const ext = path.extname(file).toLowerCase()
      if (CONFIG.scanExtensions.includes(ext)) {
        fileList.push(filePath)
      }
    }
  })

  return fileList
}

/**
 * 提取文件中的中文字符
 */
function extractChineseChars(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8')
  const chineseRegex = /[\u4e00-\u9fa5]/g
  const matches = content.match(chineseRegex)
  return matches ? matches : []
}

/**
 * 生成字符集文件
 */
function generateCharset() {
  console.log('📝 扫描源码,提取中文字符...\n')

  const charSet = new Set()

  // 添加常用字符
  CONFIG.commonChars.split('').forEach(char => charSet.add(char))
  CONFIG.punctuation.split('').forEach(char => charSet.add(char))

  // 扫描源码
  let totalFiles = 0
  CONFIG.scanDirs.forEach(dir => {
    if (fs.existsSync(dir)) {
      const files = getAllSourceFiles(dir)
      totalFiles += files.length
      
      files.forEach(file => {
        const chars = extractChineseChars(file)
        chars.forEach(char => charSet.add(char))
      })
      
      console.log(`✅ 扫描目录: ${dir} (${files.length} 个文件)`)
    }
  })

  const charset = Array.from(charSet).sort().join('')
  
  console.log(`\n📊 统计:`)
  console.log(`扫描文件数: ${totalFiles}`)
  console.log(`提取字符数: ${charset.length}`)
  console.log(`常用汉字占: ${CONFIG.commonChars.length}`)

  // 保存字符集文件
  const charsetPath = path.join(__dirname, 'charset.txt')
  fs.writeFileSync(charsetPath, charset, 'utf-8')
  
  console.log(`\n✅ 字符集已保存: ${charsetPath}`)
  
  return charsetPath
}

/**
 * 使用 fonttools 生成字体子集
 */
function generateFontSubset(fontPath, charsetPath) {
  try {
    const fontName = path.basename(fontPath, path.extname(fontPath))
    const outputPath = path.join(CONFIG.outputDir, `${fontName}-subset.woff2`)

    // 创建输出目录
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true })
    }

    console.log(`\n🔧 生成字体子集: ${fontName}`)

    // 调用 pyftsubset (fonttools)
    const command = `pyftsubset "${fontPath}" --text-file="${charsetPath}" --output-file="${outputPath}" --flavor=woff2 --layout-features="*" --no-hinting`

    execSync(command, { stdio: 'inherit' })

    // 比较文件大小
    const originalSize = fs.statSync(fontPath).size
    const subsetSize = fs.statSync(outputPath).size
    const reduction = ((originalSize - subsetSize) / originalSize * 100).toFixed(2)

    console.log(`✅ 生成成功!`)
    console.log(`   原始: ${(originalSize / 1024 / 1024).toFixed(2)} MB → 子集: ${(subsetSize / 1024).toFixed(2)} KB (减少 ${reduction}%)`)

    return outputPath
  } catch (error) {
    console.error(`❌ 生成失败: ${error.message}`)
    
    if (error.message.includes('pyftsubset')) {
      console.log('\n💡 请先安装 fonttools:')
      console.log('   pip install fonttools brotli')
    }
    
    return null
  }
}

/**
 * 主函数
 */
function main() {
  console.log('🔤 开始优化字体文件...\n')

  // 1. 生成字符集
  const charsetPath = generateCharset()

  // 2. 检查字体文件目录
  if (!fs.existsSync(CONFIG.fontDir)) {
    console.log(`\n⚠️  字体目录不存在: ${CONFIG.fontDir}`)
    console.log('💡 如果项目使用系统字体,无需运行此脚本')
    return
  }

  // 3. 查找字体文件
  const fontFiles = fs.readdirSync(CONFIG.fontDir)
    .filter(file => /\.(ttf|otf)$/i.test(file))
    .map(file => path.join(CONFIG.fontDir, file))

  if (fontFiles.length === 0) {
    console.log(`\n⚠️  未找到字体文件 (TTF/OTF)`)
    console.log('💡 如果项目使用 Web 字体或系统字体,无需运行此脚本')
    return
  }

  console.log(`\n📁 找到 ${fontFiles.length} 个字体文件`)

  // 4. 生成字体子集
  const results = []
  fontFiles.forEach(fontPath => {
    const outputPath = generateFontSubset(fontPath, charsetPath)
    if (outputPath) {
      results.push(outputPath)
    }
  })

  // 5. 生成 CSS
  if (results.length > 0) {
    generateFontCSS(results)
  }

  console.log('\n✅ 字体优化完成!')
}

/**
 * 生成字体 CSS 文件
 */
function generateFontCSS(fontPaths) {
  const cssLines = ['/* 优化后的字体 */', '']

  fontPaths.forEach(fontPath => {
    const fontName = path.basename(fontPath, path.extname(fontPath))
    const relativePath = path.relative(path.join(__dirname, '../src/styles'), fontPath)
    
    cssLines.push(`@font-face {`)
    cssLines.push(`  font-family: '${fontName}';`)
    cssLines.push(`  src: url('${relativePath}') format('woff2');`)
    cssLines.push(`  font-weight: normal;`)
    cssLines.push(`  font-style: normal;`)
    cssLines.push(`  font-display: swap;`)
    cssLines.push(`}`)
    cssLines.push('')
  })

  const cssPath = path.join(CONFIG.outputDir, 'fonts.css')
  fs.writeFileSync(cssPath, cssLines.join('\n'), 'utf-8')
  
  console.log(`\n📄 CSS 已生成: ${cssPath}`)
  console.log(`💡 在 main.ts 中导入: import '@/assets/fonts/optimized/fonts.css'`)
}

// 运行
main()
