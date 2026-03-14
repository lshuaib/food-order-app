<script setup>
import { ref, computed, onMounted, onUnmounted, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getUser, logout } from '@/utils/auth'

const route = useRoute()
const router = useRouter()
const mobileMenuOpen = ref(false)
const userLocation = ref('')

const showGlobalModal = ref(false)
const globalModalMsg = ref('')

const currentUser = ref(getUser())
const showWelcomeToast = ref(false)
const currentTime = ref('')

function updateTime() {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString('zh-CN', { hour12: false })
}

let timeInterval = null

function triggerWelcome() {
  updateTime()
  showWelcomeToast.value = true
  
  // 5秒后自动关闭
  setTimeout(() => {
    showWelcomeToast.value = false
  }, 5000)
}

async function fetchLocation() {
  if (currentUser.value) {
    try {
      const res = await fetch('http://ip-api.com/json/?lang=zh-CN')
      const data = await res.json()
      if (data.status === 'success') {
        userLocation.value = `${data.regionName} ${data.city}`
      }
    } catch (e) {
      console.error('获取IP归属地失败', e)
    }
  } else {
    userLocation.value = ''
  }
}

function syncUser() {
  currentUser.value = getUser()
  fetchLocation()
}

onMounted(() => {
  fetchLocation()
  window.addEventListener('auth-change', (e) => {
    syncUser()
    // 如果是由于登录产生的变化（我们可以通过事件或者简单的逻辑判断）
    if (getUser()) {
      triggerWelcome()
    }
  })
  timeInterval = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  window.removeEventListener('auth-change', syncUser)
  if (timeInterval) clearInterval(timeInterval)
})

function handleLogout() {
  logout()
  userLocation.value = ''
  if (route.meta.requiresAuth || route.meta.requiresAdmin) {
    router.push('/login')
  }
}

const isAdmin = computed(() => route.path.startsWith('/admin'))

// 动态切换全局的 admin-theme
watchEffect(() => {
  if (isAdmin.value) {
    document.body.classList.add('admin-theme')
  } else {
    document.body.classList.remove('admin-theme')
  }
})

const userLinks = [
  { path: '/', label: '🍽️ 菜单', icon: '🏠' },
  { path: '/cart', label: '🛒 购物车', icon: '🛒' },
  { path: '/orders', label: '📋 订单', icon: '📋' },
]

const adminLinks = [
  { path: '/admin/orders', label: '📦 订单管理', icon: '📦' },
  { path: '/admin/dishes', label: '📝 菜品管理', icon: '📝' },
  { path: '/admin/dishes/new', label: '➕ 新增菜品', icon: '➕' },
  { path: '/admin/statistics', label: '📊 数据统计', icon: '📊' },
]

const currentLinks = computed(() => isAdmin.value ? adminLinks : userLinks)

function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
}

function navigateTo(path) {
  router.push(path)
  mobileMenuOpen.value = false
}

function showAlert(msg) {
  globalModalMsg.value = msg
  showGlobalModal.value = true
}

function closeAlert() {
  showGlobalModal.value = false
  if (!currentUser.value) {
    navigateTo('/login')
  }
}

function handleAdminNav() {
  if (isAdmin.value) {
    navigateTo('/')
  } else {
    if (!currentUser.value) {
      showAlert('👋 请先登录账号再访问后台管理系统。')
    } else if (currentUser.value.role !== 'admin') {
      showAlert('⛔ 权限不足：只有管理员身份才允许进入后台系统，您目前的身份为“普通顾客”。')
    } else {
      navigateTo('/admin/dishes')
    }
  }
}
</script>

<template>
  <div class="app-layout">
    <!-- 导航栏 -->
    <nav :class="['navbar', { 'navbar-admin': isAdmin }]">
      <div class="navbar-inner container">
        <router-link to="/" class="logo" @click="mobileMenuOpen = false">
          <span class="logo-icon">🍲</span>
          <span class="logo-text">半亩方塘</span>
        </router-link>

        <!-- 桌面导航 -->
        <div class="nav-links">
          <router-link
            v-for="link in currentLinks"
            :key="link.path"
            :to="link.path"
            :class="['nav-link', { active: route.path === link.path }]"
          >
            {{ link.label }}
          </router-link>
        </div>

        <!-- 前后台切换 & 用户名 -->
        <div class="nav-toggle-area">
          <template v-if="currentUser">
            <div class="user-greeting">
              👤 {{ currentUser.username }}
              <span v-if="userLocation" class="ip-location">📍 {{ userLocation }}</span>
            </div>
            <button class="btn btn-sm btn-outline" @click="handleLogout" style="border: 1px solid var(--border); background: transparent; color: var(--text-secondary)">登出</button>
          </template>
          <template v-else>
            <button class="btn btn-sm btn-primary" @click="navigateTo('/login')">登录 / 注册</button>
          </template>

          <button
            class="btn btn-sm"
            :class="isAdmin ? 'btn-primary' : 'btn-secondary'"
            @click="handleAdminNav"
          >
            {{ isAdmin ? '🏠 前台' : '⚙️ 后台管理' }}
          </button>
        </div>

        <!-- 移动端菜单按钮 -->
        <button class="mobile-menu-btn" @click="toggleMobileMenu">
          <span :class="['hamburger', { open: mobileMenuOpen }]"></span>
        </button>
      </div>

      <!-- 移动端导航 -->
      <div :class="['mobile-nav', { open: mobileMenuOpen }]">
        <a
          v-for="link in currentLinks"
          :key="link.path"
          :class="['mobile-link', { active: route.path === link.path }]"
          @click="navigateTo(link.path)"
        >
          {{ link.label }}
        </a>
        <a class="mobile-link" @click="handleAdminNav">
          {{ isAdmin ? '🏠 前台' : '⚙️ 后台管理' }}
        </a>
      </div>
    </nav>

    <!-- 内容区 -->
    <main class="main-content">
      <router-view />
    </main>

    <footer class="footer">
      <div class="container">
        <p>© 2026 半亩方塘 · 点餐系统</p>
      </div>
    </footer>

    <!-- 全局提示框 -->
    <div v-if="showGlobalModal" class="modal-overlay">
      <div class="modal-content card">
        <h2 class="modal-title">💡 提示</h2>
        <p class="modal-desc">{{ globalModalMsg }}</p>
        <button class="btn btn-primary btn-lg" style="width: 100%" @click="closeAlert">我知道了</button>
      </div>
    </div>

    <!-- 欢迎提示 Toast -->
    <Transition name="toast">
      <div v-if="showWelcomeToast && currentUser" class="welcome-toast card">
        <div class="toast-body">
          <div class="toast-icon">👋</div>
          <div class="toast-content">
            <h4 class="toast-title">欢迎归来，{{ currentUser.username }}！</h4>
            <p class="toast-text">
              当前时间：<span class="highlight">{{ currentTime }}</span>
            </p>
            <p v-if="userLocation" class="toast-text">
              登录地点：<span class="highlight">{{ userLocation }}</span>
            </p>
          </div>
          <button class="toast-close" @click="showWelcomeToast = false">×</button>
        </div>
        <div class="toast-progress"></div>
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ===== 工具类 & 通用部分 ===== */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 15, 19, 0.4); /* 减轻遮罩层颜色 */
  backdrop-filter: blur(8px);
  z-index: 1000;
  display: flex;
  align-items: center; /* 恢复居中 */
  justify-content: center;
  padding: 20px;
  animation: modalFadeIn 0.2s ease-out;
}

@keyframes modalFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-content {
  width: 100%;
  max-width: 360px; /* 稍微缩小一点更精致 */
  padding: 32px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
  border-radius: var(--radius-lg);
  animation: modalSlideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes modalSlideUp {
  from { transform: translateY(30px) scale(0.95); opacity: 0; }
  to { transform: translateY(0) scale(1); opacity: 1; }
}

.modal-title {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
  text-align: center;
}

.modal-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
  margin-bottom: 24px;
  text-align: center;
}

.ip-location {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: 6px;
  font-weight: normal;
}

/* ===== 导航栏 ===== */
.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(15, 15, 19, 0.85);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border);
}

.navbar-admin {
  background: var(--bg-card);
  border-bottom: 2px solid var(--primary);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
}

.navbar-inner {
  display: flex;
  align-items: center;
  height: 64px;
  gap: 32px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  flex-shrink: 0;
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  font-size: 20px;
  font-weight: 700;
  background: linear-gradient(135deg, var(--primary-light), var(--primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-links {
  display: flex;
  gap: 4px;
  flex: 1;
}

.nav-link {
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  transition: var(--transition-fast);
  text-decoration: none;
}

.nav-link:hover,
.nav-link.active {
  color: var(--primary);
  background: rgba(230, 126, 34, 0.1);
}

.nav-toggle-area {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-greeting {
  font-size: 14px;
  color: var(--text-secondary);
  background: var(--bg-surface);
  padding: 6px 12px;
  border-radius: 20px;
  border: 1px solid var(--border);
}

/* 移动端菜单 */
.mobile-menu-btn {
  display: none;
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
}

.hamburger {
  display: block;
  width: 24px;
  height: 2px;
  background: var(--text-primary);
  position: relative;
  transition: var(--transition);
}

.hamburger::before,
.hamburger::after {
  content: '';
  position: absolute;
  width: 24px;
  height: 2px;
  background: var(--text-primary);
  transition: var(--transition);
}

.hamburger::before { top: -7px; }
.hamburger::after { bottom: -7px; }

.hamburger.open {
  background: transparent;
}
.hamburger.open::before {
  top: 0;
  transform: rotate(45deg);
}
.hamburger.open::after {
  bottom: 0;
  transform: rotate(-45deg);
}

.mobile-nav {
  display: none;
  flex-direction: column;
  padding: 8px 16px 16px;
  border-top: 1px solid var(--border);
}

.mobile-link {
  padding: 12px 16px;
  color: var(--text-secondary);
  font-size: 15px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--transition-fast);
}

.mobile-link:hover,
.mobile-link.active {
  color: var(--primary);
  background: rgba(230, 126, 34, 0.1);
}

/* ===== 内容区 ===== */
.main-content {
  flex: 1;
  padding: 32px 0;
}

/* ===== 页脚 ===== */
.footer {
  padding: 20px 0;
  border-top: 1px solid var(--border);
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

/* ===== 欢迎提示 Toast ===== */
.welcome-toast {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 2000;
  width: 340px;
  padding: 24px;
  /* 强化背景：使用更深且不透明度稍高的颜色，并加强模糊效果 */
  background: rgba(20, 20, 25, 0.95);
  backdrop-filter: blur(25px);
  -webkit-backdrop-filter: blur(25px);
  /* 强化边框：增加一点亮色边缘，突出层次感 */
  border: 1px solid rgba(255, 255, 255, 0.15);
  /* 强化阴影：使用多层阴影营造深度感 */
  box-shadow: 
    0 10px 30px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.05),
    inset 0 1px 1px rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  overflow: hidden;
}

.toast-body {
  display: flex;
  gap: 18px;
  position: relative;
  align-items: flex-start;
}

.toast-icon {
  font-size: 36px;
  flex-shrink: 0;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
}

.toast-content {
  flex: 1;
}

.toast-title {
  font-size: 17px;
  font-weight: 800;
  margin-bottom: 8px;
  color: #ffffff; /* 强行固定白色，确保在深色背景下绝对清晰 */
  letter-spacing: -0.02em;
}

.toast-text {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8); /* 略带透明的白色 */
  line-height: 1.5;
  margin: 4px 0;
}

.highlight {
  color: #4facfe; /* 使用更亮的天蓝色，对比度更高 */
  font-weight: 700;
  text-shadow: 0 0 12px rgba(79, 172, 254, 0.3);
}

.toast-close {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #ffffff;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 16px;
  cursor: pointer;
  position: absolute;
  top: -12px;
  right: -12px;
  transition: all 0.2s ease;
}

.toast-close:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: rotate(90deg);
}

.toast-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);
  box-shadow: 0 0 10px rgba(79, 172, 254, 0.5);
  animation: progress 5s linear forwards;
}

@keyframes progress {
  from { width: 100%; }
  to { width: 0%; }
}

/* 过渡动画 */
.toast-enter-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast-leave-active {
  transition: all 0.3s ease-in;
}

.toast-enter-from {
  transform: translateX(50px) scale(0.9);
  opacity: 0;
}
.toast-leave-to {
  transform: translateY(20px);
  opacity: 0;
}

@media (max-width: 768px) {
  .nav-links,
  .nav-toggle-area {
    display: none;
  }
  .mobile-menu-btn {
    display: block;
    margin-left: auto;
  }
  .mobile-nav.open {
    display: flex;
  }
  .main-content {
    padding: 20px 0;
  }
  .welcome-toast {
    bottom: 20px;
    right: 20px;
    left: 20px;
    width: auto;
  }
}

</style>
