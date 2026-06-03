import 'bootstrap/dist/css/bootstrap.min.css'
import * as bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js'
import '@/css/style.css'
import http from './http.js'

// DOM 引用
const loading = document.getElementById('loading')
const profileContent = document.getElementById('profileContent')
const avatarImg = document.getElementById('avatarImg')
const avatarInput = document.getElementById('avatarInput')
const displayUsername = document.getElementById('displayUsername')
const profileForm = document.getElementById('profileForm')
const saveProfileBtn = document.getElementById('saveProfileBtn')
const userBadge = document.getElementById('userBadge')

// 加载用户信息
async function loadProfile() {
  loading.style.display = 'block'
  try {
    const res = await http.get('/api/me')
    const user = res.data

    // 显示用户名
    displayUsername.value = user.username

    // 填充昵称
    profileForm.elements['name'].value = user.name

    // 更新导航栏用户名
    if (userBadge) userBadge.textContent = user.name

    // 设置头像
    if (user.avatar) {
      avatarImg.src = user.avatar + '?t=' + Date.now()
    } else {
      avatarImg.src = '' // 留空，用占位色
      avatarImg.style.background = '#667eea'
    }

    profileContent.classList.remove('d-none')
  } catch (err) {
    // 401 由拦截器处理，这里只处理其他错误
    if (err.response?.status !== 401) {
      alert('加载失败：' + (err.message))
    }
  } finally {
    loading.style.display = 'none'
  }
}

// 头像上传
avatarInput.addEventListener('change', async () => {
  const file = avatarInput.files[0]
  if (!file) return

  const formData = new FormData()
  formData.append('avatar', file)

  try {
    const res = await http.post('/api/upload/avatar', formData)
    avatarImg.src = res.data.avatar + '?t=' + Date.now()
  } catch (err) {
    alert('上传失败：' + (err.response?.data?.message || err.message))
  }

  avatarInput.value = '' // 允许重新选同一文件
})

// 点击头像区域触发文件选择
document.getElementById('avatarWrapper').addEventListener('click', () => {
  avatarInput.click()
})

// 保存个人信息
profileForm.addEventListener('submit', async e => {
  e.preventDefault()

  const name = profileForm.elements['name'].value
  saveProfileBtn.disabled = true
  saveProfileBtn.textContent = '保存中...'

  try {
    const res = await http.put('/api/me', { name })
    // 更新导航栏用户名
    if (userBadge) userBadge.textContent = res.data.name
    alert('保存成功')
  } catch (err) {
    alert('保存失败：' + (err.response?.data?.message || err.message))
  } finally {
    saveProfileBtn.disabled = false
    saveProfileBtn.textContent = '保存修改'
  }
})

// 注销
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.location.href = '/login.html'
})

// 启动
loadProfile()
