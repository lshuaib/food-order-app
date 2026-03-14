<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getDishes, getCategories } from '@/api/dishes'
import { addToCart as apiAddToCart } from '@/api/cart'
import { getUser } from '@/utils/auth'

const router = useRouter()

const dishes = ref([])
const categories = ref([])
const activeCategory = ref('全部')
const loading = ref(true)
const searchText = ref('')

onMounted(async () => {
  await Promise.all([loadDishes(), loadCategories()])
  loading.value = false
})

async function loadDishes() {
  try {
    const res = await getDishes(activeCategory.value)
    dishes.value = res.data
  } catch (e) {
    console.error('加载菜品失败', e)
  }
}

async function loadCategories() {
  try {
    const res = await getCategories()
    categories.value = ['全部', ...res.data]
  } catch (e) {
    console.error('加载分类失败', e)
  }
}

async function switchCategory(cat) {
  activeCategory.value = cat
  loading.value = true
  await loadDishes()
  loading.value = false
}

const filteredDishes = computed(() => {
  if (!searchText.value) return dishes.value
  const s = searchText.value.toLowerCase()
  return dishes.value.filter(d =>
    d.name.toLowerCase().includes(s) ||
    d.description.toLowerCase().includes(s)
  )
})

// 购物车逻辑（API服务端）
async function addToCart(dish) {
  if (!getUser()) {
    showToast('需要登录后才能加入购物车')
    setTimeout(() => {
      router.push('/login')
    }, 800)
    return
  }
  
  try {
    await apiAddToCart(dish.id, 1)
    showToast(`已加入购物车：${dish.name}`)
  } catch (e) {
    showToast('加入购物车失败：' + (e.response?.data?.message || '未知错误'))
  }
}

// 提示
const toastMsg = ref('')
const toastVisible = ref(false)
function showToast(msg) {
  toastMsg.value = msg
  toastVisible.value = true
  setTimeout(() => { toastVisible.value = false }, 2000)
}
</script>

<template>
  <div class="container">
    <!-- 头部 Hero -->
    <div class="hero fade-in">
      <h1 class="hero-title">🍜 今天想吃点什么？</h1>
      <p class="hero-sub">精选美味，一键下单</p>
      <div class="search-box">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchText"
          class="search-input"
          placeholder="搜索菜品..."
        />
      </div>
    </div>

    <!-- 分类标签 -->
    <div class="category-bar fade-in" v-if="categories.length > 1">
      <button
        v-for="cat in categories"
        :key="cat"
        :class="['category-tag', { active: activeCategory === cat }]"
        @click="switchCategory(cat)"
      >
        {{ cat }}
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="loading">加载中</div>

    <!-- 空状态 -->
    <div v-else-if="filteredDishes.length === 0" class="empty-state">
      <div class="empty-icon">🍽️</div>
      <p>暂无菜品</p>
    </div>

    <!-- 菜品网格 -->
    <div v-else class="dish-grid">
      <div
        v-for="(dish, index) in filteredDishes"
        :key="dish.id"
        class="dish-card card fade-in"
        :style="{ animationDelay: `${index * 0.06}s` }"
      >
        <router-link :to="`/dish/${dish.id}`" class="dish-link">
          <div class="dish-image-wrap">
            <img
              v-if="dish.image"
              :src="dish.image"
              :alt="dish.name"
              class="dish-image"
            />
            <div v-else class="dish-image-placeholder">🍲</div>
            <span class="dish-category-badge">{{ dish.category }}</span>
          </div>
          <div class="dish-info">
            <h3 class="dish-name">{{ dish.name }}</h3>
            <div class="dish-meta-row">
              <span class="dish-sales">销量 {{ dish.sales || 0 }}</span>
            </div>
            <p class="dish-desc">{{ dish.description || '暂无描述' }}</p>
          </div>
        </router-link>
        <div class="dish-footer">
          <span class="dish-price">¥{{ dish.price.toFixed(2) }}</span>
          <button class="btn btn-primary btn-sm" @click="addToCart(dish)">
            加入购物车
          </button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toastVisible" class="toast toast-success">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
/* Hero */
.hero {
  text-align: center;
  padding: 40px 0 32px;
}

.hero-title {
  font-size: 36px;
  font-weight: 900;
  margin-bottom: 8px;
  background: linear-gradient(135deg, #ffecd2, var(--primary-light), var(--primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero-sub {
  color: var(--text-muted);
  font-size: 16px;
  margin-bottom: 24px;
}

.search-box {
  max-width: 480px;
  margin: 0 auto;
  position: relative;
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
}

.search-input {
  width: 100%;
  padding: 14px 16px 14px 44px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  color: var(--text-primary);
  font-size: 15px;
  outline: none;
  transition: var(--transition);
  font-family: inherit;
}

.search-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-glow);
}

/* 分类 */
.category-bar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 32px;
}

.category-tag {
  padding: 8px 18px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 20px;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: var(--transition);
  font-family: inherit;
}

.category-tag:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.category-tag.active {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-color: transparent;
  color: white;
}

/* 菜品网格 */
.dish-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  padding-bottom: 40px;
}

.dish-card {
  display: flex;
  flex-direction: column;
  opacity: 0;
}

.dish-link {
  text-decoration: none;
  color: inherit;
  flex: 1;
}

.dish-image-wrap {
  position: relative;
  height: 200px;
  overflow: hidden;
}

.dish-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.dish-card:hover .dish-image {
  transform: scale(1.08);
}

.dish-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64px;
  background: linear-gradient(135deg, var(--bg-surface), var(--bg-card));
}

.dish-category-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  border-radius: 16px;
  font-size: 12px;
  color: var(--primary-light);
}

.dish-info {
  padding: 16px;
  flex: 1;
}

.dish-name {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 4px;
  color: var(--text-primary);
}

.dish-meta-row {
  display: flex;
  margin-bottom: 6px;
}

.dish-sales {
  font-size: 12px;
  color: var(--primary);
  background: rgba(230, 126, 34, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.dish-desc {
  font-size: 13px;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.dish-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px 16px;
}

.dish-price {
  font-size: 22px;
  font-weight: 700;
  color: var(--primary);
}

@media (max-width: 768px) {
  .hero-title {
    font-size: 26px;
  }
  .dish-grid {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 16px;
  }
}
</style>
