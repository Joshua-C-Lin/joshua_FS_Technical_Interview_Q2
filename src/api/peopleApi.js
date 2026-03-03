/**
 * Vue3 People API Layer
 * Add, Delete, Update, Search, Sort and Ordering
 * Designed to work with backend API - currently uses mock implementation
 *
 * Vue3 人員 API 層：新增、刪除、更新、搜尋、排序
 * 設計為可替換為後端 API，目前使用 mock 實作
 */

// Mock storage for demo (replace with actual API calls when backend is ready)
// 模擬儲存，後端就緒後可替換為實際 API 呼叫
let mockData = []

// Fixed total to simulate DB - total won't grow beyond this
// 固定總筆數模擬資料庫，total 不會超過此值
const MAX_TOTAL = 10000

/**
 * Generate mock records - supports startId for appending
 * 產生模擬資料，支援 startId 以便追加
 */
const generateMockData = (count = 1000, startId = 1) => {
  const names = ['John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry']
  const positions = ['Engineer', 'Designer', 'Product Manager', 'Project Manager', 'Sales', 'Marketing', 'HR', 'Admin']
  const locations = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego']

  return Array.from({ length: count }, (_, i) => {
    const birthYear = 1960 + Math.floor(Math.random() * 45)
    const birthMonth = Math.floor(Math.random() * 12) + 1
    const birthDay = Math.floor(Math.random() * 28) + 1
    const birthdate = new Date(birthYear, birthMonth - 1, birthDay)
    const age = new Date().getFullYear() - birthYear
    return {
      id: startId + i,
      user_name: names[i % names.length] + (i > 9 ? i : ''),
      position: positions[i % positions.length],
      location: locations[i % locations.length],
      age,
      birthdate: birthdate.toISOString().split('T')[0],
      pinned: false,
      pinned_order: 0
    }
  })
}

// Initialize mock data / 初始化模擬資料
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('people_data')
  if (stored) {
    try {
      mockData = JSON.parse(stored)
      // Migrate old data: ensure pinned fields exist
      // 遷移舊資料：確保釘選欄位存在
      mockData = mockData.map(p => ({ ...p, pinned: p.pinned ?? false, pinned_order: p.pinned_order ?? 0 }))
      // Ensure enough data for infinite scroll demo (need > 500 for 2+ pages)
      // 確保足夠資料以測試無限滾動（需 > 500 筆才有第 2 頁）
      if (mockData.length <= 500) {
        mockData = generateMockData(Math.min(2000, MAX_TOTAL))
        localStorage.setItem('people_data', JSON.stringify(mockData))
      }
    } catch {
      mockData = generateMockData(Math.min(2000, MAX_TOTAL))
      localStorage.setItem('people_data', JSON.stringify(mockData))
    }
  } else {
    mockData = generateMockData(Math.min(2000, MAX_TOTAL))
    localStorage.setItem('people_data', JSON.stringify(mockData))
  }
}

const save = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('people_data', JSON.stringify(mockData))
  }
}

/**
 * Fetch people with pagination, search, sort, order
 * 分頁、搜尋、排序查詢
 * @param {Object} params - { page, perPage, search, sortBy, order }
 */
export async function fetchPeople(params = {}) {
  const { page = 1, perPage = 500, search = '', sortBy = 'id', order = 'asc' } = params

  await new Promise(r => setTimeout(r, 100)) // Simulate network delay / 模擬網路延遲

  let filtered = [...mockData]

  // Search / 搜尋
  if (search.trim()) {
    const term = search.toLowerCase().trim()
    filtered = filtered.filter(p =>
      String(p.user_name).toLowerCase().includes(term) ||
      String(p.position).toLowerCase().includes(term) ||
      String(p.location).toLowerCase().includes(term) ||
      String(p.age).includes(term) ||
      String(p.birthdate).includes(term)
    )
  }

  /**
   * Sort: Pinned items always first (by pinned_order), rest by sortBy/order
   * 排序：釘選項目永遠在最前（依 pinned_order），其餘依 sortBy/order
   */
  filtered.sort((a, b) => {
    const aPinned = !!a.pinned
    const bPinned = !!b.pinned
    if (aPinned && !bPinned) return -1
    if (!aPinned && bPinned) return 1
    if (aPinned && bPinned) {
      return (a.pinned_order ?? 0) - (b.pinned_order ?? 0)
    }
    let aVal = a[sortBy]
    let bVal = b[sortBy]
    if (sortBy === 'birthdate') {
      aVal = new Date(aVal).getTime()
      bVal = new Date(bVal).getTime()
    }
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase()
      bVal = String(bVal).toLowerCase()
    }
    if (aVal < bVal) return order === 'asc' ? -1 : 1
    if (aVal > bVal) return order === 'asc' ? 1 : -1
    return 0
  })

  const total = filtered.length
  const start = (page - 1) * perPage
  const data = filtered.slice(start, start + perPage)

  return { data, total, page, perPage }
}

/**
 * Add new person / 新增人員
 */
export async function addPerson(person) {
  const id = Math.max(...mockData.map(p => p.id), 0) + 1
  const newPerson = { id, pinned: false, pinned_order: 0, ...person }
  mockData.push(newPerson)
  save()
  return newPerson
}

/**
 * Update person / 更新人員
 */
export async function updatePerson(id, updates) {
  const index = mockData.findIndex(p => p.id === id)
  if (index === -1) throw new Error('Person not found')
  mockData[index] = { ...mockData[index], ...updates }
  save()
  return mockData[index]
}

/**
 * Delete person / 刪除人員
 */
export async function deletePerson(id) {
  const index = mockData.findIndex(p => p.id === id)
  if (index === -1) throw new Error('Person not found')
  const deleted = mockData.splice(index, 1)[0]
  save()
  return deleted
}

/**
 * Toggle pin status - Pin/Unpin, pinned items always appear first
 * 釘選/取消釘選，釘選項目永遠排在最前
 */
export async function togglePin(id) {
  const index = mockData.findIndex(p => p.id === id)
  if (index === -1) throw new Error('Person not found')
  const person = mockData[index]
  const wasPinned = !!person.pinned
  if (wasPinned) {
    person.pinned = false
    person.pinned_order = 0
  } else {
    const maxOrder = Math.max(0, ...mockData.filter(p => p.pinned).map(p => p.pinned_order ?? 0))
    person.pinned = true
    person.pinned_order = maxOrder + 1
  }
  save()
  return mockData[index]
}

/**
 * Generate more sample data - append up to MAX_TOTAL (total stays fixed)
 * 產生更多假資料，最多至 MAX_TOTAL（total 維持固定）
 * @param {number} count - Number of records to generate
 * @returns {number} Total count after adding
 */
export async function generateMoreData(count = 500) {
  await new Promise(r => setTimeout(r, 150)) // Simulate API delay
  const toAdd = Math.min(count, MAX_TOTAL - mockData.length)
  if (toAdd <= 0) return mockData.length
  const maxId = mockData.length ? Math.max(...mockData.map(p => p.id)) : 0
  const newRecords = generateMockData(toAdd, maxId + 1)
  mockData.push(...newRecords)
  save()
  return mockData.length
}

/**
 * Batch update people's position when position name is renamed
 * 職位更名時，批次更新人員的 position
 */
export function updatePeoplePosition(oldName, newName) {
  let count = 0
  mockData.forEach(p => {
    if (p.position === oldName) {
      p.position = newName
      count++
    }
  })
  if (count > 0) save()
  return count
}
