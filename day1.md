# Day 1 — Node.js 后端 + Git 版本控制

## 项目结构

```
component-lab/
├── package.json              # 项目配置（"type": "module"）
├── .gitignore                # Git 忽略规则（忽略 node_modules）
├── day1.md                   # 本日学习总结
├── plan.md                   # 7 天项目学习计划
├── server/
│   ├── index.js              # 服务器入口，createServer
│   ├── router.js             # 路由处理（import/export 拆分）
│   └── data/
│       └── components.json   # 模拟数据库的 JSON 文件
└── test.txt                  # Git 练习文件
```

---

## 一、Node.js 基础概念

### CommonJS vs ES Module

| 规范 | 导入语法 | 导出语法 | 说明 |
|---|---|---|---|
| CommonJS | `require('fs')` | `module.exports` | Node.js 早期实现，非 JS 原生 |
| ES Module | `import { readFileSync } from 'fs'` | `export function` | JS 原生模块语法 |

ES Module 需要在 `package.json` 中配置 `"type": "module"`。

### __dirname 在 ES Module 中

ES Module 没有 `__dirname` 变量，需要手动计算：

```js
import { fileURLToPath } from 'url'
const __dirname = fileURLToPath(new URL('.', import.meta.url))
```

---

## 二、路径与文件操作

### path 模块

```js
import { join, extname } from 'path'

join('/server', 'data', 'components.json')
// Windows:  \server\data\components.json
// Linux:    /server/data/components.json

extname('index.js')   // '.js'
```

### fs 模块

```js
import { readFileSync } from 'fs'

// 传 'utf-8' → 返回字符串
const text = readFileSync('file.txt', 'utf-8')

// 不传编码 → 返回 Buffer（二进制）
const buffer = readFileSync('file.txt')
```

### URL 格式 vs 本地路径

| 格式 | 示例 |
|---|---|
| URL | `file:///c:/project/server/index.js` |
| 本地路径 | `c:\project\server\index.js` |

`fileURLToPath()` 负责将 URL 转成本地路径。

---

## 三、HTTP 服务器

```js
import { createServer } from 'http'

const server = createServer((req, res) => {
  // req:  请求对象（URL、方法、头信息）
  // res:  响应对象（状态码、头信息、返回数据）

  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')  // CORS 跨域

  res.statusCode = 200   // 200 成功，404 未找到，500 服务器错误
  res.end(JSON.stringify(data))  // 必须传字符串
})

server.listen(3000, () => {
  console.log('服务器已启动: http://localhost:3000')
})
```

### 请求对象 req

```js
req.url       // '/api/components?type=按钮'
req.method    // 'GET', 'POST', 'PUT', 'DELETE'
req.headers   // 请求头对象
```

### 响应对象 res

```js
res.statusCode          // 设置 HTTP 状态码
res.setHeader(key, val) // 设置响应头
res.end(data)           // 发送响应并结束（必须传字符串）
```

### 路由处理

```js
const url = new URL(req.url, `http://${req.headers.host}`)
const pathname = url.pathname      // '/api/components'
const searchParams = url.searchParams  // 查询参数对象

// 获取查询参数
searchParams.get('type')        // '按钮'
searchParams.getAll('type')     // ['按钮']（参数重复时）
searchParams.has('type')        // true / false
```

---

## 四、端口概念

- **端口**：计算机上区分不同网络程序的数字标识（0-65535）
- **常见端口**：80(HTTP)、443(HTTPS)、3000(Node.js)、3306(MySQL)
- **IP + 端口**：`192.168.1.100:3000` 找到特定电脑上的特定程序

### 端口占用错误解决

```bash
# 查看 3000 端口占用
netstat -ano | findstr :3000

# 杀死进程（CMD 语法）
taskkill /PID 进程号 /F
```

---

## 五、JSON 数据处理

```js
// JSON 字符串 → JS 对象
const data = JSON.parse('{"name":"按钮"}')   // { name: '按钮' }

// JS 对象 → JSON 字符串
const json = JSON.stringify({ name: '按钮' }) // '{"name":"按钮"}'
```

JSON 格式要求：键必须用双引号，字符串用双引号。

### 项目中数据读写流程

```
components.json（文件）
    ↓ readFileSync + JSON.parse
JS 数组（内存中操作）
    ↓ filter / map / find
筛选后的 JS 数组
    ↓ JSON.stringify + res.end
返回给浏览器的 JSON 字符串
```

---

## 六、模块化与路由拆分

### import / export

```js
// router.js — 导出
export function handleRoutes(req, res) { ... }

// index.js — 导入
import { handleRoutes } from './router.js'
```

### 闭包（Closure）

导出的函数会"记住"模块内的变量（如 `components`），不需要在调用时传递依赖。

```js
// router.js
const components = JSON.parse(readFileSync(...))  // 模块内的变量

export function handleRoutes(req, res) {
  // 这个函数能直接访问 components，因为闭包记住了它
  components.filter(c => c.type === type)
}
```

---

## 七、开发工具

### nodemon — 自动重启

```bash
npm install --save-dev nodemon
```

`package.json` 配置：

```json
"scripts": {
  "dev": "nodemon server/index.js"
}
```

运行 `npm run dev`，改代码后自动重启服务器。

### curl — 命令行测试 API

```bash
curl http://localhost:3000/api/components
curl "http://localhost:3000/api/components?type=%E6%8C%89%E9%92%AE"
```

注意：URL 不能直接包含中文，浏览器和 axios 会自动编码，curl 需要手动编码。

---

## 八、API 设计

### RESTful 对应关系

| HTTP 方法 | 操作 | 对应 CRUD |
|---|---|---|
| GET | 读取数据 | Read |
| POST | 新增数据 | Create |
| PUT / PATCH | 修改数据 | Update |
| DELETE | 删除数据 | Delete |

### 路由与筛选

```
GET /api/components                  → 返回全部组件
GET /api/components?type=按钮        → 筛选类型为"按钮"
GET /api/components?difficulty=简单   → 筛选难度为"简单"
GET /api/components?type=按钮&difficulty=简单  → 多条件筛选
```

### 每条路由后必须 return

否则代码会继续匹配其他路由，导致重复 `res.end()` 崩溃：

```js
if (pathname === '/api/components/count') {
  res.end(JSON.stringify(count))
  return   // ← 必须 return 停止执行
}
```

---

## 九、Git 版本管理

### 三个区域

```
工作区（文件）→ git add → 暂存区 → git commit → 仓库（已保存）
```

### 常用命令

| 命令 | 作用 |
|---|---|
| `git init` | 初始化仓库 |
| `git status` | 查看当前状态（红=工作区，绿=暂存区） |
| `git add <文件>` | 放入暂存区 |
| `git commit -m "信息"` | 提交版本 |
| `git log --oneline` | 查看提交历史（简洁版） |

### 版本回退

| 命令 | 记录 | 文件 | 差异去向 |
|---|---|---|---|
| `git reset --soft <commit>` | ✅ 删除 | ❌ 不改 | 暂存区（绿色） |
| `git reset --mixed <commit>`（默认） | ✅ 删除 | ❌ 不改 | 工作区（红色） |
| `git reset --hard <commit>` | ✅ 删除 | ✅ 还原 | 丢弃 ❌ |
| `git revert <commit>` | ❌ 不删，新增撤销提交 | ✅ 还原 | 新建提交 |

### reflog — 救命稻草

```bash
git reflog                          # 查看所有操作记录
git reset --hard <丢失的commit-id>   # 恢复丢失的版本
```

### 项目已提交版本

```
778709c 加上第四行（用户练习）
941bb22 v3 加了第3行
bb8d01f v1：创建 test.txt
e8aed39 Day 1: 搭建 Node.js 后端 + Git 初始化
```

---

## 十、核心代码模式

```js
// 1. 获取 __dirname（ES Module）
const __dirname = fileURLToPath(new URL('.', import.meta.url))

// 2. 读取 JSON 文件
const rawData = readFileSync(dataPath, 'utf-8')
const data = JSON.parse(rawData)

// 3. 解析请求 URL
const url = new URL(req.url, `http://${req.headers.host}`)
const pathname = url.pathname
const type = url.searchParams.get('type')

// 4. 路由处理
if (pathname === '/api/components' && req.method === 'GET') {
  let result = data
  if (type) result = result.filter(c => c.type === type)
  res.end(JSON.stringify(result))
  return
}

// 5. 启动服务器
server.listen(port, () => {
  console.log(`服务器运行在 http://localhost:${port}`)
})
```

---

## 常见错误

| 错误 | 原因 | 解决 |
|---|---|---|
| `EADDRINUSE` | 端口被占用 | 杀死占用进程或换端口 |
| `command not found: nodemon` | 未安装 nodemon | `npm install --save-dev nodemon` |
| `write after end` | 多次调用 `res.end()` | 路由处理后加 `return` |
| curl 返回空 | 中文未编码 | 用 `%E6%8C%89%E9%92%AE` 代替"按钮" |

---

## 总结：后端核心三件事

```
接收请求（req） → 处理数据 → 返回响应（res）
```

Day 1 完成了最底层的骨架，后续每天在此基础上加功能：

- **Day 2** — Webpack 构建前端页面
- **Day 3** — axios 调用接口渲染列表
- **Day 4** — CRUD（增删改查）+ Bootstrap 弹框
- **Day 5** — 手写 XHR 封装
- **Day 6** — 登录 + Token + 图片上传
- **Day 7** — 分支管理 + 部署上线
