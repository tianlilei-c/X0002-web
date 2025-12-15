<template>
  <div class="register-container">
    <div class="register-card card">
      <!-- 标题 -->
      <h1 class="title">创建账户</h1>
      <p class="subtitle">请使用手机号注册新账户</p>

      <!-- 注册表单 -->
      <form @submit.prevent="() => handleRegister()" class="register-form">
        <div class="form-group">
          <label class="form-label">手机号</label>
          <input
            v-model="registerForm.phone"
            type="tel"
            class="form-input"
            placeholder="请输入手机号"
            maxlength="11"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">用户名</label>
          <input
            v-model="registerForm.username"
            type="text"
            class="form-input"
            placeholder="请输入用户名（2-20位）"
            minlength="2"
            maxlength="20"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">性别</label>
          <div class="custom-select-wrapper" @click.stop>
            <div 
              class="custom-select"
              :class="{ 'is-open': genderDropdownOpen, 'is-selected': registerForm.gender }"
              @click="toggleGenderDropdown"
            >
              <span class="selected-text" :class="{ 'placeholder': !registerForm.gender }">
                {{ registerForm.gender ? genderOptions.find(opt => opt.value === registerForm.gender)?.label : '请选择性别' }}
              </span>
              <svg class="dropdown-arrow" :class="{ 'is-open': genderDropdownOpen }" width="16" height="10" viewBox="0 0 16 10" fill="none">
                <path d="M2 2L8 8L14 2" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <transition name="dropdown">
              <div v-if="genderDropdownOpen" class="custom-options">
                <div 
                  v-for="option in genderOptions" 
                  :key="option.value"
                  class="custom-option"
                  :class="{ 'is-selected': registerForm.gender === option.value }"
                  @click="selectGender(option.value)"
                >
                  <span class="option-icon">{{ option.icon }}</span>
                  <span class="option-text">{{ option.label }}</span>
                  <svg v-if="registerForm.gender === option.value" class="check-icon" width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
              </div>
            </transition>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">验证码</label>
          <div class="verification-input-wrapper">
            <input
              v-model="registerForm.verificationCode"
              type="text"
              class="form-input verification-input"
              placeholder="请输入验证码"
              maxlength="6"
              required
            />
            <button
              type="button"
              class="btn btn-outline verification-btn"
              @click="sendVerificationCode"
              :disabled="isCodeSending || countdown > 0"
            >
              {{ countdown > 0 ? `${countdown}s` : (isCodeSending ? '发送中...' : '获取验证码') }}
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">设置密码</label>
          <div class="password-input-wrapper">
            <input
              v-model="registerForm.password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请设置密码（8-20位）"
              minlength="8"
              maxlength="20"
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
          <div class="password-hint">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>密码必须至少8个字符，建议包含大小写字母、数字和特殊符号</span>
          </div>
          <div class="password-strength">
            <div class="strength-bar">
              <div class="strength-fill" :class="passwordStrengthClass"></div>
            </div>
            <span class="strength-text">{{ passwordStrengthText }}</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">确认密码</label>
          <div class="password-input-wrapper">
            <input
              v-model="registerForm.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请再次输入密码"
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
        </div>

        <div class="form-group">
          <label class="checkbox-wrapper">
            <input v-model="registerForm.agreeTerms" type="checkbox" required />
            <span class="checkmark"></span>
            我已阅读并同意
            <a href="#" class="link" @click.prevent="showPolicyModal('user')">《用户协议》</a>
            和
            <a href="#" class="link" @click.prevent="showPolicyModal('privacy')">《隐私政策》</a>
          </label>
        </div>

        <!-- 错误信息显示 -->
        <div v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>

        <button type="submit" class="btn btn-primary register-btn" :disabled="isLoading">
          <span v-if="isLoading" class="loading-spinner"></span>
          {{ isLoading ? '注册中...' : '注册' }}
        </button>
      </form>

      <!-- 登录链接 -->
      <div class="login-link">
        <span>已有账户？</span>
        <router-link to="/login" class="link">立即登录</router-link>
      </div>
    </div>

    <!-- 装饰元素 -->
    <div class="decoration-elements">
      <div class="floating-shape shape-1"></div>
      <div class="floating-shape shape-2"></div>
      <div class="floating-shape shape-3"></div>
    </div>

    <!-- 协议/政策弹窗 -->
    <div v-if="policyModalVisible" class="modal-overlay" @mousedown="handlePolicyOverlayMouseDown" @click="handlePolicyOverlayClick">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ policyModalTitle }}</h2>
          <button class="close-btn" @click="closePolicyModal">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="modal-body" v-html="policyContent"></div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="closePolicyModal">我已阅读</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { userService } from '@/api/userService.js'
import { marked } from 'marked'

const router = useRouter()
const isLoading = ref(false)
const isCodeSending = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const countdown = ref(0)
const errorMessage = ref('')
let countdownTimer: NodeJS.Timeout | null = null

// 政策弹窗相关
const policyModalVisible = ref(false)
let isMouseDownOnPolicyOverlay = false
const policyModalTitle = ref('')
const policyContent = ref('')

const registerForm = reactive({
  phone: '',
  username: '',
  gender: '',
  verificationCode: '',
  password: '',
  confirmPassword: '',
  agreeTerms: false
})

// 性别选择
const genderDropdownOpen = ref(false)
const genderOptions = [
  { value: '男', label: '男', icon: '♂' },
  { value: '女', label: '女', icon: '♀' }
]

// 切换性别下拉框
function toggleGenderDropdown() {
  genderDropdownOpen.value = !genderDropdownOpen.value
}

// 选择性别
function selectGender(value: string) {
  registerForm.gender = value
  genderDropdownOpen.value = false
}

// 点击外部关闭下拉框
function handleClickOutside(event) {
  const target = event.target
  if (!target.closest('.custom-select-wrapper')) {
    genderDropdownOpen.value = false
  }
}

// 添加全局点击监听
import { onMounted } from 'vue'
onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

// 密码强度计算
const passwordStrength = computed(() => {
  const password = registerForm.password
  if (!password) return 0
  
  let strength = 0
  if (password.length >= 8) strength++
  if (password.length >= 10) strength++
  if (/[A-Z]/.test(password)) strength++
  if (/[a-z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^A-Za-z0-9]/.test(password)) strength++
  
  return Math.min(strength, 4)
})

const passwordStrengthClass = computed(() => {
  const strength = passwordStrength.value
  if (strength <= 1) return 'weak'
  if (strength <= 2) return 'medium'
  if (strength <= 3) return 'good'
  return 'strong'
})

const passwordStrengthText = computed(() => {
  const strength = passwordStrength.value
  if (strength <= 1) return '弱'
  if (strength <= 2) return '中等'
  if (strength <= 3) return '良好'
  return '强'
})

// 发送验证码
const sendVerificationCode = async () => {
  // 清除之前的错误信息
  errorMessage.value = ''
  
  // 验证手机号
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(registerForm.phone)) {
    errorMessage.value = '请输入正确的手机号格式'
    return
  }

  isCodeSending.value = true

  try {
    // 调用真实API发送验证码
    const response = await userService.getMessageCode(registerForm.phone, 'register')
    
    if (response.code === 0) {
      console.log('发送验证码到:', registerForm.phone)
      
      // 开始倒计时
      countdown.value = 60
      countdownTimer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(countdownTimer)
        }
      }, 1000)
    } else {
      errorMessage.value = response.msg || '发送验证码失败'
    }
    
  } catch (error) {
    console.error('发送验证码失败:', error)
    
    // 根据错误类型显示不同的错误信息
    if (error.message.includes('网络')) {
      errorMessage.value = '网络连接失败，请检查网络设置'
    } else if (error.message.includes('超时')) {
      errorMessage.value = '请求超时，请重试'
    } else {
      errorMessage.value = error.message || '发送验证码失败，请稍后重试'
    }
  } finally {
    isCodeSending.value = false
  }
}

// 处理注册
const handleRegister = async () => {
  // 清除之前的错误信息
  errorMessage.value = ''
  
  // 表单验证
  if (!registerForm.phone || !registerForm.username || !registerForm.gender || !registerForm.verificationCode || 
      !registerForm.password || !registerForm.confirmPassword) {
    errorMessage.value = '请填写完整的注册信息'
    return
  }

  // 性别验证
  if (!registerForm.gender) {
    errorMessage.value = '请选择性别'
    return
  }

  // 手机号格式验证
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(registerForm.phone)) {
    errorMessage.value = '请输入正确的手机号格式'
    return
  }

  // 用户名验证
  if (registerForm.username.length < 2 || registerForm.username.length > 20) {
    errorMessage.value = '用户名长度应为2-20位'
    return
  }

  // 用户名格式验证（只允许中文、英文、数字、下划线）
  const usernameRegex = /^[\u4e00-\u9fa5a-zA-Z0-9_]+$/
  if (!usernameRegex.test(registerForm.username)) {
    errorMessage.value = '用户名只能包含中文、英文、数字和下划线'
    return
  }

  // 验证码验证
  if (registerForm.verificationCode.length !== 6) {
    errorMessage.value = '请输入6位验证码'
    return
  }

  // 密码验证
  if (registerForm.password.length < 8) {
    errorMessage.value = '密码长度不能少于8位'
    return
  }

  // 确认密码验证
  if (registerForm.password !== registerForm.confirmPassword) {
    errorMessage.value = '两次输入的密码不一致'
    return
  }

  // 协议确认
  if (!registerForm.agreeTerms) {
    errorMessage.value = '请先同意用户协议和隐私政策'
    return
  }

  isLoading.value = true

  try {
    // 调用真实API进行注册
    const response = await userService.register(
      registerForm.phone, 
      registerForm.password, 
      registerForm.verificationCode,
      registerForm.username,
      registerForm.gender
    )
    
    if (response.code === 0) {
      console.log('注册成功:', registerForm.phone)
      
      // 注册成功，跳转到仪表板（因为API会自动登录）
      router.push('/dashboard')
    } else {
      errorMessage.value = response.msg || '注册失败'
    }
    
  } catch (error) {
    console.error('注册失败:', error)
    
    // 根据错误类型显示不同的错误信息
    if (error.message.includes('网络')) {
      errorMessage.value = '网络连接失败，请检查网络设置'
    } else if (error.message.includes('超时')) {
      errorMessage.value = '请求超时，请重试'
    } else if (error.message.includes('验证码')) {
      errorMessage.value = '验证码错误或已过期'
    } else if (error.message.includes('手机号')) {
      errorMessage.value = '该手机号已被注册'
    } else {
      errorMessage.value = error.message || '注册失败，请稍后重试'
    }
  } finally {
    isLoading.value = false
  }
}

// 显示协议/政策弹窗
const showPolicyModal = async (type: string) => {
  policyModalVisible.value = true
  
  if (type === 'user') {
    policyModalTitle.value = '用户协议'
    // 加载用户协议
    try {
      const response = await fetch('/docs/用户协议.md')
      const markdown = await response.text()
      policyContent.value = await marked.parse(markdown) as string
    } catch (error) {
      console.error('加载用户协议失败:', error)
      policyContent.value = '<p>加载失败，请稍后重试</p>'
    }
  } else if (type === 'privacy') {
    policyModalTitle.value = '隐私政策'
    // 加载隐私政策
    try {
      const response = await fetch('/docs/隐私政策.md')
      const markdown = await response.text()
      policyContent.value = await marked.parse(markdown) as string
    } catch (error) {
      console.error('加载隐私政策失败:', error)
      policyContent.value = '<p>加载失败，请稍后重试</p>'
    }
  }
}

// 关闭弹窗
function handlePolicyOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnPolicyOverlay = true
  }
}

function handlePolicyOverlayClick(e: MouseEvent) {
  if (isMouseDownOnPolicyOverlay && e.target === e.currentTarget) {
    closePolicyModal()
  }
  isMouseDownOnPolicyOverlay = false
}

const closePolicyModal = () => {
  policyModalVisible.value = false
}

// 清理定时器和事件监听
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.register-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

.register-card {
  width: 100%;
  max-width: 450px;
  position: relative;
  z-index: 2;
}

.avatar-section {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.avatar {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.register-form {
  margin-bottom: 24px;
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

.verification-input-wrapper {
  display: flex;
  gap: 12px;
  align-items: center;
}

.verification-input {
  flex: 1;
}

.verification-btn {
  white-space: nowrap;
  padding: 12px 16px;
  font-size: 14px;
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

.password-strength {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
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
  width: 25%;
  background: #ff6b6b;
}

.strength-fill.medium {
  width: 50%;
  background: #ffa726;
}

.strength-fill.good {
  width: 75%;
  background: #66bb6a;
}

.strength-fill.strong {
  width: 100%;
  background: #4caf50;
}

.strength-text {
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 30px;
}

.checkbox-wrapper {
  display: flex;
  align-items: flex-start;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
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
  margin-top: 2px;
  flex-shrink: 0;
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

.register-btn {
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

.login-link {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}

.login-link .link {
  margin-left: 8px;
}

/* 装饰元素 */
.decoration-elements {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.floating-shape {
  position: absolute;
  border-radius: 50%;
  opacity: 0.4;
  animation: float-shapes 6s ease-in-out infinite;
}

.shape-1 {
  width: 100px;
  height: 100px;
  background: linear-gradient(45deg, var(--primary-purple-light), var(--secondary-pink-light));
  top: 15%;
  left: 5%;
  animation-delay: 0s;
}

.shape-2 {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, var(--secondary-pink), var(--primary-purple));
  top: 60%;
  right: 8%;
  animation-delay: 2s;
}

.shape-3 {
  width: 80px;
  height: 80px;
  background: linear-gradient(225deg, var(--primary-purple-light), var(--secondary-pink-dark));
  bottom: 20%;
  left: 10%;
  animation-delay: 4s;
}

@keyframes float-shapes {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  33% { transform: translateY(-30px) rotate(120deg); }
  66% { transform: translateY(15px) rotate(240deg); }
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(4px);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background: linear-gradient(160deg, rgba(255,255,255,0.95), rgba(255,255,255,0.90));
  border: 1px solid rgba(255,255,255,0.35);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.2);
  max-width: 800px;
  width: 100%;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.3s ease;
  backdrop-filter: blur(10px);
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 28px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  background: linear-gradient(135deg, var(--primary-purple), var(--secondary-pink));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  color: var(--text-secondary);
  transition: all 0.3s ease;
  border-radius: 8px;
}

.close-btn:hover {
  color: var(--primary-purple);
  background: rgba(186, 143, 255, 0.1);
  transform: rotate(90deg);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 28px;
  line-height: 1.8;
  color: var(--text-primary);
}

/* 美化 Markdown 渲染内容 */
.modal-body :deep(h1) {
  font-size: 28px;
  font-weight: 700;
  margin: 24px 0 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid rgba(186, 143, 255, 0.3);
  background: linear-gradient(135deg, var(--primary-purple), var(--secondary-pink));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.modal-body :deep(h2) {
  font-size: 22px;
  font-weight: 600;
  margin: 20px 0 12px;
  color: var(--primary-purple);
}

.modal-body :deep(h3) {
  font-size: 18px;
  font-weight: 600;
  margin: 16px 0 10px;
  color: var(--text-primary);
}

.modal-body :deep(p) {
  margin: 12px 0;
  text-align: justify;
}

.modal-body :deep(strong) {
  color: var(--primary-purple);
  font-weight: 600;
}

.modal-body :deep(ul),
.modal-body :deep(ol) {
  margin: 12px 0;
  padding-left: 24px;
}

.modal-body :deep(li) {
  margin: 8px 0;
}

.modal-body :deep(a) {
  color: var(--primary-purple);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 0.3s ease;
}

.modal-body :deep(a:hover) {
  border-bottom-color: var(--primary-purple);
}

.modal-body :deep(hr) {
  border: none;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  margin: 24px 0;
}

.modal-body :deep(code) {
  background: rgba(186, 143, 255, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 0.9em;
  color: var(--primary-purple);
}

.modal-body :deep(blockquote) {
  border-left: 4px solid var(--primary-purple);
  padding-left: 16px;
  margin: 16px 0;
  color: var(--text-secondary);
  background: rgba(186, 143, 255, 0.05);
  padding: 12px 16px;
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar {
  width: 8px;
}

.modal-body::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, var(--primary-purple), var(--secondary-pink));
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, var(--primary-purple-dark), var(--secondary-pink-dark));
}

.modal-footer {
  padding: 20px 28px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  display: flex;
  justify-content: flex-end;
}

.modal-footer .btn {
  min-width: 120px;
}

/* 响应式设计 */
/* 自定义性别选择器 */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  width: 100%;
  padding: 12px 44px 12px 16px;
  border: 2px solid var(--gray);
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: space-between;
  user-select: none;
  color: var(--text-primary);
}

.custom-select:hover {
  border-color: rgba(186, 143, 255, 0.4);
  box-shadow: 0 3px 10px rgba(186, 143, 255, 0.12);
  transform: translateY(-1px);
}

.custom-select.is-open {
  border-color: var(--primary-purple);
  background: rgba(250, 247, 255, 0.5);
  box-shadow: 0 0 0 4px rgba(186, 143, 255, 0.12), 0 4px 16px rgba(186, 143, 255, 0.2);
  transform: translateY(0);
}

.custom-select.is-selected {
  border-color: rgba(186, 143, 255, 0.3);
}

.selected-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected-text.placeholder {
  color: #999;
  font-weight: 400;
}

.dropdown-arrow {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  pointer-events: none;
  color: var(--primary-purple);
}

.dropdown-arrow.is-open {
  transform: translateY(-50%) rotate(180deg);
}

.custom-options {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: white;
  border: 2px solid rgba(186, 143, 255, 0.2);
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(186, 143, 255, 0.18);
  overflow: hidden;
  z-index: 100;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.custom-options::-webkit-scrollbar {
  display: none;
}

.custom-option {
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: white;
  border-bottom: 1px solid rgba(186, 143, 255, 0.08);
}

.custom-option:first-child {
  border-radius: 8px 8px 0 0;
}

.custom-option:last-child {
  border-bottom: none;
  border-radius: 0 0 8px 8px;
}

.custom-option.is-selected {
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.12), rgba(255, 179, 230, 0.12));
}

.custom-option:not(.is-selected):hover {
  background: rgba(186, 143, 255, 0.06);
}

.option-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.option-text {
  flex: 1;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.custom-option.is-selected .option-text {
  color: var(--primary-purple);
  font-weight: 600;
}

.check-icon {
  flex-shrink: 0;
  color: var(--primary-purple);
}

/* 下拉动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: top;
}

.dropdown-enter-from {
  opacity: 0;
  transform: scaleY(0.85) translateY(-8px);
}

.dropdown-leave-to {
  opacity: 0;
  transform: scaleY(0.92) translateY(-4px);
}

@media (max-width: 480px) {
  .register-card {
    max-width: 100%;
  }
  
  .verification-input-wrapper {
    flex-direction: column;
    gap: 8px;
  }
  
  .verification-btn {
    width: 100%;
  }
  
  .decoration-elements .floating-shape {
    display: none;
  }

  .modal-content {
    max-width: 100%;
    max-height: 90vh;
    border-radius: 12px;
  }

  .modal-header,
  .modal-body,
  .modal-footer {
    padding: 16px 20px;
  }

  .modal-header h2 {
    font-size: 18px;
  }

  .modal-body :deep(h1) {
    font-size: 22px;
  }

  .modal-body :deep(h2) {
    font-size: 18px;
  }

  .modal-body :deep(h3) {
    font-size: 16px;
  }
}
</style>