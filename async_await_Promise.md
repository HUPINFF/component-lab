# async / await / Promise 总结

## 一、Promise

### 三种状态

```
pending（等待中）
    ↓
fulfilled（成功）  → 执行 .then()
rejected（失败）   → 执行 .catch()
```

### 创建一个 Promise

```js
const p = new Promise((resolve, reject) => {
  // 异步操作...
  if (成功) {
    resolve('成功的数据')   // → fulfilled
  } else {
    reject('失败原因')      // → rejected
  }
})
```

### 使用 .then() / .catch()

```js
function getData() {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ name: '张三' })
    }, 2000)
  })
}

// 手动调用 .then()
getData().then(data => {
  console.log('拿到数据:', data)  // 2秒后执行
})
```

---

## 二、async / await

### 本质

`await` 是 `.then()` 的语法糖。JS 引擎遇到 `await` 时，把后续代码包装成 `.then()` 的回调函数。

```js
async function demo() {
  const data = await getData()   // 遇到 await
  console.log('后面')            // 等 getData 完成才执行
  console.log('代码')
}

// 等价于：
function demo() {
  return getData().then(() => {
    console.log('后面')
    console.log('代码')
  })
}
```

### await 等待的条件

**只有返回的对象有 `.then()` 方法，await 才会等待。**

```js
// ✅ 有 .then() → 等待
const res = await axios.get('/api/components')  // Promise 对象，会等待

// ❌ 没有 .then() → 不等待，立即执行后续代码
const data = await { name: '张三' }             // 普通对象，不等待
const val = await 42                            // 普通值，不等待
```

| await 后面的值 | 有 .then()？ | 是否等待 |
|---------------|-------------|---------|
| Promise 对象 | ✅ | ✅ 等待 |
| axios.get()（返回 Promise） | ✅ | ✅ 等待 |
| 自定义 Thenable 对象 | ✅ | ✅ 等待 |
| 普通对象 `{ name: '张三' }` | ❌ | ❌ 不等待 |
| 普通值 `42` `'hello'` | ❌ | ❌ 不等待 |
| `undefined` `null` | ❌ | ❌ 不等待 |

### 为什么能"暂停"

```
1. 执行到 await getData()
2. 调用 getData()，得到一个 Promise
3. 把后续代码包成回调，挂载到 .then() 上
4. async 函数返回（暂停）
5. 等 getData 完成，调用 resolve()
6. .then() 回调执行，后续代码才运行
```

### try-catch-finally

```js
async function fetchComponents() {
  loading.style.display = 'block'
  try {
    const res = await axios.get('/api/components')
    renderComponents(res.data)       // ✅ 成功
  } catch (err) {
    showError(err.message)           // ❌ 失败
  } finally {
    loading.style.display = 'none'   // 总是执行
  }
}
```

---

## 三、Promise.all — 并行执行

**多个异步同时进行，全部完成后再继续。**

```js
function task1() {
  return new Promise(resolve => {
    setTimeout(() => { console.log('任务1完成'); resolve(1) }, 2000)
  })
}

function task2() {
  return new Promise(resolve => {
    setTimeout(() => { console.log('任务2完成'); resolve(2) }, 1000)
  })
}

// 串行（一个一个来）：总耗时 3 秒
const a = await task1()
const b = await task2()

// 并行（同时进行）：总耗时 2 秒
const [a, b] = await Promise.all([task1(), task2()])
```

**`Promise.all` 适合多个互不依赖的异步任务**（如同时请求组件列表 + 统计数量）。

---

## 四、三者的关系

```
                    Promise
                       │
        ┌──────────────┼──────────────┐
        │              │              │
    .then()         await        Promise.all
    （链式调用）    （语法糖）      （并行等待）
```

| 方式 | 适用场景 | 特点 |
|------|---------|------|
| `.then()` | 简单链式调用 | 原始方式，手动管理回调 |
| `await` | 大多数现代异步场景 | 代码最清晰，推荐使用 |
| `Promise.all` | 多个互不依赖的异步任务 | 并行执行，节省时间 |

核心总结：

> **await 的本质**：检查后面对象的 `.then()` 方法，把后续代码作为回调挂上去，实现"等它完成再继续"。

> **async/await**：是 Promise `.then()` 的语法糖，让异步代码写起来像同步代码。

> **Promise.all**：让多个互不依赖的异步任务并行执行，总耗时取最慢的那个。
