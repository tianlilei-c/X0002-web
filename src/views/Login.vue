<template>
  <div class="login-container">
    <!-- 左侧品牌展示区 -->
    <div class="brand-section">
      <div class="brand-content">
        <!-- Logo区域 -->
        <div class="brand-logo">
          <div class="logo-icon">
            <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#BA8FFF"/>
                  <stop offset="100%" style="stop-color:#FF8DC7"/>
                </linearGradient>
              </defs>
              <!-- AI芯片图标 -->
            </svg>
          </div>
          <h1 class="brand-name">小玄智能平台</h1>
          <p class="brand-slogan">Make some fun！</p>
        </div>

        <!-- 产品特色 -->
        <div class="features-list">
          <div class="feature-item">
            <div class="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                <circle cx="9" cy="10" r="1" fill="currentColor"/>
                <circle cx="12" cy="10" r="1" fill="currentColor"/>
                <circle cx="15" cy="10" r="1" fill="currentColor"/>
              </svg>
            </div>
            <div class="feature-text">
              <h3>智能对话</h3>
              <p>多模态AI，满足你的所有需求</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div class="feature-text">
              <h3> 虚拟形象</h3>
              <p>可爱灵动的AI伙伴陪伴</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="7" width="20" height="14" rx="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            </div>
            <div class="feature-text">
              <h3>设备管理</h3>
              <p>统一管理所有智能设备</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6m0 6v6M5.6 5.6l4.2 4.2m4.4 4.4l4.2 4.2M1 12h6m6 0h6M5.6 18.4l4.2-4.2m4.4-4.4l4.2-4.2"/>
              </svg>
            </div>
            <div class="feature-text">
              <h3>Agent 中心</h3>
              <p>自定义Agent，满足多样需求</p>
            </div>
          </div>
        </div>

        <!-- 底部装饰文字 -->
        <div class="brand-footer">
          <p class="brand-desc">探索AI的无限可能，让智能触手可及</p>
        </div>
      </div>
    </div>

    <!-- 右侧登录表单区 -->
    <div class="login-card card">
      <!-- 标题 -->
      <div class="login-header">
        <p class="subtitle">开启奇妙之旅</p>
      </div>

      <!-- 登录方式切换 -->
      <div class="login-tabs">
        <button 
          type="button"
          class="tab-button"
          :class="{ active: loginType === 'password' }"
          @click="switchLoginType('password')"
        >
          密码登录
        </button>
        <button 
          type="button"
          class="tab-button"
          :class="{ active: loginType === 'sms' }"
          @click="switchLoginType('sms')"
        >
          短信登录
        </button>
      </div>

      <!-- 登录表单 -->
      <form @submit.prevent="() => handleLogin()" class="login-form">
        <div class="form-group">
          <label class="form-label">手机号</label>
          <input
            v-model="loginForm.phone"
            type="tel"
            class="form-input"
            placeholder="请输入手机号"
            maxlength="11"
            required
          />
        </div>

        <!-- 密码登录 -->
        <div v-if="loginType === 'password'" class="form-group">
          <label class="form-label">密码</label>
          <div class="password-input-wrapper">
            <input
              v-model="loginForm.password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请输入密码"
              required
            />
            <button
              type="button"
              class="password-toggle"
              @click="showPassword = !showPassword"
            >
              <svg v-if="showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- 短信登录 -->
        <div v-if="loginType === 'sms'" class="form-group">
          <label class="form-label">验证码</label>
          <div class="verification-input-wrapper">
            <input
              v-model="loginForm.verificationCode"
              type="text"
              class="form-input verification-input"
              placeholder="请输入验证码"
              maxlength="6"
              required
            />
            <button
              type="button"
              class="verification-btn"
              :disabled="isCountingDown || !loginForm.phone"
              @click="sendVerificationCode"
            >
              {{ countdownText }}
            </button>
          </div>
        </div>

        <!-- 错误信息显示 -->
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <div class="form-options">
          <label v-if="loginType === 'password'" class="checkbox-wrapper">
            <input v-model="loginForm.rememberMe" type="checkbox" />
            <span class="checkmark"></span>
            记住我
          </label>
          <router-link v-if="loginType === 'password'" to="/forgot-password" class="link">忘记密码？</router-link>
        </div>

        <button type="submit" class="btn btn-primary login-btn" :disabled="isLoading">
          <span v-if="isLoading" class="loading-spinner"></span>
          {{ isLoading ? '登录中...' : '登录' }}
        </button>
      </form>

      <!-- 注册链接 -->
      <div class="register-link">
        <span>还没有账户？</span>
        <router-link to="/register" class="link">立即注册</router-link>
      </div>
    </div>

    <!-- ICP备案号 -->
    <div class="icp-footer">
      <a 
        href="https://beian.miit.gov.cn/" 
        target="_blank"
        class="icp-link"
      >
        粤ICP备2025488753号-5
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { userService } from '@/api/userService.js'
import { enhancedErrorHandler } from '@/utils/enhancedErrorHandler'
import { ERROR_CODES } from '@/utils/errorCodes'

// 定义登录表单接口
interface LoginForm {
  phone: string
  password: string
  verificationCode: string
  rememberMe: boolean
}

// 定义登录类型
type LoginType = 'password' | 'sms'

const router = useRouter()
const route = useRoute()

// 响应式数据
const isLoading = ref<boolean>(false)
const showPassword = ref<boolean>(false)
const errorMessage = ref<string>('')
const loginType = ref<LoginType>('password') // 登录方式：password 或 sms
const isCountingDown = ref<boolean>(false)
const countdown = ref<number>(60)
const countdownText = ref<string>('获取验证码')

// 表单数据
const loginForm = reactive<LoginForm>({
  phone: '',
  password: '',
  verificationCode: '',
  rememberMe: false
})

// 页面加载时检查是否记住了用户信息，并检查是否有过期提示
onMounted(() => {
  const savedPhone = localStorage.getItem('savedPhone')
  const rememberMe = localStorage.getItem('rememberMe')
  
  if (rememberMe === 'true' && savedPhone) {
    loginForm.phone = savedPhone
    loginForm.rememberMe = true
  }
  
  // 🎯 检查是否是因为 token 过期跳转过来的
  if (route.query.expired === '1') {
    errorMessage.value = '登录已过期，请重新登录'
    // 清除URL参数，避免刷新后再次显示
    setTimeout(() => {
      router.replace('/login')
    }, 100)
  }
})

// 切换登录方式
const switchLoginType = (type: LoginType): void => {
  loginType.value = type
  errorMessage.value = '' // 清除错误信息
  
  // 清空相关表单字段
  if (type === 'password') {
    loginForm.verificationCode = ''
  } else if (type === 'sms') {
    loginForm.password = ''
  }
}

// 发送短信验证码
const sendVerificationCode = async (): Promise<void> => {
  // 清除之前的错误信息
  errorMessage.value = ''
  
  // 手机号验证
  if (!loginForm.phone) {
    errorMessage.value = '请输入手机号'
    return
  }
  
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(loginForm.phone)) {
    errorMessage.value = '请输入正确的手机号格式'
    return
  }
  
  try {
    // 调用API发送验证码
    const response = await userService.getMessageCode(loginForm.phone, 'login')
    
    if (response.code === 0) {
      // 开始倒计时
      startCountdown()
    } else {
      errorMessage.value = response.msg || '发送验证码失败'
    }
  } catch (error: any) {
    console.error('发送验证码失败:', error)
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(error, {
      operation: '发送验证码',
      component: 'Login'
    }, true) // 静默模式
    errorMessage.value = errorCode.message + (errorCode.action ? `
${errorCode.action}` : '')
  }
}

// 倒计时功能
const startCountdown = (): void => {
  isCountingDown.value = true
  countdown.value = 60
  countdownText.value = `${countdown.value}s后重新获取`
  
  const timer = setInterval(() => {
    countdown.value--
    if (countdown.value > 0) {
      countdownText.value = `${countdown.value}s后重新获取`
    } else {
      clearInterval(timer)
      isCountingDown.value = false
      countdownText.value = '获取验证码'
    }
  }, 1000)
}

// 登录处理
const handleLogin = async (): Promise<void> => {
  // 清除之前的错误信息
  errorMessage.value = ''
  
  // 表单验证
  if (!loginForm.phone) {
    errorMessage.value = '请输入手机号'
    return
  }

  // 手机号格式验证
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(loginForm.phone)) {
    errorMessage.value = ERROR_CODES.VALIDATION_PHONE_INVALID.message
    return
  }

  // 根据登录类型进行不同的验证
  if (loginType.value === 'password') {
    if (!loginForm.password) {
      errorMessage.value = '请输入密码'
      return
    }
    
    // 密码长度验证
    if (loginForm.password.length < 8) {
      const errorCode = ERROR_CODES.VALIDATION_PASSWORD_TOO_SHORT
      errorMessage.value = errorCode.message
      return
    }
  } else if (loginType.value === 'sms') {
    if (!loginForm.verificationCode) {
      errorMessage.value = '请输入验证码'
      return
    }
    
    // 验证码格式验证
    if (!/^\d{6}$/.test(loginForm.verificationCode)) {
      errorMessage.value = '请输入6位数字验证码'
      return
    }
  }

  isLoading.value = true

  try {
    let response
    
    const operation = loginType.value === 'password' ? '密码登录' : '短信登录'
    
    if (loginType.value === 'password') {
      // 密码登录
      response = await userService.login(loginForm.phone, loginForm.password)
    } else {
      // 短信登录
      response = await userService.msgLogin(loginForm.phone, loginForm.verificationCode)
    }
    
    // 登录成功
    if (response.code === 0) {
      // 处理记住我功能（仅密码登录）
      if (loginType.value === 'password' && loginForm.rememberMe) {
        localStorage.setItem('rememberMe', 'true')
        localStorage.setItem('savedPhone', loginForm.phone)
      } else if (loginType.value === 'password') {
        localStorage.removeItem('rememberMe')
        localStorage.removeItem('savedPhone')
      }
      
      // 重置重试次数
      enhancedErrorHandler.resetRetry(operation)
      
      // 🎯 获取用户信息，更新导航栏
      try {
        await userService.getUserInfo()
        console.log('[Login] ✅ 用户信息已更新')
      } catch (error) {
        console.error('[Login] ⚠️ 获取用户信息失败，但继续跳转:', error)
        // 即使获取用户信息失败也继续跳转，避免阻塞登录流程
      }
      
      // 🎯 检查是否有重定向目标
      let redirectPath = localStorage.getItem('redirect_after_login')
      let targetPath = '/dashboard' // 默认跳转到 dashboard
      
      if (redirectPath) {
        localStorage.removeItem('redirect_after_login')
        // 如果重定向目标是根路径或登录页,则跳转到 dashboard
        if (redirectPath === '/' || redirectPath === '/login') {
          targetPath = '/dashboard'
        } else {
          targetPath = redirectPath
        }
      }
      
      console.log('[Login] 准备跳转到:', targetPath)
      console.log('[Login] 当前路由:', router.currentRoute.value.path)
      
      // 先设置 isLoading 为 false,避免阻塞
      isLoading.value = false
      
      // 使用 nextTick 确保在 DOM 更新后再跳转
      await nextTick()
      
      // 尝试路由跳转
      try {
        const result = await router.push(targetPath)
        console.log('[Login] router.push 返回:', result)
        
        // 如果路由跳转失败,使用强制跳转
        if (result && typeof result === 'object' && 'type' in result) {
          console.warn('[Login] 路由跳转被阻止,使用 window.location 强制跳转')
          window.location.href = targetPath
        } else {
          console.log('[Login] ✅ 路由跳转完成')
        }
      } catch (error) {
        console.error('[Login] 路由跳转失败:', error)
        // 降级方案:强制刷新跳转
        window.location.href = targetPath
      }
      
      return // 提前返回,避免 finally 块再次设置 isLoading
    } else {
      // 业务错误 - 使用错误码映射(静默模式,不显示Toast)
      console.log('[Login] 登录失败,后端返回:', response)
      
      const errorContext = {
        operation,
        component: 'Login',
        metadata: {
          loginType: loginType.value,
          phone: loginForm.phone,
          responseCode: response.code
        }
      }
      
      // 通过错误消息获取标准化的错误码(静默模式)
      const errorCode = enhancedErrorHandler.handleBusinessError(
        new Error(response.msg || '登录失败'),
        errorContext,
        true  // 静默模式,不显示Toast
      )
      
      // 使用映射后的友好错误提示
      errorMessage.value = errorCode.message
    }
  } catch (error: any) {
    console.error('[Login] 登录失败(catch):', error)
    
    // 使用增强错误处理器
    const errorContext = {
      operation: loginType.value === 'password' ? '密码登录' : '短信登录',
      component: 'Login',
      metadata: {
        loginType: loginType.value,
        phone: loginForm.phone,
        errorCode: error.code
      }
    }
    
    // 根据错误类型选择处理方法(但不显示Toast,只在表单中显示)
    let errorCode
    if (error.businessError) {
      // 业务错误
      errorCode = enhancedErrorHandler.handleValidationError(error, errorContext)
    } else {
      // 网络错误或其他错误
      errorCode = enhancedErrorHandler.handleNetworkError(error, errorContext)
    }
    
    // 在表单中显示错误信息
    errorMessage.value = errorCode.message
    
    // 如果可重试且未超过最大重试次数,显示重试提示
    if (errorCode.retryable && enhancedErrorHandler.canRetry(errorContext.operation)) {
      const retryCount = enhancedErrorHandler.getRetryCount(errorContext.operation)
      console.log(`[Login] 可重试 (${retryCount}/3)`)
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: stretch;
  padding: 0;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf3 100%);
}

/* 左侧品牌展示区 */
.brand-section {
  flex: 1;
  background: linear-gradient(135deg, #BA8FFF 0%, #FF8DC7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px;
  position: relative;
  overflow: hidden;
}

.brand-section::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
  animation: rotate 20s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.brand-content {
  position: relative;
  z-index: 2;
  max-width: 500px;
  width: 100%;
}

.brand-logo {
  text-align: center;
  margin-bottom: 50px;
}

.logo-icon {
  display: inline-block;
  animation: float 3s ease-in-out infinite;
  filter: drop-shadow(0 10px 30px rgba(0,0,0,0.2));
}

.brand-name {
  font-size: 56px;
  font-weight: 700;
  color: white;
  margin: 24px 0 12px;
  text-shadow: 0 4px 20px rgba(0,0,0,0.1);
  letter-spacing: 2px;
}

.brand-slogan {
  font-size: 18px;
  color: rgba(255,255,255,0.9);
  font-weight: 300;
  letter-spacing: 4px;
}

.features-list {
  display: grid;
  gap: 20px;
  margin-top: 40px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(255,255,255,0.15);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.2);
  transition: all 0.3s ease;
  cursor: default;
}

.feature-item:hover {
  background: rgba(255,255,255,0.25);
  transform: translateX(10px);
}

.feature-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.2);
  border-radius: 12px;
  color: white;
  flex-shrink: 0;
}

.feature-text h3 {
  font-size: 18px;
  font-weight: 600;
  color: white;
  margin: 0 0 4px;
}

.feature-text p {
  font-size: 14px;
  color: rgba(255,255,255,0.8);
  margin: 0;
}

.brand-footer {
  margin-top: 60px;
  text-align: center;
}

.brand-desc {
  font-size: 16px;
  color: rgba(255,255,255,0.7);
  font-style: italic;
  margin: 0;
}

/* 右侧登录区 */
.login-card {
  width: 480px;
  max-width: 480px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 60px 50px;
  background: white;
  box-shadow: -10px 0 50px rgba(0,0,0,0.08);
  position: relative;
  z-index: 2;
  border-radius: 0;
}

/* 登录头部优化 */
.login-header {
  text-align: center;
  margin-bottom: 40px;
  padding-top: 20px;
}

.login-header .title {
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 12px;
  background: linear-gradient(135deg, #BA8FFF, #FF8DC7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.login-header .subtitle {
  font-size: 15px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 400;
}

.login-form {
  margin-bottom: 24px;
}

/* 登录方式切换标签 */
.login-tabs {
  display: flex;
  margin-bottom: 24px;
  border-radius: 8px;
  background-color: var(--gray-light);
  padding: 4px;
}

.tab-button {
  flex: 1;
  padding: 12px 16px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.tab-button.active {
  background: white;
  color: var(--primary-purple);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.tab-button:hover:not(.active) {
  color: var(--text-primary);
}

/* 验证码输入框样式 */
.verification-input-wrapper {
  position: relative;
  display: flex;
  gap: 12px;
}

.verification-input {
  flex: 1;
}

.verification-btn {
  padding: 12px 16px;
  border: 1px solid var(--primary-purple);
  background: transparent;
  color: var(--primary-purple);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  min-width: 120px;
}

.verification-btn:hover:not(:disabled) {
  background: var(--primary-purple);
  color: white;
}

.verification-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: var(--gray-light);
  border-color: var(--gray);
  color: var(--text-secondary);
}

.error-message {
  background-color: #fee;
  color: #c53030;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #fed7d7;
  margin-bottom: 16px;
  font-size: 14px;
  text-align: center;
}

.password-input-wrapper {
  position: relative;
}

.password-input-wrapper input[type="password"]::-ms-reveal,
.password-input-wrapper input[type="password"]::-ms-clear {
  display: none;
}

.password-input-wrapper input[type="password"]::-webkit-credentials-auto-fill-button,
.password-input-wrapper input[type="password"]::-webkit-contacts-auto-fill-button {
  visibility: hidden;
  pointer-events: none;
  position: absolute;
  right: 0;
}

.password-toggle {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 5px;
  transition: color 0.3s ease;
  z-index: 10;
}

.password-toggle:hover {
  color: var(--primary-purple);
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-secondary);
}

.checkbox-wrapper input[type="checkbox"] {
  display: none;
}

.checkmark {
  width: 18px;
  height: 18px;
  border: 2px solid var(--gray);
  border-radius: 4px;
  margin-right: 8px;
  position: relative;
  transition: all 0.3s ease;
}

.checkbox-wrapper input[type="checkbox"]:checked + .checkmark {
  background: var(--primary-purple);
  border-color: var(--primary-purple);
}

.checkbox-wrapper input[type="checkbox"]:checked + .checkmark::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 2px;
  width: 4px;
  height: 8px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.login-btn {
  width: 100%;
  margin-bottom: 24px;
  position: relative;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid transparent;
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-right: 8px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.register-link {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.register-link .link {
  margin-left: 8px;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .brand-section {
    display: none;
  }

  .login-container {
    justify-content: center;
    align-items: flex-start;
    padding: 60px 20px 20px;
    background: linear-gradient(135deg, #BA8FFF 0%, #FF8DC7 100%);
  }

  .login-card {
    width: 100%;
    max-width: 420px;
    min-height: auto;
    border-radius: 16px;
    padding: 28px 30px 32px;
  }

  /* 在移动端显示简化的品牌信息 */
  .login-card::before {
    content: '小玄智能平台';
    display: block;
    text-align: center;
    font-size: 28px;
    font-weight: 700;
    background: linear-gradient(135deg, #BA8FFF, #FF8DC7);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 4px;
  }
  
  .login-header {
    margin-bottom: 32px;
    padding-top: 0;
  }
  
  .login-header .subtitle {
    font-size: 14px;
    margin-top: 0;
  }

  .login-card::after {
    content: 'Make some fun！';
    display: block;
    text-align: center;
    font-size: 12px;
    color: #999;
    margin-bottom: 24px;
    letter-spacing: 2px;
  }
}

@media (max-width: 480px) {
  .login-card {
    max-width: 100%;
    padding: 30px 20px;
  }

  .verification-input-wrapper {
    flex-direction: column;
    gap: 8px;
  }

  .verification-btn {
    width: 100%;
  }
}

/* ICP备案号 */
.icp-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  z-index: 1;
  font-size: 12px;
}

.icp-link {
  color: rgba(0, 0, 0, 0.35);
  text-decoration: none;
  transition: all 0.3s ease;
  padding: 5px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(5px);
}

.icp-link:hover {
  color: rgba(0, 0, 0, 0.6);
  background: rgba(255, 255, 255, 0.5);
  transform: translateY(-1px);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .icp-footer {
    font-size: 11px;
    height: 36px;
  }
  
  .icp-link {
    font-size: 10px;
  }
}
</style>