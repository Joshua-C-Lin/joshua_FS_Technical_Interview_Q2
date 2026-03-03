<script setup>
/**
 * PeopleForm - Add/Edit person modal
 * 人員表單：新增/編輯彈窗
 */
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { positionStore } from "../stores/positionStore";

const positionOptions = computed(() => {
  const list = [...positionStore.list];
  if (props.person?.position && !list.includes(props.person.position)) {
    list.unshift(props.person.position);
  }
  return list;
});

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  person: { type: Object, default: null },
});

const emit = defineEmits(["update:modelValue", "submit"]);

const form = ref({
  user_name: "",
  position: "",
  location: "",
  age: undefined,
  birthdate: "",
});

watch(
  () => props.person,
  (p) => {
    if (p) {
      form.value = {
        user_name: p.user_name ?? "",
        position: p.position ?? "",
        location: p.location ?? "",
        age: p.age ?? undefined,
        birthdate: p.birthdate ?? "",
      };
    } else {
      form.value = {
        user_name: "",
        position: "",
        location: "",
        age: undefined,
        birthdate: "",
      };
    }
  },
  { immediate: true },
);

function close() {
  emit("update:modelValue", false);
}

function onSubmit() {
  // Validation: required fields cannot be empty / 防呆：必填欄位不可為空
  const name = String(form.value.user_name ?? "").trim();
  const position = String(form.value.position ?? "").trim();
  const location = String(form.value.location ?? "").trim();
  const birthdate = form.value.birthdate;

  if (!name) {
    ElMessage.warning("Name is required");
    return;
  }
  if (!position) {
    ElMessage.warning("Position is required");
    return;
  }
  if (!location) {
    ElMessage.warning("Location is required");
    return;
  }
  const age = form.value.age != null ? Number(form.value.age) : NaN;
  if (isNaN(age) || age < 0 || age > 150) {
    ElMessage.warning("Please enter a valid age (0-150)");
    return;
  }
  if (!birthdate) {
    ElMessage.warning("Birthdate is required");
    return;
  }

  emit("submit", {
    user_name: name,
    position,
    location,
    age,
    birthdate,
  });
  // Don't close here - parent will close on success (avoid closing before async completes)
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="person ? 'Edit Person' : 'Add Person'"
    width="90%"
    class="md:w-[480px]"
    @update:model-value="(v) => emit('update:modelValue', v)"
  >
    <el-form :model="form" label-position="top">
      <el-form-item label="Name" required>
        <el-input v-model="form.user_name" placeholder="Enter name" clearable />
      </el-form-item>
      <el-form-item label="Position" required>
        <el-select
          v-model="form.position"
          placeholder="Select position"
          clearable
          filterable
          allow-create
          class="w-full"
        >
          <el-option
            v-for="opt in positionOptions"
            :key="opt"
            :label="opt"
            :value="opt"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Location" required>
        <el-input v-model="form.location" placeholder="Enter location" clearable />
      </el-form-item>
      <el-form-item label="Age" required>
        <el-input-number
          v-model="form.age"
          :min="0"
          :max="150"
          placeholder="Enter age"
          class="w-full"
          controls-position="right"
        />
      </el-form-item>
      <el-form-item label="Birthdate" required>
        <el-date-picker
          v-model="form.birthdate"
          type="date"
          placeholder="Select birthdate"
          value-format="YYYY-MM-DD"
          class="w-full"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="flex gap-2 justify-end">
        <el-button @click="close">Cancel</el-button>
        <el-button type="primary" @click="onSubmit">Save</el-button>
      </div>
    </template>
  </el-dialog>
</template>
