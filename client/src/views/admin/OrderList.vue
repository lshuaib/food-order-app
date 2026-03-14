<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { getOrders, updateOrderStatus, getCustomerList } from '@/api/orders'

const orders = ref([])
const customers = ref([])
const activeCustomer = ref('')
const loading = ref(true)
const activeTab = ref('all')
const toastMsg = ref('')
const toastVisible = ref(false)
const toastType = ref('success')

const statusMap = {
  pending: { label: '待处理', class: 'badge-pending', icon: '⏳' },
  received: { label: '已收到', class: 'badge-received', icon: '✅' },
  served: { label: '已出餐', class: 'badge-served', icon: '🍽️' },
  completed: { label: '已完成', class: 'badge-completed', icon: '🎉' },
  cancelled: { label: '已取消', class: 'badge-cancelled', icon: '❌' },
}

// 状态流转：每个状态可以转为哪些状态
const statusActions = {
  pending: [
    { target: 'received', label: '确认收到', btnClass: 'btn-info' },
    { target: 'cancelled', label: '取消订单', btnClass: 'btn-danger' },
  ],
  received: [
    { target: 'served', label: '已出餐', btnClass: 'btn-primary' },
    { target: 'cancelled', label: '取消订单', btnClass: 'btn-danger' },
  ],
  served: [
    { target: 'completed', label: '标记完成', btnClass: 'btn-success' },
  ],
  completed: [],
  cancelled: [],
}

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待处理' },
  { key: 'received', label: '已收到' },
  { key: 'served', label: '已出餐' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

const filteredOrders = computed(() => {
  if (activeTab.value === 'all') return orders.value
  return orders.value.filter(o => o.status === activeTab.value)
})

// 统计各状态数量
const statusCounts = computed(() => {
  const counts = { all: orders.value.length }
  for (const key of ['pending', 'received', 'served', 'completed', 'cancelled']) {
    counts[key] = orders.value.filter(o => o.status === key).length
  }
  return counts
})

onMounted(async () => {
  await Promise.all([loadCustomers(), loadOrders()])
})

// 当选择的顾客变化时，重新加载订单
watch(activeCustomer, () => {
  loadOrders()
})

async function loadCustomers() {
  try {
    const res = await getCustomerList()
    customers.value = res.data
  } catch (e) {
    console.error('加载顾客列表失败', e)
  }
}

async function loadOrders() {
  loading.value = true
  try {
    const res = await getOrders(activeCustomer.value)
    orders.value = res.data
  } catch (e) {
    console.error('加载订单失败', e)
  } finally {
    loading.value = false
  }
}

async function changeStatus(orderId, newStatus) {
  try {
    await updateOrderStatus(orderId, newStatus)
    showToast(`订单状态已更新为：${statusMap[newStatus].label}`)
    await loadOrders()
  } catch (e) {
    showToast('更新失败: ' + (e.response?.data?.message || e.message), 'error')
  }
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function showToast(msg, type = 'success') {
  toastMsg.value = msg
  toastType.value = type
  toastVisible.value = true
  setTimeout(() => { toastVisible.value = false }, 2500)
}
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1 class="page-title">📦 订单管理</h1>
      <div class="header-actions">
        <select v-model="activeCustomer" class="input customer-select">
          <option value="">所有顾客</option>
          <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.customer_name }}</option>
        </select>
        <button class="btn btn-secondary btn-sm" @click="() => { loadCustomers(); loadOrders(); }">🔄 刷新</button>
      </div>
    </div>

    <!-- 状态筛选 Tabs -->
    <div class="status-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-btn', { active: activeTab === tab.key }]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
        <span v-if="statusCounts[tab.key]" class="tab-count">{{ statusCounts[tab.key] }}</span>
      </button>
    </div>

    <div v-if="loading" class="loading">加载中</div>

    <div v-else-if="filteredOrders.length === 0" class="empty-state fade-in">
      <div class="empty-icon">📦</div>
      <p>暂无{{ activeTab === 'all' ? '' : statusMap[activeTab]?.label }}订单</p>
    </div>

    <!-- 订单列表 -->
    <div v-else class="admin-order-list">
      <div
        v-for="(order, index) in filteredOrders"
        :key="order.id"
        class="admin-order-card card fade-in"
        :style="{ animationDelay: `${index * 0.04}s` }"
        style="opacity: 0"
      >
        <div class="ao-header">
          <div class="ao-header-left">
            <span class="ao-order-no">{{ order.order_no }}</span>
            <span v-if="order.customer_name" class="ao-customer-name">👤 {{ order.customer_name }}</span>
            <span :class="['badge', statusMap[order.status]?.class]">
              {{ statusMap[order.status]?.icon }} {{ statusMap[order.status]?.label }}
            </span>
          </div>
          <div class="ao-header-right">
            <span class="ao-time">{{ formatTime(order.created_at) }}</span>
          </div>
        </div>

        <!-- 商品列表 -->
        <div class="ao-items">
          <div v-for="item in order.items" :key="item.id" class="ao-item">
            <div class="ao-item-img-wrap">
              <img v-if="item.dish_image" :src="item.dish_image" :alt="item.dish_name" class="ao-item-img" />
              <div v-else class="ao-item-img-placeholder">🍲</div>
            </div>
            <div class="ao-item-info">
              <span class="ao-item-name">{{ item.dish_name }}</span>
              <span class="ao-item-price">¥{{ item.price.toFixed(2) }} × {{ item.quantity }}</span>
            </div>
            <span class="ao-item-subtotal">¥{{ (item.price * item.quantity).toFixed(2) }}</span>
          </div>
        </div>

        <!-- 备注 -->
        <div v-if="order.note" class="ao-note">
          <span class="note-icon">📝</span> {{ order.note }}
        </div>

        <!-- 底部操作栏 -->
        <div class="ao-footer">
          <div class="ao-total">
            合计：<strong>¥{{ order.total_price.toFixed(2) }}</strong>
          </div>
          <div class="ao-actions">
            <button
              v-for="action in statusActions[order.status]"
              :key="action.target"
              :class="['btn', 'btn-sm', action.btnClass]"
              @click="changeStatus(order.id, action.target)"
            >
              {{ action.label }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="toastVisible" :class="['toast', `toast-${toastType}`]">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
/* 状态 Tabs */
.status-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 24px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.tab-btn {
  padding: 8px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 20px;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 6px;
}

.tab-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.tab-btn.active {
  background: var(--primary);
  border-color: transparent;
  color: white;
}

.tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.15);
}

.tab-btn:not(.active) .tab-count {
  background: var(--bg-surface);
  color: var(--text-primary);
}

/* 订单卡片 */
.admin-order-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.admin-order-card {
  border-radius: var(--radius-md);
}

.ao-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
}

.ao-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ao-order-no {
  font-size: 15px;
  font-weight: 600;
  font-family: monospace;
  color: var(--text-primary);
}

.ao-customer-name {
  font-size: 14px;
  color: var(--primary);
  background: rgba(230, 126, 34, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.ao-time {
  font-size: 13px;
  color: var(--text-muted);
}

/* 商品列表 */
.ao-items {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ao-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ao-item-img-wrap {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.ao-item-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ao-item-img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: var(--bg-surface);
}

.ao-item-info {
  flex: 1;
  min-width: 0;
}

.ao-item-name {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.ao-item-price {
  font-size: 12px;
  color: var(--text-muted);
}

.ao-item-subtotal {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  min-width: 70px;
  text-align: right;
}

/* 备注 */
.ao-note {
  padding: 0 20px 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.note-icon {
  font-size: 12px;
}

/* 底部操作栏 */
.ao-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
  background: var(--bg-surface);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}

.ao-total {
  font-size: 14px;
  color: var(--text-secondary);
}

.ao-total strong {
  font-size: 18px;
  color: var(--primary);
}

.ao-actions {
  display: flex;
  gap: 8px;
}

/* 新增按钮样式 */
.btn-info {
  background: linear-gradient(135deg, var(--info), #2980b9);
  color: white;
}

.btn-info:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

/* Badge 新增状态 */
.badge-received {
  background: rgba(52, 152, 219, 0.15);
  color: var(--info);
}

.badge-served {
  background: rgba(230, 126, 34, 0.15);
  color: var(--primary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.customer-select {
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
  width: auto;
  min-width: 120px;
}

@media (max-width: 768px) {
  .ao-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .ao-footer {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  .ao-actions {
    justify-content: flex-end;
  }
}
</style>
