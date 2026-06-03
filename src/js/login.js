import 'bootstrap/dist/css/bootstrap.min.css'
import '@/css/style.css'
import axios from 'axios'

// DOM 引用
const loginForm = document.getElementById('loginForm')
const registerForm = document.getElementById('registerForm')
const loginBtn = document.getElementById('loginBtn')
const registerBtn = document.getElementById('registerBtn')
const errorMsg = document.getElementById('errorMsg')
const tabLogin = document.getElementById('tabLogin')
const tabRegister = document.getElementById('tabRegister')

// 如果已登录，直接跳转到管理页
const token = localStorage.getItem('token')
if (token) {
  window.location.href = '/manage.html'
}

// 显示错误
function showError(msg) {
  errorMsg.textContent = msg
  errorMsg.classList.remove('d-none')
}

// 切换表单
function showTab(tab) {
  errorMsg.classList.add('d-none')

  if (tab === 'login') {
    loginForm.classList.remove('d-none')
    registerForm.classList.add('d-none')
    tabLogin.style.borderBottom = '2px solid #667eea'
    tabLogin.style.fontWeight = '600'
    tabLogin.style.color = ''
    tabRegister.style.borderBottom = ''
    tabRegister.style.fontWeight = ''
    tabRegister.style.color = '#999'
  } else {
    loginForm.classList.add('d-none')
    registerForm.classList.remove('d-none')
    tabRegister.style.borderBottom = '2px solid #667eea'
    tabRegister.style.fontWeight = '600'
    tabRegister.style.color = ''
    tabLogin.style.borderBottom = ''
    tabLogin.style.fontWeight = ''
    tabLogin.style.color = '#999'
  }
}

tabLogin.addEventListener('click', () => showTab('login'))
tabRegister.addEventListener('click', () => showTab('register'))

// 登录
loginForm.addEventListener('submit', async e => {
  e.preventDefault()
  errorMsg.classList.add('d-none')

  const username = loginForm.elements['username'].value
  const password = loginForm.elements['password'].value

  loginBtn.disabled = true
  loginBtn.textContent = '登录中...'

  try {
    const res = await axios.post('/api/login', { username, password })

    localStorage.setItem('token', res.data.token)
    localStorage.setItem('user', JSON.stringify(res.data.user))

    window.location.href = '/manage.html'
  } catch (err) {
    const msg = err.response?.data?.message || err.message
    showError(msg)
  } finally {
    loginBtn.disabled = false
    loginBtn.textContent = '登 录'
  }
})

// 注册
registerForm.addEventListener('submit', async e => {
  e.preventDefault()
  errorMsg.classList.add('d-none')

  const username = registerForm.elements['username'].value
  const password = registerForm.elements['password'].value
  const name = registerForm.elements['name'].value

  registerBtn.disabled = true
  registerBtn.textContent = '注册中...'

  try {
    const res = await axios.post('/api/register', { username, password, name })

    localStorage.setItem('token', res.data.token)
    localStorage.setItem('user', JSON.stringify(res.data.user))

    window.location.href = '/manage.html'
  } catch (err) {
    const msg = err.response?.data?.message || err.message
    showError(msg)
  } finally {
    registerBtn.disabled = false
    registerBtn.textContent = '注 册'
  }
})
