import { createRouter, createWebHistory } from 'vue-router'
import { getUser } from '@/utils/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // ===== 前台路由 =====
    {
      path: '/',
      name: 'menu',
      component: () => import('@/views/user/MenuView.vue'),
      meta: { title: '菜单' },
    },
    {
      path: '/dish/:id',
      name: 'dish-detail',
      component: () => import('@/views/user/DishDetail.vue'),
      meta: { title: '菜品详情' },
    },
    {
      path: '/cart',
      name: 'Cart',
      component: () => import('../views/user/CartView.vue'),
      meta: { title: '购物车', requiresAuth: true }
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('../views/user/OrderHistory.vue'),
      meta: { title: '我的订单', requiresAuth: true }
    },
    // ==== 后台页面 ====
    {
      path: '/admin/orders',
      name: 'AdminOrders',
      component: () => import('../views/admin/OrderList.vue'),
      meta: { title: '后台订单管理', requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/dishes',
      name: 'AdminDishes',
      component: () => import('../views/admin/DishList.vue'),
      meta: { title: '菜品管理', requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/statistics',
      name: 'AdminStatistics',
      component: () => import('../views/admin/Statistics.vue'),
      meta: { title: '数据统计', requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/dishes/new',
      name: 'AdminDishNew',
      component: () => import('../views/admin/DishEdit.vue'),
      meta: { title: '新增菜品', requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/dishes/:id/edit',
      name: 'AdminDishEdit',
      component: () => import('../views/admin/DishEdit.vue'),
      meta: { title: '编辑菜品', requiresAuth: true, requiresAdmin: true }
    },
    // ==== 认证页面 ====
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/auth/LoginView.vue'),
      meta: { title: '登录' }
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('../views/auth/RegisterView.vue'),
      meta: { title: '注册' }
    }
  ],
})

// 全局路由守卫
router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title || '点餐系统'} - 半亩方塘`
  
  const user = getUser()
  
  if (to.meta.requiresAuth && !user) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }
  
  if (to.meta.requiresAdmin && user.role !== 'admin') {
    return next({ path: '/' })
  }
  
  next()
})

export default router
