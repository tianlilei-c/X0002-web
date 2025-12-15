# Token 自动刷新机制说明

## 📋 功能概述

实现了完整的 Token 自动刷新机制,解决用户频繁被强制登出的问题,提升用户体验和安全性。

## ✨ 核心特性

### 1. 请求拦截器自动刷新

当 API 请求返回 `401/403` 时:
- ✅ 自动调用刷新接口获取新 Token
- ✅ 更新本地存储
- ✅ 自动重试原始请求
- ✅ 用户**完全无感知**

### 2. 并发请求队列机制

多个请求同时遇到 401 时:
- ✅ 只发起**一次**刷新请求
- ✅ 其他请求自动加入等待队列
- ✅ 刷新成功后统一重试
- ✅ 避免重复刷新

### 3. 定时主动刷新

每 60 秒检查一次 Token 状态:
- ✅ 剩余时间 < 5 分钟 → 主动刷新
- ✅ 已过期 → 跳转登录
- ✅ 防止请求中途过期

## 🔧 技术实现

### 核心代码位置

| 文件 | 功能 |
|------|------|
| `src/api/request.ts` | HTTP 请求拦截器,自动刷新逻辑 |
| `src/api/userService.ts` | Token 刷新接口封装 |
| `src/utils/authGuard.ts` | 定时检查和主动刷新 |
| `src/api/config.ts` | 刷新接口配置 |

### 请求拦截器流程

```typescript
API 请求
  ↓
收到 401 错误
  ↓
是否为刷新接口本身? 
  ├─ 是 → 跳转登录页
  └─ 否 ↓
是否正在刷新中?
  ├─ 是 → 加入等待队列 → 等待刷新完成 → 重试请求
  └─ 否 ↓
调用刷新接口
  ↓
刷新成功?
  ├─ 是 → 更新 Token → 通知队列 → 重试请求
  └─ 否 → 跳转登录页
```

### 并发请求处理

```typescript
// HttpRequest 类中的关键属性
private isRefreshing = false  // 刷新锁
private refreshSubscribers: Array<(token: string) => void> = []  // 等待队列

// 场景: 3 个请求同时收到 401
请求 A (401) → 开始刷新 (isRefreshing = true)
请求 B (401) → 加入队列
请求 C (401) → 加入队列
  ↓
刷新成功,获得新 Token
  ↓
通知队列中的 B 和 C
  ↓
A、B、C 同时用新 Token 重试
```

### 定时主动刷新

```typescript
// authGuard.ts
startTokenCheckInterval(60000)  // 每 60 秒检查

检查流程:
1. 获取剩余时间
2. 剩余 < 5 分钟 → userService.refreshToken()
3. 刷新成功 → 用户无感知
4. 刷新失败 → 跳转登录页
```

## 🔐 安全性改进

### 对比传统方案

| 方案 | Token 有效期 | 安全性 | 用户体验 |
|------|------------|--------|---------|
| **传统** | 2 小时 | ⚠️ 低 (泄露后可用 2 小时) | ⭐⭐ (2 小时后强制登出) |
| **自动刷新** | 15 分钟 | ✅ 高 (泄露后仅 15 分钟) | ⭐⭐⭐⭐⭐ (7 天内无感刷新) |

### 建议配置

**后端 Token 策略**:
```json
{
  "access_token": {
    "有效期": "15 分钟",
    "存储": "localStorage (可被 JS 读取,但短期有效)",
    "用途": "API 请求认证"
  },
  "refresh_token": {
    "有效期": "7 天",
    "存储": "httpOnly Cookie (无法被 JS 读取)",
    "用途": "刷新 Access Token"
  }
}
```

**前端配置**:
```typescript
// main.ts
import { startTokenCheckInterval } from './utils/authGuard'

// 启动定时检查 (每 60 秒)
startTokenCheckInterval(60000)
```

## 📊 性能优化

### 1. 避免重复刷新

```typescript
// ❌ 未优化: 10 个请求同时 401 → 发起 10 次刷新
// ✅ 已优化: 10 个请求同时 401 → 发起 1 次刷新
```

### 2. 请求重试机制

```typescript
// 刷新成功后自动重试原始请求
// 用户无需手动刷新页面
```

### 3. 智能检查间隔

```typescript
// 定时检查间隔 60 秒
// 即将过期时才刷新 (剩余 < 5 分钟)
// 避免频繁刷新
```

## 🧪 测试场景

### 场景 1: 单个请求 401

**步骤**:
1. 用户登录后等待 Token 过期
2. 发送一个 API 请求 (如获取会话列表)
3. 后端返回 401

**预期**:
- ✅ 自动刷新 Token
- ✅ 重试请求成功
- ✅ 用户无感知
- ✅ 不跳转登录页

### 场景 2: 并发请求 401

**步骤**:
1. Token 即将过期
2. 同时发起 3 个请求
   - `GET /sessions/list`
   - `GET /device/list`
   - `GET /agent/list`
3. 3 个请求同时返回 401

**预期**:
- ✅ 只发起 1 次刷新请求
- ✅ 3 个请求自动加入队列
- ✅ 刷新成功后,3 个请求同时重试
- ✅ 3 个请求都成功
- ✅ 不显示多次错误提示

### 场景 3: 定时主动刷新

**步骤**:
1. 用户登录
2. 等待 Token 剩余时间 < 5 分钟
3. 不进行任何操作

**预期**:
- ✅ 60 秒内自动检测到即将过期
- ✅ 主动刷新 Token
- ✅ 用户无感知
- ✅ 控制台显示刷新日志

### 场景 4: 刷新失败降级

**步骤**:
1. Token 过期
2. Refresh Token 也过期
3. 刷新接口返回 401

**预期**:
- ✅ 清除本地认证信息
- ✅ 显示"登录已过期"提示
- ✅ 跳转到登录页
- ✅ 保存当前页面路径,登录后跳回

### 场景 5: WebSocket 重连

**步骤**:
1. 用户正在语音聊天
2. Token 过期,WebSocket 断开
3. 自动刷新 Token 成功

**预期**:
- ✅ Token 刷新后,WebSocket 自动重连
- ✅ 语音功能恢复正常
- ✅ 用户体验流畅

## 🔍 调试方法

### 查看刷新日志

浏览器控制台搜索:
```
[Token Refresh]
```

### 模拟 Token 过期

```javascript
// 浏览器控制台执行
localStorage.setItem('access_expire', Math.floor(Date.now() / 1000) + 60)
// Token 将在 60 秒后过期
```

### 监控刷新状态

```javascript
// 查看当前剩余时间
const expire = localStorage.getItem('access_expire')
const now = Math.floor(Date.now() / 1000)
console.log('剩余秒数:', parseInt(expire) - now)
```

## 🚀 后端接口要求

### 刷新接口

**请求**:
```http
POST /user/refresh-token
Authorization: Bearer <当前 access_token>
Cookie: refresh_token=<refresh_token>  (如果使用 httpOnly Cookie)
```

**成功响应**:
```json
{
  "code": 0,
  "msg": "刷新成功",
  "data": {
    "access_token": "eyJhbGc...",
    "access_expire": 1700000000
  }
}
```

**失败响应 (Refresh Token 过期)**:
```json
{
  "code": 401,
  "msg": "刷新令牌已过期"
}
```

### 建议实现

```python
@app.post("/user/refresh-token")
async def refresh_token(
    current_user: User = Depends(get_current_user),
    refresh_token: str = Cookie(default=None)
):
    # 验证 Refresh Token
    if not refresh_token or not verify_refresh_token(refresh_token):
        raise HTTPException(status_code=401, detail="刷新令牌无效")
    
    # 生成新的 Access Token
    new_access_token = create_access_token(
        data={"sub": current_user.id},
        expires_delta=timedelta(minutes=15)  # 15 分钟
    )
    
    return {
        "code": 0,
        "msg": "刷新成功",
        "data": {
            "access_token": new_access_token,
            "access_expire": int(time.time()) + 900  # 当前时间 + 15 分钟
        }
    }
```

## 📈 监控指标

### 建议监控的数据

| 指标 | 说明 |
|------|------|
| 刷新成功率 | `刷新成功次数 / 刷新尝试次数` |
| 平均刷新耗时 | 用于优化刷新接口性能 |
| 并发刷新次数 | 检测是否有大量并发刷新 |
| 刷新失败原因 | 分析为何刷新失败 |

### Sentry 集成示例

```typescript
// request.ts
try {
  const newToken = await this.refreshToken()
  Sentry.captureMessage('Token 自动刷新成功', 'info')
} catch (error) {
  Sentry.captureException(error, {
    tags: { operation: 'token_refresh' },
    level: 'error'
  })
}
```

## 🎯 未来优化方向

### 1. Refresh Token 轮转

```typescript
// 每次刷新后更新 Refresh Token
// 防止 Refresh Token 被盗用
{
  "access_token": "new_access",
  "refresh_token": "new_refresh",  // ✅ 新的 Refresh Token
  "access_expire": 1700000000
}
```

### 2. 设备指纹验证

```typescript
// 刷新时验证设备指纹
// 防止异地刷新攻击
headers: {
  'X-Device-Fingerprint': generateDeviceFingerprint()
}
```

### 3. 刷新频率限制

```typescript
// 防止恶意频繁刷新
const lastRefreshTime = localStorage.getItem('last_refresh_time')
const now = Date.now()

// 间隔小于 30 秒,拒绝刷新
if (now - parseInt(lastRefreshTime) < 30000) {
  throw new Error('刷新过于频繁')
}
```

## 📚 相关文档

- [JWT 最佳实践](https://tools.ietf.org/html/rfc8725)
- [OAuth 2.0 Refresh Token](https://oauth.net/2/refresh-tokens/)
- [OWASP Token 安全指南](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html)

## ✅ 验收清单

- [ ] 单个 401 请求自动刷新成功
- [ ] 并发 401 请求只发起一次刷新
- [ ] 定时检查正常工作
- [ ] 即将过期时主动刷新
- [ ] 刷新失败正确跳转登录
- [ ] WebSocket 配合刷新正常重连
- [ ] 控制台日志完整清晰
- [ ] 用户体验流畅无感知

---

**更新日期**: 2025-11-25  
**版本**: v1.0.0  
**状态**: ✅ 已实现
