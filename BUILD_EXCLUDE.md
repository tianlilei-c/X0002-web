# 构建排除配置说明

本文档说明了在项目构建过程中被排除的文件和目录。

## 📋 排除文件类型

### 1. 开发文档（不打包）
```
docs/设计需求文档.md      - 内部设计文档
docs/快速开始.md          - 开发者快速入门
docs/使用说明.md          - 开发使用说明
docs/README.md           - 文档目录说明
```

**必须保留文件**（注册页面必需）：
- `docs/用户协议.md` - ✅ 已配置打包
- `docs/隐私政策.md` - ✅ 已配置打包

### 2. 配置文件（不打包）
```
.env.*                   - 环境变量配置
vite.config.ts          - Vite构建配置
tsconfig.json           - TypeScript配置
.mcp.json               - MCP配置
frpc.toml               - 内网穿透配置
generate-cert.*         - 证书生成脚本
```

### 3. 开发工具文件（不打包）
```
.cert/                  - HTTPS证书目录
.codebuddy/            - 代码助手配置
.vscode/               - VSCode配置
.idea/                 - JetBrains IDE配置
json/                  - 临时JSON文件
```

### 4. 临时文件（不打包）
```
*.tmp, *.temp          - 临时文件
*.bak                  - 备份文件
*.log                  - 日志文件
*.swp, *.swo          - Vim临时文件
*~                     - 编辑器备份
.DS_Store              - macOS系统文件
Thumbs.db              - Windows缩略图缓存
```

### 5. 测试文件（不打包）
```
*.test.ts              - 单元测试
*.spec.ts              - 规范测试
__tests__/             - 测试目录
test/, tests/          - 测试文件夹
coverage/              - 测试覆盖率报告
```

## 🔧 配置文件说明

### vite.config.ts
- ✅ 保留用户协议和隐私政策的复制配置（注册页面必需）
- ✅ 排除其他开发文档（设计需求、快速开始等）
- ✅ 添加了资源内联优化（< 4KB）
- ✅ 生产环境移除console语句
- ✅ 移除代码注释

### .gitignore
- ✅ 排除设计文档
- ✅ 排除临时文件
- ✅ 排除IDE配置
- ✅ 排除测试文件

### .npmignore（如发布npm包）
- ✅ 排除源代码
- ✅ 排除配置文件
- ✅ 排除开发文档
- ✅ 仅发布构建产物（dist/）

## 📦 构建产物

### 包含的文件
```
dist/
├── index.html              - 入口HTML
├── css/                    - 样式文件
├── js/                     - JavaScript文件
├── assets/                 - 静态资源
└── docs/                   - 法律文档（注册页面必需）
    ├── 用户协议.md
    └── 隐私政策.md
```

### 不包含的文件
- ❌ 设计需求文档
- ❌ 开发说明文档
- ❌ 配置文件
- ❌ 源代码（src/）
- ❌ 开发工具配置
- ❌ 临时文件
- ❌ 测试文件

## 🚀 构建命令

```bash
# 开发模式（包含sourcemap）
npm run dev

# 生产构建（优化压缩，移除console）
npm run build

# 预览构建产物
npm run preview
```

## 📊 优化效果

### 代码优化
- ✅ 移除console.log/info/debug
- ✅ 移除debugger语句
- ✅ 移除所有注释
- ✅ Tree-shaking未使用代码

### 资源优化
- ✅ 小于4KB的资源内联为base64
- ✅ CSS代码分割
- ✅ JS代码分包（vue、live2d、axios）
- ✅ Terser压缩

### 体积优化
- ✅ 排除设计文档（~49KB）
- ✅ 排除开发文档（~15KB）
- ✅ 排除配置文件
- ✅ Gzip压缩

## 🔍 检查排除效果

构建后检查：
```bash
# 构建
npm run build

# 检查dist目录内容
ls -lh dist/

# 确认docs/设计需求文档.md不存在
ls dist/docs/
```

## ⚠️ 注意事项

1. **用户协议和隐私政策**：这两个文件是注册页面的必需文件，已配置自动复制到构建产物
2. **环境变量**：不要在代码中硬编码敏感信息，使用.env文件
3. **证书文件**：私钥文件已在.gitignore中排除，不会提交到仓库
4. **定期清理**：定期检查并清理不需要的临时文件

## 📝 维护建议

- 定期审查构建产物大小
- 移除不再使用的依赖
- 优化图片和静态资源
- 使用CDN加速大型库
- 启用HTTP/2和Brotli压缩
