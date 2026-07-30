<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { DialogTitle as RadixDialogTitle, type DialogTitleProps } from 'radix-vue'
import { cn } from '@/lib/utils'
const props = defineProps<DialogTitleProps & { class?: HTMLAttributes['class'] }>()
</script>
<template>
  <RadixDialogTitle v-bind="props" :class="cn('text-lg font-semibold leading-none tracking-tight', props.class)">
    <slot />
  </RadixDialogTitle>
</template>
