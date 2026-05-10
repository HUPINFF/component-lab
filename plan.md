# 组件实验室（Component Lab）— 7 天项目学习计划

用 7 天做一个组件展示沙盒站，通过动手覆盖所有知识点。每天约 6 小时（2 小时学概念 + 3 小时写代码 + 1 小时总结）。

---

## Day 1 — Node.js 后端 + 版本控制入门

### 知识点
- Node.js 入门
- http 模块创建 Web 服务
- fs 模块读写文件
- path 模块处理路径
- URL 中的端口号
- ES Module（import / export）
- npm 软件包管理器
- nodemon 自动重启
- Git 三个区域 + 文件状态

### 做什么
1. `npm init` 建项目，配 `"type": "module"`
2. `server/index.js` → http.createServer 监听 3000 端口
3. `server/data/components.json` → 存初始组件种子数据
4. fs.readFileSync 读取 JSON + path 拼接路径
5. GET /api/components 返回列表
6. 拆分路由到 `router.js`（import/export）
7. 安装 nodemon，配 `npm run dev`
8. git init → add → commit

---

## Day 2 — Webpack 构建 + 前端页面骨架

### 知识点
- Webpack 入口和出口
- HtmlWebpackPlugin 自动生成 HTML
- 打包 CSS（css-loader + style-loader）
- 打包 Less
- 打包图片
- Webpack 开发环境（devServer）
- 打包模式（development / production）
- source map 调错
- resolve.alias 解析别名
- 多页面打包

### 做什么
1. 建 `src/pages/`（html）、`src/js/`、`src/css/`、`src/images/`
2. 写 `webpack.config.js`（入口/出口）
3. HtmlWebpackPlugin 生成 HTML
4. less 文件 + 配 loader
5. 图片 + 图片 loader
6. devServer 热更新
7. 多页面打包：index.html / manage.html / login.html
8. source-map + resolve.alias

---

## Day 3 — AJAX 请求 + 组件列表渲染

### 知识点
- axios 入门与使用
- 认识 URL
- 查询参数
- HTTP 请求报文 / 响应报文
- 接口文档
- Promise 的三种状态
- async / await
- try-catch 错误处理

### 做什么
1. 首页 Bootstrap 卡片网格布局
2. axios GET 获取组件列表
3. JS 渲染卡片
4. 查询参数 `?type=按钮` 筛选
5. async/await 改写
6. try-catch 处理网络错误
7. F12 Network 看请求/响应报文
8. 骨架屏加载状态

---

## Day 4 — CRUD 操作 + Bootstrap 弹框 + 异步进化史

### 知识点
- POST / PUT / DELETE 请求方法
- 数据提交
- form-serialize 插件
- Bootstrap 弹框（属性控制 + JS 控制）
- 同步代码和异步代码
- 回调函数地狱
- Promise 链式调用解决回调地狱
- async / await 解决回调地狱
- axios 错误处理

### 做什么
1. 管理页表格展示组件
2. 新增弹框 → form-serialize → POST
3. 删除 → Bootstrap 确认弹框 → DELETE
4. 编辑 → 弹框回显 → PUT
5. 三种方式实现"新增后刷新列表"：
   - 回调地狱版 → Promise.then 链版 → async/await 版

---

## Day 5 — 手写封装 + 高级异步

### 知识点
- XMLHttpRequest 基本使用
- XHR 查询参数
- XHR 数据提交
- 认识 Promise
- 封装简易 axios
- Promise.all 静态方法
- 事件循环
- 宏任务与微任务

### 做什么
1. XHR 请求列表（感受原生麻烦）
2. 封装 myAxios（myAxios.get / myAxios.post）
3. Promise.all 同时请求列表 + 统计数据
4. 首页加"类型分布"统计卡片
5. setTimeout 模拟 loading，理解事件循环

---

## Day 6 — 登录 + Token + 拦截器 + 图片上传

### 知识点
- 验证码登录流程
- Token 介绍和权限访问控制
- 个人信息设置
- 图片上传
- axios 请求拦截器
- axios 响应拦截器
- 身份验证失败处理

### 做什么
1. 后端加 POST /api/login，返回 token
2. 登录页 → 拿 token → 存 localStorage
3. 请求拦截器自动带 Authorization header
4. 响应拦截器检测 401 跳登录
5. 头像上传（input file → FormData）
6. 个人中心页展示和修改信息

---

## Day 7 — Git 进阶 + 生产优化 + 部署上线

### 知识点
- Git 分支（创建、切换、合并、删除）
- 合并冲突
- 远程仓库
- Webpack 生产优化
- CDN 替换外部库
- 提取 CSS 代码
- 压缩 CSS/JS
- 代码分割
- 环境变量注入

### 做什么
1. 切 feature-search 分支 → 搜索功能 → 合并回 main
2. 制造合并冲突 → 手动解决
3. 推送到 GitHub
4. Webpack 生产配置：提取 CSS、压缩、CDN
5. NODE_ENV 环境变量
6. 部署到 Vercel / Netlify

---

## 知识覆盖总表

| 视频模块 | 知识点 | 第几天 |
|---|---|---|
| AJAX Day1 | axios、URL、查询参数、请求方法、HTTP报文、接口文档、form-serialize | Day3 + Day4 |
| AJAX Day2 | Bootstrap弹框、CRUD、图片上传、个人信息 | Day4 + Day6 |
| AJAX Day3 | XHR、Promise、封装简易axios | Day5 |
| AJAX Day4 | 回调地狱、Promise链式调用、async/await、事件循环、Promise.all | Day4 + Day5 |
| 项目实战 | 登录、Token、拦截器、内容管理 | Day6 + Day4 |
| Node.js | http、fs、path、ES Module、npm、nodemon | Day1 |
| Webpack | 全部（入口/出口/loader/plugin/devServer/CDN/多页面） | Day2 + Day7 |
| Git | 全部（仓库/分支/冲突/远程仓库） | Day1 + Day7 |
