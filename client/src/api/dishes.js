import api from './axios'

// 获取菜品列表
export function getDishes(category) {
  const params = category && category !== '全部' ? { category } : {}
  return api.get('/dishes', { params }).then(res => res.data)
}

// 获取菜品分类
export function getCategories() {
  return api.get('/dishes/categories').then(res => res.data)
}

// 获取单个菜品
export function getDish(id) {
  return api.get(`/dishes/${id}`).then(res => res.data)
}

// 新增菜品
export function createDish(data) {
  return api.post('/dishes', data).then(res => res.data)
}

// 更新菜品
export function updateDish(id, data) {
  return api.put(`/dishes/${id}`, data).then(res => res.data)
}

// 删除菜品
export function deleteDish(id) {
  return api.delete(`/dishes/${id}`).then(res => res.data)
}

// 上传图片
export function uploadImage(file) {
  const formData = new FormData()
  formData.append('image', file)
  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(res => res.data)
}
