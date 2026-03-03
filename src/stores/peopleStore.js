/**
 * Shared people store - single source of truth for people data
 * 共用人員 store - 人員資料的單一來源
 */
import { reactive } from 'vue'

export const peopleStore = reactive({
  people: [],
  total: 0,
  page: 1,
  search: '',
  sortBy: 'id',
  order: 'asc',
  loading: false,
  error: null
})
