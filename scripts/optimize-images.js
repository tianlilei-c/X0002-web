/**
 * 图片优化脚本
 * 将项目中的 PNG/JPG 图片转换为 WebP 格式
 * 
 * 使用方法:
 * npm install -D sharp
 * node scripts/optimize-images.js
 */

import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.URL)
const __dirname = path.dirname(__filename)

// 配置
const CONFIG = {
  // 需要优化的目录
  inputDirs: [
    path.join(__dirname, '../public'),
    path.join(__dirname, '../src/assets')
  ],
  // 输出目录 (与输入目录相同)
  outputSameDir: true,
  // WebP 质量 (1-100)
  webpQuality: 85,
  // 是否保留原始文件
  keepOriginal: true,
  // 支持的图片格式
  supportedFormats: ['.png', '.jpg', '.jpeg'],
  // 排除的目录
  excludeDirs: ['node_modules', 'dist', '.git']
}

// 统计信息
const stats = {
  total: 0,
  converted: 0,
  failed: 0,
  skipped: 0,
  originalSize: 0,
  optimizedSize: 0
}

/**
 * 递归获取目录下所有图片文件
 */
function getAllImageFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) {
    return fileList
  }

  const files = fs.readdirSync(dir)

  files.forEach(file => {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)

    if (stat.isDirectory()) {
      // 跳过排除的目录
      if (!CONFIG.excludeDirs.includes(file)) {
        getAllImageFiles(filePath, fileList)
      }
    } else {
      const ext = path.extname(file).toLowerCase()
      if (CONFIG.supportedFormats.includes(ext)) {
        fileList.push(filePath)
      }
    }
  })

  return fileList
}

/**
 * 转换单个图片为 WebP
 */
async function convertToWebP(inputPath) {
  try {
    const parsedPath = path.parse(inputPath)
    const outputPath = path.join(parsedPath.dir, `${parsedPath.name}.webp`)

    // 如果 WebP 文件已存在,跳过
    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  跳过 (已存在): ${path.relative(process.cwd(), outputPath)}`)
      stats.skipped++
      return
    }

    // 获取原始文件大小
    const originalSize = fs.statSync(inputPath).size

    // 转换为 WebP
    await sharp(inputPath)
      .webp({ quality: CONFIG.webpQuality })
      .toFile(outputPath)

    // 获取优化后文件大小
    const optimizedSize = fs.statSync(outputPath).size

    // 计算压缩率
    const reduction = ((originalSize - optimizedSize) / originalSize * 100).toFixed(2)

    console.log(`✅ 转换成功: ${path.relative(process.cwd(), inputPath)}`)
    console.log(`   原始: ${(originalSize / 1024).toFixed(2)} KB → 优化: ${(optimizedSize / 1024).toFixed(2)} KB (减少 ${reduction}%)`)

    stats.converted++
    stats.originalSize += originalSize
    stats.optimizedSize += optimizedSize

  } catch (error) {
    console.error(`❌ 转换失败: ${inputPath}`, error.message)
    stats.failed++
  }
}

/**
 * 主函数
 */
async function main() {
  console.log('🖼️  开始优化图片...\n')

  // 收集所有图片文件
  let allImages = []
  CONFIG.inputDirs.forEach(dir => {
    if (fs.existsSync(dir)) {
      const images = getAllImageFiles(dir)
      allImages = allImages.concat(images)
      console.log(`📁 扫描目录: ${dir} (找到 ${images.length} 个图片)`)
    } else {
      console.log(`⚠️  目录不存在: ${dir}`)
    }
  })

  stats.total = allImages.length

  if (stats.total === 0) {
    console.log('\n❌ 未找到需要优化的图片')
    return
  }

  console.log(`\n📊 共找到 ${stats.total} 个图片文件\n`)

  // 转换所有图片
  for (const imagePath of allImages) {
    await convertToWebP(imagePath)
  }

  // 输出统计信息
  console.log('\n' + '='.repeat(60))
  console.log('📊 优化完成! 统计信息:')
  console.log('='.repeat(60))
  console.log(`总文件数:     ${stats.total}`)
  console.log(`转换成功:     ${stats.converted}`)
  console.log(`跳过 (已存在): ${stats.skipped}`)
  console.log(`失败:         ${stats.failed}`)
  console.log(`原始总大小:   ${(stats.originalSize / 1024 / 1024).toFixed(2)} MB`)
  console.log(`优化后总大小: ${(stats.optimizedSize / 1024 / 1024).toFixed(2)} MB`)
  
  if (stats.originalSize > 0) {
    const totalReduction = ((stats.originalSize - stats.optimizedSize) / stats.originalSize * 100).toFixed(2)
    console.log(`总体减少:     ${totalReduction}%`)
  }
  
  console.log('='.repeat(60))

  // 生成使用建议
  if (stats.converted > 0) {
    console.log('\n💡 使用建议:')
    console.log('1. 在 <img> 标签中使用 <picture> 元素提供回退:')
    console.log('   <picture>')
    console.log('     <source srcset="image.webp" type="image/webp">')
    console.log('     <img src="image.png" alt="...">')
    console.log('   </picture>\n')
    console.log('2. 或者使用 Vue 组件自动处理 (见 src/components/OptimizedImage.vue)')
  }
}

// 运行
main().catch(console.error)
