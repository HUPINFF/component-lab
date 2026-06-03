/* ==========================================
   JavaScript 异步进化史
   ==========================================

   // 1. Callback 时代（回调地狱）
   function getData(callback) {
     $.get('/api/data', function(res) {
       $.get('/api/details/' + res.id, function(details) {
         callback(details)
       })
     })
   }

   // 2. Promise 链
   function getData() {
     return http.get('/api/data')
       .then(res => http.get('/api/details/' + res.data.id))
   }
   getData().then(details => console.log(details))

   // 3. async/await（本页使用）
   async function getData() {
     const res = await http.get('/api/data')
     const details = await http.get('/api/details/' + res.data.id)
     return details
   }
   const details = await getData()
   ========================================== */

import 'bootstrap/dist/css/bootstrap.min.css'
import * as bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js'
import '@/css/style.css'
import http from './http.js'
import serialize from 'form-serialize'

// ========== DOM 引用 ==========

const tableBody = document.getElementById('tableBody')
const loading = document.getElementById('loading')
const componentForm = document.getElementById('componentForm')
const modalTitle = document.getElementById('modalTitle')
const saveBtn = document.getElementById('saveBtn')
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn')

// Bootstrap Modal 实例
const componentModal = new bootstrap.Modal('#componentModal')
const deleteModal = new bootstrap.Modal('#deleteModal')

// 状态
let editingId = null      // null = 新增，有值 = 编辑
let deleteTargetId = null // 待删除的组件 ID

// 难度对应的 badge 颜色
function difficultyClass(diff) {
  if (diff === '简单') return 'success'
  if (diff === '中等') return 'warning text-dark'
  return 'danger'
}

// 渲染表格行
function renderTableRows(components) {
  if (components.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">暂无组件</td></tr>'
    return
  }

  tableBody.innerHTML = components.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>${c.name}</td>
      <td><span class="badge bg-info">${c.type}</span></td>
      <td><span class="badge bg-${difficultyClass(c.difficulty)}">${c.difficulty}</span></td>
      <td>
        <button class="btn btn-sm btn-outline-primary edit-btn" data-id="${c.id}">编辑</button>
        <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${c.id}">删除</button>
      </td>
    </tr>
  `).join('')
}

// 获取组件列表
async function fetchComponents() {
  loading.style.display = 'block'
  try {
    const res = await http.get('/api/components')
    renderTableRows(res.data)
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4">加载失败：${err.message}</td></tr>`
  } finally {
    loading.style.display = 'none'
  }
}

// 打开新增弹框
function openAddModal() {
  editingId = null
  modalTitle.textContent = '添加组件'
  // componentForm.reset()
  // componentModal.show()
}

// 打开编辑弹框
function openEditModal(id) {
  editingId = id
  modalTitle.textContent = '编辑组件'

  // 从已有列表中找到对应组件
  http.get('/api/components').then(res => {
    const c = res.data.find(item => item.id === id)
    if (!c) return

    // 填充表单
    componentForm.elements['id'].value = c.id
    componentForm.elements['name'].value = c.name
    componentForm.elements['type'].value = c.type
    componentForm.elements['difficulty'].value = c.difficulty
    componentForm.elements['description'].value = c.description || ''
    componentForm.elements['code'].value = c.code || ''
    componentForm.elements['tags'].value = c.tags ? c.tags.join(', ') : ''
  })

  componentModal.show()
}

// 保存（新增/编辑）
async function handleSave() {
  const data = serialize(componentForm, { hash: true })

  // tags 字符串 → 数组
  data.tags = data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : []

  try {
    if (editingId) {
      // 编辑 → PUT
      await http.put(`/api/components/${editingId}`, data)
    } else {
      // 新增 → POST
      await http.post('/api/components', data)
    }
    componentModal.hide()
    fetchComponents()
  } catch (err) {
    alert('保存失败：' + (err.response?.data?.message || err.message))
  }
}

// 确认删除
async function handleDelete() {
  try {
    await http.delete(`/api/components/${deleteTargetId}`)
    deleteModal.hide()
    fetchComponents()
  } catch (err) {
    alert('删除失败：' + (err.message))
  }
}

// === 事件绑定 ===

// 表格事件委托（编辑/删除按钮是动态生成的）
document.getElementById('tableWrapper').addEventListener('click', e => {
  const editBtn = e.target.closest('.edit-btn')
  const deleteBtn = e.target.closest('.delete-btn')

  if (editBtn) {
    openEditModal(Number(editBtn.dataset.id))
  }
  if (deleteBtn) {
    deleteTargetId = Number(deleteBtn.dataset.id)
    deleteModal.show()
  }
})

// 添加按钮打开新增弹框
// document.querySelector('[data-target="#componentModal"]')?.addEventListener('click', openAddModal)

// 也可以监听 data-bs-toggle 触发的
document.querySelector('.btn-success')?.addEventListener('click', openAddModal)

// 保存按钮
saveBtn.addEventListener('click', handleSave)

// 删除确认按钮
confirmDeleteBtn.addEventListener('click', handleDelete)

// 弹框关闭时重置表单
document.getElementById('componentModal').addEventListener('hidden.bs.modal', () => {
  componentForm.reset()
  editingId = null
})

// 验证 token、显示用户信息、然后加载数据
async function init() {
  try {
    // 验证 token 是否有效
    const userRes = await http.get('/api/me')
    const user = userRes.data

    // 在导航栏显示用户名
    const userBadge = document.getElementById('userBadge')
    if (userBadge) {
      userBadge.textContent = user.name
    }
  } catch {
    // token 无效 → 清除登录状态，跳回登录页
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login.html'
    return
  }

  // token 有效 → 加载组件列表
  fetchComponents()
}

// 注销
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.location.href = '/login.html'
})

// 启动
init()
