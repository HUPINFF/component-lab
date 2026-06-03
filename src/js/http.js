import axios from 'axios'

const http = axios.create()

// 请求拦截器：自动带 Authorization header
http.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器：检测 401 跳登录
http.interceptors.response.use(
  response => response,
  error => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // 不在登录页才跳转（防循环）
      if (!window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html'
      }
    }
    return Promise.reject(error)
  }
)

export default http
