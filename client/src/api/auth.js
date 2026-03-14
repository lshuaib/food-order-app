import api from './axios'

export function login(data) {
  return api.post('/auth/login', data).then(res => res.data)
}

export function register(data) {
  return api.post('/auth/register', data).then(res => res.data)
}
