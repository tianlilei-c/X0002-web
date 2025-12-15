<template>
  <div class="dashboard-mobile">
    <!-- 顶部导航栏（聊天页面隐藏） -->
    <div v-if="route.path !== '/dashboard/chat'" class="top-bar">
      <div class="top-bar-content">
        <h1 class="app-title">小玄智能 - {{ getPageTitle() }}</h1>
        <button @click="showMenu = !showMenu" class="menu-btn">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="main-content">
      <router-view />
    </div>

    <!-- 底部导航栏 (聊天页面隐藏) -->
    <div v-if="$route.path !== '/dashboard/chat'" class="bottom-nav">
      <router-link to="/dashboard/matrix" class="nav-item" :class="{ active: $route.path === '/dashboard/matrix' }">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
        </svg>
        <span>小玄矩阵</span>
      </router-link>
      
      <router-link to="/dashboard/community" class="nav-item" :class="{ active: $route.path === '/dashboard/community' }">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
        </svg>
        <span>社区</span>
      </router-link>
      
      <router-link to="/dashboard/mall" class="nav-item" :class="{ active: $route.path === '/dashboard/mall' }">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>
        </svg>
        <span>商城</span>
      </router-link>
      
      <router-link to="/dashboard/profile" class="nav-item" :class="{ active: $route.path === '/dashboard/profile' }">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
        <span>我的</span>
      </router-link>
    </div>

    <!-- 侧边菜单 -->
    <transition name="slide-left">
      <div v-if="showMenu" class="side-menu-overlay" @click="showMenu = false">
        <div class="side-menu" @click.stop>
          <div class="menu-header">
            <h2>菜单</h2>
            <button @click="showMenu = false" class="close-btn">×</button>
          </div>
          <div class="menu-content">
            <router-link to="/dashboard/device-center" @click="showMenu = false" class="menu-link">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/>
              </svg>
              <span>设备中心</span>
            </router-link>
            <div class="menu-divider"></div>
            <button @click="logout" class="menu-link logout-btn">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
              <span>退出登录</span>
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()
const showMenu = ref(false)

function getPageTitle() {
  const titleMap: Record<string, string> = {
    '/dashboard/matrix': '小玄矩阵',
    '/dashboard/community': '社区',
    '/dashboard/mall': '商城',
    '/dashboard/profile': '我的',
    '/dashboard/chat': '聊天',
    '/dashboard/device-center': '设备中心'
  }
  return titleMap[route.path] || ''
}

function logout() {
  if (confirm('确定要退出登录吗？')) {
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('current_session_id')
    localStorage.removeItem('current_agent_id')
    router.push('/login')
  }
}
</script>

<style scoped>
.dashboard-mobile {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.08) 0%, rgba(255, 153, 204, 0.08) 100%);
  overflow: hidden;
}

/* 顶部导航栏 */
.top-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.95) 0%, rgba(255, 153, 204, 0.95) 100%);
  box-shadow: 0 2px 8px rgba(186, 143, 255, 0.2);
  z-index: 100;
}

.top-bar-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  padding-top: calc(12px + env(safe-area-inset-top));
}

.app-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.5px;
}

.menu-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  border: none;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.menu-btn:active {
  background: rgba(255,255,255,0.3);
  transform: scale(0.95);
}

/* 主内容区 */
.main-content {
  flex: 1;
  overflow: hidden;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin-top: calc(64px + env(safe-area-inset-top)); /* 为顶部导航栏留出空间 */
  margin-bottom: calc(60px + env(safe-area-inset-bottom)); /* 为底部导航栏留出空间 */
}

/* 底部导航栏 */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background: #fff;
  border-top: 1px solid #e5e5e5;
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -2px 8px rgba(0,0,0,0.05);
  z-index: 100;
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
  gap: 4px;
  color: #999;
  text-decoration: none;
  transition: all 0.2s;
  position: relative;
}

.nav-item svg {
  transition: all 0.2s;
}

.nav-item span {
  font-size: 12px;
  transition: all 0.2s;
}

.nav-item.active {
  color: var(--primary-purple);
}

.nav-item.active svg {
  transform: scale(1.1);
}

.nav-item:active {
  background: rgba(186, 143, 255, 0.08);
}

/* 侧边菜单 */
.side-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}

.side-menu {
  width: 280px;
  max-width: 80%;
  background: #fff;
  height: 100%;
  box-shadow: -2px 0 8px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
}

.menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  padding-top: calc(16px + env(safe-area-inset-top));
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.95) 0%, rgba(255, 153, 204, 0.95) 100%);
  color: #fff;
}

.menu-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  border: none;
  color: #fff;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  line-height: 1;
}

.menu-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.menu-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  color: #333;
  text-decoration: none;
  transition: all 0.2s;
  border: none;
  background: transparent;
  width: 100%;
  cursor: pointer;
  font-size: 15px;
}

.menu-link:active {
  background: rgba(186, 143, 255, 0.1);
}

.menu-link.router-link-active {
  color: var(--primary-purple);
  background: rgba(186, 143, 255, 0.08);
}

.menu-divider {
  height: 1px;
  background: #e5e5e5;
  margin: 8px 16px;
}

.logout-btn {
  color: #ff4444;
}

/* 动画 */
.slide-left-enter-active,
.slide-left-leave-active {
  transition: all 0.3s;
}

.slide-left-enter-from {
  opacity: 0;
}

.slide-left-leave-to {
  opacity: 0;
}

.slide-left-enter-from .side-menu,
.slide-left-leave-to .side-menu {
  transform: translateX(100%);
}
</style>
