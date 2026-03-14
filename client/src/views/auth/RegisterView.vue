<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { register as apiRegister } from '@/api/auth'

const router = useRouter()
const form = ref({
  username: '',
  password: '',
  name: ''
})
const loading = ref(false)
const errorMsg = ref('')

async function handleRegister() {
  if (!form.value.username || !form.value.password || !form.value.name) {
    errorMsg.value = '请填写完整信息'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await apiRegister(form.value)
    if (res.success) {
      alert('注册成功，请使用新账号登录')
      router.push('/login')
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || '注册失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-container fade-in">
    <div class="auth-card card">
      <div class="auth-header">
        <h2>✨ 注册新账号</h2>
        <p>加入半亩方塘，立刻点餐</p>
      </div>

      <form @submit.prevent="handleRegister" class="auth-form">
        <div v-if="errorMsg" class="error-alert">{{ errorMsg }}</div>
        
        <div class="form-group">
          <label>姓名/称呼</label>
          <input v-model="form.name" type="text" class="input" placeholder="输入您的称呼" required />
        </div>

        <div class="form-group">
          <label>登录账号</label>
          <input v-model="form.username" type="text" class="input" placeholder="输入用于登录的账号 (字母数字组合)" required />
        </div>
        
        <div class="form-group">
          <label>登录密码</label>
          <input v-model="form.password" type="password" class="input" placeholder="输入账号密码" required />
        </div>

        <button type="submit" class="btn btn-primary btn-lg" style="width: 100%" :disabled="loading">
          {{ loading ? '正在注册...' : '立即注册' }}
        </button>

        <div class="auth-links">
          已有账号？ <router-link to="/login">返回登录</router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
/* 样式与 LoginView 共享 */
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
