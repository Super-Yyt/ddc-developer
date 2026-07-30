<script setup lang="ts">
import { computed } from 'vue'
import { DialogRoot, type DialogRootEmits } from 'radix-vue'

const props = defineProps<{ open?: boolean }>()
const emits = defineEmits<DialogRootEmits>()

const open = computed({
  get: () => props.open ?? false,
  set: (val: boolean) => emits('update:open', val),
})
</script>
<template>
  <DialogRoot v-model:open="open">
    <slot />
  </DialogRoot>
</template>
