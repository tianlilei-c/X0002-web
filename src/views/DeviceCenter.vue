<template>
  <div class="device-center">
    <!-- 顶部统计卡片 -->
    <div class="stats-header">
      <div class="stat-card">
        <div class="stat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
            <line x1="12" y1="18" x2="12" y2="18"/>
          </svg>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ total }}</div>
          <div class="stat-label">已绑定设备</div>
        </div>
      </div>
    </div>

    <!-- 添加设备按钮 -->
    <div class="action-bar">
      <button class="btn btn-primary btn-add" @click="showRegisterModal = true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span>添加新设备</span>
      </button>
    </div>

    <!-- 设备列表 -->
    <div class="devices-section">
      <div class="section-header">
        <h3 class="section-title">我的设备</h3>
        <button class="btn-refresh" @click="fetchDevices" :disabled="listLoading">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" :class="{ spinning: listLoading }">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>

      <!-- 加载状态 -->
      <div v-if="listLoading && !devices.length" class="loading-state">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <!-- 错误状态 -->
      <div v-else-if="listError" class="error-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12" y2="16"/>
        </svg>
        <p>{{ listError }}</p>
        <button class="btn btn-outline" @click="fetchDevices">重试</button>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!devices.length" class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
          <line x1="8" y1="6" x2="16" y2="6"/>
          <line x1="8" y1="10" x2="16" y2="10"/>
          <line x1="8" y1="14" x2="12" y2="14"/>
        </svg>
        <p>暂无设备</p>
        <p class="empty-hint">点击上方按钮添加您的第一台设备</p>
      </div>

      <!-- 设备卡片列表 -->
      <div v-else class="device-list">
        <div 
          v-for="device in devices" 
          :key="device.device_id" 
          class="device-card"
          @click="showDeviceDetail(device)"
        >
          <div class="device-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
              <line x1="12" y1="18" x2="12" y2="18"/>
            </svg>
          </div>
          <div class="device-info">
            <div class="device-id">{{ device.device_id }}</div>
            <div class="device-time">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <span>{{ formatTime(device.create_at) }}</span>
            </div>
          </div>
          <div class="device-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- 设备注册弹窗 -->
    <transition name="modal">
      <div v-if="showRegisterModal" class="modal-overlay" @mousedown="handleRegisterOverlayMouseDown" @click="handleRegisterOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>添加新设备</h3>
            <button class="close-btn" @click="closeRegisterModal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">设备ID</label>
              <input 
                v-model.trim="registerForm.deviceId"
                type="text" 
                class="form-input"
                placeholder="请输入设备ID"
              />
            </div>
            <div class="form-group">
              <label class="form-label">验证码</label>
              <input 
                v-model.trim="registerForm.code"
                type="text" 
                class="form-input"
                placeholder="请输入设备验证码"
              />
            </div>
            <div v-if="registerError" class="error-message">
              {{ registerError }}
            </div>
            <div v-if="registerMsg" class="success-message">
              {{ registerMsg }}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" @click="closeRegisterModal">取消</button>
            <button class="btn btn-primary" @click="registerDevice" :disabled="registerLoading">
              <span v-if="registerLoading" class="loading-spinner"></span>
              {{ registerLoading ? '注册中...' : '确认添加' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 设备详情弹窗 -->
    <transition name="modal">
      <div v-if="showDetailModal" class="modal-overlay" @mousedown="handleDetailOverlayMouseDown" @click="handleDetailOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>设备详情</h3>
            <button class="close-btn" @click="closeDetailModal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="detail-section">
              <div class="detail-item">
                <div class="detail-label">设备ID</div>
                <div class="detail-value">{{ selectedDevice?.device_id }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">创建时间</div>
                <div class="detail-value">{{ formatFullTime(selectedDevice?.create_at) }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">绑定状态</div>
                <div class="detail-value">
                  <span class="status-badge active">已绑定</span>
                </div>
              </div>
            </div>

            <div class="action-section">
              <button class="btn btn-primary btn-bind" @click="openBindSessionModal">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                <span>绑定会话</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 绑定会话弹窗 -->
    <transition name="modal">
      <div v-if="showBindModal" class="modal-overlay" @mousedown="handleBindOverlayMouseDown" @click="handleBindOverlayClick">
        <div class="modal-content mobile-friendly" @click.stop>
          <div class="modal-header">
            <h3>选择会话</h3>
            <button class="close-btn" @click="closeBindModal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <p class="bind-hint">为设备 <strong>{{ selectedDevice?.device_id }}</strong> 选择要绑定的会话</p>

            <!-- 会话列表加载状态 -->
            <div v-if="sessionsLoading" class="loading-state small">
              <div class="spinner"></div>
              <p>加载会话列表...</p>
            </div>

            <!-- 会话列表错误状态 -->
            <div v-else-if="sessionsError" class="error-state small">
              <p>{{ sessionsError }}</p>
              <button class="btn btn-outline btn-sm" @click="fetchSessions">重试</button>
            </div>

            <!-- 会话列表空状态 -->
            <div v-else-if="!sessions.length" class="empty-state small">
              <p>暂无会话</p>
              <p class="empty-hint">请先创建会话</p>
            </div>

            <!-- 会话列表 -->
            <div v-else class="session-list">
              <div 
                v-for="session in sessions" 
                :key="session.session_id"
                class="session-item"
                :class="{ selected: selectedSessionId === session.session_id }"
                @click="selectSession(session.session_id)"
              >
                <div class="session-radio">
                  <div class="radio-dot"></div>
                </div>
                <div class="session-info">
                  <div class="session-title">{{ session.title }}</div>
                  <div class="session-id">ID: {{ session.session_id }}</div>
                </div>
                <div v-if="selectedSessionId === session.session_id" class="session-check">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
              </div>
            </div>

            <div v-if="bindError" class="error-message">
              {{ bindError }}
            </div>
            <div v-if="bindSuccess" class="success-message">
              {{ bindSuccess }}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" @click="closeBindModal">取消</button>
            <button 
              class="btn btn-primary" 
              @click="confirmBind" 
              :disabled="!selectedSessionId || bindLoading"
            >
              <span v-if="bindLoading" class="loading-spinner"></span>
              {{ bindLoading ? '绑定中...' : '确认绑定' }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { deviceService } from '@/api/deviceService'
import { sessionService } from '@/api/sessionService'

// 设备列表
const devices = ref<{ device_id: string; create_at: number }[]>([])
const total = ref(0)
const listLoading = ref(false)
const listError = ref('')

// 注册弹窗
const showRegisterModal = ref(false)
const registerForm = ref({ code: '', deviceId: '' })
const registerLoading = ref(false)
const registerError = ref('')
const registerMsg = ref('')

// 弹窗鼠标按下状态追踪
let isMouseDownOnRegisterOverlay = false
let isMouseDownOnDetailOverlay = false
let isMouseDownOnBindOverlay = false

// 设备详情弹窗
const showDetailModal = ref(false)
const selectedDevice = ref<{ device_id: string; create_at: number } | null>(null)

// 绑定会话弹窗
const showBindModal = ref(false)
const sessions = ref<{ session_id: string; agent_id: string; title: string }[]>([])
const sessionsLoading = ref(false)
const sessionsError = ref('')
const selectedSessionId = ref('')
const bindLoading = ref(false)
const bindError = ref('')
const bindSuccess = ref('')

async function fetchDevices() {
  listError.value = ''
  listLoading.value = true
  try {
    const res = await deviceService.getDeviceList()
    const data = res.data || { devices: [], total: 0 }
    devices.value = data.devices || []
    total.value = data.total || 0
  } catch (e: any) {
    listError.value = e.message || '获取设备列表失败'
    devices.value = []
    total.value = 0
  } finally {
    listLoading.value = false
  }
}

async function registerDevice() {
  registerError.value = ''
  registerMsg.value = ''
  const { code, deviceId } = registerForm.value
  if (!deviceId || !code) {
    registerError.value = '请填写完整信息'
    return
  }
  registerLoading.value = true
  try {
    const res = await deviceService.deviceRegister(code, deviceId)
    const data = res.data || { msg: '' }
    registerMsg.value = data.msg || '设备添加成功'
    
    // 成功后刷新列表并关闭弹窗
    setTimeout(() => {
      fetchDevices()
      closeRegisterModal()
    }, 1500)
  } catch (e: any) {
    registerError.value = e.message || '设备添加失败'
  } finally {
    registerLoading.value = false
  }
}

function handleRegisterOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnRegisterOverlay = true
  }
}

function handleRegisterOverlayClick(e: MouseEvent) {
  if (isMouseDownOnRegisterOverlay && e.target === e.currentTarget) {
    closeRegisterModal()
  }
  isMouseDownOnRegisterOverlay = false
}

function handleDetailOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnDetailOverlay = true
  }
}

function handleDetailOverlayClick(e: MouseEvent) {
  if (isMouseDownOnDetailOverlay && e.target === e.currentTarget) {
    closeDetailModal()
  }
  isMouseDownOnDetailOverlay = false
}

function handleBindOverlayMouseDown(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    isMouseDownOnBindOverlay = true
  }
}

function handleBindOverlayClick(e: MouseEvent) {
  if (isMouseDownOnBindOverlay && e.target === e.currentTarget) {
    closeBindModal()
  }
  isMouseDownOnBindOverlay = false
}

function closeRegisterModal() {
  showRegisterModal.value = false
  registerForm.value = { code: '', deviceId: '' }
  registerError.value = ''
  registerMsg.value = ''
}

// 显示设备详情
function showDeviceDetail(device: { device_id: string; create_at: number }) {
  selectedDevice.value = device
  showDetailModal.value = true
}

function closeDetailModal() {
  showDetailModal.value = false
  selectedDevice.value = null
}

// 打开绑定会话弹窗
async function openBindSessionModal() {
  showDetailModal.value = false
  showBindModal.value = true
  selectedSessionId.value = ''
  bindError.value = ''
  bindSuccess.value = ''
  await fetchSessions()
}

function closeBindModal() {
  showBindModal.value = false
  selectedSessionId.value = ''
  sessions.value = []
  sessionsError.value = ''
  bindError.value = ''
  bindSuccess.value = ''
}

// 获取会话列表
async function fetchSessions() {
  sessionsError.value = ''
  sessionsLoading.value = true
  try {
    const res = await sessionService.getSessions()
    sessions.value = res.data || []
  } catch (e: any) {
    sessionsError.value = e.message || '获取会话列表失败'
    sessions.value = []
  } finally {
    sessionsLoading.value = false
  }
}

// 选择会话
function selectSession(sessionId: string) {
  selectedSessionId.value = sessionId
}

// 确认绑定
async function confirmBind() {
  if (!selectedSessionId.value || !selectedDevice.value) {
    return
  }

  bindError.value = ''
  bindSuccess.value = ''
  bindLoading.value = true

  try {
    await sessionService.bindDevice(selectedSessionId.value, selectedDevice.value.device_id)
    bindSuccess.value = '绑定成功！'
    
    // 1.5秒后关闭弹窗
    setTimeout(() => {
      closeBindModal()
    }, 1500)
  } catch (e: any) {
    bindError.value = e.message || '绑定失败，请重试'
  } finally {
    bindLoading.value = false
  }
}

function formatTime(ts: number) {
  const ms = ts > 1e12 ? ts : ts * 1000
  const d = new Date(ms)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  
  // 小于1分钟
  if (diff < 60000) {
    return '刚刚'
  }
  // 小于1小时
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`
  }
  // 小于24小时
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`
  }
  // 小于7天
  if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)}天前`
  }
  
  // 超过7天显示完整日期
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatFullTime(ts?: number) {
  if (!ts) return '未知'
  const ms = ts > 1e12 ? ts : ts * 1000
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

onMounted(() => {
  fetchDevices()
})
</script>

<style scoped>
.device-center {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background: linear-gradient(180deg, #f5f7fa 0%, #fef5f8 100%);
  padding: 16px;
  padding-bottom: 24px;
  /* GPU加速 */
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-overflow-scrolling: touch;
}

/* 顶部统计卡片 */
.stats-header {
  margin-bottom: 16px;
}

.stat-card {
  background: linear-gradient(135deg, #ba8fff 0%, #ba8fff 100%);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 16px rgba(255, 153, 204, 0.3);
  /* GPU加速 */
  will-change: transform;
  transform: translateZ(0);
}

.stat-icon {
  width: 56px;
  height: 56px;
  min-width: 56px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon svg {
  width: 28px;
  height: 28px;
  stroke-width: 2;
  color: white;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: white;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

/* 操作栏 */
.action-bar {
  margin-bottom: 16px;
}

.btn-add {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  font-size: 16px;
  font-weight: 600;
}

.btn-add svg {
  width: 20px;
  height: 20px;
  stroke-width: 2.5;
}

/* 设备列表区域 */
.devices-section {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  /* GPU加速 */
  will-change: transform;
  transform: translateZ(0);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.btn-refresh {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 153, 204, 0.1);
  color: #ba8fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.btn-refresh:active:not(:disabled) {
  background: rgba(255, 153, 204, 0.2);
  transform: scale(0.95);
}

.btn-refresh:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-refresh svg {
  width: 18px;
  height: 18px;
  stroke-width: 2.5;
}

.btn-refresh svg.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 加载/错误/空状态 */
.loading-state,
.error-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
}

.loading-state svg,
.error-state svg,
.empty-state svg {
  width: 64px;
  height: 64px;
  stroke-width: 1.5;
  color: #ccc;
  margin-bottom: 16px;
}

.error-state svg {
  color: #ff4d4f;
}

.loading-state p,
.error-state p,
.empty-state p {
  color: #999;
  font-size: 15px;
  margin: 8px 0;
}

.empty-hint {
  font-size: 13px;
  color: #bbb;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 153, 204, 0.2);
  border-top: 3px solid #ba8fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 16px;
}

/* 设备卡片列表 */
.device-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.device-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #fafafa;
  border-radius: 12px;
  border: 1px solid #f0f0f0;
  transition: all 0.2s ease;
  /* GPU加速 */
  will-change: transform;
  transform: translateZ(0);
}

.device-card:active {
  background: rgba(255, 153, 204, 0.05);
  transform: scale(0.98);
}

.device-icon {
  width: 48px;
  height: 48px;
  min-width: 48px;
  background: linear-gradient(135deg, rgba(255, 153, 204, 0.1), rgba(255, 179, 230, 0.1));
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.device-icon svg {
  width: 24px;
  height: 24px;
  stroke-width: 2;
  color: #ba8fff;
}

.device-info {
  flex: 1;
  min-width: 0;
}

.device-id {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #999;
}

.device-time svg {
  width: 14px;
  height: 14px;
  stroke-width: 2;
}

.device-arrow {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 8px;
}

.device-arrow svg {
  width: 16px;
  height: 16px;
  stroke-width: 2.5;
  color: #ccc;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.active {
  background: rgba(82, 196, 26, 0.1);
  color: #52c41a;
}

/* 按钮样式 */
.btn {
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
  flex: 1;
}

.btn-outline:active {
  background: #f5f5f5;
  transform: scale(0.95);
}

.btn-primary {
  background: linear-gradient(135deg, #ba8fff 0%, #ba8fff 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(255, 153, 204, 0.3);
  flex: 1;
}

.btn-primary:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: 0 2px 8px rgba(255, 153, 204, 0.3);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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

/* 消息提示 */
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

.success-message {
  background: #f0fdf4;
  color: #15803d;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid #bbf7d0;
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

/* 设备详情样式 */
.detail-section {
  margin-bottom: 24px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.detail-value {
  font-size: 15px;
  color: #333;
  font-weight: 600;
  text-align: right;
  word-break: break-all;
}

.action-section {
  margin-top: 24px;
}

.btn-bind {
  width: auto;
  min-width: 140px;
  padding: 10px 20px;
  font-size: 15px;
  margin: 0 auto;
  display: flex;
}

.btn-bind svg {
  width: 18px;
  height: 18px;
}

.btn-full {
  width: 100%;
}

/* 绑定会话样式 */
.bind-hint {
  background: rgba(255, 153, 204, 0.1);
  color: #333;
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 14px;
  margin-bottom: 16px;
  line-height: 1.6;
}

.bind-hint strong {
  color: #ba8fff;
  font-weight: 700;
}

.loading-state.small,
.error-state.small,
.empty-state.small {
  padding: 30px 20px;
}

.loading-state.small svg,
.error-state.small svg,
.empty-state.small svg {
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
}

.btn-sm {
  padding: 8px 16px;
  font-size: 14px;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 16px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: #fafafa;
  border: 2px solid #f0f0f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.session-item:active {
  transform: scale(0.98);
}

.session-item.selected {
  background: rgba(255, 153, 204, 0.1);
  border-color: #ba8fff;
}

.session-radio {
  width: 20px;
  height: 20px;
  min-width: 20px;
  border: 2px solid #ddd;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.session-item.selected .session-radio {
  border-color: #ba8fff;
  background: #ba8fff;
}

.radio-dot {
  width: 8px;
  height: 8px;
  background: white;
  border-radius: 50%;
  opacity: 0;
  transform: scale(0);
  transition: all 0.2s ease;
}

.session-item.selected .radio-dot {
  opacity: 1;
  transform: scale(1);
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-id {
  font-size: 12px;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-check {
  width: 24px;
  height: 24px;
  min-width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.session-check svg {
  width: 20px;
  height: 20px;
  stroke-width: 3;
  color: #ba8fff;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .device-center {
    padding: 12px;
  }

  .stat-card {
    padding: 20px;
  }

  .stat-icon {
    width: 48px;
    height: 48px;
    min-width: 48px;
  }

  .stat-icon svg {
    width: 24px;
    height: 24px;
  }

  .stat-value {
    font-size: 28px;
  }

  .devices-section {
    padding: 16px;
  }

  .device-card {
    padding: 12px;
  }

  .device-icon {
    width: 44px;
    height: 44px;
    min-width: 44px;
  }

  .device-icon svg {
    width: 22px;
    height: 22px;
  }

  .session-list {
    max-height: 300px;
  }
}
</style>