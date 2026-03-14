<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login as apiLogin } from '@/api/auth'
import { setToken, setUser } from '@/utils/auth'

const router = useRouter()
const form = ref({
  username: '',
  password: ''
})
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  if (!form.value.username || !form.value.password) {
    errorMsg.value = '请输入账号和密码'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await apiLogin(form.value)
    if (res.success) {
      setToken(res.data.token)
      setUser(res.data.user)
      if (res.data.user.role === 'admin') {
        router.push('/admin/orders')
      } else {
        router.push('/')
      }
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-container fade-in">
    <div class="auth-card card">
      <div class="auth-header">
        <h2>👋 欢迎登录半亩方塘</h2>
        <p>开启美味的一天</p>
      </div>

      <form @submit.prevent="handleLogin" class="auth-form">
        <div v-if="errorMsg" class="error-alert">{{ errorMsg }}</div>
        
        <div class="form-group">
          <label>账号</label>
          <input v-model="form.username" type="text" class="input" placeholder="输入账号 (超管: admin)" required />
        </div>
        
        <div class="form-group">
          <label>密码</label>
          <input v-model="form.password" type="password" class="input" placeholder="输入密码 (超管: 888888)" required />
        </div>

        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading">
          {{ loading ? '登录中...' : '立即登录' }}
        </button>

        <div class="auth-links">
          还没有账号？ <router-link to="/register">立即注册</router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.auth-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 160px);
  padding: 20px;
}

.auth-card {
  width: 100%;
  max-width: 400px;
  padding: 40px;
}

.auth-header {
  text-align: center;
  margin-bottom: 30px;
}

.auth-header h2 {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
  background: linear-gradient(135deg, var(--primary-light), var(--primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.auth-header p {
  color: var(--text-secondary);
  font-size: 14px;
}

.error-alert {
  background: rgba(231, 76, 60, 0.1);
  color: var(--danger);
  padding: 10px 14px;
  border-radius: 6px;
  margin-bottom: 20px;
  font-size: 14px;
  border: 1px solid rgba(231, 76, 60, 0.3);
}

.auth-links {
  margin-top: 24px;
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}

.auth-links a {
  color: var(--primary);
  text-decoration: none;
  font-weight: 500;
}

.auth-links a:hover {
  text-decoration: underline;
}
</style>
