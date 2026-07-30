<template>
  <div 
    class="block-node bg-gray-800 rounded-lg border-2 shadow-xl min-w-[200px] select-none"
    :class="[
      selected ? 'border-purple-500 shadow-purple-500/20' : 'border-gray-700 hover:border-gray-600',
      getCategoryColor(template?.category)
    ]"
  >
    <!-- 节点头部 -->
    <div 
      class="flex items-center gap-2 px-3 py-2 border-b border-gray-700 cursor-move"
      @mousedown="$emit('node-drag-start', $event)"
    >
      <component :is="getIconComponent()" class="w-4 h-4 shrink-0" />
      <span class="text-sm font-medium truncate flex-1">{{ template?.name || node.block_type }}</span>
      <button 
        @click.stop="$emit('delete-node', node.id)"
        class="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-all"
      >
        <X class="w-3 h-3 text-red-400" />
      </button>
    </div>

    <!-- 输入端口 -->
    <div v-if="(template?.inputs?.length || 0) > 0" class="px-3 py-2 space-y-1.5 border-b border-gray-700/50">
      <div
        v-for="input in template?.inputs || []"
        :key="input.name"
        class="flex items-center gap-2 group/port"
      >
        <!-- 端点圆圈 -->
        <div
          class="port-circle port-input w-3 h-3 rounded-full bg-blue-500 border-2 border-gray-800 
                     hover:scale-125 transition-transform cursor-crosshair"
          :data-port-type="'input'"
          :data-port-name="input.name"
          @mousedown.stop="(e) => $emit('port-mousedown', { nodeId: node.id, portName: input.name, portType: 'input' as const, event: e })"
          @mouseup.stop="(e) => handlePortMouseUpWrapper(e, node.id, input.name, 'input')"
          @mouseenter="(e) => $emit('port-mouseenter', { nodeId: node.id, portName: input.name, portType: 'input' as const })"
        ></div>
        
        <span class="text-xs text-gray-400 flex-1">{{ getPortLabel(input) }}</span>
        
        <!-- 配置输入框（如果有） -->
        <input
          v-if="shouldShowConfigInput(input)"
          type="text"
          :value="node.config[input.name] || ''"
          @input="(e) => $emit('update-config', node.id, input.name, (e.target as HTMLInputElement).value)"
          placeholder="值..."
          class="w-16 px-1 py-0.5 text-xs bg-gray-900 border border-gray-600 rounded text-right"
        />
      </div>
    </div>

    <!-- 节点主体内容区域 -->
    <div v-if="hasConfigOptions" class="px-3 py-2 space-y-2">
      <!-- 动态配置项 -->
      <template v-for="(schema, key) in visibleConfigs" :key="key">
        <div v-if="schema.type === 'select'" class="space-y-1">
          <label class="text-[10px] text-gray-500 uppercase tracking-wider">{{ schema.label || key }}</label>
          <select
            :value="node.config[key] || ''"
            @change="(e) => $emit('update-config', node.id, String(key), (e.target as HTMLSelectElement).value)"
            class="w-full px-2 py-1 text-xs bg-gray-900 border border-gray-600 rounded focus:border-purple-500 outline-none"
          >
            <option v-for="opt in schema.options" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>
        
        <div v-else-if="schema.type === 'number'" class="space-y-1">
          <label class="text-[10px] text-gray-500 uppercase tracking-wider">{{ schema.label || key }}</label>
          <input
            type="number"
            :value="node.config[key] ?? ''"
            @input="(e) => $emit('update-config', node.id, String(key), Number((e.target as HTMLInputElement).value))"
            :placeholder="schema.placeholder"
            :min="schema.min"
            :max="schema.max"
            :step="schema.step || 1"
            class="w-full px-2 py-1 text-xs bg-gray-900 border border-gray-600 rounded focus:border-purple-500 outline-none"
          />
        </div>
        
        <div v-else-if="schema.type === 'text'" class="space-y-1">
          <label class="text-[10px] text-gray-500 uppercase tracking-wider">{{ schema.label || key }}</label>
          <input
            type="text"
            :value="node.config[key] || ''"
            @input="(e) => $emit('update-config', node.id, String(key), (e.target as HTMLInputElement).value)"
            :placeholder="schema.placeholder"
            class="w-full px-2 py-1 text-xs bg-gray-900 border border-gray-600 rounded focus:border-purple-500 outline-none"
          />
        </div>
        
        <div v-else-if="schema.type === 'toggle'" class="flex items-center justify-between">
          <label class="text-[10px] text-gray-500 uppercase tracking-wider">{{ schema.label || key }}</label>
          <button
            @click="$emit('update-config', node.id, String(key), !node.config[key])"
            class="relative w-8 h-4 rounded-full transition-colors"
            :class="node.config[key] ? 'bg-purple-500' : 'bg-gray-600'"
          >
            <span 
              class="absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform"
              :class="node.config[key] ? 'right-0.5' : 'left-0.5'"
            ></span>
          </button>
        </div>
      </template>
    </div>

    <!-- 输出端口 -->
    <div v-if="(template?.outputs?.length || 0) > 0" class="px-3 py-2 space-y-1.5 border-t border-gray-700/50">
      <div
        v-for="output in template?.outputs || []"
        :key="output.name"
        class="flex items-center gap-2 group/port"
      >
        <span class="text-xs text-gray-400 flex-1">{{ getPortLabel(output) }}</span>
        
        <!-- 端点圆圈 -->
        <div
          class="port-circle port-output w-3 h-3 rounded-full bg-green-500 border-2 border-gray-800 
                     hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
          :data-port-type="'output'"
          :data-port-name="output.name"
          @mousedown.stop="(e) => $emit('port-mousedown', { nodeId: node.id, portName: output.name, portType: 'output' as const, event: e })"
          @mouseup.stop="(e) => handlePortMouseUpWrapper(e, node.id, output.name, 'output')"
          @mouseenter="(e) => $emit('port-mouseenter', { nodeId: node.id, portName: output.name, portType: 'output' as const })"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { X } from 'lucide-vue-next'
import { 
  Database, Filter, RefreshCw, Calculator, GitBranch, 
  BarChart3, LineChart, PieChart, Activity, Table, Gauge,
  Hash, Type, Clock, Users, Cpu, MemoryStick, HardDrive
} from 'lucide-vue-next'
import type { BlockNode, BlockTemplate } from '@/api/visualMetric'

const props = defineProps<{
  node: BlockNode
  template?: BlockTemplate
  selected?: boolean
}>()

const emit = defineEmits<{
  'update-config': [nodeId: string, key: string, value: any]
  'delete-node': [nodeId: string]
  'port-mousedown': [data: { nodeId: string; portName: string; portType: 'output' | 'input'; event: MouseEvent }]
  'port-mouseup': [data: { nodeId: string; portName: string; portType: 'output' | 'input'; event: MouseEvent }]
  'port-mouseenter': [data: { nodeId: string; portName: string; portType: 'output' | 'input' }]
  'node-drag-start': [event: MouseEvent]
}>()

// 端口 mouseup 包装器（确保事件能正确触发）
function handlePortMouseUpWrapper(event: MouseEvent, nodeId: string, portName: string, portType: 'output' | 'input') {
  console.log(`🔌 [BlockNode] 端口 mouseup 触发: ${portType} - ${portName}`)
  
  // 阻止事件冒泡和默认行为
  event.stopPropagation()
  event.preventDefault()
  
  // 发射事件到父组件
  emit('port-mouseup', {
    nodeId,
    portName,
    portType,
    event
  })
}

// 计算属性
const hasConfigOptions = computed(() => {
  if (!props.template?.config_schema) return false
  return Object.keys(props.template.config_schema).length > 0
})

const visibleConfigs = computed(() => {
  const schema = props.template?.config_schema || {}
  // 过滤掉已经在端口上显示的配置项
  const inputNames = new Set(props.template?.inputs?.map(i => i.name) || [])
  
  return Object.fromEntries(
    Object.entries(schema).filter(([key]) => !inputNames.has(key))
  )
})

// 方法
function getCategoryColor(category?: string): string {
  const colors: Record<string, string> = {
    data_source: 'category-data-source',
    filter: 'category-filter',
    transform: 'category-transform',
    aggregate: 'category-aggregate',
    logic: 'category-logic',
    output: 'category-output'
  }
  return colors[category || ''] || ''
}

function getIconComponent(): any {
  const iconMap: Record<string, any> = {
    database: Database,
    filter: Filter,
    refresh: RefreshCw,
    calculator: Calculator,
    branch: GitBranch,
    chart: BarChart3,
    line: LineChart,
    pie: PieChart,
    activity: Activity,
    table: Table,
    gauge: Gauge,
    hash: Hash,
    type: Type,
    clock: Clock,
    users: Users,
    cpu: Cpu,
    memory: MemoryStick,
    drive: HardDrive
  }
  
  return iconMap[props.template?.icon || 'box'] || Database
}

function getPortLabel(port: { name: string; type: string }): string {
  const labels: Record<string, string> = {
    data: '数据',
    value: '值',
    result: '结果',
    output: '输出',
    condition: '条件',
    field: '字段',
    metric: '指标',
    array: '数组',
    object: '对象'
  }
  return labels[port.name] || port.name
}

function shouldShowConfigInput(input: { name: string; type: string }): boolean {
  // 对于某些输入类型，显示内联输入框
  return ['string', 'number'].includes(input.type)
}
</script>

<style scoped>
.block-node {
  backdrop-filter: blur(10px);
  z-index: 20;
}

.category-data-source {
  --accent-color: #3b82f6;
}

.category-data-source:hover {
  border-color: rgba(59, 130, 246, 0.5);
}

.category-filter {
  --accent-color: #f59e0b;
}

.category-filter:hover {
  border-color: rgba(245, 158, 11, 0.5);
}

.category-transform {
  --accent-color: #10b981;
}

.category-transform:hover {
  border-color: rgba(16, 185, 129, 0.5);
}

.category-aggregate {
  --accent-color: #8b5cf6;
}

.category-aggregate:hover {
  border-color: rgba(139, 92, 246, 0.5);
}

.category-logic {
  --accent-color: #ef4444;
}

.category-logic:hover {
  border-color: rgba(239, 68, 68, 0.5);
}

.category-output {
  --accent-color: #06b6d4;
}

.category-output:hover {
  border-color: rgba(6, 182, 212, 0.5);
}

.port-circle {
  box-shadow: 0 0 0 0 rgba(var(--accent-color), 0.7);
  animation: pulse-port 2s infinite;
}

@keyframes pulse-port {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.7);
  }
  50% {
    box-shadow: 0 0 0 4px rgba(139, 92, 246, 0);
  }
}

.port-input {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
}

.port-output {
  background: linear-gradient(135deg, #22c55e, #16a34a);
}

.group\/hover .group-hover\/port\:opacity-100:hover {
  opacity: 1;
}
</style>
