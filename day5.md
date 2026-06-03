# Day 5 — 用户登录与 Token 认证 + 项目架构理解

## 项目结构（最终版）

```
component-lab/
├── server/
│   ├── data/
│   │   ├── components.json       # 组件数据
│   │   └── users.json            # 【新增】用户数据（可注册）
│   ├── index.js                  # HTTP 服务器入口
│   └── router.js                 # 【改造】登录 + 注册 + 认证保护
├── src/
│   ├── pages/
│   │   ├── index.html            # 首页
│   │   ├── manage.html           # 【改造】导航栏添加用户信息 + 注销
│   │   └── login.html            # 【重写】登录 + 注册双表单
│   ├── js/
│   │   ├── index.js              # 首页逻辑
│   │   ├── manage.js             # 【改造】前端登录检查 + 自动携带 token
│   │   └── login.js              # 【重写】登录 + 注册逻辑
│   └── css/
├── dist/                         # 打包结果（只有 npm run build 才更新）
├── package.json                  # 【改造】添加 nodemonConfig
├── webpack.config.cjs            # webpack 配置
├── day4.md
└── day5.md
```

---

## 一、登录流程全貌

```
用户打开管理页
    ↓
manage.js 检查 localStorage 有没有 token
    ↓
没有 token ─────────→ 跳转到 /login.html
    ↓
有 token → 验证 token（GET /api/me）
    ↓
token 无效 ─────────→ 清除 token，跳转登录页
    ↓
token 有效 → 加载组件列表
```

```
登录页提交表单
    ↓
POST /api/login { username, password }
    ↓
服务器验证账号密码
    ↓
失败 ←── 显示"用户名或密码错误"
    ↓
成功 → 返回 { token, user }
    ↓
存入 localStorage → 跳转到管理页
```

---

## 二、注册功能

### 注册流程

```
点"注册"标签 → 切换注册表单
    ↓
填用户名、显示名称、密码 → 点"注册"
    ↓
POST /api/register { username, password, name }
    ↓
服务器处理：
  1. 校验用户名密码是否为空
  2. 检查用户名是否已存在 → 重复返回 409
  3. 创建新用户 → 写入 users.json
  4. 生成 token → 存入 Map
  5. 返回 { token, user }
    ↓
注册成功 → 自动登录（存 token + 跳转管理页）
```

### 登录/注册标签切换

```js
function showTab(tab) {
  if (tab === 'login') {
    loginForm.classList.remove('d-none')    // 显示登录
    registerForm.classList.add('d-none')    // 隐藏注册
    // 高亮"登录"标签，灰色"注册"标签
  } else {
    loginForm.classList.add('d-none')       // 隐藏登录
    registerForm.classList.remove('d-none') // 显示注册
    // 高亮"注册"标签，灰色"登录"标签
  }
}
```

---

## 三、localStorage 浏览器存储

### 三个核心方法

```js
// 存储
localStorage.setItem('token', 'abc123')

// 读取
const token = localStorage.getItem('token')

// 删除
localStorage.removeItem('token')
```

### 存对象（需要 JSON 序列化）

```js
// 存入
const user = { id: 1, name: '管理员' }
localStorage.setItem('user', JSON.stringify(user))

// 读取
const user = JSON.parse(localStorage.getItem('user') || '{}')
// → { id: 1, name: '管理员' }
```

**关键特点**：
- 数据保存在浏览器中，关闭页面/浏览器不会丢失
- 每个网站的 localStorage 是隔离的
- 只能存字符串，对象需要 `JSON.stringify / JSON.parse`

---

## 四、Token 认证机制

### 登录成功后的数据流

```
服务器                                 浏览器
──────                                ──────
验证账号密码
    ↓
生成 token：randomBytes(16).toString('hex')
    ↓                                     POST /api/login
tokens.set(token, userInfo)  ──────────→  收到 { token, user }
                                                ↓
                                          localStorage.setItem('token', token)
                                          localStorage.setItem('user', JSON.stringify(user))
```

### 后续请求携带 token

```
浏览器                               服务器
──────                              ──────
axios.defaults.headers.common       getAuthUser()
  ['Authorization']                   ↓
    = `Bearer ${token}`             req.headers['authorization']
          ↓                          auth.slice(7) → token
GET /api/me ──────────────────────→ tokens.get(token)
                                          ↓
                                    找到 → 返回用户信息
                                    未找到 → 401
```

### 服务端 token 存储（Map）

```js
const tokens = new Map()

// 登录时存入
tokens.set(token, { id: 1, username: 'admin', name: '管理员' })

// 验证时查找
tokens.get(token)  // → 用户对象 or undefined
```

### getAuthUser() 辅助函数

```js
function getAuthUser() {
  const auth = req.headers['authorization']
  // 没有 Authorization 头，或不是 Bearer 开头
  if (!auth || !auth.startsWith('Bearer ')) return null
  // 'Bearer xxx' → auth.slice(7) 去掉前 7 个字符得到 token
  const token = auth.slice(7)
  return tokens.get(token) || null
}
```

| 状态码 | 含义 |
|--------|------|
| 401 Unauthorized | 未登录或 token 无效 |
| 409 Conflict | 注册时用户名已存在 |

---

## 五、e.preventDefault() — 阻止表单默认提交

### 为什么需要

`<form>` 的默认提交行为会**刷新页面**。如果不禁用：

```
点"登录"
    ↓
JS 开始执行（axios 发请求）
    ↓
浏览器默认提交触发 ← 页面刷新！
    ↓
axios 请求被中断
    ↓
token 还没存进去，页面已经刷新了
```

### 竞态条件（Race Condition）

没有 `e.preventDefault()` 时，两件事同时发生：

```
   ┌── axios 请求 → 响应回来 → 存 token → 跳转
   │
竞争┤
   │
   └── 浏览器默认提交 → 页面刷新 → 全部中断
```

在 localhost 上网络快，axios 通常先回来，看起来"能工作"。但在真实网络环境下，浏览器导航可能先触发，导致 token 存不上。`e.preventDefault()` 彻底消除这场竞争。

### 使用方式

```js
loginForm.addEventListener('submit', async e => {
  e.preventDefault()  // ★ 第一行执行，告诉浏览器"我自己处理"

  const username = loginForm.elements['username'].value
  const res = await axios.post('/api/login', { username, password })
  localStorage.setItem('token', res.data.token)
  window.location.href = '/manage.html'
})
```

---

## 六、前端页面保护

### 管理页启动时检查

```js
// 1. 检查 localStorage 有没有 token
const token = localStorage.getItem('token')
if (!token) {
  window.location.href = '/login.html'
}

// 2. 所有请求自动携带 token
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`

// 3. 验证 token 是否有效
async function init() {
  try {
    const userRes = await axios.get('/api/me')
    document.getElementById('userBadge').textContent = userRes.data.name
  } catch {
    // token 无效 → 清除状态，跳回登录页
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login.html'
    return
  }
  fetchComponents()
}
```

### 页面跳转

```js
window.location.href = '/login.html'  // 跳转页面（会重新加载）
```

### 注销

```js
document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('token')   // 清除 token
  localStorage.removeItem('user')    // 清除用户信息
  window.location.href = '/login.html'  // 跳回登录页
})
```

### axios 默认配置

```js
// 设一次，所有请求自动带 Authorization 头
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`

// 不用每个请求单独写 header
await axios.get('/api/me')
await axios.post('/api/components', data)
```

---

## 七、后端路由全貌

### 路由列表

| 方法 | 路径 | 说明 | 是否需要登录 |
|------|------|------|------------|
| POST | /api/login | 登录 | ❌ |
| POST | /api/register | 注册 | ❌ |
| GET | /api/me | 获取当前用户 | ✅ |
| GET | /api/components | 获取组件列表 | ❌ |
| POST | /api/components | 新增组件 | ✅ |
| PUT | /api/components/:id | 更新组件 | ✅ |
| DELETE | /api/components/:id | 删除组件 | ✅ |

### 注册接口代码

```js
if (pathname === '/api/register' && req.method === 'POST') {
  const body = await getRequestBody(req)

  // 校验
  if (!body.username || !body.password) {
    res.statusCode = 400
    res.end(JSON.stringify({ message: '用户名和密码为必填项' }))
    return
  }

  // 检查重复
  if (users.find(u => u.username === body.username)) {
    res.statusCode = 409
    res.end(JSON.stringify({ message: '用户名已存在' }))
    return
  }

  // 创建用户
  const newUser = { id: maxId + 1, username: body.username, password: body.password, name: body.name || body.username }
  users.push(newUser)
  saveUsers()

  // 注册后自动登录
  const token = randomBytes(16).toString('hex')
  tokens.set(token, { id: newUser.id, username: newUser.username, name: newUser.name })

  res.statusCode = 201
  res.end(JSON.stringify({ token, user: { id: newUser.id, username: newUser.username, name: newUser.name } }))
}
```

---

## 八、Nodemon 与 token 失效的 Bug

### 问题现象

注册返回的 token 马上用却说"未登录或 token 已失效"，但登录返回的 token 却正常。

### 原因

```
注册 → saveUsers() 写入 users.json
                           ↓
              nodemon 检测到文件变化
                           ↓
                   重启后端服务器
                           ↓
              tokens Map 被清空（在内存里）
                           ↓
              注册时生成的 token 查不到了
```

登录不写文件，所以 nodemon 不会重启，token 一直在 Map 里。

### 修复

```json
// package.json
"nodemonConfig": {
  "ignore": ["server/data/*.json"]  // 数据文件变化不重启
}
```

告诉 nodemon：`server/data/` 下的 JSON 文件变了不要重启。

### 教训

**内存存储（Map）在服务器重启后会丢失。** 生产环境会用数据库或 Redis 来存 token，不会遇到这个问题。

---

## 九、项目架构：两个服务器

你的项目是**前后端分离**架构：

```
┌──────────────────────────────────────────────────┐
│                  你的浏览器                        │
│              http://localhost:3001                 │
└────────────────────┬─────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────┐
│          webpack 开发服务器（端口 3001）            │
│                                                    │
│  职责：                                              │
│  • 打包前端 JS（把 import 的依赖合并成一个文件）     │
│  • 提供页面访问（HTML + JS + CSS）                  │
│  • 代理 /api 请求到后端                              │
│                                                    │
│  工作方式：                                          │
│  • 在内存里打包（不是 dist 文件夹）                  │
│  • 修改源码后自动重新打包（热更新）                  │
└──────────┬─────────────────────────────────────────┘
           │ 代理 /api/* 请求
           ▼
┌──────────────────────────────────────────────────┐
│          Node 后端服务器（端口 3000）              │
│                                                    │
│  职责：                                              │
│  • 提供 REST API（/api/components, /api/login 等）  │
│  • 读写 JSON 文件做数据持久化                       │
│  • 验证 token 保护管理接口                          │
│                                                    │
│  启动方式：nodemon（监控 server/ 代码变化自动重启）  │
└──────────────────────────────────────────────────┘
```

### 两个命令的区别

| 命令 | 作用 | 端口 |
|------|------|------|
| `npm run dev` | 启动后端（nodemon） | 3000 |
| `npm run dev:web` | 启动前端 webpack | 3001 |
| `npm run build` | 打包到 dist（不上线不用跑） | - |

---

## 十、Webpack 打包原理

### webpack 是干什么的

你的源码用了浏览器不认识的东西：

```js
import 'bootstrap/dist/css/bootstrap.min.css'  // 浏览器不认识 import
import axios from 'axios'                       // 浏览器不认识 npm 包
import '@/css/style.css'                        // 浏览器不认识 @ 别名
```

webpack 把这些**打包**成一个浏览器能直接运行的 JS 文件。

### 配置逐段解析

**1. 入口（entry）** — 从哪开始打包

```js
entry: {
  index: './src/js/index.js',
  manage: './src/js/manage.js',
  login: './src/js/login.js'
}
```

三个页面各自一个入口。webpack 从入口开始，顺着 `import` 链条把依赖全部找出来。

**2. 出口（output）** — 打包后放哪

```js
output: {
  path: path.resolve(__dirname, 'dist'),
  filename: 'js/[name].js'
}
```

打包结果到 `dist/js/` 目录，`[name]` 替换为 entry 的 key。

**3. Loader** — 处理非 JS 文件

```js
{ test: /\.css$/, use: ['style-loader', 'css-loader'] }
```

```
bootstrap.css → css-loader（解析 CSS）→ style-loader（注入 <style> 标签）
```

**4. 插件（plugins）** — 生成 HTML 并自动加 script 标签

```html
<!-- 源码 login.html 没有 script 标签 -->
<!-- 打包后的 login.html 自动加了：-->
<script src="js/login.js"></script>
```

**5. 别名（alias）**

```js
'@': path.resolve(__dirname, 'src')
// 让 import '@/css/style.css' 等于 import 'src/css/style.css'
```

**6. 代理（proxy）**

```js
proxy: [{ context: ['/api'], target: 'http://localhost:3000' }]
// 前端发 /api/* 请求 → webpack 转发到后端 3000 端口
```

### 完整打包流程

```
你写源码的时候：
  src/js/login.js      ← import axios, bootstrap, css
  src/pages/login.html ← HTML 模版

运行 npm run dev:web：
  ↓
webpack 读取 webpack.config.cjs
  ↓
从 entry（login.js）开始 → 顺着 import 追踪所有依赖
  ↓
用 loader 处理非 JS 文件（CSS, Less, 图片）
  ↓
用 HtmlWebpackPlugin 生成 HTML（自动加 script 标签）
  ↓
打包结果存在内存中（不是 dist 文件夹）
  ↓
启动开发服务器在 3001 端口
```

### dist 文件夹 vs 开发服务器

| | 开发服务器 | dist 文件夹 |
|--|-----------|------------|
| 存在哪里 | 内存 | 磁盘 |
| 怎么更新 | 改源码自动重打包 | 手动 `npm run build` |
| 什么时候用 | 开发时 | 上线时 |
| 速度快吗 | 快（内存读写） | 慢（写磁盘） |

所以平时写代码看效果，用的都是内存里的最新打包结果，和 `dist/` 没关系。`dist/` 是你准备上线时才需要关心的。

---

## 十一、用户数据

```json
[
  { "id": 1, "username": "admin", "password": "123456", "name": "管理员" }
]
```

通过注册页面可以创建新用户，数据持久化到 `users.json`。

---

## 十二、完整流程测试

```
1. 打开 http://localhost:3001/manage.html
   → 没有 token，自动跳转到 /login.html

2. 输入错误密码
   → 显示"用户名或密码错误"

3. 点"注册"标签 → 填用户名、昵称、密码 → 点注册
   → 注册成功，自动跳转到管理页

4. 点"注销"
   → 清除 token，跳回登录页

5. 输入 admin / 123456 → 登录
   → 成功进入管理页

6. 不登录直接请求 POST /api/components
   → 返回 401 { message: '请先登录' }
```

---

## 总结

```
Day 1-3: 搭建项目、发请求、渲染页面
Day 4:   CRUD 增删改查
Day 5:   登录认证 + 注册 + 项目架构理解

新增技能：
  • localStorage 浏览器存储（setItem / getItem / removeItem）
  • Token 认证机制（生成 → 存储 → 验证）
  • e.preventDefault() 阻止表单刷新 & 竞态条件
  • 注册功能（创建用户、查重、自动登录）
  • axios 默认配置（全局携带 token）
  • window.location.href 页面跳转
  • 前后端分离架构
  • webpack 打包原理（entry / loader / plugin / proxy）
  • 开发服务器（内存打包）vs dist（磁盘输出）
  • nodemon 文件监控与重启机制
  • 内存存储（Map）在服务器重启后会丢失
```
