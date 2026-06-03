// index.js — 服务器入口
import { createServer } from 'http'
import { readFileSync, mkdirSync, existsSync } from 'fs'
import { join, extname } from 'path'
import { fileURLToPath } from 'url'
import { handleRoutes } from './router.js'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const uploadsDir = join(__dirname, 'uploads')

// 确保上传目录存在
if (!existsSync(uploadsDir)) {
  mkdirSync(uploadsDir, { recursive: true })
}

// MIME 类型映射
const mimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp'
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)

  // 静态文件：处理 /uploads/ 路径
  if (url.pathname.startsWith('/uploads/')) {
    const filePath = join(uploadsDir, url.pathname.replace('/uploads/', ''))

    // 安全检查：确保文件在 uploads 目录内
    if (!filePath.startsWith(uploadsDir)) {
      res.statusCode = 403
      res.end('Forbidden')
      return
    }

    try {
      const data = readFileSync(filePath)
      const ext = extname(filePath).toLowerCase()
      res.setHeader('Content-Type', 'application/json') // 默认
      // 根据文件扩展名设置正确的 Content-Type
      if (mimeTypes[ext]) {
        res.setHeader('Content-Type', mimeTypes[ext])
      }
      res.setHeader('Cache-Control', 'public, max-age=86400')
      res.statusCode = 200
      res.end(data)
    } catch {
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ message: '文件不存在' }))
    }
    return
  }

  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  // 预检请求直接返回
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  handleRoutes(req, res)
})

const port = 3000
server.listen(port, () => {
  console.log(`🚀 服务器已启动: http://localhost:${port}`)
  console.log(`📦 接口地址: http://localhost:${port}/api/components`)
})
