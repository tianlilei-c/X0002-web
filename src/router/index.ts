import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { logger } from '../utils/logger'
import { isTokenValid, handleTokenExpired } from '../utils/authGuard'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import ForgotPassword from '../views/ForgotPassword.vue'
import DeviceCenter from '../views/DeviceCenter.vue'
import Community from '../views/Community.vue'
import Mall from '../views/Mall.vue'
import Profile from '../views/Profile.vue'
import NotFound from '../views/NotFound.vue'
import Dashboard from '../views/Dashboard.vue'
import DashboardMobile from '../views/DashboardMobile.vue'
import Matrix from '../views/Matrix.vue'
import MatrixMobile from '../views/MatrixMobile.vue'
import Chat from '../views/Chat.vue'
import ChatMobile from '../views/ChatMobile.vue'

// 检测是否为移动设备
const isMobile = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: {
      title: '登录'
    }
  },
  {
    path: '/register',
    name: 'Register',
    component: Register,
    meta: {
      title: '注册'
    }
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: ForgotPassword,
    meta: {
      title: '忘记密码'
    }
  },
  {
    path: '/dashboard',
    component: isMobile() ? DashboardMobile : Dashboard,
    meta: {
      title: '主页',
      requiresAuth: true
    },
    children: [
      {
        path: '',
        name: 'Dashboard',
        redirect: '/dashboard/matrix'
      },
      {
        path: 'matrix',
        name: 'Matrix',
        component: isMobile() ? MatrixMobile : Matrix,
        meta: {
          title: '小玄矩阵',
          requiresAuth: true
        }
      },
      {
        path: 'chat',
        name: 'Chat',
        component: isMobile() ? ChatMobile : Chat,
        meta: {
          title: '聊天',
          requiresAuth: true
        }
      },
      {
        path: 'device-center',
        name: 'DeviceCenter',
        component: DeviceCenter,
        meta: {
          title: '设备中心',
          requiresAuth: true
        }
      },
      {
        path: 'community',
        name: 'Community',
        component: Community,
        meta: {
          title: '社区',
          requiresAuth: true
        }
      },
      {
        path: 'mall',
        name: 'Mall',
        component: Mall,
        meta: {
          title: '商城',
          requiresAuth: true
        }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: Profile,
        meta: {
          title: '个人中心',
          requiresAuth: true
        }
      }
    ]
  },
  // 404 页面 - 必须放在最后
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound,
    meta: {
      title: '页面未找到'
    }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // 滚动行为
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 路由守卫 - 设置页面标题和登录验证
router.beforeEach((to, from, next) => {
  
  // 设置页面标题
  const appTitle = import.meta.env.VITE_APP_TITLE || '小玄智能平台'
  if (to.meta.title) {
    document.title = `${to.meta.title} - ${appTitle}`
  } else {
    document.title = appTitle
  }
  
  // 日志记录（仅开发环境）
  logger.debug('[Router]', {
    from: from.path,
    to: to.path,
    requiresAuth: to.meta.requiresAuth
  })
  
  // 检查是否需要登录验证
  if (to.meta.requiresAuth) {
    if (!isTokenValid()) {
      // Token 无效或已过期，跳转到登录页
      logger.info('[Router] Token 无效或已过期，重定向到登录页')
      handleTokenExpired(to.fullPath, true)
      next(false) // 阻止导航
      return
    }
  }
  
  // 如果已登录用户访问登录页或注册页，重定向到主页
  const authPages = ['/login', '/register', '/forgot-password']
  if (authPages.includes(to.path) && isTokenValid()) {
    logger.info('[Router] 已登录用户访问登录页，重定向到主页')
    // 检查是否有重定向目标
    const redirect = localStorage.getItem('redirect_after_login')
    if (redirect) {
      localStorage.removeItem('redirect_after_login')
      next(redirect)
    } else {
      next('/dashboard')
    }
    return
  }
  
  next()
})

// 路由加载完成
router.afterEach((to) => {
  // 记录页面访问（可用于数据分析）
  logger.debug('[Router] 页面加载完成', {
    path: to.path,
    name: to.name
  })
})

export default router
