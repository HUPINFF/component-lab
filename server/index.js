// index.js — 服务器入口
import { createServer } from 'http'
import { handleRoutes } from './router.js'

const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')

  handleRoutes(req, res)
})

const port = 3000
server.listen(port, () => {
  console.log(`🚀 服务器已启动: http://localhost:${port}`)
  console.log(`📦 接口地址: http://localhost:${port}/api/components`)
})
