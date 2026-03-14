<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getDishes, deleteDish } from '@/api/dishes'

const router = useRouter()
const dishes = ref([])
const loading = ref(true)
const toastMsg = ref('')
const toastVisible = ref(false)
const toastType = ref('success')

onMounted(async () => {
  await loadDishes()
})

async function loadDishes() {
  loading.value = true
  try {
    const res = await getDishes()
    dishes.value = res.data
  } catch (e) {
    console.error('加载菜品失败', e)
  } finally {
    loading.value = false
  }
}

async function handleDelete(dish) {
  if (!confirm(`确定要删除「${dish.name}」吗？`)) return
  try {
    await deleteDish(dish.id)
    showToast('删除成功', 'success')
    await loadDishes()
  } catch (e) {
    showToast('删除失败: ' + e.message, 'error')
  }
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
      <h1 class="page-title">📝 菜品管理</h1>
      <button class="btn btn-primary" @click="router.push('/admin/dishes/new')">
        ➕ 新增菜品
      </button>
    </div>

    <div v-if="loading" class="loading">加载中</div>

    <div v-else-if="dishes.length === 0" class="empty-state fade-in">
      <div class="empty-icon">📝</div>
      <p>暂无菜品，快去添加吧</p>
      <button class="btn btn-primary" @click="router.push('/admin/dishes/new')">新增菜品</button>
    </div>

    <div v-else class="dish-table-wrap fade-in">
      <table class="dish-table">
        <thead>
          <tr>
            <th>图片</th>
            <th>名称</th>
            <th>分类</th>
            <th>价格</th>
            <th>描述</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dish in dishes" :key="dish.id">
            <td>
              <div class="table-img-wrap">
                <img v-if="dish.image" :src="dish.image" :alt="dish.name" class="table-img" />
                <span v-else class="table-img-placeholder">🍲</span>
              </div>
            </td>
            <td class="td-name">{{ dish.name }}</td>
            <td><span class="category-label">{{ dish.category }}</span></td>
            <td class="td-price">¥{{ dish.price.toFixed(2) }}</td>
            <td class="td-desc">{{ dish.description || '-' }}</td>
            <td>
              <div class="action-btns">
                <button
                  class="btn btn-secondary btn-sm"
                  @click="router.push(`/admin/dishes/${dish.id}/edit`)"
                >
                  ✏️ 编辑
                </button>
                <button
                  class="btn btn-danger btn-sm"
                  @click="handleDelete(dish)"
                >
                  🗑️ 删除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="toastVisible" :class="['toast', `toast-${toastType}`]">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.dish-table-wrap {
  overflow-x: auto;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
}

.dish-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--bg-card);
}

.dish-table th {
  text-align: left;
  padding: 14px 16px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
}

.dish-table td {
  padding: 14px 16px;
  font-size: 14px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.dish-table tr:last-child td {
  border-bottom: none;
}

.dish-table tr:hover {
  background: var(--bg-card-hover);
}

.table-img-wrap {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.table-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.table-img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  background: var(--bg-surface);
}

.td-name {
  font-weight: 600;
  white-space: nowrap;
}

.td-price {
  color: var(--primary);
  font-weight: 700;
  white-space: nowrap;
}

.td-desc {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-muted);
}

.category-label {
  padding: 3px 10px;
  background: rgba(230, 126, 34, 0.1);
  color: var(--primary);
  border-radius: 12px;
  font-size: 12px;
  white-space: nowrap;
}

.action-btns {
  display: flex;
  gap: 8px;
}
</style>
