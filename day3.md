# Day 3 — AJAX 请求 + 组件列表渲染

## 项目结构（新增/变更）

```
component-lab/
├── src/
│   ├── js/
│   │   ├── index.js          # 首页：axios 请求 + 渲染卡片
│   │   ├── manage.js         # 管理页入口
│   │   └── login.js          # 登录页入口
│   ├── css/
│   │   └── style.css         # 自定义样式
│   ├── images/  
│   │   └── logo.svg
│   └── pages/
│       ├── index.html        # 首页模板（Bootstrap 布局）
│       ├── manage.html
│       └── login.html
├── server/
│   ├── index.js
│   ├── router.js
│   └── data/
│       └── components.json   # 3 个组件种子数据
├── webpack.config.cjs        # 加了 proxy 代理
├── package.json              # 新增 axios, bootstrap 依赖
├── day1.md
└── day3.md                   # 本日学习总结
```

---

## 一、axios 基础

### 概念
axios 是一个发 HTTP 请求的库，浏览器里用 `axios.get()` 代替 `fetch()`。

```js
import axios from 'axios'

// GET 请求
const res = await axios.get('/api/components')
// res.data      → 后端返回的 JSON（自动解析）
// res.status    → HTTP 状态码（200）
// res.headers   → 响应头

// GET 带查询参数
const res = await axios.get('/api/components', {
  params: { type: '按钮' }
})
// 实际请求：GET /api/components?type=%E6%8C%89%E9%92%AE

// POST 请求
const res = await axios.post('/api/components', {
  name: '新组件',
  type: '按钮'
})
// 第二个参数是请求体（body）
```

### URL 补全规则

```js
axios.get('/api/components')
// 浏览器补全为：http://localhost:3001/api/components
// 以 / 开头的路径 → 相对于当前域名
```

---

## 二、async / await + try-catch

### async/await
```js
// await 必须包在 async 函数里
async function fetchData() {
  const res = await axios.get('/api/components')
  // await 会等 Promise 完成再往下执行
  console.log(res.data)
}

fetchData()
```

### try-catch-finally
```js
async function fetchComponents() {
  loading.style.display = 'block'     // 显示加载中
  try {
    const res = await axios.get('/api/components')
    renderComponents(res.data)        // ✅ 成功 → 渲染数据
  } catch (err) {
    showError(err.message)            // ❌ 失败 → 显示错误
  } finally {
    loading.style.display = 'none'    // 不管成功失败，隐藏 loading
  }
}
```

| 块 | 何时执行 |
|----|---------|
| `try` | 请求成功（fulfilled） |
| `catch` | 请求失败（rejected，网络断开/404/500） |
| `finally` | 总是执行 |

---

## 三、代理（Proxy）

### 为什么需要代理？
浏览器有**同源策略**：`localhost:3001` 不能直接请求 `localhost:3000`。

### devServer 代理配置

```js
// webpack.config.cjs
devServer: {
  proxy: [
    {
      context: ['/api'],           // 拦截 /api 开头的请求
      target: 'http://localhost:3000'  // 转发到后端
    }
  ]
}
```

### 请求流程

```
浏览器 → http://localhost:3001/api/components
              ↓ devServer 检测到 /api/
              ↓ 转发到 http://localhost:3000/api/components
        后端处理 → 返回 JSON → 原路返回 → 浏览器
```

### 两种方式对比

| 方式 | 代码 | 原理 |
|------|------|------|
| 代理 | `axios.get('/api/components')` | devServer 转发到 3000 |
| 直连 | `axios.get('http://localhost:3000/api/components')` | 直接请求，依赖后端 CORS |

---

## 四、Promise

### 三种状态

```
pending（等待中）
    ↓
fulfilled（成功）   ← 执行 .then / await 后面
rejected（失败）    ← 执行 .catch
```

### 两种写法等价

```js
// 写法 1：.then() + .catch()
axios.get('/api/components')
  .then(res => console.log('成功:', res.data))
  .catch(err => console.log('失败:', err))

// 写法 2：async/await（你目前用的）
const res = await axios.get('/api/components')
// 等价于 .then 里的逻辑
```

### 并发请求：Promise.all

```js
// 两个请求同时发，总耗时 = max(请求1耗时, 请求2耗时)
const [list, count] = await Promise.all([
  axios.get('/api/components'),
  axios.get('/api/components/count')
])
```

---

## 五、HTTP 报文

### 请求报文（浏览器→后端）

```
POST /api/components HTTP/1.1       ← 请求行
Host: localhost:3001                  ┐
Content-Type: application/json        │ 请求头
User-Agent: Chrome/120.0.0.0        ┘

{"name":"新组件","type":"按钮"}       ← 请求体（GET 没有）
```

### 响应报文（后端→浏览器）

```
HTTP/1.1 200 OK                       ← 状态行
Content-Type: application/json         ┐
Access-Control-Allow-Origin: *         │ 响应头
Date: Tue, 12 May 2026 12:00:00 GMT  ┘

[{"id":1,"name":"渐变按钮",...}]       ← 响应体
```

**F12 → Network 对应查看：**
| 标签 | 内容 |
|------|------|
| Headers | 请求头 + 响应头 |
| Payload / Request | 请求体（仅 POST） |
| Response | 响应体（返回的数据） |

---

## 六、接口文档

接口文档是后端告诉前端"怎么调这个接口"的说明书。

### 示例格式

```
GET /api/components
━━━━━━━━━━━━━━━━━━━━━━━
说明：获取组件列表

查询参数（全部可选）：
  type       string    按类型筛选（按钮/卡片/表单）
  difficulty string    按难度筛选（简单/中等/困难）

返回示例：
[
  { "id": 1, "name": "渐变按钮", "type": "按钮", ... }
]

错误返回：
  { "message": "接口不存在" } → 404
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

GET /api/components/count
━━━━━━━━━━━━━━━━━━━━━━━
说明：获取组件总数
返回示例：3
```

---

## 七、Bootstrap 使用

### 在 Webpack 项目中引入

```js
// index.js 顶部导入
import 'bootstrap/dist/css/bootstrap.min.css'
```

### 常用类

| 类别 | 类名 | 作用 |
|------|------|------|
| 布局 | `container`, `row`, `col-md-4` | 响应式网格 |
| 导航 | `navbar`, `navbar-dark` | 导航栏 |
| 卡片 | `card`, `card-body`, `card-title` | 卡片组件 |
| 按钮 | `btn`, `btn-primary`, `btn-outline-*` | 按钮 |
| 徽章 | `badge`, `bg-success`, `bg-warning` | 标签/难度 |
| 加载 | `spinner-border` | 加载动画 |
| 间距 | `m-*`, `p-*`, `gap-*`, `g-*` | margin/padding/gap |
| Flex | `d-flex`, `flex-wrap` | 弹性布局 |
| 文字 | `text-muted`, `fw-bold` | 颜色/粗细 |

### 查找文档

- 官方文档：https://getbootstrap.com/docs/5.3/
- 常用入口：Layout Grid / Components / Utilities / Examples

---

## 八、完整代码逻辑（首页）

```
页面加载
    ↓
显示 loading 动画
    ↓
axios.get('/api/components')
    ↓
请求成功 → renderComponents(数据) → 隐藏 loading
    ↓
请求失败 → 显示错误提示 → 隐藏 loading
    ↓
用户点击筛选按钮 → fetchComponents(类型) → 重新请求
```

---

## 常见错误

| 错误 | 原因 | 解决 |
|------|------|------|
| `Cannot read properties of undefined` | 请求失败但用了 res.data | 加 catch 处理 |
| `Network Error` | 后端没启动或跨域 | 启动后端 / 配代理 |
| `Module not found: Can't resolve '@/...'` | webpack 配置改了没重启 devServer | 重启 devServer |

---

## 总结

和 Day 1 的"后端三件事"对应，Day 3 是前端三件事：

```
发请求（axios.get）→ 等结果（await）→ 渲染页面（innerHTML）
```

Day 3 把前端（3001）和后端（3000）通过代理连接起来了。Day 4 会在此基础上做 增删改查（POST/PUT/DELETE）+ Bootstrap 弹框。
