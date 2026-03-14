import axios from 'axios'
import { getToken, logout } from '../utils/auth'

const api = axios.create({
  baseURL: '/api',
})

// 请求拦截器：注入 Token
api.interceptors.request.use(config => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, error => {
  return Promise.reject(error)
})

// 响应拦截器：处理 401
api.interceptors.response.use(res => res, error => {
  if (error.response && error.response.status === 401) {
    logout()
    // 由于不是在组件内，无法直接使用 router，只能做页面跳转
    // 更好的方式可以通过提供统一的事件总线或回调处理，此处简化处理：
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
      window.location.href = '/login?expired=1'
    }
  }
  return Promise.reject(error)
})

export default api
