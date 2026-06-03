import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'
import { randomBytes } from 'crypto'
import formidable from 'formidable'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

// 组件数据
const dataPath = join(__dirname, 'data', 'components.json')
const rawData = readFileSync(dataPath, 'utf-8')
const components = JSON.parse(rawData)

// 用户数据 + Token 存储
const usersPath = join(__dirname, 'data', 'users.json')
const users = JSON.parse(readFileSync(usersPath, 'utf-8'))
const tokens = new Map()  // token → user 的映射

// 从请求流中读取 JSON 体（callback → Promise）
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      try { resolve(JSON.parse(body)) } catch (e) { reject(new Error('无效的 JSON')) }
    })
    req.on('error', reject)
  })
}

// 持久化到 JSON 文件
function saveComponents() {
  writeFileSync(dataPath, JSON.stringify(components, null, 2), 'utf-8')
}

function saveUsers() {
  writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf-8')
}

// 计算下一个 ID
function getNextId() {
  if (components.length === 0) return 1
  return Math.max(...components.map(c => c.id)) + 1
}

export async function handleRoutes(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const pathname = url.pathname

  // ========== 认证相关 ==========

  // 验证 token 的辅助函数
  function getAuthUser() {
    const auth = req.headers['authorization']
    if (!auth || !auth.startsWith('Bearer ')) return null
    const token = auth.slice(7)
    return tokens.get(token) || null
  }

  // POST /api/login — 登录
  if (pathname === '/api/login' && req.method === 'POST') {
    try {
      const body = await getRequestBody(req)
      const user = users.find(u => u.username === body.username && u.password === body.password)

      if (!user) {
        res.statusCode = 401
        res.end(JSON.stringify({ message: '用户名或密码错误' }))
        return
      }

      // 生成 token 并存储
      const token = randomBytes(16).toString('hex')
      tokens.set(token, { id: user.id, username: user.username, name: user.name })

      res.statusCode = 200
      res.end(JSON.stringify({ token, user: { id: user.id, username: user.username, name: user.name } }))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // POST /api/register — 注册新用户
  if (pathname === '/api/register' && req.method === 'POST') {
    try {
      const body = await getRequestBody(req)

      // 校验必填字段
      if (!body.username || !body.password) {
        res.statusCode = 400
        res.end(JSON.stringify({ message: '用户名和密码为必填项' }))
        return
      }

      // 检查用户名是否已存在
      if (users.find(u => u.username === body.username)) {
        res.statusCode = 409
        res.end(JSON.stringify({ message: '用户名已存在' }))
        return
      }

      // 创建新用户
      const maxId = users.length === 0 ? 0 : Math.max(...users.map(u => u.id))
      const newUser = {
        id: maxId + 1,
        username: body.username,
        password: body.password,
        name: body.name || body.username
      }

      users.push(newUser)
      saveUsers()

      // 注册后自动登录，返回 token
      const token = randomBytes(16).toString('hex')
      tokens.set(token, { id: newUser.id, username: newUser.username, name: newUser.name })

      res.statusCode = 201
      res.end(JSON.stringify({
        token,
        user: { id: newUser.id, username: newUser.username, name: newUser.name }
      }))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // GET /api/me — 获取当前登录用户信息（从 users 数组查完整信息）
  if (pathname === '/api/me' && req.method === 'GET') {
    const authUser = getAuthUser()
    if (!authUser) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '未登录或 token 已失效' }))
      return
    }
    const user = users.find(u => u.id === authUser.id)
    if (!user) {
      res.statusCode = 404
      res.end(JSON.stringify({ message: '用户不存在' }))
      return
    }
    // 返回时去掉 password
    const { password, ...safeUser } = user
    res.statusCode = 200
    res.end(JSON.stringify(safeUser))
    return
  }

  // PUT /api/me — 修改个人信息
  if (pathname === '/api/me' && req.method === 'PUT') {
    const authUser = getAuthUser()
    if (!authUser) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '请先登录' }))
      return
    }
    try {
      const body = await getRequestBody(req)
      const user = users.find(u => u.id === authUser.id)
      if (!user) {
        res.statusCode = 404
        res.end(JSON.stringify({ message: '用户不存在' }))
        return
      }

      if (body.name) user.name = body.name
      saveUsers()

      const { password, ...safeUser } = user
      res.statusCode = 200
      res.end(JSON.stringify(safeUser))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // POST /api/upload/avatar — 上传头像
  if (pathname === '/api/upload/avatar' && req.method === 'POST') {
    const authUser = getAuthUser()
    if (!authUser) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '请先登录' }))
      return
    }
    try {
      const form = formidable({
        uploadDir: join(__dirname, 'uploads'),
        keepExtensions: true,
        maxFileSize: 5 * 1024 * 1024 // 5MB
      })
      const [fields, files] = await form.parse(req)
      const avatarFile = files.avatar?.[0]
      if (!avatarFile) {
        res.statusCode = 400
        res.end(JSON.stringify({ message: '请选择图片文件' }))
        return
      }

      const avatarUrl = '/uploads/' + avatarFile.newFilename
      const user = users.find(u => u.id === authUser.id)
      if (user) {
        user.avatar = avatarUrl
        saveUsers()
      }

      res.statusCode = 200
      res.end(JSON.stringify({ avatar: avatarUrl }))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // ========== 组件相关 ==========

  // GET /api/components/count
  if (pathname === '/api/components/count' && req.method === 'GET') {
    res.statusCode = 200
    res.end(JSON.stringify(components.length))
    return
  }

  // GET /api/components
  if (pathname === '/api/components' && req.method === 'GET') {
    const type = url.searchParams.get('type')
    const difficulty = url.searchParams.get('difficulty')

    let result = components
    if (type) result = result.filter(c => c.type === type)
    if (difficulty) result = result.filter(c => c.difficulty === difficulty)

    res.statusCode = 200
    res.end(JSON.stringify(result))
    return
  }

  // POST /api/components — 新增组件
  if (pathname === '/api/components' && req.method === 'POST') {
    // 需要登录
    if (!getAuthUser()) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '请先登录' }))
      return
    }
    try {
      const body = await getRequestBody(req)
      if (!body.name || !body.type || !body.difficulty) {
        res.statusCode = 400
        res.end(JSON.stringify({ message: '名称、类型、难度为必填项' }))
        return
      }

      const newComponent = {
        id: getNextId(),
        name: body.name,
        type: body.type,
        difficulty: body.difficulty,
        description: body.description || '',
        code: body.code || '',
        tags: body.tags || [],
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0]
      }

      components.push(newComponent)
      saveComponents()

      res.statusCode = 201
      res.end(JSON.stringify(newComponent))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // PUT /api/components/:id — 更新组件
  const putMatch = pathname.match(/^\/api\/components\/(\d+)$/)
  if (putMatch && req.method === 'PUT') {
    if (!getAuthUser()) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '请先登录' }))
      return
    }
    const id = Number(putMatch[1])
    const index = components.findIndex(c => c.id === id)

    if (index === -1) {
      res.statusCode = 404
      res.end(JSON.stringify({ message: '组件不存在' }))
      return
    }

    try {
      const body = await getRequestBody(req)
      const updated = {
        ...components[index],
        ...body,
        id, // 防止 id 被覆盖
        updatedAt: new Date().toISOString().split('T')[0]
      }

      components[index] = updated
      saveComponents()

      res.statusCode = 200
      res.end(JSON.stringify(updated))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ message: err.message }))
    }
    return
  }

  // DELETE /api/components/:id — 删除组件
  const deleteMatch = pathname.match(/^\/api\/components\/(\d+)$/)
  if (deleteMatch && req.method === 'DELETE') {
    if (!getAuthUser()) {
      res.statusCode = 401
      res.end(JSON.stringify({ message: '请先登录' }))
      return
    }
    const id = Number(deleteMatch[1])
    const index = components.findIndex(c => c.id === id)

    if (index === -1) {
      res.statusCode = 404
      res.end(JSON.stringify({ message: '组件不存在' }))
      return
    }

    components.splice(index, 1)
    saveComponents()

    res.statusCode = 200
    res.end(JSON.stringify({ message: '删除成功' }))
    return
  }

  // 404 兜底
  res.statusCode = 404
  res.end(JSON.stringify({ message: '接口不存在' }))
}
