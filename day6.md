# Day 6 — 请求/响应拦截器 + 图片上传 + 个人中心

## 一、请求拦截器

### 是什么
每次发 HTTP 请求前自动执行的一段代码。

### 为什么需要
之前用 `axios.defaults.headers.common['Authorization'] = Bearer xxx` 设置 token，但**只在页面加载时执行一次**。如果用户换账号登录，localStorage 里的 token 已经换了，但 `axios.defaults` 里的还是旧 token，后续请求带着旧 token，后端以为还是原来的用户。

### 拦截器写法

```js
// src/js/http.js
import axios from 'axios'

const http = axios.create()  // 创建独立的 axios 实例

http.interceptors.request.use(config => {
  const token = localStorage.getItem('token')  // 每次请求都重读
  if (token) {
    config.headers.Authorization = `Bearer ${token}`  // 加到请求头
  }
  return config
})
```

### 为什么拦截器能解决问题
请求拦截器在**每次发请求前才从 localStorage 读 token**。切换账号后 localStorage 更新了，下一次请求自然带上新 token。

对比：
- `axios.defaults.headers.common` — 页面加载读一次，永远不变
- 拦截器每次读 localStorage — 永远是最新 token

---

## 二、响应拦截器

### 是什么
每次收到 HTTP 响应后自动执行的一段代码。

### 为什么需要
之前每个页面都要自己写 401 处理逻辑（清除 token、跳登录），重复代码多，容易遗漏。

### 拦截器写法

```js
http.interceptors.response.use(
  response => response,          // 正常响应，直接返回
  error => {                     // 出错（401 等）
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html'
      }
    }
    return Promise.reject(error)
  }
)
```

### 401 是什么
HTTP 状态码，表示"未授权"（Unauthorized）。服务器收到请求后检查 token：
- token 缺失 → 401
- token 无效（如服务器重启后 Map 清空）→ 401
- token 过期 → 401

### 响应拦截器的好处
一处写 401 处理逻辑，所有页面共享。新页面只要 `import http from './http.js'`，不需要写任何认证代码。

---

## 三、拦截器完整文件

```js
// src/js/http.js — 完整版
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
      if (!window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html'
      }
    }
    return Promise.reject(error)
  }
)

export default http
```

---

## 四、图片上传

### 为什么 JSON 不能传二进制文件
JSON 是纯文本协议，只能表示 string、number、boolean、null、object、array。二进制数据（图片、视频等）没有标准的 JSON 序列化方式。`JSON.stringify(File对象)` 得到的是 `{}`。

### multipart/form-data 格式
专门设计用来传输二进制文件的格式：

```
POST /api/upload/avatar
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="avatar"; filename="头像.jpg"
Content-Type: image/jpeg

[图片二进制数据]
------WebKitFormBoundary--
```

用 boundary 分隔线把不同字段隔开，每个字段可以包含文本或文件。

### 前端上传流程

```js
const file = avatarInput.files[0]      // ① 获取 File 对象
const formData = new FormData()         // ② 创建 FormData
formData.append('avatar', file)         // ③ 把文件塞进去
                                         // ④ axios 发送时，浏览器自动编码成 multipart 格式
const res = await http.post('/api/upload/avatar', formData)
```

关键点：
- `avatarInput.files[0]` 是 File 对象，不是字符串路径
- 必须用 FormData 包装，不能直接发 File 或 JSON
- axios 检测到 FormData 自动设 `Content-Type: multipart/form-data`（含 boundary）
- 不需要手动设 Content-Type，否则会丢失 boundary 参数

### 后端接收（formidable）

```js
const form = formidable({
  uploadDir: join(__dirname, 'uploads'),  // 保存目录
  keepExtensions: true,                    // 保留文件扩展名
  maxFileSize: 5 * 1024 * 1024            // 限制 5MB
})
const [fields, files] = await form.parse(req)
```

formidable 做了什么：
1. 解析 multipart 格式的请求体
2. 从请求流里提取二进制数据
3. 自动生成随机文件名（保留扩展名）
4. 写到硬盘指定目录
5. 返回文件信息

两端数据对比：

| 前端 File 对象 | 后端 formidable 解析结果 |
|---|---|
| `name: "我的头像.jpg"` | `newFilename: "f0ggnoxq5hwvfppshw3j4iupq.jpg"` |
| `size: 123456` | `filepath: "C:\\...\\uploads\\xxx.jpg"` |
| `type: "image/jpeg"` | `originalFilename: "我的头像.jpg"` |
| 存在浏览器内存中 | 已保存到硬盘 |

### 静态文件服务（显示图片）

```js
// server/index.js
if (url.pathname.startsWith('/uploads/')) {
  const filePath = join(uploadsDir, url.pathname.replace('/uploads/', ''))
  // 检查路径穿越攻击
  if (!filePath.startsWith(uploadsDir)) { res.statusCode = 403; return }
  const data = readFileSync(filePath)
  const ext = extname(filePath).toLowerCase()
  if (mimeTypes[ext]) res.setHeader('Content-Type', mimeTypes[ext])
  res.setHeader('Cache-Control', 'public, max-age=86400')
  res.end(data)
}
```

流程：
```
<img src="/uploads/xxx.jpg">
  → 浏览器发 GET 请求
  → webpack proxy 转发到后端 3000
  → /uploads/ 匹配 → 读硬盘文件 → 返回给浏览器显示
```

### 防缓存时间戳

服务器设置了缓存头：

```js
res.setHeader('Cache-Control', 'public, max-age=86400')  // 缓存 1 天
```

告诉浏览器"这张图 1 天内直接用缓存，不用请求服务器"。这对大多数图片是好的（加快加载、减少服务器压力），但**头像上传后 URL 没变，浏览器还是用旧缓存**。

**解决方案：上传成功后给 URL 加时间戳参数**

```js
avatarImg.src = user.avatar + '?t=' + Date.now()
```

浏览器缓存以**完整 URL 为 key**：
- `/uploads/abc.jpg` 和 `/uploads/abc.jpg?t=123` 被视为两个不同的资源
- 每次上传时间戳都变 → URL 不同 → 缓存命中不了 → 发请求拿新图
- 平时没上传时 URL 不变 → 正常走缓存

**为什么不直接去掉 Cache-Control？**

| 做法 | 上传后显示新图 | 日常加载速度 | 服务器压力 |
|------|---------------|-------------|-----------|
| 去掉缓存头 | ✅ | ❌ 每次都发请求 | ❌ 每次都读硬盘 |
| 保留缓存 + 时间戳 | ✅ | ✅ 大部分走缓存 | ✅ 缓存命中时无压力 |

时间戳的做法更精确：**只在必要时绕过缓存，平时正常享受缓存加速。**

### 数据库 vs 硬盘存图片

- 数据库存**路径字符串**（如 `/uploads/xxx.jpg`），不是存二进制数据本身
- 大文件存硬盘或云存储（OSS / S3），数据库只存路径引用
- 正式项目图片放在 CDN，加载更快，服务器压力更小

### Base64 传图（了解）

另一种做法：前端把 File 转成 base64 字符串，通过 JSON 传给后端，后端解码还原成文件。

缺点：
- 体积增大 33%
- 大文件卡浏览器
- 需要手动编码解码

结论：`FormData + formidable` 是标准做法，不用搞 base64。

---

## 五、个人中心页

### GET /api/me
从 `users` 数组查找完整用户信息（含 avatar），返回时去掉 password。

### PUT /api/me
修改昵称（name 字段）。

### POST /api/upload/avatar
上传头像，更新 `user.avatar` 字段，保存到 users.json。

### 导航联动
所有页面导航栏相互链接：首页、管理、个人中心、登录。
