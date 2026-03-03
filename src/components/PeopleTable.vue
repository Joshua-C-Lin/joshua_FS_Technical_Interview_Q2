<script setup>
/**
 * PeopleTable - Virtualized table with search, sort, pin, CRUD
 * 人員表格：虛擬滾動、搜尋、排序、釘選、CRUD
 */
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { ElMessage } from "element-plus";
import { useDebounceFn, useThrottleFn } from "@vueuse/core";
import { Loading, Star, StarFilled, Top } from "@element-plus/icons-vue";
import { useVirtualizer } from "@tanstack/vue-virtual";
import { usePeople } from "../composables/usePeople";

defineProps({
  onEdit: { type: Function, default: () => {} },
  onDelete: { type: Function, default: () => {} },
});

const {
  people,
  total,
  loading,
  hasMore,
  loadPeople,
  loadMore,
  togglePin,
  generateMoreData,
  setSearch,
  setSort,
  sortBy,
  order,
} = usePeople();

const parentRef = ref(null);
const sentinelRef = ref(null);
const searchInput = ref("");
const showToTop = ref(false);
const isScrolling = ref(false);
let scrollEndTimer = null;
const ROW_HEIGHT = 48;

/**
 * Virtual scrolling: only render visible rows to reduce DOM/RAM
 * 虛擬滾動：僅渲染可見列，降低 DOM 與記憶體
 */
const virtualizer = useVirtualizer(
  computed(() => ({
    count: people.value.length,
    getScrollElement: () => parentRef.value,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  })),
);

const virtualItems = computed(() => virtualizer.value?.getVirtualItems() ?? []);
const totalSize = computed(() => virtualizer.value?.getTotalSize() ?? 0);

function handleSearch() {
  setSearch(searchInput.value);
  loadPeople(true);
}

function handleSort(field) {
  const newOrder =
    sortBy.value === field && order.value === "asc" ? "desc" : "asc";
  setSort(field, newOrder);
  loadPeople(true);
}

let lastTriggerTime = 0;
const hasUserScrolled = ref(false);

function triggerLoadMore() {
  if (loading.value) return;
  if (Date.now() - lastTriggerTime < 500) return;
  lastTriggerTime = Date.now();
  if (hasMore.value) {
    loadMore();
  } else {
    generateMoreData(500);
  }
}

// Debounce search 1s, throttle scroll 100ms
const debouncedSearch = useDebounceFn(handleSearch, 1000);
const throttledScroll = useThrottleFn(() => {
  const el = parentRef.value;
  if (!el || loading.value) return;
  isScrolling.value = true;
  if (scrollEndTimer) clearTimeout(scrollEndTimer);
  scrollEndTimer = setTimeout(() => {
    isScrolling.value = false;
    scrollEndTimer = null;
  }, 150);
  if (el.scrollTop > 50) hasUserScrolled.value = true;
  const { scrollTop, scrollHeight, clientHeight } = el;
  showToTop.value = scrollTop > clientHeight;
  const distFromBottom = scrollHeight - scrollTop - clientHeight;
  if (distFromBottom < 1000 && el.scrollTop > 50) {
    triggerLoadMore();
  }
}, 50);

function scrollToTop() {
  parentRef.value?.scrollTo({ top: 0, behavior: "smooth" });
}

async function handleTogglePin(person) {
  try {
    const wasPinned = person.pinned;
    await togglePin(person.id);
    ElMessage.success(wasPinned ? "Unpinned" : "Pinned to top");
  } catch (e) {
    ElMessage.error("Operation failed: " + (e.message || "Unknown error"));
  }
}

watch([searchInput], debouncedSearch);

// IntersectionObserver: use viewport (root: null) - works when table OR page scrolls
let observer = null;
onMounted(async () => {
  await loadPeople(true);
  await nextTick();
  setTimeout(() => {
    if (sentinelRef.value) {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          if (loading.value) return;
          triggerLoadMore();
        },
        { root: null, rootMargin: "200px", threshold: 0 },
      );
      observer.observe(sentinelRef.value);
    }
  }, 300);
});
onUnmounted(() => {
  observer?.disconnect();
  if (scrollEndTimer) clearTimeout(scrollEndTimer);
});
</script>

<template>
  <div class="flex flex-col h-full min-h-[400px]">
    <!-- Search bar / 搜尋列 -->
    <div
      class="flex flex-wrap gap-4 p-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 mb-4"
    >
      <div class="flex gap-2 flex-1 min-w-[200px]">
        <el-input
          v-model="searchInput"
          placeholder="Search name, position, location, age, birthdate..."
          clearable
          class="flex-1"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">Search</el-button>
      </div>
      <span class="text-sm text-slate-500 dark:text-slate-400 self-center">
        Showing {{ people.length }} of {{ total }}
      </span>
    </div>

    <!-- Table: header + body in same scroll container for horizontal alignment -->
    <div
      ref="parentRef"
      class="flex-1 overflow-auto border border-slate-200 dark:border-slate-700 rounded-b-lg bg-white dark:bg-slate-800 min-h-0"
      @scroll="throttledScroll"
    >
      <div class="min-w-[720px]">
        <!-- Sticky header / 固定表頭 -->
        <div
          class="sticky top-0 z-10 grid grid-cols-[50px_1fr_1fr_1fr_70px_100px_180px] gap-2 px-4 py-3 bg-slate-100 dark:bg-slate-800 font-semibold border-b border-slate-200 dark:border-slate-700"
        >
          <span class="py-2 text-slate-500">#</span>
          <span
            v-for="col in [
              { label: 'Name', field: 'user_name' },
              { label: 'Position', field: 'position' },
              { label: 'Location', field: 'location' },
              { label: 'Age', field: 'age' },
              { label: 'Birthdate', field: 'birthdate' },
            ]"
            :key="col.field"
            class="py-2 cursor-pointer select-none hover:text-blue-600"
            @click="handleSort(col.field)"
          >
            {{ col.label }}
            {{ sortBy === col.field ? (order === "asc" ? "↑" : "↓") : "" }}
          </span>
          <span class="py-2">Actions</span>
        </div>

        <!-- Virtual scroll body / 虛擬滾動表格本體 -->
        <div class="relative" :style="{ height: `${totalSize}px` }">
        <div
          v-for="virtualRow in virtualItems"
          :key="people[virtualRow.index]?.id"
          class="people-table-row grid grid-cols-[50px_1fr_1fr_1fr_70px_100px_180px] gap-2 px-4 py-2 border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors items-center"
          :style="{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            transform: `translateY(${virtualRow.start}px)`,
            height: `${virtualRow.size}px`,
          }"
        >
          <span class="text-sm text-slate-500">
            {{ virtualRow.index + 1 }}
          </span>
          <span class="text-sm min-w-0 overflow-hidden">
            <el-tooltip :content="people[virtualRow.index]?.user_name ?? ''" placement="top" :disabled="isScrolling">
              <span class="block truncate">{{ people[virtualRow.index]?.user_name }}</span>
            </el-tooltip>
          </span>
          <span class="text-sm min-w-0 overflow-hidden">
            <el-tooltip :content="people[virtualRow.index]?.position ?? ''" placement="top" :disabled="isScrolling">
              <span class="block truncate">{{ people[virtualRow.index]?.position }}</span>
            </el-tooltip>
          </span>
          <span class="text-sm min-w-0 overflow-hidden">
            <el-tooltip :content="people[virtualRow.index]?.location ?? ''" placement="top" :disabled="isScrolling">
              <span class="block truncate">{{ people[virtualRow.index]?.location }}</span>
            </el-tooltip>
          </span>
          <span class="text-sm min-w-0 overflow-hidden">
            <el-tooltip :content="String(people[virtualRow.index]?.age ?? '')" placement="top" :disabled="isScrolling">
              <span class="block truncate">{{ people[virtualRow.index]?.age }}</span>
            </el-tooltip>
          </span>
          <span class="text-sm min-w-0 overflow-hidden">
            <el-tooltip :content="people[virtualRow.index]?.birthdate ?? ''" placement="top" :disabled="isScrolling">
              <span class="block truncate">{{ people[virtualRow.index]?.birthdate }}</span>
            </el-tooltip>
          </span>
          <span class="flex gap-1 items-center">
            <el-tooltip
              :content="
                people[virtualRow.index]?.pinned ? 'Unpin' : 'Pin to top'
              "
              placement="top"
              :disabled="isScrolling"
            >
              <el-button
                :type="people[virtualRow.index]?.pinned ? 'warning' : 'info'"
                size="small"
                :plain="!people[virtualRow.index]?.pinned"
                circle
                @click="handleTogglePin(people[virtualRow.index])"
              >
                <el-icon
                  ><StarFilled v-if="people[virtualRow.index]?.pinned" /><Star
                    v-else
                /></el-icon>
              </el-button>
            </el-tooltip>
            <el-button
              type="primary"
              size="small"
              @click="onEdit(people[virtualRow.index])"
            >
              Edit
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="onDelete(people[virtualRow.index])"
            >
              Delete
            </el-button>
          </span>
        </div>
        </div>
        <!-- Sentinel: 200px trigger zone - when this enters view, auto-load -->
        <div ref="sentinelRef" class="h-[200px] w-full flex items-end justify-center pb-4" aria-hidden="true">
          <span v-if="hasMore && !loading" class="text-slate-500 text-sm">Scroll to load more</span>
          <span v-else-if="!hasMore" class="text-slate-500 text-sm">All data loaded</span>
          <span v-else class="text-slate-500 text-sm">Loading...</span>
        </div>
      </div>
    </div>

    <div
      v-if="loading"
      class="text-center py-4 text-slate-500 flex items-center justify-center gap-2"
    >
      <el-icon class="is-loading"><Loading /></el-icon>
      <span>Loading...</span>
    </div>

    <!-- To Top: show when scrolled more than table height -->
    <Transition name="el-fade-in">
      <el-button
        v-show="showToTop"
        type="primary"
        circle
        size="large"
        class="!fixed bottom-6 right-6 z-50 shadow-lg"
        @click="scrollToTop"
      >
        <el-icon><Top /></el-icon>
      </el-button>
    </Transition>
  </div>
</template>
