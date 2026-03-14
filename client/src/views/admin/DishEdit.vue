<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDish, createDish, updateDish, uploadImage } from '@/api/dishes'
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const toastMsg = ref('')
const toastVisible = ref(false)
const toastType = ref('success')

const form = ref({
  name: '',
  price: '',
  category: '热菜',
  image: '',
  description: '',
  recipe: '',
})

const categoryOptions = ['热菜', '凉菜', '汤类', '主食', '小吃', '饮品', '甜品', '其他']

onMounted(async () => {
  if (isEdit.value) {
    loading.value = true
    try {
      const res = await getDish(route.params.id)
      const d = res.data
      form.value = {
        name: d.name,
        price: String(d.price),
        category: d.category,
        image: d.image,
        description: d.description,
        recipe: d.recipe,
      }
    } catch (e) {
      showToast('加载菜品失败', 'error')
    } finally {
      loading.value = false
    }
  }
})

// 上传封面图
async function handleCoverUpload(event) {
  const file = event.target.files[0]
  if (!file) return
  try {
    const res = await uploadImage(file)
    form.value.image = res.data.url
    showToast('封面上传成功')
  } catch (e) {
    showToast('上传失败: ' + e.message, 'error')
  }
}

// Markdown 编辑器图片上传回调
async function handleEditorUpload(files, callback) {
  const urls = []
  for (const file of files) {
    try {
      const res = await uploadImage(file)
      urls.push(res.data.url)
    } catch (e) {
      showToast('图片上传失败', 'error')
    }
  }
  callback(urls)
}

async function handleSubmit() {
  if (!form.value.name || !form.value.price) {
    showToast('请填写菜品名称和价格', 'error')
    return
  }

  saving.value = true
  try {
    const data = {
      ...form.value,
      price: parseFloat(form.value.price),
    }

    if (isEdit.value) {
      await updateDish(route.params.id, data)
      showToast('修改成功！')
    } else {
      await createDish(data)
      showToast('添加成功！')
    }

    setTimeout(() => {
      router.push('/admin/dishes')
    }, 1000)
  } catch (e) {
    showToast('保存失败: ' + (e.response?.data?.message || e.message), 'error')
  } finally {
    saving.value = false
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
      <h1 class="page-title">{{ isEdit ? '✏️ 编辑菜品' : '➕ 新增菜品' }}</h1>
      <button class="btn btn-secondary" @click="router.push('/admin/dishes')">
        ← 返回列表
      </button>
    </div>

    <div v-if="loading" class="loading">加载中</div>

    <form v-else class="edit-form fade-in" @submit.prevent="handleSubmit">
      <div class="form-grid">
        <!-- 左列：基本信息 -->
        <div class="form-left">
          <div class="form-group">
            <label class="form-label">菜品名称 *</label>
            <input v-model="form.name" class="input" placeholder="请输入菜品名称" required />
          </div>

          <div class="form-row">
            <div class="form-group" style="flex: 1">
              <label class="form-label">价格 *</label>
              <input v-model="form.price" class="input" type="number" step="0.01" min="0" placeholder="0.00" required />
            </div>
            <div class="form-group" style="flex: 1">
              <label class="form-label">分类</label>
              <select v-model="form.category" class="select">
                <option v-for="cat in categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">简介</label>
            <textarea v-model="form.description" class="textarea" rows="3" placeholder="菜品简要描述..."></textarea>
          </div>

          <!-- 封面图 -->
          <div class="form-group">
            <label class="form-label">封面图片</label>
            <div class="cover-upload">
              <div v-if="form.image" class="cover-preview">
                <img :src="form.image" alt="封面" />
                <button type="button" class="cover-remove" @click="form.image = ''">✕</button>
              </div>
              <label v-else class="cover-upload-btn">
                <span>📷 选择图片</span>
                <input type="file" accept="image/*" @change="handleCoverUpload" hidden />
              </label>
            </div>
          </div>
        </div>

        <!-- 右列：Markdown 编辑器 -->
        <div class="form-right">
          <div class="form-group" style="flex: 1; display: flex; flex-direction: column;">
            <label class="form-label">做法步骤（Markdown）</label>
            <div class="editor-wrap">
              <MdEditor
                v-model="form.recipe"
                :theme="'dark'"
                placeholder="# 菜品做法

## 食材准备
- 食材1
- 食材2

## 步骤
1. 第一步...

![步骤图片](上传图片后自动插入)"
                :toolbarsExclude="['github', 'htmlPreview']"
                @onUploadImg="handleEditorUpload"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" @click="router.push('/admin/dishes')">
          取消
        </button>
        <button type="submit" class="btn btn-primary btn-lg" :disabled="saving">
          {{ saving ? '保存中...' : (isEdit ? '保存修改' : '添加菜品') }}
        </button>
      </div>
    </form>

    <div v-if="toastVisible" :class="['toast', `toast-${toastType}`]">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.edit-form {
  max-width: 100%;
}

.form-grid {
  display: grid;
  grid-template-columns: 420px 1fr;
  gap: 32px;
  margin-bottom: 32px;
}

.form-left {
  display: flex;
  flex-direction: column;
}

.form-right {
  display: flex;
  flex-direction: column;
  min-height: 500px;
}

.form-row {
  display: flex;
  gap: 16px;
}

/* 封面上传 */
.cover-upload {
  width: 100%;
}

.cover-preview {
  position: relative;
  width: 200px;
  height: 150px;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.7);
  border: none;
  border-radius: 50%;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: var(--transition);
}

.cover-remove:hover {
  background: var(--danger);
}

.cover-upload-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 200px;
  height: 150px;
  border: 2px dashed var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--transition);
  color: var(--text-muted);
  font-size: 15px;
}

.cover-upload-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
  background: rgba(230, 126, 34, 0.05);
}

/* Markdown 编辑器 */
.editor-wrap {
  flex: 1;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border);
}

.editor-wrap :deep(.md-editor) {
  height: 100% !important;
  min-height: 460px;
}

/* 底部按钮 */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
  .form-right {
    min-height: 400px;
  }
}
</style>
