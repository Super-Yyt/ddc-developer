<script setup lang="ts">
import { type HTMLAttributes, computed } from 'vue'
import {
  SelectItem as RadixSelectItem,
  SelectItemIndicator as RadixSelectItemIndicator,
  type SelectItemProps,
  SelectItemText as RadixSelectItemText,
  useForwardProps,
} from 'radix-vue'
import { Check } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps<SelectItemProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = computed(() => {
  const { class: _, ...delegated } = props

  return delegated
})

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <RadixSelectItem
    v-bind="forwardedProps"
    :class="
      cn(
        'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        props.class,
      )
    "
  >
    <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <RadixSelectItemIndicator>
        <Check class="h-4 w-4" />
      </RadixSelectItemIndicator>
    </span>

    <RadixSelectItemText>
      <slot />
    </RadixSelectItemText>
  </RadixSelectItem>
</template>
