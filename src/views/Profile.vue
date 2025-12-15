<template>
  <div class="profile-container">
    <!-- 功能菜单 -->
    <div class="menu-section">
      <div class="menu-group">
        <div class="menu-item" @click="showBasicInfoEdit = true">
          <div class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <div class="menu-content">
            <div class="menu-title">个人信息</div>
            <div class="menu-desc">编辑个人资料</div>
          </div>
          <div class="menu-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </div>
        </div>

        <div class="menu-item" @click="showPasswordChange = true">
          <div class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div class="menu-content">
            <div class="menu-title">修改密码</div>
            <div class="menu-desc">定期修改密码保障安全</div>
          </div>
          <div class="menu-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </div>
        </div>
      </div>

      <div class="menu-group">
        <div class="menu-item" @click="showSettings = true">
          <div class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v6m0 6v6M1 12h6m6 0h6"/>
              <path d="m4.93 4.93 4.24 4.24m5.66 0 4.24-4.24m0 14.14-4.24-4.24m-5.66 0-4.24 4.24"/>
            </svg>
          </div>
          <div class="menu-content">
            <div class="menu-title">设置</div>
            <div class="menu-desc">应用设置与偏好</div>
          </div>
          <div class="menu-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑个人信息弹窗 -->
    <transition name="modal">
      <div v-if="showBasicInfoEdit" class="modal-overlay" @mousedown="handleBasicInfoOverlayMouseDown" @click="handleBasicInfoOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>编辑个人信息</h3>
            <button class="close-btn" @click="showBasicInfoEdit = false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">用户名</label>
              <input 
                v-model="editForm.username"
                type="text" 
                class="form-input"
                placeholder="请输入用户名"
              />
            </div>
            <div class="form-group">
              <label class="form-label">手机号</label>
              <div class="form-static">{{ userInfo.phone || '未绑定' }}</div>
            </div>
            <div class="form-group">
              <label class="form-label">性别</label>
              <div class="form-static">{{ userInfo.gender || '未设置' }}</div>
            </div>
            <div class="form-group">
              <label class="form-label">注册时间</label>
              <div class="form-static">{{ formatDate(userInfo.createdAt) }}</div>
            </div>
            <div class="form-group">
              <label class="form-label">最后登录</label>
              <div class="form-static">{{ formatDate(userInfo.lastLoginTime) }}</div>
            </div>
            <div v-if="editError" class="error-message">
              {{ editError }}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" @click="showBasicInfoEdit = false">取消</button>
            <button class="btn btn-primary" @click="handleBasicInfoSave" :disabled="isSaving">
              <span v-if="isSaving" class="loading-spinner"></span>
              {{ isSaving ? '保存中...' : '保存' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 修改密码弹窗 -->
    <transition name="modal">
      <div v-if="showPasswordChange" class="modal-overlay" @mousedown="handlePasswordOverlayMouseDown" @click="handlePasswordOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>修改密码</h3>
            <button class="close-btn" @click="showPasswordChange = false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">手机号</label>
              <input 
                v-model="pwdForm.phone"
                type="tel" 
                class="form-input"
                placeholder="请输入手机号"
                maxlength="11"
              />
            </div>
            <div class="form-group">
              <label class="form-label">验证码</label>
              <div class="verification-wrapper">
                <input 
                  v-model="pwdForm.verificationCode"
                  type="text" 
                  class="form-input"
                  placeholder="请输入验证码"
                  maxlength="6"
                />
                <button 
                  type="button"
                  class="verification-btn"
                  :disabled="pwdIsCountingDown || !pwdForm.phone"
                  @click="sendPasswordCode"
                >
                  {{ pwdCountdownText }}
                </button>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">新密码</label>
              <input 
                v-model="pwdForm.newPassword"
                type="password" 
                class="form-input"
                placeholder="请输入新密码（至少8位）"
              />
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
              <input 
                v-model="pwdForm.confirmPassword"
                type="password" 
                class="form-input"
                placeholder="请再次输入新密码"
              />
            </div>
            <div v-if="passwordError" class="error-message">
              {{ passwordError }}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" @click="showPasswordChange = false">取消</button>
            <button class="btn btn-primary" @click="handlePasswordChange" :disabled="isLoading">
              <span v-if="isLoading" class="loading-spinner"></span>
              {{ isLoading ? '修改中...' : '确认修改' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 设置弹窗 -->
    <transition name="modal">
      <div v-if="showSettings" class="modal-overlay" @mousedown="handleSettingsOverlayMouseDown" @click="handleSettingsOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>设置</h3>
            <button class="close-btn" @click="showSettings = false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="settings-section">
              <h4 class="settings-title">聊天设置</h4>
              
              <div class="settings-item">
                <div class="settings-item-info">
                  <div class="settings-item-label">AI回复文本自动分段</div>
                  <div class="settings-item-desc">开启后,AI的长文本回复会自动按标点符号分段显示,模拟真人逐句发送</div>
                </div>
                <label class="switch">
                  <input 
                    type="checkbox" 
                    v-model="enableMessageSegment"
                    @change="handleSegmentToggle"
                  >
                  <span class="slider"></span>
                </label>
              </div>
              
              <div class="settings-item">
                <div class="settings-item-info">
                  <div class="settings-item-label">自动语音转文本</div>
                  <div class="settings-item-desc">开启后,收到AI语音消息时自动展开文本内容</div>
                </div>
                <label class="switch">
                  <input 
                    type="checkbox" 
                    v-model="enableAutoVoiceToText"
                    @change="handleAutoVoiceToTextToggle"
                  >
                  <span class="slider"></span>
                </label>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" @click="showSettings = false">完成</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { userService } from '@/api/userService'
import { enhancedErrorHandler } from '@/utils/enhancedErrorHandler'

// 响应式数据
const isLoading = ref(true)

const userInfo = ref({
  username: localStorage.getItem('username') || '用户',
  phone: localStorage.getItem('userPhone') || '',
  gender: localStorage.getItem('gender') || '',
  status: 'active',
  createdAt: '',
  lastLoginTime: new Date().toISOString()
})

const editForm = reactive({
  username: ''
})

const showBasicInfoEdit = ref(false)
const showPasswordChange = ref(false)
const showSettings = ref(false)
const isSaving = ref(false)
const editError = ref('')
const passwordError = ref('')

// 弹窗鼠标按下状态追踪
let isMouseDownOnBasicInfoOverlay = false
let isMouseDownOnPasswordOverlay = false
let isMouseDownOnSettingsOverlay = false

// 🎯 设置项：AI回复文本自动分段
const enableMessageSegment = ref(
  localStorage.getItem('enable_message_segment') === 'true' // 默认关闭
)

// 🎯 设置项：自动语音转文本
const enableAutoVoiceToText = ref(
  localStorage.getItem('enable_auto_voice_to_text') !== 'false' // 默认开启
)

// 修改密码表单
const pwdForm = reactive({
  phone: '',
  verificationCode: '',
  newPassword: '',
  confirmPassword: ''
})

// 验证码倒计时
const pwdIsCountingDown = ref(false)
const pwdCountdown = ref(60)
const pwdCountdownText = ref('获取验证码')

// 格式化日期
const formatDate = (dateString: string): string => {
  if (!dateString) return '暂无记录'
  
  try {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return '暂无记录'
  }
}

// 保存基本信息
// 处理弹窗点击
function handleBasicInfoOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnBasicInfoOverlay = true
  }
}

function handleBasicInfoOverlayClick(e: MouseEvent) {
  if (isMouseDownOnBasicInfoOverlay && e.target === e.currentTarget) {
    showBasicInfoEdit.value = false
  }
  isMouseDownOnBasicInfoOverlay = false
}

function handlePasswordOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnPasswordOverlay = true
  }
}

function handlePasswordOverlayClick(e: MouseEvent) {
  if (isMouseDownOnPasswordOverlay && e.target === e.currentTarget) {
    showPasswordChange.value = false
  }
  isMouseDownOnPasswordOverlay = false
}

function handleSettingsOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnSettingsOverlay = true
  }
}

function handleSettingsOverlayClick(e: MouseEvent) {
  if (isMouseDownOnSettingsOverlay && e.target === e.currentTarget) {
    showSettings.value = false
  }
  isMouseDownOnSettingsOverlay = false
}

const handleBasicInfoSave = async (): Promise<void> => {
  editError.value = ''
  
  if (!editForm.username.trim()) {
    editError.value = '用户名不能为空'
    return
  }

  isSaving.value = true
  
  try {
    const response = await userService.updateUserName(editForm.username)
    
    if (response.code === 0) {
      try {
        const me = await userService.getUserInfo()
        const latestName = (me?.data as any)?.username || editForm.username
        userInfo.value.username = latestName
        if (latestName) {
          localStorage.setItem('username', latestName)
        }
      } catch (e) {
        userInfo.value.username = editForm.username
      }
      showBasicInfoEdit.value = false
      alert('用户名修改成功')
    } else {
      editError.value = response.msg || '修改失败,请重试'
    }
  } catch (error: any) {
    console.error('修改用户名失败:', error)
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(error, {
      operation: '修改用户名',
      component: 'Profile'
    }, true) // 静默模式
    editError.value = errorCode.message + (errorCode.action ? `
${errorCode.action}` : '')
  } finally {
    isSaving.value = false
  }
}

// 🎯 处理AI回复文本自动分段开关
const handleSegmentToggle = () => {
  try {
    localStorage.setItem('enable_message_segment', String(enableMessageSegment.value))
    console.log('AI回复文本自动分段:', enableMessageSegment.value ? '已开启' : '已关闭')
  } catch (e) {
    console.warn('保存设置失败:', e)
  }
}

// 🎯 处理自动语音转文本开关
const handleAutoVoiceToTextToggle = () => {
  try {
    localStorage.setItem('enable_auto_voice_to_text', String(enableAutoVoiceToText.value))
    console.log('自动语音转文本:', enableAutoVoiceToText.value ? '已开启' : '已关闭')
  } catch (e) {
    console.warn('保存设置失败:', e)
  }
}

// 修改密码
const handlePasswordChange = async (): Promise<void> => {
  passwordError.value = ''

  if (!pwdForm.phone || !pwdForm.verificationCode || !pwdForm.newPassword || !pwdForm.confirmPassword) {
    passwordError.value = '请填写完整信息'
    return
  }

  if (!/^1[3-9]\d{9}$/.test(pwdForm.phone)) {
    passwordError.value = '请输入正确的手机号'
    return
  }

  if (!/^\d{6}$/.test(pwdForm.verificationCode)) {
    passwordError.value = '请输入6位验证码'
    return
  }

  if (pwdForm.newPassword.length < 8) {
    passwordError.value = '新密码长度至少8位'
    return
  }

  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    passwordError.value = '两次输入的密码不一致'
    return
  }

  isSaving.value = true

  try {
    const response = await userService.changePassword(
      pwdForm.phone,
      pwdForm.verificationCode,
      pwdForm.newPassword
    )

    if (response.code === 0) {
      showPasswordChange.value = false
      pwdForm.phone = ''
      pwdForm.verificationCode = ''
      pwdForm.newPassword = ''
      pwdForm.confirmPassword = ''
      alert('密码修改成功，请重新登录')

      localStorage.removeItem('isLoggedIn')
      localStorage.removeItem('userPhone')
      window.location.href = '/login'
    } else {
      passwordError.value = response.msg || '修改密码失败,请重试'
    }
  } catch (error: any) {
    console.error('修改密码失败:', error)
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(error, {
      operation: '修改密码',
      component: 'Profile'
    }, true) // 静默模式
    passwordError.value = errorCode.message + (errorCode.action ? `
${errorCode.action}` : '')
  } finally {
    isSaving.value = false
  }
}

// 发送修改密码验证码
const sendPasswordCode = async (): Promise<void> => {
  passwordError.value = ''

  if (!pwdForm.phone) {
    passwordError.value = '请输入手机号'
    return
  }

  if (!/^1[3-9]\d{9}$/.test(pwdForm.phone)) {
    passwordError.value = '请输入正确的手机号'
    return
  }

  try {
    pwdIsCountingDown.value = true
    pwdCountdown.value = 60

    const resp = await userService.getMessageCode(pwdForm.phone, 'change_pwd')
    if (resp?.code !== 0) {
      throw new Error(resp?.msg || '发送验证码失败')
    }

    const timer = setInterval(() => {
      pwdCountdown.value--
      pwdCountdownText.value = `${pwdCountdown.value}s`

      if (pwdCountdown.value <= 0) {
        clearInterval(timer)
        pwdIsCountingDown.value = false
        pwdCountdownText.value = '获取验证码'
      }
    }, 1000)
  } catch (error: any) {
    console.error('发送修改密码验证码失败:', error)
    pwdIsCountingDown.value = false
    pwdCountdownText.value = '获取验证码'
    // 使用增强错误处理
    const errorCode = enhancedErrorHandler.handleBusinessError(error, {
      operation: '获取验证码',
      component: 'Profile'
    }, true) // 静默模式
    passwordError.value = errorCode.message + (errorCode.action ? `
${errorCode.action}` : '')
  }
}

const fetchUserInfo = async (): Promise<void> => {
  // 初始化编辑表单（使用已有的本地数据）
  editForm.username = userInfo.value.username
  
  // 延迟一小段时间后再标记加载完成，避免闪烁
  setTimeout(() => {
    isLoading.value = false
  }, 100)
  
  try {
    // 后台静默更新数据
    const response = await userService.getUserInfo()
    if (response.data) {
      const data = response.data as any
      
      // 更新用户名
      if (data.username && data.username !== userInfo.value.username) {
        userInfo.value.username = data.username
        localStorage.setItem('username', data.username)
        editForm.username = data.username
      }
      
      // 更新手机号
      if (data.phone && data.phone !== userInfo.value.phone) {
        userInfo.value.phone = data.phone
        localStorage.setItem('userPhone', data.phone)
      }
      
      // 更新性别
      if (data.gender) {
        userInfo.value.gender = data.gender
        localStorage.setItem('gender', data.gender)
      }
      
      // 更新注册时间（created_at 是时间戳）
      if (data.created_at) {
        userInfo.value.createdAt = new Date(data.created_at * 1000).toISOString()
      }
      
      // 更新其他字段
      if (data.status) {
        userInfo.value.status = data.status
      }
      if (data.last_login_time) {
        userInfo.value.lastLoginTime = data.last_login_time
      }
    }
  } catch (apiError) {
    console.warn('后台更新用户信息失败:', apiError)
    // 保持使用本地缓存数据，不影响用户体验
  }
}

onMounted(() => {
  fetchUserInfo()
})
</script>

<style scoped>
.profile-container {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background: linear-gradient(180deg, #f5f7fa 0%, #fef5f8 100%);
  padding-bottom: 24px;
  /* GPU加速 */
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-overflow-scrolling: touch;
  border-radius: 20px;
  overflow: hidden;
}

/* 顶部用户卡片 */
.profile-header-card {
  position: relative;
  padding: 32px 20px;
  margin: 16px 16px 16px;
  background: linear-gradient(135deg, #ba8fff 0%, #ba8fff 100%);
  border-radius: 20px;
  box-shadow: 0 8px 24px rgba(255, 153, 204, 0.35);
  overflow: hidden;
}

.profile-info {
  text-align: center;
  position: relative;
  z-index: 1;
}

.username {
  font-size: 26px;
  font-weight: 700;
  color: #fff;
  margin: 0 0 12px 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.user-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.user-meta-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.95);
  background: rgba(255, 255, 255, 0.15);
  padding: 6px 12px;
  border-radius: 20px;
  backdrop-filter: blur(10px);
}

.user-meta-item svg {
  flex-shrink: 0;
  opacity: 0.9;
}

/* 功能菜单 */
.menu-section {
  padding: 16px 16px 0;
}

.menu-group {
  background: white;
  border-radius: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  /* GPU加速 */
  will-change: transform;
  transform: translateZ(0);
  border: 1px solid rgba(255, 153, 204, 0.1);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: all 0.3s ease;
  /* 移动端触控优化 */
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  position: relative;
}

.menu-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(135deg, #ba8fff 0%, #ba8fff 100%);
  transform: scaleY(0);
  transition: transform 0.3s ease;
}

.menu-item:hover::before {
  transform: scaleY(1);
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-item:active {
  background: linear-gradient(90deg, rgba(255, 153, 204, 0.08) 0%, rgba(255, 179, 230, 0.08) 100%);
}

.menu-icon {
  width: 48px;
  height: 48px;
  min-width: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(255, 153, 204, 0.15), rgba(255, 179, 230, 0.15));
  margin-right: 16px;
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.1);
  transition: all 0.3s ease;
}

.menu-item:active .menu-icon {
  transform: scale(0.9);
  box-shadow: 0 1px 4px rgba(255, 153, 204, 0.15);
}

.menu-icon svg {
  width: 24px;
  height: 24px;
  stroke-width: 2;
  color: #ba8fff;
}

.menu-content {
  flex: 1;
  min-width: 0;
}

.menu-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
}

.menu-desc {
  font-size: 13px;
  color: #999;
}

.menu-arrow {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 8px;
}

.menu-arrow svg {
  width: 16px;
  height: 16px;
  stroke-width: 2.5;
  color: #ccc;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 2000;
  /* GPU加速 */
  will-change: opacity;
  transform: translateZ(0);
}

@media (min-width: 769px) {
  .modal-overlay {
    align-items: center;
  }
}

.modal-content {
  background: white;
  width: 100%;
  max-width: 500px;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.15);
  /* GPU加速 */
  will-change: transform;
  transform: translateZ(0);
  backface-visibility: hidden;
}

.modal-content.mobile-friendly {
  border-radius: 20px 20px 0 0;
}

@media (min-width: 769px) {
  .modal-content.mobile-friendly {
    border-radius: 16px;
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.close-btn {
  width: 36px;
  height: 36px;
  min-width: 36px;
  border: none;
  background: rgba(0, 0, 0, 0.05);
  color: #666;
  cursor: pointer;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.close-btn:active {
  background: rgba(0, 0, 0, 0.1);
  transform: scale(0.95);
}

.close-btn svg {
  width: 20px;
  height: 20px;
  stroke-width: 2.5;
}

.modal-body {
  padding: 24px 20px;
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
  border-top: 1px solid #f0f0f0;
}

/* 表单样式 */
.form-group {
  margin-bottom: 20px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 14px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  font-size: 16px;
  color: #333;
  background: #fafafa;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #ba8fff;
  background: white;
  box-shadow: 0 0 0 3px rgba(255, 153, 204, 0.1);
}

.form-static {
  padding: 14px 16px;
  background: #f5f5f5;
  border-radius: 12px;
  font-size: 15px;
  color: #666;
}

.verification-wrapper {
  display: flex;
  gap: 10px;
}

.verification-wrapper .form-input {
  flex: 1;
}

.verification-btn {
  padding: 14px 20px;
  min-width: 110px;
  border: 1px solid #ba8fff;
  background: white;
  color: #ba8fff;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
}

.verification-btn:active:not(:disabled) {
  background: #ba8fff;
  color: white;
  transform: scale(0.95);
}

.verification-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: #ddd;
  color: #999;
}

/* 按钮样式 */
.btn {
  flex: 1;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.btn-outline {
  background: white;
  color: #666;
  border: 1px solid #e0e0e0;
}

.btn-outline:active {
  background: #f5f5f5;
  transform: scale(0.95);
}

.btn-primary {
  background: linear-gradient(135deg, #ba8fff 0%, #ba8fff 100%);
  color: white;
  box-shadow: 0 4px 16px rgba(255, 153, 204, 0.4);
  position: relative;
  overflow: hidden;
}

.btn-primary::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.btn-primary:active:not(:disabled)::before {
  width: 300px;
  height: 300px;
}

.btn-primary:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.3);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 🎯 设置页面样式 */
.settings-section {
  margin-bottom: 24px;
}

.settings-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.settings-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  gap: 16px;
}

.settings-item-info {
  flex: 1;
}

.settings-item-label {
  font-size: 15px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.settings-item-desc {
  font-size: 13px;
  color: #999;
  line-height: 1.5;
}

/* 开关按钮样式 */
.switch {
  position: relative;
  display: inline-block;
  width: 50px;
  height: 28px;
  flex-shrink: 0;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: 0.3s;
  border-radius: 28px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 22px;
  width: 22px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.3s;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

input:checked + .slider {
  background: linear-gradient(135deg, #ba8fff 0%, #ff99cc 100%);
}

input:checked + .slider:before {
  transform: translateX(22px);
}

input:disabled + .slider {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 密码提示 */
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

/* 错误信息 */
.error-message {
  background: #fee;
  color: #c53030;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid #fed7d7;
  margin-top: 16px;
  font-size: 14px;
  text-align: center;
}

/* 加载动画 */
.loading-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 弹窗动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-active .modal-content,
.modal-leave-active .modal-content {
  transition: transform 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-content {
  transform: translateY(100%);
}

.modal-leave-to .modal-content {
  transform: translateY(100%);
}

@media (min-width: 769px) {
  .modal-enter-from .modal-content,
  .modal-leave-to .modal-content {
    transform: translateY(20px) scale(0.95);
  }
}

/* 移动端优化 */
@media (max-width: 768px) {
  .menu-item {
    padding: 14px 16px;
  }

  .menu-icon {
    width: 40px;
    height: 40px;
    min-width: 40px;
    margin-right: 12px;
  }

  .menu-icon svg {
    width: 20px;
    height: 20px;
  }

  .menu-title {
    font-size: 15px;
  }

  .menu-desc {
    font-size: 12px;
  }
}

/* 小屏幕优化 */
@media (max-width: 375px) {
  .profile-header-card {
    margin: 12px;
  }
}
</style>
