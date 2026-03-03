/**
 * Composable for People data management
 * Integrates with peopleApi for CRUD, search, sort, order, pin
 * Uses shared store for single source of truth
 *
 * 人員資料管理 composable
 * 整合 peopleApi 進行 CRUD、搜尋、排序、釘選
 * 使用共用 store 作為單一資料來源
 */

import { computed } from 'vue'
import * as peopleApi from '../api/peopleApi'
import { peopleStore } from '../stores/peopleStore'

const ROWS_PER_PAGE = 500

export function usePeople() {
  const totalPages = computed(() => Math.ceil(peopleStore.total / ROWS_PER_PAGE) || 1)
  const hasMore = computed(() => peopleStore.page < totalPages.value)

  async function loadPeople(resetPage = false) {
    if (resetPage) peopleStore.page = 1
    peopleStore.loading = true
    peopleStore.error = null
    try {
      const res = await peopleApi.fetchPeople({
        page: peopleStore.page,
        perPage: ROWS_PER_PAGE,
        search: peopleStore.search,
        sortBy: peopleStore.sortBy,
        order: peopleStore.order
      })
      peopleStore.people = res.data
      peopleStore.total = res.total
      return res
    } catch (e) {
      peopleStore.error = e.message
      throw e
    } finally {
      peopleStore.loading = false
    }
  }

  /**
   * Fetch next page and append - used by loadMore and generateMoreData
   * 取得下一頁並附加，供 loadMore 與 generateMoreData 使用
   */
  async function fetchNextPage() {
    const nextPage = peopleStore.page + 1
    peopleStore.loading = true
    peopleStore.error = null
    try {
      const res = await peopleApi.fetchPeople({
        page: nextPage,
        perPage: ROWS_PER_PAGE,
        search: peopleStore.search,
        sortBy: peopleStore.sortBy,
        order: peopleStore.order
      })
      peopleStore.people = [...peopleStore.people, ...res.data]
      peopleStore.total = res.total
      peopleStore.page = nextPage
      return res
    } catch (e) {
      peopleStore.error = e.message
      throw e
    } finally {
      peopleStore.loading = false
    }
  }

  /**
   * Infinite scroll: append next page to existing data
   * 無限滾動：將下一頁資料附加至現有資料
   */
  async function loadMore() {
    if (!hasMore.value || peopleStore.loading) return
    await fetchNextPage()
  }

  async function addPerson(person) {
    const created = await peopleApi.addPerson(person)
    await loadPeople(true)
    return created
  }

  async function updatePerson(id, updates) {
    const updated = await peopleApi.updatePerson(id, updates)
    await loadPeople(true)
    return updated
  }

  async function deletePerson(id) {
    await peopleApi.deletePerson(id)
    await loadPeople(true)
  }

  async function togglePin(id) {
    await peopleApi.togglePin(id)
    await loadPeople(true)
  }

  /**
   * Generate more sample data, then fetch next page (for infinite scroll demo)
   * 產生更多假資料後載入下一頁（用於無限滾動示範）
   */
  async function generateMoreData(count = 500) {
    if (peopleStore.loading) return
    try {
      await peopleApi.generateMoreData(count)
      // Now there's more data - fetch the next page (bypass hasMore check)
      await fetchNextPage()
    } catch (e) {
      peopleStore.error = e.message
      throw e
    }
  }

  function setSearch(val) {
    peopleStore.search = val
  }

  function setSort(field, dir = 'asc') {
    peopleStore.sortBy = field
    peopleStore.order = dir
  }

  return {
    people: computed(() => peopleStore.people),
    total: computed(() => peopleStore.total),
    loading: computed(() => peopleStore.loading),
    search: computed(() => peopleStore.search),
    sortBy: computed(() => peopleStore.sortBy),
    order: computed(() => peopleStore.order),
    hasMore,
    loadPeople,
    loadMore,
    addPerson,
    updatePerson,
    deletePerson,
    togglePin,
    generateMoreData,
    setSearch,
    setSort
  }
}
