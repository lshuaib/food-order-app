<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { createOrder } from '@/api/orders'
import { getCart, updateCartQuantity, removeFromCart, clearCart as apiClearCart } from '@/api/cart'
import { getUser } from '@/utils/auth'

const router = useRouter()
const cartItems = ref([])
const note = ref('')
const submitting = ref(false)
const isLoading = ref(true)
const toastMsg = ref('')
const toastVisible = ref(false)

onMounted(async () => {
  if (getUser()) {
    await loadCart()
  } else {
    isLoading.value = false
  }
})

async function loadCart() {
  isLoading.value = true
  try {
    const res = await getCart()
    cartItems.value = res.data || []
  } catch (e) {
    console.error('加载购物车失败', e)
    showToast('加载购物车失败')
  } finally {
    isLoading.value = false
  }
}

function showToast(msg) {
  toastMsg.value = msg
  toastVisible.value = true
  setTimeout(() => { toastVisible.value = false }, 2000)
}

const totalPrice = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
})

async function updateQuantity(index, delta) {
  const item = cartItems.value[index]
  const newQuantity = item.quantity + delta
  
  // Optimistic update
  const oldQuantity = item.quantity
  item.quantity = newQuantity
  
  if (newQuantity <= 0) {
    cartItems.value.splice(index, 1)
  }
  
  try {
    await updateCartQuantity(item.dish_id, newQuantity)
  } catch (e) {
    // Revert on failure
    showToast('更新数量失败')
    if (newQuantity <= 0) {
      cartItems.value.splice(index, 0, item)
    }
    item.quantity = oldQuantity
  }
}

async function removeItem(index) {
  const item = cartItems.value[index]
  cartItems.value.splice(index, 1)
  try {
    await removeFromCart(item.dish_id)
  } catch (e) {
    showToast('移除商品失败')
    cartItems.value.splice(index, 0, item)
  }
}

async function clearCart() {
  const prevItems = [...cartItems.value]
  cartItems.value = []
  try {
    await apiClearCart()
  } catch (e) {
    showToast('清空购物车失败')
    cartItems.value = prevItems
  }
}

async function submitOrder() {
  if (cartItems.value.length === 0) return
  submitting.value = true
  try {
    const items = cartItems.value.map(item => ({
      dish_id: item.dish_id,
      quantity: item.quantity
    }))
    await createOrder({ items, note: note.value })
    cartItems.value = [] // 乐观清空
    apiClearCart() // 通知后端清空
    note.value = ''
    toastMsg.value = '🎉 下单成功！'
    toastVisible.value = true
    setTimeout(() => {
      toastVisible.value = false
      router.push('/orders')
    }, 1500)
  } catch (e) {
    toastMsg.value = '下单失败：' + (e.response?.data?.message || e.message)
    toastVisible.value = true
    setTimeout(() => { toastVisible.value = false }, 3000)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1 class="page-title">🛒 购物车</h1>
      <button v-if="cartItems.length" class="btn btn-secondary btn-sm" @click="clearCart">
        清空购物车
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="isLoading" class="loading">加载购物车中...</div>

    <!-- 空购物车 -->
    <div v-else-if="cartItems.length === 0" class="empty-state fade-in">
      <div class="empty-icon">🛒</div>
      <p>购物车是空的</p>
      <button class="btn btn-primary" @click="router.push('/')">去看看菜单</button>
    </div>

    <!-- 购物车列表 -->
    <div v-else class="cart-layout fade-in">
      <div class="cart-items">
        <div v-for="(item, index) in cartItems" :key="item.dish_id" class="cart-item card">
          <div class="cart-item-image-wrap">
            <img v-if="item.image" :src="item.image" :alt="item.dish_name" class="cart-item-image" />
            <div v-else class="cart-item-image-placeholder">🍲</div>
          </div>
          <div class="cart-item-info">
            <h3 class="cart-item-name">{{ item.dish_name }}</h3>
            <span class="cart-item-price">¥{{ item.price.toFixed(2) }}</span>
          </div>
          <div class="cart-item-qty">
            <button class="qty-btn" @click="updateQuantity(index, -1)">−</button>
            <span class="qty-num">{{ item.quantity }}</span>
            <button class="qty-btn" @click="updateQuantity(index, 1)">+</button>
          </div>
          <div class="cart-item-subtotal">
            ¥{{ (item.price * item.quantity).toFixed(2) }}
          </div>
          <button class="remove-btn" @click="removeItem(index)">✕</button>
        </div>
      </div>

      <!-- 结算区 -->
      <div class="cart-summary card">
        <h3 class="summary-title">订单摘要</h3>
        <div class="summary-items">
          <div v-for="item in cartItems" :key="item.dish_id" class="summary-line">
            <span>{{ item.dish_name }} × {{ item.quantity }}</span>
            <span>¥{{ (item.price * item.quantity).toFixed(2) }}</span>
          </div>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-total">
          <span>合计</span>
          <span class="total-price">¥{{ totalPrice.toFixed(2) }}</span>
        </div>
        <div class="form-group">
          <label class="form-label">备注（可选）</label>
          <textarea v-model="note" class="textarea" rows="3" placeholder="如：少辣、不要葱..."></textarea>
        </div>
        <button
          class="btn btn-primary btn-lg"
          style="width: 100%"
          :disabled="submitting"
          @click="submitOrder"
        >
          {{ submitting ? '提交中...' : '确认下单' }}
        </button>
      </div>
    </div>

    <div v-if="toastVisible" class="toast toast-success">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.cart-layout {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 32px;
  align-items: start;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
}

.cart-item-image-wrap {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  flex-shrink: 0;
}

.cart-item-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cart-item-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  background: var(--bg-surface);
}

.cart-item-info {
  flex: 1;
  min-width: 0;
}

.cart-item-name {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}

.cart-item-price {
  font-size: 13px;
  color: var(--text-muted);
}

.cart-item-qty {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qty-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: 50%;
  color: var(--text-primary);
  font-size: 16px;
  cursor: pointer;
  transition: var(--transition);
  font-family: inherit;
}

.qty-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.qty-num {
  font-size: 16px;
  font-weight: 600;
  min-width: 24px;
  text-align: center;
}

.cart-item-subtotal {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
  min-width: 80px;
  text-align: right;
}

.remove-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 14px;
  cursor: pointer;
  transition: var(--transition);
  border-radius: 50%;
}

.remove-btn:hover {
  color: var(--danger);
  background: rgba(231, 76, 60, 0.1);
}

/* 结算区 */
.cart-summary {
  padding: 24px;
  position: sticky;
  top: 96px;
}

.summary-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 16px;
}

.summary-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: var(--text-secondary);
}

.summary-divider {
  height: 1px;
  background: var(--border);
  margin: 16px 0;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 20px;
}

.total-price {
  font-size: 24px;
  font-weight: 900;
  color: var(--primary);
}

@media (max-width: 768px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }
  .cart-item {
    flex-wrap: wrap;
  }
  .cart-item-subtotal {
    min-width: auto;
  }
}
</style>
