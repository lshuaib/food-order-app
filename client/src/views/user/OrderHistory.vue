<script setup>
import { ref, onMounted } from 'vue'
import { getOrders } from '@/api/orders'

const orders = ref([])
const loading = ref(true)
const expandedOrder = ref(null)

const statusMap = {
  pending: { label: '待处理', class: 'badge-pending', icon: '⏳' },
  received: { label: '已收到', class: 'badge-received', icon: '✅' },
  served: { label: '已出餐', class: 'badge-served', icon: '🍽️' },
  completed: { label: '已完成', class: 'badge-completed', icon: '🎉' },
  cancelled: { label: '已取消', class: 'badge-cancelled', icon: '❌' },
}

onMounted(async () => {
  try {
    const res = await getOrders()
    orders.value = res.data
  } catch (e) {
    console.error('加载订单失败', e)
  } finally {
    loading.value = false
  }
})

function toggleExpand(orderId) {
  expandedOrder.value = expandedOrder.value === orderId ? null : orderId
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
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1 class="page-title">📋 订单记录</h1>
    </div>

    <div v-if="loading" class="loading">加载中</div>

    <div v-else-if="orders.length === 0" class="empty-state fade-in">
      <div class="empty-icon">📋</div>
      <p>暂无订单记录</p>
      <router-link to="/" class="btn btn-primary">去下单</router-link>
    </div>

    <div v-else class="order-list">
      <div
        v-for="(order, index) in orders"
        :key="order.id"
        :class="['order-card', 'card', 'fade-in', { expanded: expandedOrder === order.id }]"
        :style="{ animationDelay: `${index * 0.05}s` }"
        style="opacity: 0"
      >
        <div class="order-header" @click="toggleExpand(order.id)">
          <div class="order-main-info">
            <span class="order-no">{{ order.order_no }}</span>
            <span :class="['badge', statusMap[order.status]?.class]">
              {{ statusMap[order.status]?.icon }} {{ statusMap[order.status]?.label }}
            </span>
          </div>
          <div class="order-meta">
            <span class="order-time">{{ formatTime(order.created_at) }}</span>
            <span class="order-total">¥{{ order.total_price.toFixed(2) }}</span>
            <span class="expand-icon">{{ expandedOrder === order.id ? '▲' : '▼' }}</span>
          </div>
        </div>

        <!-- 菜品缩略预览（未展开时显示） -->
        <div v-if="expandedOrder !== order.id" class="order-preview">
          <span class="preview-text">
            {{ order.items.map(i => i.dish_name).join('、') }}
          </span>
          <span class="preview-count">共 {{ order.items.reduce((s, i) => s + i.quantity, 0) }} 件</span>
        </div>

        <!-- 展开详情 -->
        <div v-if="expandedOrder === order.id" class="order-detail">
          <!-- 进度条 -->
          <div class="status-progress" v-if="order.status !== 'cancelled'">
            <div :class="['progress-step', { active: true }]">
              <div class="step-dot"></div>
              <span>下单</span>
            </div>
            <div class="progress-line" :class="{ filled: ['received','served','completed'].includes(order.status) }"></div>
            <div :class="['progress-step', { active: ['received','served','completed'].includes(order.status) }]">
              <div class="step-dot"></div>
              <span>已收到</span>
            </div>
            <div class="progress-line" :class="{ filled: ['served','completed'].includes(order.status) }"></div>
            <div :class="['progress-step', { active: ['served','completed'].includes(order.status) }]">
              <div class="step-dot"></div>
              <span>已出餐</span>
            </div>
            <div class="progress-line" :class="{ filled: order.status === 'completed' }"></div>
            <div :class="['progress-step', { active: order.status === 'completed' }]">
              <div class="step-dot"></div>
              <span>完成</span>
            </div>
          </div>

          <!-- 菜品列表 -->
          <div class="order-items-list">
            <div v-for="item in order.items" :key="item.id" class="order-item-row">
              <div class="item-image-wrap">
                <img v-if="item.dish_image" :src="item.dish_image" :alt="item.dish_name" class="item-image" />
                <div v-else class="item-image-placeholder">🍲</div>
              </div>
              <div class="item-info">
                <span class="item-name">{{ item.dish_name }}</span>
                <span class="item-unit-price">¥{{ item.price.toFixed(2) }}/份</span>
              </div>
              <span class="item-qty">× {{ item.quantity }}</span>
              <span class="item-price">¥{{ (item.price * item.quantity).toFixed(2) }}</span>
            </div>
          </div>

          <!-- 合计 -->
          <div class="order-total-row">
            <span>合计</span>
            <span class="total-amount">¥{{ order.total_price.toFixed(2) }}</span>
          </div>

          <div v-if="order.note" class="order-note">
            <span class="note-label">📝 备注：</span>{{ order.note }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-card {
  cursor: pointer;
  transition: var(--transition);
}

.order-card:hover {
  transform: translateY(-1px);
}

.order-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  gap: 16px;
}

.order-main-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-no {
  font-size: 15px;
  font-weight: 600;
  font-family: monospace;
  color: var(--text-primary);
}

.order-meta {
  display: flex;
  align-items: center;
  gap: 20px;
}

.order-time {
  font-size: 13px;
  color: var(--text-muted);
}

.order-total {
  font-size: 18px;
  font-weight: 700;
  color: var(--primary);
}

.expand-icon {
  font-size: 12px;
  color: var(--text-muted);
  transition: var(--transition);
}

/* 缩略预览 */
.order-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px 16px;
  gap: 12px;
}

.preview-text {
  font-size: 13px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.preview-count {
  font-size: 13px;
  color: var(--text-secondary);
  white-space: nowrap;
}

/* 进度条 */
.status-progress {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 20px;
  gap: 0;
  border-bottom: 1px solid var(--border);
  margin-bottom: 16px;
}

.progress-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
  transition: var(--transition);
}

.progress-step.active {
  color: var(--primary);
}

.step-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--bg-input);
  border: 2px solid var(--text-muted);
  transition: var(--transition);
}

.progress-step.active .step-dot {
  background: var(--primary);
  border-color: var(--primary);
  box-shadow: 0 0 8px var(--primary-glow);
}

.progress-line {
  width: 40px;
  height: 2px;
  background: var(--border);
  margin-bottom: 20px;
  transition: var(--transition);
}

.progress-line.filled {
  background: var(--primary);
}

/* 展开详情 */
.order-detail {
  padding: 0 20px 20px;
  border-top: 1px solid var(--border);
}

.order-items-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 16px;
}

.order-item-row {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 14px;
}

.item-image-wrap {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.item-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  background: var(--bg-surface);
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  display: block;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.item-unit-price {
  font-size: 12px;
  color: var(--text-muted);
}

.item-qty {
  color: var(--text-muted);
  min-width: 40px;
}

.item-price {
  font-weight: 600;
  color: var(--text-primary);
  min-width: 80px;
  text-align: right;
}

/* 合计行 */
.order-total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  margin-top: 8px;
  border-top: 1px dashed var(--border);
  font-size: 15px;
  font-weight: 600;
}

.total-amount {
  font-size: 20px;
  font-weight: 700;
  color: var(--primary);
}

.order-note {
  margin-top: 12px;
  padding: 10px 14px;
  background: var(--bg-surface);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-secondary);
}

.note-label {
  color: var(--text-muted);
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

@media (max-width: 768px) {
  .order-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .order-meta {
    width: 100%;
    justify-content: space-between;
  }
  .progress-line {
    width: 24px;
  }
}
</style>
