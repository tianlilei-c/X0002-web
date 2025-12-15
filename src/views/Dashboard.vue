<template>
  <div class="dashboard-container">
    <!-- 左侧导航栏（悬停展开，聊天页面隐藏） -->
    <aside
      v-if="!isInChat"
      class="sidebar"
      :class="{ collapsed: !isMobileLayout && sidebarCollapsed, 'mobile-open': isMobileLayout && mobileSidebarOpen }"
      @mouseenter="onSidebarEnter"
      @mouseleave="onSidebarLeave"
    >
      <!-- 用户头像区域（折叠时也显示） -->
      <div class="user-section" :class="{ collapsed: sidebarCollapsed }">
        <div class="user-avatar-wrapper">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ba8fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div class="user-info">
          <h3 class="user-name">{{ userName }}</h3>
          <p class="user-phone">{{ userPhone }}</p>
        </div>
      </div>

      <!-- 导航菜单 -->
      <nav class="nav-menu" :class="{ collapsed: sidebarCollapsed }">
        <router-link 
          v-for="item in menuItems" 
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :data-name="item.name"
          :aria-label="item.name"
          :class="{ active: $route.path === item.path }"
          @click="onNavItemClick"
        >
          <div class="nav-icon">
            <component :is="item.icon" />
          </div>
          <span class="nav-text">{{ item.name }}</span>
        </router-link>
      </nav>

      <!-- 退出登录按钮 -->
      <div class="logout-section" :class="{ collapsed: sidebarCollapsed }">
        <button @click="handleLogout" class="logout-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
          <span class="logout-text">退出登录</span>
        </button>
      </div>
    </aside>

    <!-- 移动端遮罩层：点击关闭侧栏 -->
    <div 
      v-if="isMobileLayout && mobileSidebarOpen" 
      class="mobile-overlay" 
      @click="closeMobileSidebar"
      aria-label="关闭导航"
    />

    <!-- 移动端菜单按钮（固定左上角，聊天页面隐藏） -->
    <button 
      v-if="isMobileLayout && !isInChat" 
      class="mobile-menu-btn" 
      @click="toggleMobileSidebar" 
      :aria-label="mobileSidebarOpen ? '折叠导航' : '展开导航'"
      :title="mobileSidebarOpen ? '折叠导航' : '展开导航'"
    >
      <span class="menu-icon" :class="{ open: mobileSidebarOpen }"></span>
    </button>

    <!-- 主内容区域 -->
    <main class="main-content" :class="{ collapsed: sidebarCollapsed, 'chat-mode': isInChat }">
      <!-- 页面内容 -->
      <div class="content-body">
        <router-view />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

// 图标组件 - 用于菜单动态组件渲染
import { h } from 'vue'

const MatrixIcon = {
  render() {
    return h('svg', {
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }, [
      h('path', { d: 'M20 7h-9' }),
      h('path', { d: 'M14 17H5' }),
      h('circle', { cx: '17', cy: '17', r: '3' }),
      h('circle', { cx: '7', cy: '7', r: '3' })
    ])
  }
}

const DeviceIcon = {
  render() {
    return h('svg', {
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }, [
      h('polyline', { points: '16 16 12 12 8 16' }),
      h('line', { x1: '12', y1: '12', x2: '12', y2: '21' }),
      h('path', { d: 'M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3' }),
      h('polyline', { points: '16 16 12 12 8 16' })
    ])
  }
}

const CommunityIcon = {
  render() {
    return h('svg', {
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }, [
      h('path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' })
    ])
  }
}

const ShopIcon = {
  render() {
    return h('svg', {
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }, [
      h('path', { d: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z' }),
      h('line', { x1: '3', y1: '6', x2: '21', y2: '6' }),
      h('path', { d: 'M16 10a4 4 0 0 1-8 0' })
    ])
  }
}

const ProfileIcon = {
  render() {
    return h('svg', {
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }, [
      h('path', { d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' }),
      h('circle', { cx: '12', cy: '7', r: '4' })
    ])
  }
}



const router = useRouter()
const route = useRoute()
const currentTime = ref('')
let timeInterval: any = null

// 判断是否在聊天页面
const isInChat = computed(() => route.path === '/dashboard/chat')

// 响应式：是否移动端布局
const isMobileLayout = ref<boolean>(typeof window !== 'undefined' ? window.innerWidth <= 768 : false)
const updateIsMobile = () => {
  isMobileLayout.value = window.innerWidth <= 768
  if (!isMobileLayout.value) mobileSidebarOpen.value = false
}

// 移动端导航开关
const mobileSidebarOpen = ref(false)
const toggleMobileSidebar = () => { mobileSidebarOpen.value = !mobileSidebarOpen.value }
const closeMobileSidebar = () => { mobileSidebarOpen.value = false }
const onNavItemClick = () => { if (isMobileLayout.value) closeMobileSidebar() }

// 侧栏折叠状态（桌面端默认折叠，悬停展开）
const sidebarCollapsed = ref(true)
let collapseTimer: any = null
const onSidebarEnter = () => {
  if (isMobileLayout.value) return
  if (collapseTimer) clearTimeout(collapseTimer)
  sidebarCollapsed.value = false
}
const onSidebarLeave = () => {
  if (isMobileLayout.value) return
  // 延迟折叠，避免小范围移动导致频繁闪动
  collapseTimer = setTimeout(() => {
    sidebarCollapsed.value = true
  }, 180)
}

const userPhone = ref(localStorage.getItem('userPhone') || '')
const userName = ref(localStorage.getItem('username') || '用户')

const menuItems = [
  {
    name: '小玄矩阵',
    path: '/dashboard/matrix',
    icon: MatrixIcon
  },
  {
    name: '设备中心',
    path: '/dashboard/device-center',
    icon: DeviceIcon
  },
  {
    name: '社区',
    path: '/dashboard/community',
    icon: CommunityIcon
  },
  {
    name: '商城',
    path: '/dashboard/mall',
    icon: ShopIcon
  },
  {
    name: '个人中心',
    path: '/dashboard/profile',
    icon: ProfileIcon
  }
]

// 当前页面标题（预留）
// const currentPageTitle = computed(() => {
//   const currentItem = menuItems.find(item => item.path === route.path)
//   return currentItem ? currentItem.name : '主页'
// })

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('userPhone')
    router.push('/login')
  }
}

onMounted(() => {
  // 检查登录状态
  if (!localStorage.getItem('isLoggedIn')) {
    router.push('/login')
    return
  }

  // 如果当前路径是 /dashboard，重定向到默认页面
  if (route.path === '/dashboard') {
    router.push('/dashboard/matrix')
  }

  // 启动时间更新
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  
  // 监听localStorage变化，更新用户名
  const handleStorageChange = () => {
    userName.value = localStorage.getItem('username') || '用户'
  }
  
  window.addEventListener('storage', handleStorageChange)
  
  // 定期检查用户名变化（用于同一页面内的更新）
  const userNameInterval = setInterval(() => {
    const currentUserName = localStorage.getItem('username') || '用户'
    if (userName.value !== currentUserName) {
      userName.value = currentUserName
    }
  }, 1000)
  
  // 保存interval引用以便清理
  timeInterval = { time: timeInterval, userName: userNameInterval }

  // 监听窗口大小变化以切换移动端布局
  try { 
    updateIsMobile()
    window.addEventListener('resize', updateIsMobile) 
  } catch {}
})

onUnmounted(() => {
  if (timeInterval) {
    if (typeof timeInterval === 'object') {
      clearInterval(timeInterval.time)
      clearInterval(timeInterval.userName)
    } else {
      clearInterval(timeInterval)
    }
  }
  
  // 移除事件监听器
  window.removeEventListener('storage', () => {
    userName.value = localStorage.getItem('username') || '用户'
  })
  try { window.removeEventListener('resize', updateIsMobile) } catch {}
})
</script>

<style scoped>
.dashboard-container {
  display: flex;
  min-height: 100vh;
  background: var(--gradient-primary);
}

/* 左侧导航栏 */
.sidebar {
  --sidebar-header-height: 88px;
  width: 280px;
  background: linear-gradient(180deg, rgba(186, 143, 255, 0.95), rgba(255, 153, 204, 0.95));
  backdrop-filter: blur(24px);
  border-right: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 4px 0 20px rgba(255, 179, 186, 0.25);
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  left: 0;
  top: 0;
  z-index: 100;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 折叠状态:窄图标栏 */
.sidebar.collapsed {
  width: 88px;
  background: linear-gradient(180deg, rgba(186, 143, 255, 0.98), rgba(255, 153, 204, 0.98));
}

/* 悬停展开动画 */
.sidebar.collapsed:hover {
  width: 280px;
}

.user-section {
  padding: 24px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s ease;
  justify-content: flex-start;
}

.user-section.collapsed {
  padding: 20px;
  justify-content: center;
  gap: 0;
}

.user-section.collapsed .user-info {
  opacity: 0;
  width: 0;
  overflow: hidden;
  pointer-events: none;
}

.sidebar.collapsed:hover .user-section {
  justify-content: flex-start;
  padding: 24px 20px;
  gap: 12px;
}

.sidebar.collapsed:hover .user-section .user-info {
  opacity: 1;
  width: auto;
  pointer-events: auto;
  transition: opacity 0.3s ease 0.15s;
}

.user-avatar-wrapper {
  flex-shrink: 0;
  background: white;
  border-radius: 12px;
  padding: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-section.collapsed .user-avatar-wrapper {
  border-radius: 50%;
  padding: 10px;
  width: 48px;
  height: 48px;
}

.sidebar.collapsed:hover .user-avatar-wrapper {
  border-radius: 12px;
  padding: 8px;
  width: auto;
  height: auto;
}

.user-avatar-wrapper svg {
  display: block;
}

.user-info {
  flex: 1;
  min-width: 0;
  transition: all 0.3s ease;
}

.user-name {
  font-size: 16px;
  font-weight: 600;
  color: white;
  margin: 0 0 4px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-phone {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 导航菜单 */
.nav-menu {
  flex: 1;
  padding: 16px 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-menu.collapsed {
  align-items: center;
  padding: 16px 8px;
  gap: 12px;
}

.nav-menu::-webkit-scrollbar {
  width: 4px;
}

.nav-menu::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 2px;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  margin: 0 12px;
  color: white;
  text-decoration: none;
  border-radius: 12px;
  position: relative;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  background: rgba(255, 255, 255, 0.1);
}

.nav-menu.collapsed .nav-item {
  width: 56px;
  height: 56px;
  padding: 0;
  margin: 0;
  justify-content: center;
  border-radius: 16px;
}

.sidebar.collapsed:hover .nav-menu {
  align-items: stretch;
  padding: 16px 0;
}

.sidebar.collapsed:hover .nav-item {
  width: auto;
  height: auto;
  padding: 12px 20px;
  margin: 0 12px;
  justify-content: flex-start;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.25);
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.nav-menu.collapsed .nav-item:hover {
  transform: scale(1.1);
}

.sidebar.collapsed:hover .nav-item:hover {
  transform: translateX(4px);
}

.nav-item.active {
  background: rgba(255, 255, 255, 0.35);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
}

.nav-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  flex-shrink: 0;
  margin-right: 14px;
}

.nav-item svg {
  stroke-width: 2;
  width: 24px;
  height: 24px;
}

.nav-menu.collapsed .nav-icon {
  margin-right: 0;
}

.sidebar.collapsed:hover .nav-icon {
  margin-right: 14px;
}

.nav-text {
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.3px;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.nav-menu.collapsed .nav-text {
  opacity: 0;
  width: 0;
  overflow: hidden;
}

.sidebar.collapsed:hover .nav-text {
  opacity: 1;
  width: auto;
  transition: opacity 0.3s ease 0.15s;
}

.nav-item.active .nav-text {
  font-weight: 600;
}

/* 退出登录区域 */
.logout-section {
  padding: 16px 12px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  transition: all 0.3s ease;
}

.logout-section.collapsed {
  padding: 16px 8px 20px;
  display: flex;
  justify-content: center;
}

.logout-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.logout-btn svg {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logout-section.collapsed .logout-btn {
  width: 56px;
  height: 56px;
  padding: 0;
  border-radius: 16px;
}

.sidebar.collapsed:hover .logout-section {
  padding: 16px 12px 20px;
}

.sidebar.collapsed:hover .logout-btn {
  width: 100%;
  height: auto;
  padding: 12px;
  border-radius: 12px;
}

.logout-section.collapsed .logout-text {
  opacity: 0;
  width: 0;
  overflow: hidden;
}

.sidebar.collapsed:hover .logout-text {
  opacity: 1;
  width: auto;
  transition: opacity 0.3s ease 0.15s;
}

.logout-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  border-color: white;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.logout-section.collapsed .logout-btn:hover {
  transform: scale(1.1);
}

.sidebar.collapsed:hover .logout-btn:hover {
  transform: translateY(-2px);
}

/* 主内容区域 */
.main-content {
  flex: 1;
  margin-left: 280px;
  display: flex;
  flex-direction: column;
  transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  min-height: 100vh;
}

.main-content.collapsed { 
  margin-left: 88px; /* 折叠状态下的宽度 */
  transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1); 
}

/* 聊天模式：无边距,全屏显示 */
.main-content.chat-mode {
  margin-left: 0;
}

.content-header {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.85));
  backdrop-filter: blur(30px) saturate(180%);
  padding: 24px 40px;
  border-bottom: 1px solid rgba(255, 153, 204, 0.15);
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: 0 4px 20px rgba(255, 179, 186, 0.08);
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  background: var(--gradient-button);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
  letter-spacing: -0.5px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.time-display {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  background: linear-gradient(135deg, rgba(168, 216, 234, 0.12), rgba(255, 179, 186, 0.12));
  padding: 10px 20px;
  border-radius: 24px;
  border: 1px solid rgba(168, 216, 234, 0.25);
  box-shadow: 0 2px 8px rgba(168, 216, 234, 0.1);
  transition: all 0.3s ease;
}

.time-display:hover {
  border-color: rgba(255, 153, 204, 0.35);
  box-shadow: 0 4px 12px rgba(255, 153, 204, 0.15);
  transform: translateY(-1px);
}

.content-body {
  flex: 1;
  padding: 40px 40px 60px;
  overflow-y: auto;
  overflow-x: hidden;
  /* 优化滚动性能 */
  -webkit-overflow-scrolling: touch;
  transform: translateZ(0);
  will-change: scroll-position;
}

/* 滚动条美化 */
.content-body::-webkit-scrollbar {
  width: 8px;
}

.content-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
}

.content-body::-webkit-scrollbar-thumb {
  background: var(--gradient-button);
  border-radius: 4px;
  transition: background 0.3s ease;
}

.content-body::-webkit-scrollbar-thumb:hover {
  background: var(--gradient-button-hover);
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .sidebar {
    width: 240px;
  }
  
  .main-content {
    margin-left: 240px;
  }
}

@media (max-width: 768px) {
  .sidebar,
  .sidebar.collapsed { /* 移动端覆盖折叠宽度，侧栏以抽屉形式出现 */
    width: 100%;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
    z-index: 130; /* 盖在内容之上 */
  }
  
  .sidebar.mobile-open {
    transform: translateX(0);
  }
  
  .mobile-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.25);
    backdrop-filter: blur(2px);
    z-index: 99;
  }
  
  .mobile-menu-btn {
    position: fixed;
    top: 12px;
    left: 12px;
    z-index: 140;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    border: 2px solid var(--primary-purple);
    background: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.8));
    color: var(--primary-purple);
    box-shadow: var(--shadow-button);
  }
  .mobile-menu-btn:active { transform: translateY(1px); }
  .mobile-menu-btn .menu-icon {
    display: block;
    width: 18px;
    height: 2px;
    background: currentColor;
    margin: 0 auto;
    position: relative;
    transition: all 0.25s ease;
  }
  .mobile-menu-btn .menu-icon::before,
  .mobile-menu-btn .menu-icon::after {
    content: '';
    position: absolute;
    left: 0;
    width: 18px;
    height: 2px;
    background: currentColor;
    transition: all 0.25s ease;
  }
  .mobile-menu-btn .menu-icon::before { top: -6px; }
  .mobile-menu-btn .menu-icon::after { top: 6px; }
  .mobile-menu-btn .menu-icon.open { background: transparent; }
  .mobile-menu-btn .menu-icon.open::before { top: 0; transform: rotate(45deg); }
  .mobile-menu-btn .menu-icon.open::after { top: 0; transform: rotate(-45deg); }
  
  .main-content {
    margin-left: 0;
  }
  
  .content-header {
    padding: 16px 20px;
  }
  
  .content-body {
    padding: 20px;
  }
  
  .page-title {
    font-size: 20px;
  }
}
</style>