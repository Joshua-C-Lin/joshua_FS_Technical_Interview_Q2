<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PeopleTable from './components/PeopleTable.vue'
import PeopleForm from './components/PeopleForm.vue'
import PositionManagement from './components/PositionManagement.vue'
import { usePeople } from './composables/usePeople'

const { addPerson, updatePerson, deletePerson, loadPeople } = usePeople()

const showForm = ref(false)
const editingPerson = ref(null)
const showPositionMgmt = ref(false)

function openAdd() {
  editingPerson.value = null
  showForm.value = true
}

function openEdit(person) {
  editingPerson.value = person
  showForm.value = true
}

async function handleSubmit(data) {
  try {
    if (editingPerson.value) {
      await updatePerson(editingPerson.value.id, data)
      ElMessage.success('Updated successfully')
    } else {
      await addPerson(data)
      ElMessage.success('Added successfully')
    }
    showForm.value = false
  } catch (e) {
    ElMessage.error('Operation failed: ' + (e.message || 'Unknown error'))
  }
}

async function handleDelete(person) {
  try {
    await ElMessageBox.confirm(
      `Are you sure you want to delete "${person.user_name}"?`,
      'Confirm Delete',
      {
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        type: 'warning'
      }
    )
    await deletePerson(person.id)
    ElMessage.success('Deleted successfully')
  } catch (e) {
    if (e !== 'cancel') {
      ElMessage.error('Delete failed: ' + (e.message || 'Unknown error'))
    }
  }
}
</script>

<template>
  <div class="h-screen flex flex-col overflow-hidden">
    <header class="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-6 md:px-8 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
      <div>
        <h1 class="text-xl md:text-2xl font-bold text-slate-900 dark:text-white mb-1">
          People Data Management
        </h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-4">
          Search, sort, pin, add, edit, delete · Virtual scroll for memory optimization
        </p>
        <el-button type="primary" @click="openAdd">
          + Add Person
        </el-button>
      </div>
      <el-button type="default" class="self-start md:self-center" @click="showPositionMgmt = true">
        Manage Positions
      </el-button>
    </header>

    <main class="flex-1 p-4 md:p-8 overflow-hidden">
      <PeopleTable :on-edit="openEdit" :on-delete="handleDelete" />
    </main>

    <PeopleForm
      v-model="showForm"
      :person="editingPerson"
      @submit="handleSubmit"
    />
    <PositionManagement v-model="showPositionMgmt" :on-positions-changed="() => loadPeople(true)" />
  </div>
</template>
