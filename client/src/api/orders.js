import api from './axios'

// 获取订单列表（可按下单人筛选）
export function getOrders(user_id) {
  const params = user_id ? { user_id } : {}
  return api.get('/orders', { params }).then(res => res.data)
}

// 获取所有下单人名称（后台筛选用）
export function getCustomerList() {
  return api.get('/orders/customers/list').then(res => res.data)
}

// 获取单个订单
export function getOrder(id) {
  return api.get(`/orders/${id}`).then(res => res.data)
}

// 创建订单
export function createOrder(data) {
  return api.post('/orders', data).then(res => res.data)
}

// 更新订单状态
export function updateOrderStatus(id, status) {
  return api.put(`/orders/${id}/status`, { status }).then(res => res.data)
}
