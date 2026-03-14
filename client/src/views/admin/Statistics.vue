<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

const users = ref([])
const selectedUserId = ref('all')

const todayChartRef = ref(null)
const recentChartRef = ref(null)

let todayChart = null
let recentChart = null

// Fetch customer list for the dropdown
async function fetchCustomers() {
  try {
    const res = await fetch('/api/orders/customers/list', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
    const data = await res.json()
    if (data.success) {
      users.value = data.data
    }
  } catch (error) {
    console.error('获取用户列表失败', error)
  }
}

// Fetch today's order stats
async function fetchTodayStats() {
  try {
    const res = await fetch(`/api/orders/stats/today?userId=${selectedUserId.value}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
    const data = await res.json()
    if (data.success) {
      renderTodayChart(data.data)
    }
  } catch (error) {
    console.error('获取今日统计失败', error)
  }
}

// Fetch recent 7 days stats
async function fetchRecentStats() {
  try {
    const res = await fetch(`/api/orders/stats/recent?userId=${selectedUserId.value}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
    const data = await res.json()
    if (data.success) {
      renderRecentChart(data.data)
    }
  } catch (error) {
    console.error('获取最近统计失败', error)
  }
}

// Initialize and render the today's chart
function renderTodayChart(data) {
  if (!todayChart) {
    todayChart = echarts.init(todayChartRef.value)
  }
  
  // Format X-axis (00 - 23 hours)
  const hours = Array.from({length: 24}, (_, i) => i.toString().padStart(2, '0'))
  // Fill empty hours with 0
  const countSeriesData = hours.map(h => {
    const item = data.find(d => d.hour === h)
    return item ? item.count : 0
  })

  const revenueSeriesData = hours.map(h => {
    const item = data.find(d => d.hour === h)
    return item ? item.revenue : 0
  })

  const option = {
    title: { text: '今日订单与营业额趋势' },
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['单量', '营业额'],
      top: 0,
      right: '10%'
    },
    xAxis: {
      type: 'category',
      data: hours,
      name: '时间 (时)'
    },
    yAxis: [
      {
        type: 'value',
        name: '单量',
        minInterval: 1, // 确保单量只能是整数
        position: 'left',
        axisLine: { show: true, lineStyle: { color: '#4caf50' } }
      },
      {
        type: 'value',
        name: '营业额 (元)',
        position: 'right',
        axisLine: { show: true, lineStyle: { color: '#ff9800' } }
      }
    ],
    series: [
      {
        name: '单量',
        data: countSeriesData,
        type: 'line',
        smooth: true,
        yAxisIndex: 0,
        itemStyle: { color: '#4caf50' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(76, 175, 80, 0.4)' },
            { offset: 1, color: 'rgba(76, 175, 80, 0.05)' }
          ])
        }
      },
      {
        name: '营业额',
        data: revenueSeriesData,
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        itemStyle: { color: '#ff9800' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 152, 0, 0.4)' },
            { offset: 1, color: 'rgba(255, 152, 0, 0.05)' }
          ])
        }
      }
    ]
  }
  todayChart.setOption(option)
}

// Initialize and render the recent 7 days chart
function renderRecentChart(data) {
  if (!recentChart) {
    recentChart = echarts.init(recentChartRef.value)
  }

  // Determine last 7 days dates
  const dates = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    dates.push(`${d.getFullYear()}-${month}-${day}`)
  }

  const countSeriesData = dates.map(dateStr => {
    const item = data.find(d => d.date === dateStr)
    return item ? item.count : 0
  })

  const revenueSeriesData = dates.map(dateStr => {
    const item = data.find(d => d.date === dateStr)
    return item ? item.revenue : 0
  })

  // Simplify display date to MM-DD
  const displayDates = dates.map(d => d.substring(5))

  const option = {
    title: { text: '最近7天订单与营业额趋势' },
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['单量', '营业额'],
      top: 0,
      right: '10%'
    },
    xAxis: {
      type: 'category',
      data: displayDates,
      name: '日期'
    },
    yAxis: [
      {
        type: 'value',
        name: '单量',
        minInterval: 1, // 确保单量只能是整数
        position: 'left',
        axisLine: { show: true, lineStyle: { color: '#2196f3' } }
      },
      {
        type: 'value',
        name: '营业额 (元)',
        position: 'right',
        axisLine: { show: true, lineStyle: { color: '#ff9800' } }
      }
    ],
    series: [
      {
        name: '单量',
        data: countSeriesData,
        type: 'line',
        smooth: true,
        yAxisIndex: 0,
        itemStyle: { color: '#2196f3' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(33, 150, 243, 0.4)' },
            { offset: 1, color: 'rgba(33, 150, 243, 0.05)' }
          ])
        }
      },
      {
        name: '营业额',
        data: revenueSeriesData,
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        itemStyle: { color: '#ff9800' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 152, 0, 0.4)' },
            { offset: 1, color: 'rgba(255, 152, 0, 0.05)' }
          ])
        }
      }
    ]
  }
  recentChart.setOption(option)
}

// Handler for user selection change
function onUserChange() {
  fetchTodayStats()
  fetchRecentStats()
}

// Handle window resize
function handleResize() {
  if (todayChart) todayChart.resize()
  if (recentChart) recentChart.resize()
}

onMounted(async () => {
  await fetchCustomers()
  await fetchTodayStats()
  await fetchRecentStats()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (todayChart) todayChart.dispose()
  if (recentChart) recentChart.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="statistics-container container">
    <div class="header-section">
      <h1 class="page-title">📊 数据统计</h1>
      
      <div class="filter-section">
        <label for="user-select">选择用户：</label>
        <select id="user-select" v-model="selectedUserId" @change="onUserChange" class="form-select">
          <option value="all">全平台总计</option>
          <option v-for="u in users" :key="u.id" :value="u.id">
            👤 {{ u.customer_name }}
          </option>
        </select>
      </div>
    </div>

    <div class="charts-grid">
      <div class="chart-card card">
        <div ref="todayChartRef" class="chart-wrapper"></div>
      </div>
      
      <div class="chart-card card">
        <div ref="recentChartRef" class="chart-wrapper"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.statistics-container {
  padding: 24px 0;
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.page-title {
  margin: 0;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-section label {
  font-weight: 500;
  color: var(--text-secondary);
}

.form-select {
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 15px;
  outline: none;
  min-width: 180px;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

.chart-card {
  padding: 24px;
  border-radius: var(--radius-lg);
}

.chart-wrapper {
  width: 100%;
  height: 400px;
}
</style>
