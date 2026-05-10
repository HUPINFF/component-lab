import { readFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const dataPath = join(__dirname, 'data', 'components.json')
const rawData = readFileSync(dataPath, 'utf-8')
const components = JSON.parse(rawData)

export function handleRoutes(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const pathname = url.pathname

  if (pathname === '/api/components' && req.method === 'GET') {
    const type = url.searchParams.get('type')
    const difficulty = url.searchParams.get('difficulty')

    let result = components

    if (type) {
      result = result.filter(c => c.type === type)
    }
    if (difficulty) {
      result = result.filter(c => c.difficulty === difficulty)
    }

    res.statusCode = 200
    res.end(JSON.stringify(result))
  } else {
    res.statusCode = 404
    res.end(JSON.stringify({ message: '接口不存在' }))
  }
}
