<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDish } from '@/api/dishes'
import { addToCart as apiAddToCart } from '@/api/cart'
import { getUser } from '@/utils/auth'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'

const route = useRoute()
const router = useRouter()
const dish = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await getDish(route.params.id)
    dish.value = res.data
  } catch (e) {
    console.error('加载菜品详情失败', e)
  } finally {
    loading.value = false
  }
})

async function addToCart() {
  if (!dish.value) return
  if (!getUser()) {
    toastMsg.value = '需要登录后才能加入购物车'
    toastVisible.value = true
    setTimeout(() => { 
      toastVisible.value = false
      router.push('/login') 
    }, 800)
    return
  }
  
  try {
    await apiAddToCart(dish.value.id, 1)
    toastMsg.value = '已加入购物车'
    toastVisible.value = true
    setTimeout(() => { toastVisible.value = false }, 2000)
  } catch (e) {
    toastMsg.value = '加入购物车失败：' + (e.response?.data?.message || '未知错误')
    toastVisible.value = true
    setTimeout(() => { toastVisible.value = false }, 2000)
  }
}

const toastMsg = ref('')
const toastVisible = ref(false)
</script>

<template>
  <div class="container">
    <div v-if="loading" class="loading">加载中</div>

    <div v-else-if="!dish" class="empty-state">
      <div class="empty-icon">❌</div>
      <p>菜品不存在</p>
      <button class="btn btn-primary" @click="router.push('/')">返回菜单</button>
    </div>

    <div v-else class="detail-page fade-in">
      <!-- 返回按钮 -->
      <button class="back-btn" @click="router.back()">← 返回</button>

      <!-- 菜品头部 -->
      <div class="detail-header">
        <div class="detail-image-wrap">
          <img
            v-if="dish.image"
            :src="dish.image"
            :alt="dish.name"
            class="detail-image"
          />
          <div v-else class="detail-image-placeholder">🍲</div>
        </div>
        <div class="detail-meta">
          <div class="detail-tags">
            <span class="detail-category">{{ dish.category }}</span>
            <span class="detail-sales">🔥 已售 {{ dish.sales || 0 }} 份</span>
          </div>
          <h1 class="detail-name">{{ dish.name }}</h1>
          <p class="detail-desc">{{ dish.description || '暂无描述' }}</p>
          <div class="detail-price-row">
            <span class="detail-price">¥{{ dish.price.toFixed(2) }}</span>
            <button class="btn btn-primary btn-lg" @click="addToCart">🛒 加入购物车</button>
          </div>
        </div>
      </div>

      <!-- 做法步骤 (Markdown) -->
      <div v-if="dish.recipe" class="recipe-section">
        <h2 class="section-title">📖 做法步骤</h2>
        <div class="recipe-content">
          <MdPreview
            :modelValue="dish.recipe"
            previewTheme="github"
            :theme="'dark'"
          />
        </div>
      </div>
    </div>

    <div v-if="toastVisible" class="toast toast-success">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: var(--transition);
  margin-bottom: 24px;
  font-family: inherit;
}

.back-btn:hover {
  color: var(--primary);
  border-color: var(--primary);
}

.detail-header {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  margin-bottom: 48px;
}

.detail-image-wrap {
  border-radius: var(--radius-lg);
  overflow: hidden;
  aspect-ratio: 4 / 3;
}

.detail-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 80px;
  background: linear-gradient(135deg, var(--bg-surface), var(--bg-card));
  border-radius: var(--radius-lg);
}

.detail-meta {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.detail-tags {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.detail-category {
  display: inline-block;
  padding: 4px 14px;
  background: rgba(230, 126, 34, 0.15);
  color: var(--primary);
  border-radius: 16px;
  font-size: 13px;
  font-weight: 500;
}

.detail-sales {
  display: inline-block;
  padding: 4px 14px;
  background: rgba(231, 76, 60, 0.1);
  color: var(--danger);
  border-radius: 16px;
  font-size: 13px;
  font-weight: 600;
}

.detail-name {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--text-primary);
}

.detail-desc {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.7;
  margin-bottom: 24px;
}

.detail-price-row {
  display: flex;
  align-items: center;
  gap: 24px;
}

.detail-price {
  font-size: 36px;
  font-weight: 900;
  color: var(--primary);
}

/* 做法步骤 */
.recipe-section {
  margin-top: 20px;
}

.section-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--border);
  color: var(--text-primary);
}

.recipe-content {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 24px;
  overflow: hidden;
}

/* Markdown 预览样式覆盖 */
.recipe-content :deep(.md-editor-preview-wrapper) {
  padding: 0;
}

.recipe-content :deep(.md-editor) {
  background: transparent !important;
}

.recipe-content :deep(img) {
  border-radius: var(--radius-sm);
  margin: 16px 0;
  max-height: 400px;
  object-fit: contain;
}

@media (max-width: 768px) {
  .detail-header {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .detail-name {
    font-size: 24px;
  }
  .detail-price {
    font-size: 28px;
  }
}
</style>
