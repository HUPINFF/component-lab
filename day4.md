# Day 4 — CRUD + Bootstrap Modal + form-serialize

## 项目结构（新增/变更）

```
component-lab/
├── src/
│   ├── js/
│   │   ├── index.js              # 首页（Day 3 不变）
│   │   ├── manage.js             # 【重写】管理页 CRUD 逻辑
│   │   └── login.js
│   ├── pages/
│   │   ├── index.html            # 首页（Day 3 不变）
│   │   ├── manage.html           # 【重写】组件管理页（表格 + 弹框）
│   │   └── login.html
│   └── css/
├── server/
│   ├── index.js                  # 【修改】添加 OPTIONS 预检 + CORS 头
│   ├── router.js                 # 【重写】完整 CRUD 路由
│   └── data/
│       └── components.json       # 数据持久化（会读写）
├── day3.md
└── day4.md                       # 本日学习总结
```

---

## 一、HTTP 方法（POST / PUT / DELETE）

### 四种方法对比

| 方法 | 作用 | 请求体 | 响应 | 幂等 |
|------|------|--------|------|------|
| GET | 获取数据 | 无（用 query params） | 200 | ✅ |
| POST | 新增资源 | 有（新组件数据） | 201 Created | ❌ |
| PUT | 更新资源 | 有（要改的字段） | 200 | ✅ |
| DELETE | 删除资源 | 无 | 200 | ✅ |

### 示例

```js
// POST — 新增
const res = await axios.post('/api/components', {
  name: '新组件',
  type: '按钮',
  difficulty: '简单'
})
// 服务器返回 201 + 新组件（含 id）

// PUT — 更新（/api/components/:id）
await axios.put('/api/components/4', {
  name: '已更新',
  description: '新描述'
})
// 只传要改的字段，和现有数据合并

// DELETE — 删除
await axios.delete('/api/components/4')
```

**幂等（idempotent）**：多次调用结果一样。GET 多次返回相同数据；POST 每次创建新资源，所以不幂等。

---

## 二、CORS 预检（OPTIONS）

### 为什么需要预检？

浏览器发现是"非简单请求"（如 POST/PUT 带 JSON），会先发一个 OPTIONS 问服务器："你允许跨域吗？"

```
浏览器 → OPTIONS /api/components（预检）
            ↓
服务器 ← 204 + 允许的头和方法
            ↓
浏览器 → POST /api/components（真正的请求）
```

### 后端处理

```js
// server/index.js
if (req.method === 'OPTIONS') {
  res.statusCode = 204
  res.end()
  return
}
```

| 响应头 | 说明 |
|--------|------|
| `Access-Control-Allow-Origin: *` | 允许所有域名 |
| `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS` | 允许的方法 |
| `Access-Control-Allow-Headers: Content-Type` | 允许的请求头 |

---

## 三、请求体解析（Callback → Promise）

### 问题：原生 HTTP 模块没有 body 解析

```js
// Node.js 原生 http 模块接收 body 要这样：
let body = ''
req.on('data', chunk => { body += chunk })  // 数据一块块来
req.on('end', () => {                       // 接收完毕
  const data = JSON.parse(body)
})
```

### 用 Promise 包装

```js
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      try {
        resolve(JSON.parse(body))
      } catch (e) {
        reject(new Error('无效的 JSON'))
      }
    })
    req.on('error', reject)
  })
}

// 在 async 函数中使用
const body = await getRequestBody(req)
```

| 异步进化 | 代码形式 |
|----------|---------|
| Callback | `req.on('end', () => { ... })` |
| Promise 链 | `getBody().then(body => ...)` |
| **async/await** | `const body = await getBody()` |

---

## 四、Bootstrap Modal 弹框

### HTML 结构

```html
<!-- 按钮触发（data-bs-toggle 自动绑定） -->
<button class="btn btn-success" data-bs-toggle="modal" data-bs-target="#componentModal">
  + 添加组件
</button>

<!-- 弹框 -->
<div class="modal fade" id="componentModal" tabindex="-1">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title">标题</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <!-- 表单放这里 -->
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
        <button class="btn btn-primary" id="saveBtn">保存</button>
      </div>
    </div>
  </div>
</div>
```

### JS 控制

```js
import 'bootstrap/dist/js/bootstrap.bundle.min.js'   // 引入 JS

// 创建实例
const componentModal = new bootstrap.Modal('#componentModal')

// 显示
componentModal.show()

// 隐藏
componentModal.hide()

// 关闭后重置表单
document.getElementById('componentModal')
  .addEventListener('hidden.bs.modal', () => {
    componentForm.reset()
  })
```

### 关键属性

| 属性/方法 | 作用 |
|-----------|------|
| `data-bs-toggle="modal"` | 声明式绑定弹框 |
| `data-bs-target="#id"` | 指定弹框 ID |
| `data-bs-dismiss="modal"` | 关闭弹框按钮 |
| `hidden.bs.modal` | 弹框关闭后触发的事件 |

---

## 五、form-serialize 表单序列化

### 不用 form-serialize 的做法

```js
const name = document.querySelector('[name="name"]').value
const type = document.querySelector('[name="type"]').value
// ...每个字段手动取，很麻烦
```

### 用 form-serialize

```js
import serialize from 'form-serialize'

const form = document.getElementById('componentForm')
const data = serialize(form, { hash: true })
// { name: '渐变按钮', type: '按钮', difficulty: '简单', ... }
```

| 参数 | 说明 |
|------|------|
| `form` | DOM 表单元素 |
| `{ hash: true }` | 返回对象（不传则返回数组） |

### tags 的特殊处理

表单里 tags 是逗号分隔的字符串，JSON 里是数组：

```js
// 保存时：字符串 → 数组
data.tags = data.tags
  ? data.tags.split(',').map(t => t.trim()).filter(Boolean)
  : []

// 编辑时：数组 → 字符串（填充表单）
form.elements['tags'].value = c.tags ? c.tags.join(', ') : ''
```

---

## 六、完整代码逻辑（管理页）

### 页面初始化

```
页面加载
    ↓
fetchComponents()
    ↓
axios.get('/api/components')
    ↓
renderTableRows(数据) → 表格渲染
```

### 新增流程

```
点击 "+ 添加组件"
    ↓
openAddModal() → 清空表单，editingId = null
    ↓
填表单 → 点击 "保存"
    ↓
handleSave()
    ↓
editingId 为 null → axios.post('/api/components', 数据)
    ↓
关闭弹框 → fetchComponents() 刷新表格
```

### 编辑流程

```
点击某行 "编辑"
    ↓
openEditModal(id) → 填充表单，editingId = id
    ↓
修改表单 → 点击 "保存"
    ↓
handleSave()
    ↓
editingId 有值 → axios.put('/api/components/${id}', 数据)
    ↓
关闭弹框 → fetchComponents() 刷新表格
```

### 删除流程

```
点击某行 "删除"
    ↓
记下 deleteTargetId → show deleteModal
    ↓
点击 "确认删除"
    ↓
handleDelete() → axios.delete('/api/components/${id}')
    ↓
隐藏弹框 → fetchComponents() 刷新表格
```

---

## 七、事件委托

管理页的编辑/删除按钮是 JS 动态生成的，不能直接绑定事件。用事件委托解决：

```js
// 父容器监听点击事件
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
```

| 概念 | 说明 |
|------|------|
| 事件冒泡 | 点击子元素 → 冒泡到父元素 |
| `e.target.closest('.edit-btn')` | 找最近的匹配祖先 |
| `dataset.id` | 取 `data-id` 属性的值 |

---

## 常见错误

| 错误 | 原因 | 解决 |
|------|------|------|
| `Failed to load resource: the server responded with a status of 404` | 接口路径写错 | 检查 `/api/components` 拼写 |
| `CORS Missing Allow Origin` | OPTIONS 预检没处理 | 检查 index.js 的 CORS 头 |
| `form-serialize` 报错 | 没安装或没导入 | `npm install form-serialize` |
| Modal 不弹 | 没引入 Bootstrap JS | `import 'bootstrap/dist/js/bootstrap.bundle.min.js'` |
| `Cannot read properties of null` | DOM ID 写错 | 检查 HTML 的 id 和 JS 的 getElementById 是否一致 |

---

## 总结

Day 4 是 Day 3 的进阶：从只读（GET）到完整 CRUD（GET + POST + PUT + DELETE）。

```
Day 3: 发请求（axios.get）→ 等结果（await）→ 渲染页面（innerHTML）
Day 4: 增（POST）→ 删（DELETE）→ 改（PUT）→ 查（GET）

新增技能：
  • Bootstrap Modal 弹框
  • form-serialize 表单收集
  • Callback → Promise 包装
  • CORS 预检处理
  • 事件委托
```
