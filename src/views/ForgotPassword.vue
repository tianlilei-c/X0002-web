<template>
  <div class="forgot-password-container">
    <div class="forgot-password-card card">
      <!-- 头像装饰 -->
      <div class="avatar-section">
        <div class="avatar">
          <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="30" cy="30" r="30" fill="url(#gradient1)"/>
            <path d="M30 15c-8.284 0-15 6.716-15 15v5h-2c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h34c1.1 0 2-.9 2-2V37c0-1.1-.9-2-2-2h-2v-5c0-8.284-6.716-15-15-15zm0 4c6.065 0 11 4.935 11 11v5H19v-5c0-6.065 4.935-11 11-11z" fill="white" opacity="0.9"/>
            <defs>
              <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#a8d8ea"/>
                <stop offset="100%" style="stop-color:#ffb3ba"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      <!-- 标题 -->
      <h1 class="title">重置密码</h1>
      <p class="subtitle">请输入您的手机号，我们将发送验证码帮助您重置密码</p>

      <!-- 步骤指示器 -->
      <div class="steps-indicator">
        <div class="step" :class="{ active: currentStep >= 1, completed: currentStep > 1 }">
          <div class="step-number">1</div>
          <div class="step-label">验证手机号</div>
        </div>
        <div class="step-line" :class="{ active: currentStep > 1 }"></div>
        <div class="step" :class="{ active: currentStep >= 2, completed: currentStep > 2 }">
          <div class="step-number">2</div>
          <div class="step-label">设置新密码</div>
        </div>
      </div>

      <!-- 步骤1：验证手机号 -->
      <form v-if="currentStep === 1" @submit.prevent="() => handleVerifyPhone()" class="forgot-password-form">
        <div class="form-group">
          <label class="form-label">手机号</label>
          <input
            v-model="forgotPasswordForm.phone"
            type="tel"
            class="form-input"
            placeholder="请输入手机号"
            maxlength="11"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">验证码</label>
          <div class="verification-input-wrapper">
            <input
              v-model="forgotPasswordForm.verificationCode"
              type="text"
              class="form-input verification-input"
              placeholder="请输入验证码"
              maxlength="6"
              required
            />
            <button
              type="button"
              class="verification-btn"
              :disabled="isCountingDown || !forgotPasswordForm.phone"
              @click="sendVerificationCode"
            >
              {{ countdownText }}
            </button>
          </div>
          <div class="password-hint">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>密码至少8个字符，建议包含大小写字母、数字</span>
          </div>
        </div>

        <!-- 错误信息显示 -->
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary next-btn" :disabled="isLoading">
          <span v-if="isLoading" class="loading-spinner"></span>
          {{ isLoading ? '验证中...' : '下一步' }}
        </button>
      </form>

      <!-- 步骤2：设置新密码 -->
      <form v-if="currentStep === 2" @submit.prevent="() => handleResetPassword()" class="forgot-password-form">
        <div class="form-group">
          <label class="form-label">新密码</label>
          <div class="password-input-wrapper">
            <input
              v-model="forgotPasswordForm.newPassword"
              :type="showNewPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请输入新密码"
              required
            />
            <button
              type="button"
              class="password-toggle"
              @click="showNewPassword = !showNewPassword"
            >
              <svg v-if="showNewPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
          <div class="password-hint">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>密码至少8个字符，建议包含大小写字母、数字</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">确认新密码</label>
          <div class="password-input-wrapper">
            <input
              v-model="forgotPasswordForm.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请再次输入新密码"
              required
            />
            <button
              type="button"
              class="password-toggle"
              @click="showConfirmPassword = !showConfirmPassword"
            >
              <svg v-if="showConfirmPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
              <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
          <div class="password-hint">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>密码至少8个字符，建议包含大小写字母、数字</span>
          </div>
        </div>

        <!-- 密码强度提示 -->
        <div class="password-strength">
          <div class="strength-label">密码强度：</div>
          <div class="strength-bar">
            <div class="strength-fill" :class="passwordStrengthClass"></div>
          </div>
          <div class="strength-text" :class="passwordStrengthClass">{{ passwordStrengthText }}</div>
        </div>

        <!-- 错误信息显示 -->
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-outline back-btn" @click="goBack">
            返回上一步
          </button>
          <button type="submit" class="btn btn-primary reset-btn" :disabled="isLoading || !isPasswordValid">
            <span v-if="isLoading" class="loading-spinner"></span>
            {{ isLoading ? '重置中...' : '重置密码' }}
          </button>
        </div>
      </form>

      <!-- 成功页面 -->
      <div v-if="currentStep === 3" class="success-section">
        <div class="success-icon">
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="40" cy="40" r="40" fill="url(#successGradient)"/>
            <path d="M25 40l10 10 20-20" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <defs>
              <linearGradient id="successGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#4ade80"/>
                <stop offset="100%" style="stop-color:#22c55e"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h2 class="success-title">密码重置成功！</h2>
        <p class="success-message">您的密码已成功重置，请使用新密码登录</p>
        <button class="btn btn-primary" @click="goToLogin">
          返回登录
        </button>
      </div>

      <!-- 返回登录链接 -->
      <div v-if="currentStep < 3" class="login-link">
        <span>想起密码了？</span>
        <router-link to="/login" class="link">返回登录</router-link>
      </div>
    </div>

    <!-- 装饰元素 -->
    <div class="decoration-dots">
      <div class="dot dot-1"></div>
      <div class="dot dot-2"></div>
      <div class="dot dot-3"></div>
      <div class="dot dot-4"></div>
      <div class="dot dot-5"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { userService } from '@/api/userService'

// 定义忘记密码表单接口
interface ForgotPasswordForm {
  phone: string
  verificationCode: string
  newPassword: string
  confirmPassword: string
}

const router = useRouter()

// 响应式数据
const currentStep = ref<number>(1)
const isLoading = ref<boolean>(false)
const showNewPassword = ref<boolean>(false)
const showConfirmPassword = ref<boolean>(false)
const errorMessage = ref<string>('')
const isCountingDown = ref<boolean>(false)
const countdown = ref<number>(60)
const countdownText = ref<string>('获取验证码')

// 表单数据
const forgotPasswordForm = reactive<ForgotPasswordForm>({
  phone: '',
  verificationCode: '',
  newPassword: '',
  confirmPassword: ''
})

// 密码强度计算
const passwordStrength = computed(() => {
  const password = forgotPasswordForm.newPassword
  if (!password) return 0
  
  let strength = 0
  if (password.length >= 8) strength++
  if (/[a-z]/.test(password)) strength++
  if (/[A-Z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^A-Za-z0-9]/.test(password)) strength++
  
  return strength
})

const passwordStrengthClass = computed(() => {
  const strength = passwordStrength.value
  if (strength <= 1) return 'weak'
  if (strength <= 3) return 'medium'
  return 'strong'
})

const passwordStrengthText = computed(() => {
  const strength = passwordStrength.value
  if (strength <= 1) return '弱'
  if (strength <= 3) return '中等'
  return '强'
})

// 密码验证
const isPasswordValid = computed(() => {
  return forgotPasswordForm.newPassword.length >= 8 && 
         forgotPasswordForm.newPassword === forgotPasswordForm.confirmPassword
})

// 发送验证码
const sendVerificationCode = async (): Promise<void> => {
  if (!forgotPasswordForm.phone) {
    errorMessage.value = '请输入手机号'
    return
  }

  if (!/^1[3-9]\d{9}$/.test(forgotPasswordForm.phone)) {
    errorMessage.value = '请输入正确的手机号'
    return
  }

  try {
    isCountingDown.value = true
    countdown.value = 60
    
    // 发送验证码 - 使用 'change_pwd' 类型
    await userService.getMessageCode(forgotPasswordForm.phone, 'change_pwd')
    
    // 开始倒计时
    const timer = setInterval(() => {
      countdown.value--
      countdownText.value = `${countdown.value}秒后重发`
      
      if (countdown.value <= 0) {
        clearInterval(timer)
        isCountingDown.value = false
        countdownText.value = '获取验证码'
      }
    }, 1000)
    
    errorMessage.value = ''
  } catch (error: any) {
    console.error('发送验证码失败:', error)
    isCountingDown.value = false
    countdownText.value = '获取验证码'
    
    if (error.message.includes('网络')) {
      errorMessage.value = '网络连接失败，请检查网络设置'
    } else {
      errorMessage.value = error.message || '发送验证码失败，请重试'
    }
  }
}

// 验证手机号
const handleVerifyPhone = async (): Promise<void> => {
  if (!forgotPasswordForm.phone || !forgotPasswordForm.verificationCode) {
    errorMessage.value = '请填写完整信息'
    return
  }

  if (!/^1[3-9]\d{9}$/.test(forgotPasswordForm.phone)) {
    errorMessage.value = '请输入正确的手机号'
    return
  }

  if (forgotPasswordForm.verificationCode.length !== 6) {
    errorMessage.value = '请输入6位验证码'
    return
  }

  // 验证码验证通过，进入下一步
  currentStep.value = 2
  errorMessage.value = ''
}

// 重置密码
const handleResetPassword = async (): Promise<void> => {
  if (!forgotPasswordForm.newPassword || !forgotPasswordForm.confirmPassword) {
    errorMessage.value = '请填写完整信息'
    return
  }

  if (forgotPasswordForm.newPassword.length < 8) {
    errorMessage.value = '密码长度至少8位'
    return
  }

  if (forgotPasswordForm.newPassword !== forgotPasswordForm.confirmPassword) {
    errorMessage.value = '两次输入的密码不一致'
    return
  }

  isLoading.value = true

  try {
    const response = await userService.changePassword(
      forgotPasswordForm.phone,
      forgotPasswordForm.verificationCode,
      forgotPasswordForm.newPassword
    )

    if (response.code === 0) {
      currentStep.value = 3
      errorMessage.value = ''
    } else {
      errorMessage.value = response.msg || '密码重置失败'
    }
  } catch (error: any) {
    console.error('重置密码失败:', error)
    
    if (error.message.includes('网络')) {
      errorMessage.value = '网络连接失败，请检查网络设置'
    } else if (error.message.includes('验证码')) {
      errorMessage.value = '验证码错误或已过期'
    } else {
      errorMessage.value = error.message || '密码重置失败，请重试'
    }
  } finally {
    isLoading.value = false
  }
}

// 返回上一步
const goBack = (): void => {
  currentStep.value = 1
  errorMessage.value = ''
}

// 返回登录页面
const goToLogin = (): void => {
  router.push('/login')
}
</script>

<style scoped>
.forgot-password-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

.forgot-password-card {
  width: 100%;
  max-width: 480px;
  position: relative;
  z-index: 2;
}

.avatar-section {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.avatar {
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

/* 步骤指示器 */
.steps-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
  padding: 0 20px;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.step-number {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--gray);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  transition: all 0.3s ease;
}

.step.active .step-number {
  background: var(--primary-purple);
  color: white;
}

.step.completed .step-number {
  background: var(--secondary-pink);
  color: white;
}

.step-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-align: center;
  transition: all 0.3s ease;
}

.step.active .step-label {
  color: var(--primary-purple);
  font-weight: 500;
}

.step-line {
  width: 60px;
  height: 2px;
  background: var(--gray);
  margin: 0 16px;
  transition: all 0.3s ease;
}

.step-line.active {
  background: var(--primary-purple);
}

.forgot-password-form {
  margin-bottom: 24px;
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

/* 密码强度指示器 */
.password-strength {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.strength-label {
  font-size: 14px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.strength-bar {
  flex: 1;
  height: 4px;
  background: var(--gray);
  border-radius: 2px;
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  transition: all 0.3s ease;
  border-radius: 2px;
}

.strength-fill.weak {
  width: 33%;
  background: #ef4444;
}

.strength-fill.medium {
  width: 66%;
  background: #f59e0b;
}

.strength-fill.strong {
  width: 100%;
  background: #10b981;
}

.strength-text {
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.strength-text.weak {
  color: #ef4444;
}

.strength-text.medium {
  color: #f59e0b;
}

.strength-text.strong {
  color: #10b981;
}

.password-hint {
  margin-top: 8px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 8px 12px;
  background: #f0f9ff;
  border-left: 3px solid #3b82f6;
  border-radius: 4px;
  font-size: 12px;
  color: #1e40af;
  line-height: 1.5;
}

.password-hint svg {
  flex-shrink: 0;
  margin-top: 2px;
  stroke: #3b82f6;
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

.form-actions {
  display: flex;
  gap: 12px;
}

.back-btn {
  flex: 1;
}

.reset-btn {
  flex: 2;
}

.next-btn {
  width: 100%;
  margin-bottom: 24px;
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

/* 成功页面样式 */
.success-section {
  text-align: center;
  padding: 20px 0;
}

.success-icon {
  margin-bottom: 24px;
  animation: bounce 0.6s ease-out;
}

@keyframes bounce {
  0% { transform: scale(0.3); opacity: 0; }
  50% { transform: scale(1.05); }
  70% { transform: scale(0.9); }
  100% { transform: scale(1); opacity: 1; }
}

.success-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.success-message {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 32px;
  line-height: 1.5;
}

.login-link {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}

.login-link .link {
  margin-left: 8px;
}

/* 装饰元素 */
.decoration-dots {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.dot {
  position: absolute;
  border-radius: 50%;
  opacity: 0.6;
  animation: float-dots 4s ease-in-out infinite;
}

.dot-1 {
  width: 60px;
  height: 60px;
  background: var(--secondary-pink-light);
  top: 10%;
  left: 10%;
  animation-delay: 0s;
}

.dot-2 {
  width: 40px;
  height: 40px;
  background: var(--primary-purple-light);
  top: 20%;
  right: 15%;
  animation-delay: 1s;
}

.dot-3 {
  width: 80px;
  height: 80px;
  background: var(--secondary-pink);
  bottom: 15%;
  left: 8%;
  animation-delay: 2s;
}

.dot-4 {
  width: 50px;
  height: 50px;
  background: var(--primary-purple);
  bottom: 25%;
  right: 10%;
  animation-delay: 0.5s;
}

.dot-5 {
  width: 30px;
  height: 30px;
  background: var(--secondary-pink-dark);
  top: 50%;
  right: 5%;
  animation-delay: 1.5s;
}

@keyframes float-dots {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  33% { transform: translateY(-20px) rotate(120deg); }
  66% { transform: translateY(10px) rotate(240deg); }
}

/* 响应式设计 */
@media (max-width: 480px) {
  .forgot-password-card {
    max-width: 100%;
  }
  
  .decoration-dots .dot {
    display: none;
  }
  
  .steps-indicator {
    padding: 0 10px;
  }
  
  .step-line {
    width: 40px;
    margin: 0 8px;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .back-btn,
  .reset-btn {
    flex: none;
  }
}
</style>