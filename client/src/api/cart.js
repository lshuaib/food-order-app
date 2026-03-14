import api from './axios'

// 获取购物车列表
export function getCart() {
  return api.get('/cart').then(res => res.data)
}

// 增加数量或加入新菜品
export function addToCart(dish_id, quantity = 1) {
  return api.post('/cart', { dish_id, quantity }).then(res => res.data)
}

// 覆盖更新数量
export function updateCartQuantity(dish_id, quantity) {
  return api.put(`/cart/${dish_id}`, { quantity }).then(res => res.data)
}

// 从购物车删除某菜品
export function removeFromCart(dish_id) {
  return api.delete(`/cart/${dish_id}`).then(res => res.data)
}

// 清空购物车
export function clearCart() {
  return api.delete('/cart').then(res => res.data)
}
