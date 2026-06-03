import 'bootstrap/dist/css/bootstrap.min.css'
import '@/css/style.css'
import axios from 'axios'

const componentList = document.getElementById('componentList')
const loading = document.getElementById('loading')
let currentType = 'all'

// 渲染组件卡片
function renderComponents(components) {
  componentList.innerHTML = components.map(c => `
    <div class="col-md-4 col-sm-6">
      <div class="card h-100 shadow-sm border-0">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <h5 class="card-title mb-0">${c.name}</h5>
            <span class="badge ${c.difficulty === '简单' ? 'bg-success' : c.difficulty === '中等' ? 'bg-warning text-dark' : 'bg-danger'}">${c.difficulty}</span>
          </div>
          <p class="card-text text-muted small">${c.description}</p>
          <div class="d-flex gap-1 flex-wrap">
            ${c.tags.map(t => `<span class="badge bg-light text-dark">${t}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `).join('')
}

// 获取组件数据
async function fetchComponents(type = 'all') {
  loading.style.display = 'block'
  try {
    const params = type === 'all' ? {} : { type }
    const res = await axios.get('/api/components', { params })
    renderComponents(res.data)
  } catch (err) {
    componentList.innerHTML = `<div class="alert alert-danger">加载失败：${err.message}</div>`
  } finally {
    loading.style.display = 'none'
  }
}

// 筛选按钮点击事件
document.getElementById('filterBar').addEventListener('click', e => {
  if (e.target.dataset.type) {
    currentType = e.target.dataset.type
    // 切换按钮高亮
    document.querySelectorAll('#filterBar .btn').forEach(btn => {
      btn.className = btn.dataset.type === currentType
        ? 'btn btn-primary btn-sm'
        : 'btn btn-outline-primary btn-sm'
    })
    fetchComponents(currentType)
  }
})

// 启动
fetchComponents()
