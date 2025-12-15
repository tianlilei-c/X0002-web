# WebSocket 重连机制优化说明

## 📋 优化概览

本次优化为 WebSocket 重连机制添加了两个重要功能：
1. **网络状态监听** - 监听 `online/offline` 事件，网络恢复时立即重连
2. **重连状态暴露** - 提供重连状态回调，实时通知组件当前重连进度

---

## 🎯 新增功能

### 1. 网络状态监听

#### 功能说明
- 自动监听浏览器的 `online` 和 `offline` 事件
- 网络断开时停止重连尝试，避免无效请求
- 网络恢复时立即尝试重连，无需等待定时器
- 网络恢复后重置重连计数，给予更多重连机会

#### 实现细节

```typescript
// src/utils/voiceRecorder.ts

private setupNetworkListeners(): void {
  // 网络恢复处理
  this.networkOnlineHandler = () => {
    if (!this.isConnected && !this.isManualClose && this.options.autoReconnect) {
      // 重置重连次数，立即尝试重连
      this.reconnectAttempts = 0
      this.clearReconnectTimer()
      this.connectWebSocket().catch(...)
    }
  }
  
  // 网络断开处理
  this.networkOfflineHandler = () => {
    // 停止重连尝试
    this.clearReconnectTimer()
    this.options.onDisconnected?.()
  }
  
  window.addEventListener('online', this.networkOnlineHandler)
  window.addEventListener('offline', this.networkOfflineHandler)
}
```

#### 优势
- ✅ **快速响应** - 网络恢复后立即重连，无需等待 3 秒
- ✅ **节省资源** - 网络断开时不做无效重连尝试
- ✅ **用户体验** - 自动感知网络变化，无需用户刷新页面

---

### 2. 重连状态暴露

#### 新增回调接口

```typescript
export interface VoiceRecorderOptions {
  // ... 其他配置
  onReconnecting?: (attempt: number, maxAttempts: number) => void // 重连中
  onReconnectFailed?: () => void // 重连失败
}
```

#### 回调触发时机

| 回调 | 触发时机 | 参数说明 |
|------|---------|---------|
| `onReconnecting` | 每次尝试重连时 | `attempt`: 当前重连次数<br>`maxAttempts`: 最大重连次数 |
| `onReconnectFailed` | 达到最大重连次数 | 无参数 |
| `onConnected` | 重连成功 | 无参数 |

#### 使用示例

```typescript
const recorder = new VoiceRecorder({
  wsUrl: 'wss://example.com/ws',
  autoReconnect: true,
  maxReconnectAttempts: 5,
  
  onReconnecting: (attempt, maxAttempts) => {
    console.log(`正在重连 (${attempt}/${maxAttempts})...`)
    // 显示重连提示 UI
  },
  
  onReconnectFailed: () => {
    console.error('重连失败，请刷新页面')
    // 显示错误提示
  },
  
  onConnected: () => {
    console.log('连接成功')
    // 隐藏重连提示
  }
})
```

---

## 🎨 UI 组件集成

### VoiceRecorder.vue 组件更新

#### 新增状态显示

```vue
<!-- 重连状态提示 -->
<teleport to="body">
  <transition name="fade">
    <div v-if="reconnectStatus" class="reconnect-toast">
      <div class="reconnect-content">
        <div class="reconnect-spinner"></div>
        <span>{{ reconnectStatus }}</span>
      </div>
    </div>
  </transition>
</teleport>
```

#### 样式特点
- 🎨 橙色背景，区别于错误提示
- 🔄 旋转动画显示连接中状态
- 📍 顶部居中显示，不遮挡主要内容
- ⏱️ 10 秒后自动隐藏

---

## 🔄 重连流程优化

### 优化前
```
WebSocket 断开
  ↓
等待 3 秒
  ↓
尝试重连 (1/5)
  ↓
失败，等待 3 秒
  ↓
尝试重连 (2/5)
  ...
```

### 优化后
```
WebSocket 断开
  ↓
检查网络状态
  ↓
网络断开? ──Yes──→ 停止重连，等待 online 事件
  ↓ No
等待 3 秒
  ↓
尝试重连 (1/5) ──→ 触发 onReconnecting 回调
  ↓
失败? ──Yes──→ 继续重连
  ↓ No
连接成功 ──→ 触发 onConnected 回调，重置计数器
```

---

## 📊 回调事件时序图

```
时间线              事件                    回调触发
───────────────────────────────────────────────────────
0s     WebSocket 断开              onDisconnected()
       ↓
1s     检测网络状态正常
       ↓
3s     第1次重连尝试              onReconnecting(1, 5)
       ↓ (失败)
6s     第2次重连尝试              onReconnecting(2, 5)
       ↓ (失败)
9s     第3次重连尝试              onReconnecting(3, 5)
       ↓ (失败)
       ...
15s    第5次重连尝试              onReconnecting(5, 5)
       ↓ (失败)
15s    达到最大重连次数            onReconnectFailed()
───────────────────────────────────────────────────────

如果期间网络恢复:
───────────────────────────────────────────────────────
5s     检测到 online 事件
       ↓
5s     立即重连                   onReconnecting(1, 5)
       ↓ (成功)                   (重置计数器)
5s     连接成功                   onConnected()
───────────────────────────────────────────────────────
```

---

## 🚀 使用建议

### 1. 推荐配置

```typescript
new VoiceRecorder({
  wsUrl: 'wss://your-server.com/ws',
  preConnect: true,              // 预连接
  autoReconnect: true,           // 自动重连
  reconnectInterval: 3000,       // 3秒间隔
  maxReconnectAttempts: 5,       // 最多5次
  
  // 监听重连状态
  onReconnecting: (attempt, max) => {
    showToast(`连接断开，正在重连 (${attempt}/${max})...`)
  },
  
  onReconnectFailed: () => {
    showError('连接失败，请检查网络后刷新页面')
  },
  
  onConnected: () => {
    hideToast()
  }
})
```

### 2. 适用场景

- ✅ **长时间通话** - 自动应对网络波动
- ✅ **移动端应用** - 切换 WiFi/4G 时自动重连
- ✅ **弱网环境** - 实时反馈连接状态
- ✅ **生产环境** - 提升用户体验和可靠性

---

## 📝 更新日志

### v1.1.0 (2025-11-22)

#### 新增
- ✨ 网络状态监听（online/offline 事件）
- ✨ 重连状态回调（onReconnecting, onReconnectFailed）
- ✨ 重连提示 UI 组件
- ✨ 网络恢复时自动重置重连计数

#### 优化
- 🚀 网络恢复时立即重连，无需等待定时器
- 🚀 网络断开时停止无效重连尝试
- 🎨 新增橙色重连提示，区别于错误提示

#### 修复
- 🐛 修复销毁时未移除网络监听器的问题

---

## 🔍 测试建议

### 1. 网络状态切换测试

```javascript
// Chrome DevTools Console
// 模拟网络断开
window.dispatchEvent(new Event('offline'))

// 等待几秒后模拟网络恢复
window.dispatchEvent(new Event('online'))
```

### 2. 重连状态验证

- 断开 WebSocket 服务器
- 观察重连提示显示
- 验证重连次数计数正确
- 检查达到最大次数后的错误提示

### 3. 移动端测试

- 切换 WiFi 网络
- 切换移动数据
- 进入/离开飞行模式
- 验证自动重连行为

---

## 📚 相关文件

- `src/utils/voiceRecorder.ts` - 核心重连逻辑
- `src/components/VoiceRecorder.vue` - UI 组件集成
- `src/views/ChatMobile.vue` - 使用示例

---

## 💡 技术细节

### 内存管理
- 组件销毁时自动移除网络监听器
- 定时器统一管理和清理
- 避免内存泄漏

### 兼容性
- 所有现代浏览器支持 `online/offline` 事件
- IE 不支持，但已优雅降级

### 性能影响
- 网络监听器开销极小
- 不影响正常录音性能
- 重连逻辑异步执行

---

## 🎯 后续优化方向

1. **指数退避** - 考虑实现 3s → 6s → 12s 的递增间隔
2. **心跳检测** - 添加 ping/pong 机制检测连接活性
3. **连接池** - 支持多个 WebSocket 连接管理
4. **断点续传** - 录音中断后恢复录制

---

**优化完成时间**: 2025-11-22  
**版本**: v1.1.0  
**维护者**: AI Assistant
