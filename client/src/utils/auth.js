export function setToken(token) {
  localStorage.setItem('token', token)
}

export function getToken() {
  return localStorage.getItem('token')
}

export function removeToken() {
  localStorage.removeItem('token')
}

export function setUser(user) {
  localStorage.setItem('user', JSON.stringify(user))
  window.dispatchEvent(new Event('auth-change'))
}

export function getUser() {
  try {
    const user = localStorage.getItem('user')
    return user ? JSON.parse(user) : null
  } catch (e) {
    return null
  }
}

export function removeUser() {
  localStorage.removeItem('user')
}

export function logout() {
  removeToken()
  removeUser()
  window.dispatchEvent(new Event('auth-change'))
}
