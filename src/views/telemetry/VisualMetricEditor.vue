<template>
  <div class="h-screen flex flex-col bg-background text-foreground overflow-hidden">
    <!-- 顶部工具栏 -->
    <header className="h-14 border-b bg-card flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" @click="handleBack" title="返回">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2">
          <Blocks className="w-6 h-6 text-primary" />
          <h1 className="text-lg font-semibold">可视化指标构建器</h1>
        </div>
        <span v-if="metricName" className="text-sm text-muted-foreground">- {{ metricName }}</span>
      </div>

      <div className="flex items-center gap-2">
        <!-- 调试开关 -->
        <Button 
          variant="outline" 
          size="sm" 
          @click="showDebugPanel = !showDebugPanel"
          :class="{ 'bg-primary/10 border-primary': showDebugPanel }"
          title="切换调试面板"
        >
          <Bug v-if="!showDebugPanel" className="w-4 h-4" />
          <BugOff v-else className="w-4 h-4" />
        </Button>

        <Button variant="outline" size="sm" @click="handleSave" :disabled="saving">
          <Save v-if="!saving" className="w-4 h-4 mr-2" />
          <Loader2 v-else className="w-4 h-4 mr-2 animate-spin" />
          {{ saving ? '保存中...' : '保存' }}
        </Button>
        <Button size="sm" @click="handleExecute" variant="default" :disabled="executing">
          <Loader2 v-if="executing" className="w-4 h-4 mr-2 animate-spin" />
          <Play v-else className="w-4 h-4 mr-2" />
          {{ executing ? '执行中...' : '执行' }}
        </Button>
      </div>
    </header>

    <!-- 主体区域 -->
    <div className="flex-1 flex overflow-hidden">
      <!-- 左侧：积木面板 -->
      <aside className="w-72 border-r bg-card flex flex-col shrink-0 overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <Package className="w-4 h-4" />
            积木块库
          </h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              v-model="searchQuery" 
              placeholder="搜索积木..." 
              className="pl-9"
            />
          </div>
          
          <!-- 统计信息 -->
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <Badge variant="secondary">{{ nodes.length }} 个节点</Badge>
            <Badge variant="secondary">{{ connections.length }} 条连接</Badge>
          </div>
        </div>

        <!-- 分类列表 -->
        <div className="flex-1 p-2 space-y-4">
          <div v-for="(templates, category) in filteredTemplates" :key="category" className="space-y-2">
            <h3 className="text-xs font-medium text-muted-foreground px-2 uppercase tracking-wider flex items-center gap-1">
              {{ getCategoryLabel(category) }}
              <Badge variant="outline" className="ml-auto text-[10px]">{{ templates.length }}</Badge>
            </h3>
            
            <Card 
              v-for="template in templates" 
              :key="template.id"
              draggable="true"
              @dragstart="handleDragStart($event, template)"
              className="group cursor-grab active:cursor-grabbing hover:shadow-md transition-all p-3"
              :class="{ 'border-primary/50': isDragging }"
            >
              <CardContent className="p-0 flex items-center gap-2">
                <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <component :is="getIcon(template.icon)" className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{{ template.name }}</p>
                  <p className="text-xs text-muted-foreground truncate">{{ template.description }}</p>
                </div>
                <GripVertical className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </CardContent>
            </Card>
          </div>
        </div>
        
        <!-- 底部帮助信息 -->
        <div className="p-3 border-t bg-muted/30">
          <div className="text-xs text-muted-foreground space-y-1">
            <p>💡 拖拽积木到画布</p>
            <p>🔗 连接节点端口</p>
            <p>⌨️ 按 Ctrl+S 保存</p>
          </div>
        </div>
      </aside>

      <!-- 中间：画布区域 -->
      <main 
        ref="canvasRef"
        className="flex-1 relative overflow-hidden bg-background"
        @drop="handleDrop"
        @dragover.prevent
        @mousedown="handleCanvasMouseDown"
        @mousemove="handleCanvasMouseMove"
        @mouseup="handleCanvasMouseUp"
        @wheel="handleWheel"
      >
        <!-- 网格背景 -->
        <div className="absolute inset-0 opacity-[0.03]" :style="gridStyle"></div>

        <!-- SVG 连接线层 -->
        <svg 
          className="absolute inset-0 pointer-events-none" 
          :style="svgStyle"
          style="z-index: 5; width: 100%; height: 100%; min-width: 5000px; min-height: 5000px;"
        >
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="hsl(var(--primary))" />
            </marker>
          </defs>
          
          <!-- 已建立的连接 -->
          <path
            v-for="conn in connections"
            :key="conn.id"
            :d="getConnectionPath(conn)"
            stroke="hsl(var(--primary))"
            stroke-width="2.5"
            fill="none"
            marker-end="url(#arrowhead)"
            className="connection-line"
            style="pointer-events: stroke; cursor: pointer;"
            @click.stop="selectConnection(conn)"
          />
          
          <!-- 正在拖动的临时连线 -->
          <path
            v-if="tempConnection"
            :d="tempConnection.path"
            stroke="hsl(var(--primary))"
            stroke-width="3"
            stroke-dasharray="8,4"
            fill="none"
            className="opacity-80 animate-pulse"
          />
        </svg>

        <!-- 节点 -->
        <div 
          v-for="node in nodes" 
          :key="node.id"
          :style="getNodeStyle(node)"
          className="absolute node-container"
          :data-node-id="node.id"
          @mousedown.stop="handleNodeMouseDown($event, node)"
        >
          <BlockNodeComponent
            :node="node"
            :template="getTemplate(node.block_type)"
            :selected="selectedNode?.id === node.id"
            @update-config="updateNodeConfig"
            @delete-node="deleteNode"
            @port-mousedown="handlePortMouseDown"
            @port-mouseup="handlePortMouseUp"
          />
        </div>

        <!-- 缩放控制 -->
        <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-card rounded-lg px-3 py-2 shadow-lg border z-20">
          <Button variant="ghost" size="icon" className="h-7 w-7" @click="zoomOut" title="缩小">
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs font-mono w-12 text-center text-muted-foreground">{{ Math.round(zoom * 100) }}%</span>
          <Button variant="ghost" size="icon" className="h-7 w-7" @click="zoomIn" title="放大">
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2" @click="resetZoom" title="重置缩放">
            重置
          </Button>
        </div>

        <!-- 空状态提示 -->
        <div v-if="nodes.length === 0" className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Card className="max-w-sm mx-auto shadow-xl">
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <MousePointerClick className="w-8 h-8 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">开始构建你的指标</h3>
                <p className="text-sm text-muted-foreground">
                  从左侧拖拽积木块到画布上<br/>
                  连接它们以创建数据流
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <Badge variant="outline">数据源</Badge>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <Badge variant="outline">处理逻辑</Badge>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <Badge variant="outline">图表输出</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- 连接操作提示（仅在无连接时显示）-->
        <div 
          v-if="nodes.length > 0 && connections.length === 0 && !connectingFrom" 
          className="absolute top-4 left-1/2 -translate-x-1/2 z-30"
        >
          <Card className="shadow-lg border-primary/30">
            <CardContent className="px-4 py-2 flex items-center gap-2 text-sm">
              <Lightbulb className="w-4 h-4 text-yellow-500" />
              <span className="text-muted-foreground">
                从节点的 
                <Badge variant="default" className="mx-1 text-[10px]">● 输出端</Badge>
                拖到另一个节点的 
                <Badge variant="secondary" className="mx-1 text-[10px]">○ 输入端</Badge>
              </span>
            </CardContent>
          </Card>
        </div>

        <!-- 正在连接时的提示 -->
        <div 
          v-if="connectingFrom" 
          className="absolute top-16 left-1/2 -translate-x-1/2 z-30"
        >
          <Card className="shadow-lg border-blue-300">
            <CardContent className="px-4 py-2 flex items-center gap-2 text-sm">
              <Zap className="w-4 h-4 text-blue-500 animate-pulse" />
              <span className="text-muted-foreground">
                正在连接... 拖到目标节点的输入端口
              </span>
            </CardContent>
          </Card>
        </div>

        <!-- 调试信息面板（可切换）-->
        <div 
          v-if="showDebugPanel"
          className="absolute bottom-20 left-4 bg-card border rounded-lg p-3 text-xs font-mono shadow-xl z-40 max-w-md"
          style="max-height: 200px; overflow-y: auto;"
        >
          <div className="font-bold mb-2 text-primary flex items-center gap-2">
            <Bug className="w-4 h-4" />
            调试信息
            <Button variant="ghost" size="icon" className="h-5 w-5 ml-auto" @click="showDebugPanel = false">
              <X className="w-3 h-3" />
            </Button>
          </div>
          <div className="space-y-1 text-muted-foreground">
            <div>📊 节点数: <span className="text-foreground">{{ nodes.length }}</span></div>
            <div>🔗 连接数: <span className="text-foreground">{{ connections.length }}</span></div>
            <div>🎯 连接中: <span :class="connectingFrom ? 'text-green-500' : 'text-destructive'">{{ connectingFrom ? '是' : '否' }}</span></div>
            <div v-if="connectingFrom">
              <div className="text-primary pl-2">
                → {{ connectingFrom.nodeId?.slice(0, 8) }}.{{ connectingFrom.portName }}
              </div>
            </div>
            <div>✏️ 临时连线: <span :class="tempConnection ? 'text-green-500' : 'text-destructive'">{{ tempConnection ? '是' : '否' }}</span></div>
            <div className="mt-2 pt-2 border-t">
              <div className="text-blue-500">🖱️ 鼠标: ({{ mousePos.x }}, {{ mousePos.y }})</div>
            </div>
          </div>
        </div>
      </main>

      <!-- 右侧：属性/预览面板 -->
      <aside className="w-80 border-l bg-card flex flex-col shrink-0 overflow-y-auto">
        <Tabs v-model="rightPanelTab" className="flex-1 flex flex-col">
          <TabsList className="m-2">
            <TabsTrigger value="properties" className="text-xs">属性</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">预览</TabsTrigger>
            <TabsTrigger value="data" className="text-xs">数据</TabsTrigger>
          </TabsList>

          <TabsContent value="properties" className="flex-1 p-4 space-y-4 overflow-y-auto">
            <div v-if="selectedNode">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Settings2 className="w-4 h-4" />
                    节点属性
                  </CardTitle>
                  <CardDescription>{{ getTemplate(selectedNode.block_type)?.name }}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div v-for="(schema, key) in getConfigSchema(selectedNode)" :key="key" className="space-y-2">
                    <Label className="text-xs text-muted-foreground">{{ schema.label || key }}</Label>
                    
                    <Select 
                      v-if="schema.type === 'select'" 
                      :model-value="selectedNode.config[key]"
                      @update:model-value="updateNodeConfig(selectedNode.id, key, $event)"
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="opt in schema.options" :key="opt.value" :value="opt.value">
                          {{ opt.label }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Input 
                      v-else
                      :type="schema.type === 'number' ? 'number' : 'text'"
                      :model-value="selectedNode.config[key]"
                      @update:model-value="updateNodeConfig(selectedNode.id, key, $event)"
                      :placeholder="schema.placeholder"
                    />
                  </div>
                  
                  <div className="border-t my-4" />
                  
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    class="w-full"
                    @click="deleteNode(selectedNode.id)"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    删除节点
                  </Button>
                </CardContent>
              </Card>
            </div>
            
            <div v-else className="text-center text-muted-foreground py-8">
              <Settings2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">选择一个节点查看属性</p>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="flex-1 p-4">
            <div className="h-full flex items-center justify-center">
              <div v-if="executionResult" className="w-full space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">执行结果</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary">
                      {{ formatExecutionResult(executionResult) }}
                    </div>
                  </CardContent>
                </Card>
                
                <!-- 图表预览 -->
                <Card v-if="chartData && chartData.length > 0">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">图表预览</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 flex items-end gap-1">
                      <div 
                        v-for="(item, idx) in chartData.slice(-20)" 
                        :key="idx"
                        className="flex-1 bg-primary/70 rounded-t transition-all hover:bg-primary"
                        :style="{ height: `${Math.max(10, (item.value / maxValue) * 100)}%` }"
                        :title="`${item.label}: ${item.value}`"
                      ></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div v-else className="text-center text-muted-foreground">
                <BarChart3 className="w-16 h-16 mx-auto mb-2 opacity-30" />
                <p className="text-sm">点击"执行"按钮运行指标</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="data" className="flex-1 p-4">
            <Card>
              <CardContent className="pt-4">
                <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto h-full whitespace-pre-wrap max-h-[calc(100vh-250px)]">{{ JSON.stringify(canvasConfig, null, 2) }}</pre>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  ArrowLeft, Save, Play, Blocks, Package, ZoomIn, ZoomOut,
  Settings2, Trash2, MousePointerClick, BarChart3, Loader2,
  Bug, BugOff, GripVertical, Search, Lightbulb, Zap, ArrowRight, X
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BlockNodeComponent from './components/BlockNode.vue'
import { visualMetricApi, blockTemplateApi, type BlockTemplate, type BlockNode, type Connection, type CanvasConfig, type VisualMetric } from '@/api/visualMetric'
import { debug } from './utils/debug'
import { executeVisualMetric } from './utils/executionEngine'

const props = defineProps<{
  metricId?: string
}>()

const emit = defineEmits<{
  saved: [metric: VisualMetric]
  cancel: []
}>()

const route = useRoute()
const router = useRouter()

// 状态管理
const metricId = computed(() => props.metricId || (route.params.id as string | undefined))
const metricName = ref('')
const loadedMetric = ref<VisualMetric | null>(null)
const saving = ref(false)
const executing = ref(false)
const searchQuery = ref('')
const rightPanelTab = ref('properties')
const showDebugPanel = ref(false) // 🆕 调试面板显示状态

// 画布状态
const canvasRef = ref<HTMLElement>()
const nodes = ref<BlockNode[]>([])
const connections = ref<Connection[]>([])
const selectedNode = ref<BlockNode | null>(null)
const selectedConnection = ref<Connection | null>(null)

// 视图变换
const zoom = ref(1)
const panOffset = ref({ x: 0, y: 0 })
const isPanning = ref(false)
const panStart = ref({ x: 0, y: 0 })

// 拖拽状态
const draggingNode = ref<string | null>(null)
const dragStartPos = ref({ x: 0, y: 0 })
const isDragging = ref(false)

// 连接状态
const connectingFrom = ref<{ nodeId: string; portName: string; portType: 'output' | 'input' } | null>(null)
const tempConnection = ref<{ path: string } | null>(null)
const mousePos = ref({ x: 0, y: 0 })

// 执行结果
const executionResult = ref<any>(null)
const chartData = ref<any[]>([])

// 模板数据
const templates = ref<BlockTemplate[]>([])
const templatesByCategory = ref<Record<string, BlockTemplate[]>>({})

// 计算属性
const canvasConfig = computed<CanvasConfig>(() => ({
  nodes: nodes.value,
  connections: connections.value
}))

const filteredTemplates = computed(() => {
  if (!searchQuery.value) return templatesByCategory.value
  
  const filtered: Record<string, BlockTemplate[]> = {}
  Object.entries(templatesByCategory.value).forEach(([cat, temps]) => {
    const matched = temps.filter(t => 
      t.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
    if (matched.length > 0) {
      filtered[cat] = matched
    }
  })
  return filtered
})

const gridStyle = computed(() => ({
  backgroundImage: `
    linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px),
    linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)
  `,
  backgroundSize: `${20 * zoom.value}px ${20 * zoom.value}px`,
  backgroundPosition: `${panOffset.value.x}px ${panOffset.value.y}px`
}))

const svgStyle = computed(() => ({
  transform: `translate(${panOffset.value.x}px, ${panOffset.value.y}px) scale(${zoom.value})`,
  transformOrigin: '0 0'
}))

const maxValue = computed(() => {
  if (!chartData.value.length) return 1
  return Math.max(...chartData.value.map(d => d.value))
})

// 方法
function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    data_source: '📥 数据源',
    filter: '🔍 过滤',
    transform: '🔄 转换',
    aggregate: '📊 聚合',
    logic: '🧠 逻辑',
    output: '📈 输出/图表'
  }
  return labels[category] || category
}

function getIcon(iconName: string): any {
  return Package
}

function getTemplate(blockType: string): BlockTemplate | undefined {
  return templates.value.find(t => t.block_type === blockType)
}

function getNodeStyle(node: BlockNode): any {
  return {
    left: `${(node.position.x * zoom.value) + panOffset.value.x}px`,
    top: `${(node.position.y * zoom.value) + panOffset.value.y}px`,
    transform: `scale(${zoom.value})`,
    transformOrigin: 'top left',
    zIndex: selectedNode.value?.id === node.id ? 20 : 10,
    cursor: draggingNode.value === node.id ? 'grabbing' : 'grab'
  }
}

function getConfigSchema(node: BlockNode): Record<string, any> {
  const template = getTemplate(node.block_type)
  return template?.config_schema || {}
}

// 拖拽处理
function handleDragStart(event: DragEvent, template: BlockTemplate) {
  if (!event.dataTransfer) return
  
  event.dataTransfer.setData('application/json', JSON.stringify(template))
  event.dataTransfer.effectAllowed = 'copy'
  
  isDragging.value = true
  
  debug.log('开始拖拽积木:', template.name)
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  
  if (!event.dataTransfer) return
  
  try {
    const data = JSON.parse(event.dataTransfer.getData('application/json'))
    
    // 获取画布坐标
    const canvasRect = canvasRef.value?.getBoundingClientRect()
    if (!canvasRect) return
    
    const x = (event.clientX - canvasRect.left - panOffset.value.x) / zoom.value
    const y = (event.clientY - canvasRect.top - panOffset.value.y) / zoom.value
    
    // 创建新节点
    const newNode: BlockNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      template_id: data.id,
      block_type: data.block_type,
      position: { x: Math.max(0, x), y: Math.max(0, y) },
      config: {}
    }
    
    nodes.value.push(newNode)
    selectedNode.value = newNode
    
    debug.log('创建新节点:', newNode.id, '类型:', data.block_type)
    
  } catch (error) {
    debug.error('拖拽放置失败:', error)
  } finally {
    isDragging.value = false
  }
}

// 画布交互
function handleCanvasMouseDown(event: MouseEvent) {
  // 只响应左键且不在节点上
  if (event.button !== 0 || (event.target as HTMLElement).closest('.node-container')) return
  
  isPanning.value = true
  panStart.value = { x: event.clientX - panOffset.value.x, y: event.clientY - panOffset.value.y }
  
  selectedNode.value = null
  selectedConnection.value = null
}

function handleCanvasMouseMove(event: MouseEvent) {
  mousePos.value = { x: event.clientX, y: event.clientY }
  
  if (isPanning.value) {
    panOffset.value = {
      x: event.clientX - panStart.value.x,
      y: event.clientY - panStart.value.y
    }
  }
  
  // 更新临时连线
  if (connectingFrom.value && tempConnection.value) {
    const canvasRect = canvasRef.value?.getBoundingClientRect()
    if (canvasRect) {
      const mouseX = (event.clientX - canvasRect.left - panOffset.value.x) / zoom.value
      const mouseY = (event.clientY - canvasRect.top - panOffset.value.y) / zoom.value
      
      // 获取起始端口位置
      const fromNode = nodes.value.find(n => n.id === connectingFrom.value!.nodeId)
      if (fromNode) {
        const fromPos = getPortPosition(fromNode, connectingFrom.value!.portName, 'output')
        tempConnection.value.path = `M ${fromPos.x} ${fromPos.y} C ${fromPos.x + 100} ${fromPos.y}, ${mouseX - 100} ${mouseY}, ${mouseX} ${mouseY}`
      }
    }
  }
}

function handleCanvasMouseUp() {
  isPanning.value = false
}

function handleWheel(event: WheelEvent) {
  event.preventDefault()
  
  const delta = event.deltaY > 0 ? -0.1 : 0.1
  const newZoom = Math.max(0.25, Math.min(2, zoom.value + delta))
  
  // 以鼠标位置为中心缩放
  const canvasRect = canvasRef.value?.getBoundingClientRect()
  if (canvasRect) {
    const mouseX = event.clientX - canvasRect.left
    const mouseY = event.clientY - canvasRect.top
    
    const scaleChange = newZoom / zoom.value
    panOffset.value = {
      x: mouseX - (mouseX - panOffset.value.x) * scaleChange,
      y: mouseY - (mouseY - panOffset.value.y) * scaleChange
    }
  }
  
  zoom.value = newZoom
}

// 节点操作
function handleNodeMouseDown(event: MouseEvent, node: BlockNode) {
  if (event.button !== 0) return
  
  draggingNode.value = node.id
  dragStartPos.value = { 
    x: event.clientX - node.position.x * zoom.value - panOffset.value.x,
    y: event.clientY - node.position.y * zoom.value - panOffset.value.y 
  }
  
  selectedNode.value = node
  
  const handleMouseMove = (e: MouseEvent) => {
    if (draggingNode.value === node.id) {
      node.position.x = Math.max(0, (e.clientX - dragStartPos.value.x - panOffset.value.x) / zoom.value)
      node.position.y = Math.max(0, (e.clientY - dragStartPos.value.y - panOffset.value.y) / zoom.value)
    }
  }
  
  const handleMouseUp = () => {
    draggingNode.value = null
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }
  
  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
}

function updateNodeConfig(nodeId: string, key: string, value: any) {
  const node = nodes.value.find(n => n.id === nodeId)
  if (node) {
    node.config[key] = value
    debug.log('更新节点配置:', nodeId, key, '=', value)
  }
}

function deleteNode(nodeId: string) {
  const index = nodes.value.findIndex(n => n.id === nodeId)
  if (index >= 0) {
    // 同时删除相关连接
    connections.value = connections.value.filter(
      c => c.from_node !== nodeId && c.to_node !== nodeId
    )
    nodes.value.splice(index, 1)
    
    if (selectedNode.value?.id === nodeId) {
      selectedNode.value = null
    }
    
    debug.log('删除节点:', nodeId)
  }
}

// 连接处理
function getPortPosition(node: BlockNode, _portName: string, portType: 'input' | 'output'): { x: number; y: number } {
  const nodeWidth = 180
  const nodeHeight = 80
  
  return {
    x: node.position.x + (portType === 'output' ? nodeWidth : 0),
    y: node.position.y + nodeHeight / 2
  }
}

function handlePortMouseDown(data: { nodeId: string; portName: string; portType: 'output' | 'input' }) {
  if (data.portType !== 'output') {
    debug.warn('只能从输出端口开始连接')
    return
  }
  
  connectingFrom.value = data
  debug.log('开始从输出端口拖拽:', data.nodeId, data.portName)
  
  // 创建初始临时连线
  const fromNode = nodes.value.find(n => n.id === data.nodeId)
  if (fromNode) {
    const fromPos = getPortPosition(fromNode, data.portName, 'output')
    tempConnection.value = {
      path: `M ${fromPos.x} ${fromPos.y} L ${fromPos.x + 100} ${fromPos.y}`
    }
  }
  
  // 添加全局鼠标移动监听器
  const handleGlobalMouseMove = (e: MouseEvent) => {
    if (!connectingFrom.value || !tempConnection.value) return
    
    const canvasRect = canvasRef.value?.getBoundingClientRect()
    if (!canvasRect) return
    
    const mouseX = (e.clientX - canvasRect.left - panOffset.value.x) / zoom.value
    const mouseY = (e.clientY - canvasRect.top - panOffset.value.y) / zoom.value
    
    const fromNode = nodes.value.find(n => n.id === connectingFrom.value!.nodeId)
    if (fromNode) {
      const fromPos = getPortPosition(fromNode, connectingFrom.value!.portName, 'output')
      tempConnection.value.path = `M ${fromPos.x} ${fromPos.y} C ${fromPos.x + 100} ${fromPos.y}, ${mouseX - 100} ${mouseY}, ${mouseX} ${mouseY}`
    }
  }
  
  const handleGlobalMouseUp = () => {
    document.removeEventListener('mousemove', handleGlobalMouseMove)
    document.removeEventListener('mouseup', handleGlobalMouseUp)
  }
  
  document.addEventListener('mousemove', handleGlobalMouseMove)
  document.addEventListener('mouseup', handleGlobalMouseUp)
}

function handlePortMouseUp(data: { nodeId: string; portName: string; portType: 'output' | 'input' }) {
  if (!connectingFrom.value || data.portType !== 'input') {
    connectingFrom.value = null
    tempConnection.value = null
    return
  }
  
  // 检查是否连接到自己
  if (connectingFrom.value.nodeId === data.nodeId) {
    debug.warn('不能连接到自身')
    connectingFrom.value = null
    tempConnection.value = null
    return
  }
  
  // 检查是否已存在相同连接
  const exists = connections.value.some(
    c => c.from_node === connectingFrom.value!.nodeId && 
         c.to_node === data.nodeId &&
         c.from_port === connectingFrom.value!.portName &&
         c.to_port === data.portName
  )
  
  if (exists) {
    debug.warn('连接已存在')
    connectingFrom.value = null
    tempConnection.value = null
    return
  }
  
  // 创建新连接
  const newConnection: Connection = {
    id: `conn-${Date.now()}`,
    from_node: connectingFrom.value.nodeId,
    from_port: connectingFrom.value.portName,
    to_node: data.nodeId,
    to_port: data.portName
  }
  
  connections.value.push(newConnection)
  debug.log('创建新连接:', newConnection)
  
  connectingFrom.value = null
  tempConnection.value = null
}

function getConnectionPath(conn: Connection): string {
  const fromNode = nodes.value.find(n => n.id === conn.from_node)
  const toNode = nodes.value.find(n => n.id === conn.to_node)
  
  if (!fromNode || !toNode) return ''
  
  const fromPos = getPortPosition(fromNode, conn.from_port, 'output')
  const toPos = getPortPosition(toNode, conn.to_port, 'input')
  
  const midX = (fromPos.x + toPos.x) / 2
  
  return `M ${fromPos.x} ${fromPos.y} C ${midX} ${fromPos.y}, ${midX} ${toPos.y}, ${toPos.x} ${toPos.y}`
}

function selectConnection(conn: Connection) {
  selectedConnection.value = conn
  selectedNode.value = null
}

// 缩放控制
function zoomIn() {
  zoom.value = Math.min(2, zoom.value + 0.1)
}

function zoomOut() {
  zoom.value = Math.max(0.25, zoom.value - 0.1)
}

function resetZoom() {
  zoom.value = 1
  panOffset.value = { x: 0, y: 0 }
}

// 保存和执行
async function handleSave() {
  if (saving.value) return
  
  saving.value = true
  try {
    const metricData = {
      name: metricName.value || '未命名指标',
      description: '',
      canvas_config: canvasConfig.value,
      is_active: true,
      auto_refresh: false,
      refresh_interval: 30
    }
    
    let savedMetric
    
    if (metricId.value && loadedMetric.value) {
      debug.log('更新指标:', metricId.value)
      const response = await visualMetricApi.update(metricId.value, metricData)
      savedMetric = response.data
    } else {
      debug.log('创建新指标')
      const response = await visualMetricApi.create(metricData)
      savedMetric = response.data
      loadedMetric.value = savedMetric
    }
    
    emit('saved', savedMetric)
    debug.log('保存成功:', savedMetric.name)
    
  } catch (error: any) {
    debug.error('保存失败:', error)
    alert('保存失败: ' + (error.response?.data?.detail || error.message))
  } finally {
    saving.value = false
  }
}

async function handleExecute() {
  if (executing.value) return
  
  executing.value = true
  executionResult.value = null
  chartData.value = []
  
  try {
    const metric: VisualMetric = {
      id: metricId.value || 'temp',
      name: metricName.value || '未命名指标',
      description: '',
      canvas_config: canvasConfig.value,
      is_active: true,
      auto_refresh: false,
      refresh_interval: 30,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      software: loadedMetric.value?.software || ''
    }
    
    debug.log('执行指标:', metric.name)
    
    const result = await executeVisualMetric(metric)
    
    executionResult.value = result
    
    if (result.chartData) {
      chartData.value = result.chartData
    }
    
    debug.log('执行完成:', result.type)
    
  } catch (error: any) {
    debug.error('执行失败:', error)
    executionResult.value = { type: 'error', error: error.message || '执行失败' }
  } finally {
    executing.value = false
  }
}

function handleBack() {
  emit('cancel')
  
  if (route.name === 'visual-editor') {
    router.push('/dashboard/telemetry/visual-metrics')
  }
}

function formatExecutionResult(result: any): string {
  if (!result) return '-'
  
  switch (result.type) {
    case 'single':
      return result.formatted || String(result.value ?? '-')
    case 'array':
      return `${result.count || result.chartData?.length || 0} 个数据点`
    case 'multi-output':
      return `${result.outputs?.length || 0} 个输出`
    case 'error':
      return `错误: ${result.error || '未知错误'}`
    default:
      return String(result.value || result.type || '-')
  }
}

// 数据加载
async function loadTemplates() {
  try {
    const response = await blockTemplateApi.list()
    templates.value = Array.isArray(response.data) ? response.data : []
    
    // 按分类分组
    templatesByCategory.value = {}
    templates.value.forEach(t => {
      const cat = t.category || 'other'
      if (!templatesByCategory.value[cat]) {
        templatesByCategory.value[cat] = []
      }
      templatesByCategory.value[cat].push(t)
    })
    
    debug.log(`加载了 ${templates.value.length} 个模板`)
    
  } catch (error: any) {
    debug.error('加载模板失败:', error)
  }
}

async function loadMetric() {
  if (!metricId.value) return
  
  try {
    const response = await visualMetricApi.get(metricId.value)
    loadedMetric.value = response.data
    metricName.value = response.data.name || ''
    
    if (response.data.canvas_config) {
      nodes.value = response.data.canvas_config.nodes || []
      connections.value = response.data.canvas_config.connections || []
    }
    
    debug.log(`加载指标: ${metricName.value}`)
    
  } catch (error: any) {
    debug.error('加载指标失败:', error)
  }
}

// 键盘快捷键
function handleKeyDown(event: KeyboardEvent) {
  // Ctrl+S 保存
  if ((event.ctrlKey || event.metaKey) && event.key === 's') {
    event.preventDefault()
    handleSave()
  }
  
  // Delete 删除选中节点
  if (event.key === 'Delete' && selectedNode.value) {
    deleteNode(selectedNode.value.id)
  }
  
  // Escape 取消选择
  if (event.key === 'Escape') {
    selectedNode.value = null
    selectedConnection.value = null
    connectingFrom.value = null
    tempConnection.value = null
  }
}

// 生命周期
onMounted(() => {
  loadTemplates()
  loadMetric()
  
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
})
</script>
