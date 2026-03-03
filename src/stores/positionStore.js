/**
 * Position options store - add, delete, edit positions
 * 職位選項 store - 新增、刪除、編輯職位
 */
import { reactive } from 'vue'

const STORAGE_KEY = 'position_options'
const DEFAULT_POSITIONS = [
  'Engineer', 'Designer', 'Product Manager', 'Project Manager',
  'Sales', 'Marketing', 'HR', 'Admin', 'TPE'
]

function loadFromStorage() {
  if (typeof window === 'undefined') return DEFAULT_POSITIONS
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_POSITIONS
    }
  } catch {}
  return DEFAULT_POSITIONS
}

function saveToStorage(list) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  }
}

export const positionStore = reactive({
  list: loadFromStorage(),

  add(name) {
    const trimmed = String(name ?? '').trim()
    if (!trimmed) return false
    if (this.list.includes(trimmed)) return false
    this.list.push(trimmed)
    saveToStorage(this.list)
    return true
  },

  delete(name) {
    const idx = this.list.indexOf(name)
    if (idx === -1) return false
    this.list.splice(idx, 1)
    saveToStorage(this.list)
    return true
  },

  update(oldName, newName) {
    const trimmed = String(newName ?? '').trim()
    if (!trimmed) return false
    const idx = this.list.indexOf(oldName)
    if (idx === -1) return false
    if (trimmed !== oldName && this.list.includes(trimmed)) return false
    this.list[idx] = trimmed
    saveToStorage(this.list)
    return true
  }
})
