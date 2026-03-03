<script setup>
/**
 * PositionManagement - Add, delete, edit position options
 * 職位管理：新增、刪除、編輯職位選項
 */
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { positionStore } from '../stores/positionStore'
import { updatePeoplePosition } from '../api/peopleApi'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  onPositionsChanged: { type: Function, default: () => {} },
})

const emit = defineEmits(['update:modelValue'])

const newPosition = ref('')
const editingIndex = ref(-1)
const editingValue = ref('')

const positions = computed(() => [...positionStore.list])

function close() {
  emit('update:modelValue', false)
  newPosition.value = ''
  editingIndex.value = -1
  editingValue.value = ''
}

function handleAdd() {
  const name = newPosition.value.trim()
  if (!name) {
    ElMessage.warning('Please enter a position name')
    return
  }
  if (positionStore.add(name)) {
    ElMessage.success('Added')
    newPosition.value = ''
  } else {
    ElMessage.warning('Position already exists')
  }
}

function startEdit(index) {
  editingIndex.value = index
  editingValue.value = positionStore.list[index]
}

function cancelEdit() {
  editingIndex.value = -1
  editingValue.value = ''
}

function saveEdit() {
  const oldName = positionStore.list[editingIndex.value]
  const newName = editingValue.value.trim()
  if (!newName) {
    ElMessage.warning('Position name cannot be empty')
    return
  }
  if (positionStore.update(oldName, newName)) {
    const updated = updatePeoplePosition(oldName, newName)
    props.onPositionsChanged()
    ElMessage.success(updated > 0 ? `Updated (${updated} people)` : 'Updated')
    cancelEdit()
  } else if (newName !== oldName) {
    ElMessage.warning('Position already exists')
  }
}

async function handleDelete(name) {
  try {
    await ElMessageBox.confirm(
      `Delete position "${name}"? People with this position will keep it until edited.`,
      'Confirm Delete',
      { confirmButtonText: 'Delete', cancelButtonText: 'Cancel', type: 'warning' }
    )
    if (positionStore.delete(name)) {
      ElMessage.success('Deleted')
    }
  } catch {}
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="Manage Positions"
    width="90%"
    class="md:w-[420px]"
    @update:model-value="(v) => emit('update:modelValue', v)"
  >
    <div class="space-y-4">
      <div class="flex gap-2">
        <el-input
          v-model="newPosition"
          placeholder="New position name"
          clearable
          class="flex-1"
          @keyup.enter="handleAdd"
        />
        <el-button type="primary" @click="handleAdd">Add</el-button>
      </div>
      <div class="max-h-[300px] overflow-auto border rounded-lg p-2">
        <div
          v-for="(pos, idx) in positions"
          :key="pos"
          class="flex items-center gap-2 py-2 px-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700/50"
        >
          <template v-if="editingIndex === idx">
            <el-input
              v-model="editingValue"
              size="small"
              class="flex-1"
              @keyup.enter="saveEdit"
              @keyup.esc="cancelEdit"
            />
            <el-button type="primary" size="small" @click="saveEdit">Save</el-button>
            <el-button size="small" @click="cancelEdit">Cancel</el-button>
          </template>
          <template v-else>
            <span class="flex-1 text-sm">{{ pos }}</span>
            <el-button type="primary" size="small" link @click="startEdit(idx)">Edit</el-button>
            <el-button type="danger" size="small" link @click="handleDelete(pos)">Delete</el-button>
          </template>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="close">Close</el-button>
    </template>
  </el-dialog>
</template>
