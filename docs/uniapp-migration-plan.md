# UniApp 多端改造方案

## 1. 背景与目标
当前 Web 版本基于 Vite + Vue 3 + TypeScript，路由层由 10 个页面（含 PC/Mobile 双实现）组成，并依赖 Pixi.js、Live2D、WebSocket、语音录制等重交互能力。目标是在保持现有业务能力的前提下，将前端改造成一个 UniApp 工程，可同时输出微信小程序、Android 与 iOS（各自独立打包）版本，做到「代码复用最大化 + 多端差异最小化」，并保证账号安全、实时通信和多媒体体验。

## 2. 基线分析
### 2.1 技术栈现状（参考 `package.json`）
- Vue 3.5 + Vue Router 4 + Composition API。
- Axios + 自研 `http` 包装（`src/api/request.ts`）统一请求、错误追踪、Token 自动刷新。
- 大量业务功能集中在 `src/views`（登录/注册/忘记密码、仪表盘、Matrix、Chat、设备中心、社区、商城、个人中心、404）。
- 自定义组件：Live2DPanel、CyberBackground、OptimizedImage、AudioPlayer、VoiceRecorder。
- 实时能力：WebSocket（`API_CONFIG.WS_URL`）、speechRecognition、voiceRecorder。

### 2.2 页面 & 模块清单（源于 `src/router/index.ts`）
| 模块 | 子页面/视图 | 复杂度 | 特色能力/备注 |
| --- | --- | --- | --- |
| 认证域 | Login、Register、ForgotPassword | 中 | 表单验证、短信验证码、验证码倒计时、Token 缓存 |
| 仪表盘壳层 | Dashboard + DashboardMobile | 中 | 响应式布局、移动端单独视图 |
| AI Matrix | Matrix + MatrixMobile | 高 | 实时数据流、Pixi Live2D 渲染、消息流展示 |
| Chat | Chat + ChatMobile | 高 | WebSocket、语音录制/播放、消息虚拟列表 |
| Device Center | DeviceCenter | 中 | 设备列表/绑定、API `DEVICE.*` |
| Community | Community | 低 | 静态内容、富文本展示 |
| Mall | Mall | 低 | 商品卡片、跳转外链 |
| Profile | Profile | 中 | 个人信息、头像、Token 刷新 |
| 404 | NotFound | 低 | 静态 |

> 共有 10 个主页面（其中 Matrix/Chat/Dashboard 提供 PC+移动双实现，合计 13 个视图文件），各页面将映射到 UniApp 的 `pages` 目录，并通过条件编译区分平台差异。

### 2.3 接口与实时通道（参见 `src/api/config.ts`）
- REST 端点 22 个：用户 8、设备 3、Agent 5（含 Emotion 查询）、会话 7（含消息/语音获取）。
- WebSocket：单一 `WS_URL`，用于 Chat/Matrix 实时推送。
- 静态资源：Live2D 模型、SVG（`public/`, `l2d/`, `svg/`）与会话缓存 `sessionCenter.json`。

## 3. 改造范围 & 输出
1. 新建 `uni-app` 主工程（建议使用 HBuilderX CLI 或 `pnpm create uni-app`），保留 TypeScript + Composition API，统一目录：
   ```
   uniapp-app/
     src/
       pages/          // 迁移 views
       comps/          // 迁移 components
       services/       // 迁移 api
       utils/
   ```
2. 复用现有业务逻辑（API 调用、hooks、错误处理、Live2D、Voice 录制），通过平台适配抽象。
3. 实现三端发布配置：`manifest.json` + `pages.json` + 各平台 `uniapp.config`。
4. 保持接口协议不变，沿用当前网关 & Token 策略。

## 4. 页面迁移策略
### 4.1 通用改写原则
- 路由：UniApp `pages.json` + `subPackages` 管理导航，使用 `uni.navigateTo` 替代 `vue-router`（但可通过 `uni-simple-router` 兼容写法）。
- 状态管理：推荐引入 Pinia（Uni 官方支持）或使用 `uni.$u.vuex` 替代当前 `localStorage` 逻辑。
- 存储：`localStorage` → `uni.setStorageSync`；Token 过期逻辑沿用 `userService.isTokenValid`。
- HTTP：封装 `services/http.ts`，内部根据编译平台切换 `uni.request`，并保留拦截器、错误码映射。

### 4.2 页面映射与复杂度评估
| UniApp 页面 | 来源 | 适配点 | 预计工作量 |
| --- | --- | --- | --- |
| `/pages/auth/login` | Login.vue | 使用 `uni-forms`、短信倒计时改为 `setInterval + onUnload` 清理；键盘适配 | 3 人日 |
| `/pages/auth/register` | Register.vue | 同登录 + 表单验证 + 性别选择组件 | 3 人日 |
| `/pages/auth/forgot` | ForgotPassword.vue | 验证码、密码重设 | 2 人日 |
| `/pages/dashboard/index` | Dashboard.vue | 卡片 + 动态菜单，需改响应式栅格 | 2 人日 |
| `/pages/matrix/index` (PC) & `/pages/matrix/mobile` | Matrix.vue / MatrixMobile.vue | Live2D + Canvas 渲染：在 H5/APP 端可直接用 Pixi；小程序需改写成原生 Canvas2D + worker（或使用引擎运行时） | 6 人日 |
| `/pages/chat/index` (PC) & `/pages/chat/mobile` | Chat.vue / ChatMobile.vue | WebSocket、语音录制（H5 `MediaRecorder` → APP 端 `plus.audio`，小程序 `RecorderManager`）、虚拟列表可用 `u-virtual-list` | 6 人日 |
| `/pages/device/index` | DeviceCenter.vue | 列表、绑定流程、扫码跳转（小程序 `wx.scanCode`） | 3 人日 |
| `/pages/community/index` | Community.vue | 富文本 `u-parse` | 1 人日 |
| `/pages/mall/index` | Mall.vue | 商品卡片 + 外链（小程序需申请 `web-view` 白名单） | 2 人日 |
| `/pages/profile/index` | Profile.vue | 头像上传、多端文件选择；安卓/iOS 走 `plus.gallery` | 3 人日 |
| `/pages/common/404` | NotFound.vue | 轻量 | 0.5 人日 |

合计约 **31.5 人日**（不含测试/发布）。Matrix & Chat 占工期 38%。

## 5. API & 数据层迁移
1. 复制 `src/api` 到 `uniapp-app/src/services`，保留分模块（user/device/session/agent）。
2. `http` 封装改造：
   - 统一 `uni.request`，以 `Promise` 封装 `success/fail/complete`。
   - 根据平台动态注入 `BASE_URL`（使用 `process.env.UNI_PLATFORM` + `.env.*`）。
   - 拦截器内调用原 `enhancedErrorHandler`，替换 `localStorage` 引用。
3. WebSocket：
   - H5 / APP：`uni.connectSocket` + 心跳重连（可复用 `WEBSOCKET_RECONNECT_OPTIMIZATION.md` 策略）。
   - 小程序：注意后台保活 30s 限制，必要时结合云函数转发。
4. 语音/音频：
   - 上传：`uni.uploadFile`（APP/小程序）或直接 `uni.request` 发送 Buffer。
   - 播放：统一适配 `innerAudioContext`（小程序）和 `Audio`（H5）。

## 6. 依赖与库替换建议
| 现有库/能力 | 使用位置 | UniApp/HBuilder 替代方案 |
| --- | --- | --- |
| Axios (`src/api/request.ts`) | 所有 API | `uni.request` + 自封装拦截器 |
| Vue Router | `src/router/index.ts` | `pages.json` + `uni-simple-router`（可选） |
| Pixi.js + Live2D (`components/Live2DPanel.vue`) | Matrix | H5/APP 继续使用；小程序侧改为 `Lottie` or 原生 Canvas2D，必要时拆分成 `render-pixi` 子包，仅 H5/APP 编译 |
| WebSocket 原生 API | Chat/Matrix | `uni.connectSocket` |
| File/Media APIs（`VoiceRecorder.vue`） | Chat | `uni.getRecorderManager` (MP) / `plus.audio` (APP) / Web MediaRecorder (H5) |
| LocalStorage | 登录、Profile | `uni.setStorageSync`、`plus.navigator.setCookie`（APP） |
| CSS 动画 / 自定义背景 | CyberBackground | 使用 `uni.scss` + `@keyframes`，或通过 `uni-app` 组件 |

## 7. 构建 & 运行配置
1. `pages.json`：按模块拆分 `subPackages`，例如认证单独包减少首包大小，小程序首包限制 2M。
2. `manifest.json`：配置微信小程序 AppID、安卓包名、iOS Bundle ID。
3. `env`：沿用 `.env.production / .env.development`，新增 `.env.mp-weixin`、`.env.app-plus`，并映射 `VITE_API_BASE_URL` → `UNI_APP_API_BASE_URL`。
4. CI：新增打包脚本：
   ```jsonc
   {
     "scripts": {
       "build:mp-weixin": "uni build -p mp-weixin",
       "build:app-android": "uni build -p app-android",
       "build:app-ios": "uni build -p app-ios",
       "build:h5": "uni build -p h5"
     }
   }
   ```

## 8. 安全策略
1. **鉴权**：继续使用 Bearer Token，封装 `request` 在 `401` 时触发 `refreshToken`，刷新失败则拉起登录（参考 `userService.refreshToken`）。
2. **存储安全**：小程序使用 `wx.setStorage`（可通过 `crypto-js` AES 加密敏感字段），APP 端可启用 `plus.storage` + `Keychain/Keystore`（uni 官方 API）。
3. **传输安全**：强制 HTTPS/WSS，manifest 勾选「仅允许 https」；APP 端配置 ATS。
4. **输入安全**：沿用 `enhancedErrorHandler` + `errorTracker`，并在 UniApp 中对 `onError` 统一上报。
5. **权限**：Android/iOS 在 `manifest` 中声明麦克风、相册、摄像头权限；小程序使用 `authorize` + 友好弹窗。

## 9. 多端差异策略
- **微信小程序**：限制 canvas 能力 → 将 Matrix/Live2D 拆出精简模式（展示静态形象 + 预渲染帧），语音录制使用 `RecorderManager`，使用 `subscribeMessage` 替代浏览器通知。
- **Android/iOS (App-Plus)**：可以继续使用 Pixi + Live2D、WebRTC；推荐将语音处理放在 `plus.audio` 以减少兼容性；打包时配置 `X5` 内核或 WKWebView。
- **H5**：保留现有动画、背景特效，处理触摸/鼠标差异。

## 10. 里程碑与资源建议
| 阶段 | 交付 | 工期 | 要点 |
| --- | --- | --- | --- |
| 需求冻结 & 架构设计 | UniApp 架构稿、pages.json 规划 | 3 天 | 与后端确认 API 不变，仅新增平台标识 |
| 基础设施搭建 | 工程初始化、路由/请求/存储封装 | 5 天 | 建立多端环境、CI |
| 页面迁移 | 认证 + Dashboard + Profile | 7 天 | 先完成纯表单页面 |
| 高复杂度模块 | Matrix/Chat、多媒体能力 | 10 天 | WebSocket、语音、Live2D 改造 |
| 平台适配 | 微信/Android/iOS 联调 | 5 天 | Manifest、权限、审核要求 |
| 测试与验收 | 自动化测试、性能/安全验证 | 5 天 | 小程序审核包、APP 测试包 |

总计约 **35 天**（单人），建议 2 人并行（页面 + 多媒体）以压缩至 4 周内。

## 11. 风险 & 缓解
- **Live2D/Pixi 在小程序的兼容性**：需要预研，若难以复用可提供降级方案（静态形象 + 视频）。
- **语音录制差异**：针对三端写各自的 Adapter，统一暴露 Promise API，提前自测麦克风权限流程。
- **WebSocket 保活**：小程序前后台切换会断开，需要在 `onHide`/`onShow` 中进行断线重连和消息补偿。
- **包体 & 性能**：Large 资源需放入云存储并按需下载，`subPackages` 控制首包；非必要资源延迟加载。

## 12. 关键执行操作拆解
1. **代码仓库准备**
   - 创建新的 UniApp 仓库（或在当前仓库新建 `uniapp/` 目录），初始化 Git 子模块或 Monorepo。
   - 配置 `.editorconfig`、`tsconfig.json`、`eslint`（如果继续使用 TS）。
2. **基础设施打底**
   - 复制 `src/api`、`src/utils`，重写 `http`、`authGuard` 中的浏览器 API 为 `uni.*`。
   - 引入 Pinia，全局注册在 `main.ts`（UniApp 入口）。
   - 在 `uni.scss` 中建立主题变量，兼容小程序不支持的 CSS 特性。
3. **组件级适配**
   - `components/Live2DPanel.vue`：拆成 `Live2DH5`（沿用 Pixi）与 `Live2DLite`（小程序降级），通过条件编译 `#ifdef H5`/`#ifdef MP-WEIXIN`。
   - `AudioPlayer.vue`、`VoiceRecorder.vue`：封装 `useRecorder()` Hook，根据平台切换 API。
4. **页面迁移顺序**
   1. 认证域（Login/Register/Forgot）——验证请求链路、存储、导航。
   2. Dashboard/Profile/Mall/Community/Device —— 页面框架、常规 API。
   3. Matrix/Chat —— 高复杂度模块，确保 WebSocket、Live2D、语音链路完成。
5. **平台适配与测试**
   - 每完成一个阶段，使用 `uni run` 在 H5、小程序模拟器、Android 模拟器至少三端快速验证。
   - 为 Chat/Matrix 编写自动化自检脚本（发送虚拟消息、模拟掉线重连）。
6. **打包联调**
   - 小程序：上传体验版，走真机调试，关注包体和首屏时间。
   - Android/iOS：使用 HBuilderX 打增量包，真机测试语音、通知、后台保活。

## 13. 工程初始化流程 & 技术选型
- **语言与框架**：延续 **Vue 3 + Composition API + TypeScript**。UniApp 官方已全面兼容 Vue 3，且可复用现有组合式逻辑；保留 TS 有助于继续使用 `src/types` 中定义的接口类型，降低迁移成本。无需降级到 Vue 2。
- **初始化步骤**
  1. 安装 CLI：`npm install -g @dcloudio/uniapp-cli` 或使用 HBuilderX。
  2. 创建项目：`pnpm create uni-app my-xuanxiao`（选择 Vue 3 + TS 模板）。
  3. 进入目录：`cd my-xuanxiao && pnpm install`。
  4. 拷贝/迁移代码：将现有 `src` 中的 `api/`, `utils/`, `components/`, `views/` 逐步迁移到 `src/services`, `src/utils`, `src/comps`, `src/pages`。
  5. 配置 `pages.json`：注册所有页面路径，设置 `subPackages`，并按需声明 tabBar。
  6. 配置 `manifest.json`：补齐微信小程序 `appid`、APP 包名、权限、HTTPS 策略。
  7. 设置环境变量：新增 `.env.development`、`.env.production`、`.env.mp-weixin`、`.env.app-plus`，并在 `vite.config.ts`（若使用）或 `uni.config.ts` 中注入。
  8. 引入依赖：`pnpm add pinia@latest crypto-js@latest uview-plus@latest`（UI 组件库按需），并复制 Pixi/Live2D 依赖到 `package.json`（H5/APP 使用）。
  9. 运行调试：`pnpm dev:h5`、`pnpm dev:mp-weixin`、`pnpm dev:app` 验证基础设施。
  10. 编写统一的 `scripts/prebuild.js` 检查资源大小、拷贝 `l2d/`、`svg/`。

---
在上述流程和技术选型下，可最大程度继承现有 Vue 3 + TS 代码资产，并快速启动 UniApp 多端改造。

---
如需进一步拆分任务，可在此方案基础上建立 issue / story，并针对 Matrix & Chat 抽出专项技术 Spike。
