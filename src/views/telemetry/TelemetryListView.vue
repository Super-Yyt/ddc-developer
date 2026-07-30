<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">软件遥测</h1>
        <p class="text-muted-foreground">实时监控、分析和管理软件上报的遥测数据。</p>
      </div>
      <div class="flex items-center gap-2">
        <div v-if="connected" class="flex items-center gap-1.5 text-xs text-green-500 bg-green-500/10 px-3 py-1.5 rounded-full border border-green-500/20">
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          实时连接中
        </div>
        <Button variant="outline" @click="loadData">
          <RefreshCcw class="mr-2 h-4 w-4" :class="{ 'animate-spin': loading }" />
          刷新数据
        </Button>
      </div>
    </div>

    <!-- 全局筛选器 -->
    <Card class="bg-muted/30 border-none shadow-none">
      <CardContent class="p-4">
        <div class="flex flex-wrap items-center gap-6">
          <div class="flex items-center gap-3">
            <Label class="text-sm font-semibold whitespace-nowrap">所属软件</Label>
            <Select v-model="filters.software">
              <SelectTrigger class="w-[200px] bg-background">
                <SelectValue placeholder="所有软件" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有软件</SelectItem>
                <SelectItem v-for="sw in softwares" :key="sw.id" :value="sw.id">
                  {{ sw.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="flex items-center gap-3">
            <Label class="text-sm font-semibold whitespace-nowrap">数据类型</Label>
            <Select v-model="filters.data_type">
              <SelectTrigger class="w-[120px] bg-background">
                <SelectValue placeholder="所有类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有类型</SelectItem>
                <SelectItem value="trace">链路追踪</SelectItem>
                <SelectItem value="metric">指标</SelectItem>
                <SelectItem value="log">日志</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="filters.software !== 'all'" class="flex items-center gap-3">
            <Label class="text-sm font-semibold whitespace-nowrap">版本</Label>
            <Select v-model="filters.version">
              <SelectTrigger class="w-[120px] bg-background">
                <SelectValue placeholder="所有版本" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有版本</SelectItem>
                <SelectItem v-for="v in availableVersions" :key="v" :value="v">v{{ v }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="filters.software !== 'all'" class="flex items-center gap-3">
            <Label class="text-sm font-semibold whitespace-nowrap">环境</Label>
            <Select v-model="filters.environment">
              <SelectTrigger class="w-[120px] bg-background">
                <SelectValue placeholder="所有环境" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有环境</SelectItem>
                <SelectItem v-for="e in availableEnvironments" :key="e" :value="e">{{ e }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="activeTab === 'data' && selectedIds.length > 0 && canEdit" class="ml-auto">
            <Button variant="destructive" size="sm" @click="handleBatchDelete">
              <Trash2 class="mr-2 h-4 w-4" />
              批量删除 ({{ selectedIds.length }})
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <Tabs v-model="activeTab" class="space-y-4">
      <TabsList>
        <TabsTrigger value="monitor">实时监控</TabsTrigger>
        <TabsTrigger value="issues">问题追踪</TabsTrigger>
        <TabsTrigger value="data">原始数据</TabsTrigger>
        <TabsTrigger value="stats">统计分析</TabsTrigger>
        <router-link to="/dashboard/telemetry/visual-editor">
          <Button variant="outline" size="sm" class="ml-2 gap-1.5">
            <Puzzle class="w-4 h-4" />
            可视化构建器
          </Button>
        </router-link>
      </TabsList>

      <!-- 实时监控面板 -->
      <TabsContent value="monitor" class="space-y-4">
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">总上报量</CardTitle>
              <Activity class="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">{{ telemetryData.length }}</div>
              <p class="text-xs text-muted-foreground">当前页面缓存数量</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">错误日志</CardTitle>
              <AlertCircle class="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold text-destructive">{{ errorLogsCount }}</div>
              <p class="text-xs text-muted-foreground">需关注的异常条目</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>实时流水</CardTitle>
            <CardDescription>最新的遥测数据将实时显示在这里。</CardDescription>
          </CardHeader>
          <CardContent>
            <div class="space-y-4">
              <div v-for="item in realtimeList" :key="item.id" class="flex items-center gap-4 p-3 rounded-lg border bg-muted/30 animate-in fade-in slide-in-from-left-2">
                <div :class="['p-2 rounded-full', getDataTypeBg(item.data_type)]">
                  <component :is="getDataTypeIcon(item.data_type)" class="h-4 w-4" />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-semibold">{{ item.software_name }}</span>
                    <Badge variant="outline" class="text-[10px] py-0 h-4">{{ item.version }}</Badge>
                  </div>
                  <p class="text-xs text-muted-foreground truncate">{{ formatSummary(item.content) }}</p>
                </div>
                <div class="text-right text-[10px] text-muted-foreground">
                  {{ formatTime(item.timestamp) }}
                </div>
              </div>
              <div v-if="realtimeList.length === 0" class="text-center py-8 text-muted-foreground italic">
                等待实时数据上报...
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <!-- 问题追踪面板 -->
      <TabsContent value="issues" class="space-y-4">
        <div v-if="filters.software === 'all'" class="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-xl border-2 border-dashed">
          <AlertCircle class="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
          <p class="text-muted-foreground">请先选择一个软件以查看异常聚类。</p>
        </div>
        <div v-else class="grid gap-4">
          <Card v-for="issue in issues" :key="issue.id" class="hover:border-primary/50 transition-colors cursor-pointer" @click="viewIssueDetail(issue)">
            <CardContent class="p-4">
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <Badge :variant="issue.priority === 'critical' ? 'destructive' : 'outline'" class="uppercase text-[10px]">
                      {{ issue.priority }}
                    </Badge>
                    <Badge variant="secondary" class="text-[10px]">
                      {{ issue.status }}
                    </Badge>
                    <span class="text-xs text-muted-foreground">#{{ issue.id }}</span>
                  </div>
                  <h3 class="text-sm font-bold truncate mb-2">{{ issue.title }}</h3>
                  <div class="flex items-center gap-4 text-[10px] text-muted-foreground">
                    <div class="flex items-center gap-1">
                      <Activity class="h-3 w-3" />
                      <span>发生 {{ issue.count }} 次</span>
                    </div>
                    <div class="flex items-center gap-1">
                      <User class="h-3 w-3" />
                      <span>影响 {{ issue.affected_users_count }} 用户</span>
                    </div>
                    <div class="flex items-center gap-1">
                      <History class="h-3 w-3" />
                      <span>最后出现: {{ formatTime(issue.last_seen) }}</span>
                    </div>
                  </div>
                </div>
                <div class="text-right">
                  <Button variant="ghost" size="sm">查看详情</Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <div v-if="issues.length === 0 && !loading" class="text-center py-12 text-muted-foreground">
            未发现异常聚类
          </div>
        </div>
      </TabsContent>

      <!-- 原始数据面板 -->
      <TabsContent value="data" class="space-y-4">
        <Card>
          <CardContent class="p-0">
            <div class="relative overflow-x-auto">
              <table class="w-full text-sm text-left">
                <thead class="text-xs uppercase bg-muted/50 border-b">
                  <tr>
                    <th class="px-4 py-3 w-10">
                      <Checkbox :checked="allSelected" @update:checked="toggleSelectAll" />
                    </th>
                    <th class="px-4 py-3 font-medium">时间</th>
                    <th class="px-4 py-3 font-medium">软件</th>
                    <th class="px-4 py-3 font-medium">类型</th>
                    <th class="px-4 py-3 font-medium">环境/版本</th>
                    <th class="px-4 py-3 font-medium">内容</th>
                    <th class="px-4 py-3 font-medium text-right">操作</th>
                  </tr>
                </thead>
                <tbody class="divide-y">
                  <tr v-if="loading" class="bg-background">
                    <td colspan="7" class="px-6 py-12 text-center text-muted-foreground">
                      正在加载遥测数据...
                    </td>
                  </tr>
                  <tr v-else-if="telemetryData.length === 0" class="bg-background">
                    <td colspan="7" class="px-6 py-12 text-center text-muted-foreground">
                      暂无遥测数据
                    </td>
                  </tr>
                  <tr v-for="item in telemetryData" :key="item.id" class="bg-background hover:bg-muted/50 transition-colors">
                    <td class="px-4 py-4">
                      <Checkbox :checked="selectedIds.includes(item.id)" @update:checked="toggleSelect(item.id)" />
                    </td>
                    <td class="px-4 py-4 whitespace-nowrap text-xs text-muted-foreground">
                      {{ formatDate(item.timestamp) }}
                    </td>
                    <td class="px-4 py-4 font-medium">{{ item.software_name }}</td>
                    <td class="px-4 py-4">
                      <Badge :variant="getDataTypeVariant(item.data_type)">{{ item.data_type.toUpperCase() }}</Badge>
                    </td>
                    <td class="px-4 py-4 text-xs text-muted-foreground">
                      {{ item.environment }} / {{ item.version }}
                    </td>
                    <td class="px-4 py-4 max-w-xs truncate font-mono text-xs">
                      {{ formatSummary(item.content) }}
                    </td>
                    <td class="px-4 py-4 text-right">
                      <Button variant="ghost" size="sm" @click="viewDetail(item)">详情</Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <!-- 统计分析面板 -->
      <TabsContent value="stats" class="space-y-4">
        <div v-if="filters.software === 'all'" class="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-xl border-2 border-dashed">
          <BarChart3 class="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
          <p class="text-muted-foreground">请先在上方筛选器中选择一个具体的软件以查看统计分析。</p>
        </div>
        <div v-else class="space-y-6">
          <div v-if="statsLoading" class="flex justify-center py-12">
            <RefreshCcw class="h-8 w-8 animate-spin text-primary" />
          </div>
          <div v-else-if="stats" class="space-y-6">
            <div class="grid gap-6 md:grid-cols-2">
              <!-- 唯一用户统计 -->
              <Card>
                <CardHeader>
                  <CardTitle>用户基础</CardTitle>
                  <CardDescription>基于唯一设备 ID 统计</CardDescription>
                </CardHeader>
                <CardContent class="flex flex-col items-center justify-center py-6">
                  <div class="text-4xl font-extrabold text-primary">{{ stats.unique_devices }}</div>
                  <p class="text-sm text-muted-foreground mt-2">累计唯一用户 (设备)</p>
                </CardContent>
              </Card>

              <!-- 操作系统分布 -->
              <Card>
                <CardHeader>
                  <CardTitle>操作系统分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <div class="space-y-3">
                    <div v-for="os in stats.os_distribution" :key="os.os_name" class="space-y-1">
                      <div class="flex justify-between text-xs">
                        <span>{{ os.os_name || '未知' }}</span>
                        <span>{{ os.count }}</span>
                      </div>
                      <div class="h-2 bg-muted rounded-full overflow-hidden">
                        <div class="h-full bg-primary" :style="{ width: `${(os.count / (stats.total_count || 1)) * 100}%` }"></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <!-- 软件版本分布 -->
              <Card>
                <CardHeader>
                  <CardTitle>版本分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <div class="space-y-3">
                    <div v-for="ver in stats.version_distribution" :key="ver.version" class="space-y-1">
                      <div class="flex justify-between text-xs">
                        <span>v{{ ver.version || '未知' }}</span>
                        <span>{{ ver.count }}</span>
                      </div>
                      <div class="h-2 bg-muted rounded-full overflow-hidden">
                        <div class="h-full bg-blue-500" :style="{ width: `${(ver.count / (stats.total_count || 1)) * 100}%` }"></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <!-- 自定义指标展示区 -->
            <div class="grid gap-6 md:grid-cols-3">
              <Card v-for="metric in stats.custom_metrics" :key="metric.id" class="relative group">
                <CardHeader class="pb-2">
                  <CardTitle class="text-sm font-medium flex justify-between">
                    {{ metric.label }}
                    <Button v-if="canEdit" variant="ghost" size="icon" class="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" @click="handleDeleteDefinition(metric.id)">
                      <Trash2 class="h-3 w-3 text-destructive" />
                    </Button>
                  </CardTitle>
                  <CardDescription class="text-[10px]">{{ metric.aggregation.toUpperCase() }}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div v-if="metric.aggregation === 'dist'" class="space-y-2">
                    <div v-for="(item, idx) in metric.value" :key="idx" class="flex justify-between text-xs border-b border-dashed pb-1">
                      <span class="truncate max-w-[100px]">{{ Object.values(item)[0] }}</span>
                      <span class="font-bold">{{ Object.values(item)[1] }}</span>
                    </div>
                  </div>
                  <div v-else class="text-2xl font-bold text-blue-600">
                    {{ typeof metric.value === 'number' ? metric.value.toFixed(2).replace(/\.00$/, '') : (metric.value || 'N/A') }}
                  </div>
                </CardContent>
              </Card>
              
              <Card v-if="canEdit" class="border-dashed cursor-pointer hover:bg-muted/50 transition-colors flex items-center justify-center py-10" @click="openCreateDefinition">
                <div class="flex flex-col items-center gap-2 text-muted-foreground">
                  <Plus class="h-8 w-8" />
                  <span class="text-xs font-medium">添加自定义指标</span>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </TabsContent>
    </Tabs>

    <!-- 自定义指标定义对话框 -->
    <Dialog :open="showDefinitionDialog" @update:open="showDefinitionDialog = false">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>配置自定义统计指标</DialogTitle>
          <DialogDescription>
            定义如何从上报的 JSON 数据中提取并计算统计值。
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>指标名称 (如：平均FPS, 错误总数)</Label>
            <Input v-model="definitionForm.label" placeholder="请输入名称" />
          </div>
          <div class="space-y-2">
            <Label>JSON 字段路径 (如：content.fps)</Label>
            <Input v-model="definitionForm.field_path" placeholder="content.your_field" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>数据来源类型</Label>
              <Select v-model="definitionForm.data_type">
                <SelectTrigger>
                  <SelectValue placeholder="选择类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="metric">指标</SelectItem>
                  <SelectItem value="log">日志</SelectItem>
                  <SelectItem value="trace">链路追踪</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label>聚合方式</Label>
              <Select v-model="definitionForm.aggregation">
                <SelectTrigger>
                  <SelectValue placeholder="选择聚合方式" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="avg">平均值</SelectItem>
                  <SelectItem value="sum">总和</SelectItem>
                  <SelectItem value="max">最大值</SelectItem>
                  <SelectItem value="min">最小值</SelectItem>
                  <SelectItem value="count">计数</SelectItem>
                  <SelectItem value="dist">分组统计</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showDefinitionDialog = false">取消</Button>
          <Button @click="handleSaveDefinition">保存配置</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 详情对话框 (保持原样) -->
    <Dialog :open="!!selectedItem" @update:open="selectedItem = null">
      <DialogContent class="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>遥测详情 - {{ selectedItem?.id }}</DialogTitle>
        </DialogHeader>
        <div v-if="selectedItem" class="space-y-4">
          <div class="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div class="space-y-1">
              <p class="text-muted-foreground text-xs uppercase">上报时间</p>
              <p class="font-medium">{{ formatDate(selectedItem.timestamp) }}</p>
            </div>
            <div class="space-y-1">
              <p class="text-muted-foreground text-xs uppercase">IP 地址</p>
              <p class="font-medium">{{ selectedItem.ip_address || '未知' }}</p>
            </div>
            <div class="space-y-1">
              <p class="text-muted-foreground text-xs uppercase">设备 ID</p>
              <p class="font-mono text-[10px] break-all">{{ selectedItem.device_id || '未提供' }}</p>
            </div>
          </div>
          <div class="space-y-2">
            <p class="text-sm font-medium">数据负载</p>
            <pre class="bg-muted p-4 rounded-lg text-xs overflow-x-auto">{{ JSON.stringify(selectedItem.content, null, 2) }}</pre>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <!-- 问题详情对话框 -->
    <Dialog :open="!!selectedIssue" @update:open="selectedIssue = null">
      <DialogContent class="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader class="p-6 border-b">
          <div class="flex items-center gap-2 mb-2">
            <Badge variant="outline">{{ selectedIssue?.status }}</Badge>
            <span class="text-xs text-muted-foreground">ID: {{ selectedIssue?.id }}</span>
          </div>
          <DialogTitle>{{ selectedIssue?.title }}</DialogTitle>
        </DialogHeader>
        
        <div class="flex-1 overflow-y-auto p-6 space-y-6">
          <!-- 统计摘要 -->
          <div class="grid grid-cols-4 gap-4">
            <div class="p-3 bg-muted rounded-lg">
              <p class="text-[10px] text-muted-foreground uppercase font-bold">总次数</p>
              <p class="text-xl font-bold">{{ selectedIssue?.count }}</p>
            </div>
            <div class="p-3 bg-muted rounded-lg">
              <p class="text-[10px] text-muted-foreground uppercase font-bold">受影响用户</p>
              <p class="text-xl font-bold">{{ selectedIssue?.affected_users_count }}</p>
            </div>
            <div class="p-3 bg-muted rounded-lg">
              <p class="text-[10px] text-muted-foreground uppercase font-bold">首次发现</p>
              <p class="text-xs font-medium">{{ selectedIssue ? formatDate(selectedIssue.first_seen) : '' }}</p>
            </div>
            <div class="p-3 bg-muted rounded-lg">
              <p class="text-[10px] text-muted-foreground uppercase font-bold">最近出现</p>
              <p class="text-xs font-medium">{{ selectedIssue ? formatDate(selectedIssue.last_seen) : '' }}</p>
            </div>
          </div>

          <!-- 状态管理 -->
          <div class="flex items-center gap-4">
            <Label>标记状态:</Label>
            <div class="flex gap-2">
              <Button 
                v-for="s in ['open', 'resolving', 'resolved', 'ignored']" 
                :key="s"
                size="sm"
                :variant="selectedIssue?.status === s ? 'default' : 'outline'"
                @click="updateIssueStatus(selectedIssue, s)"
              >
                {{ s }}
              </Button>
            </div>
          </div>

          <!-- 最近日志流 -->
          <div class="space-y-3">
            <h4 class="text-sm font-bold flex items-center gap-2">
              <History class="h-4 w-4" /> 最近 100 条原始日志
            </h4>
            <div class="border rounded-lg divide-y">
              <div v-if="loadingIssueLogs" class="p-8 text-center text-muted-foreground">加载日志中...</div>
              <div v-for="log in issueLogs" :key="log.id" class="p-3 text-xs hover:bg-muted/50 transition-colors">
                <div class="flex justify-between mb-1">
                  <span class="font-mono text-primary">{{ log.device_id }}</span>
                  <span class="text-muted-foreground">{{ formatDate(log.timestamp) }}</span>
                </div>
                <pre class="font-mono bg-background/50 p-2 rounded border truncate">{{ JSON.stringify(log.content) }}</pre>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { telemetryApi, type TelemetryData } from '@/api/telemetry'
import { softwareApi } from '@/api/distribute'
import { Button } from '@/components/ui/button'
import { Puzzle } from 'lucide-vue-next'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useAuthStore } from '@/stores/auth'
import { 
  RefreshCcw, Activity, Trash2, AlertCircle, FileText, 
  BarChart3, LineChart, History, Terminal, Plus, User
} from 'lucide-vue-next'

const authStore = useAuthStore()
const loading = ref(false)
const statsLoading = ref(false)
const telemetryData = ref<TelemetryData[]>([])
const softwares = ref<any[]>([])
const selectedItem = ref<TelemetryData | null>(null)
const activeTab = ref('monitor')
const selectedIds = ref<number[]>([])
const stats = ref<any>(null)
const availableVersions = ref<string[]>([])
const availableEnvironments = ref<string[]>([])

// 自定义指标定义
const definitions = ref<any[]>([])
const showDefinitionDialog = ref(false)
const editingDefinition = ref<any>(null)
const definitionForm = ref({
  label: '',
  field_path: 'content.',
  data_type: 'metric',
  aggregation: 'avg'
})

// 问题追踪
const issues = ref<any[]>([])
const selectedIssue = ref<any>(null)
const issueLogs = ref<TelemetryData[]>([])
const loadingIssueLogs = ref(false)

// WebSocket 状态
const ws = ref<WebSocket | null>(null)
const connected = ref(false)

const filters = ref({
  software: 'all',
  data_type: 'all',
  version: 'all',
  environment: 'all'
})

// 计算属性
const realtimeList = computed(() => Array.isArray(telemetryData.value) ? telemetryData.value.slice(0, 10) : [])
const allSelected = computed(() => Array.isArray(telemetryData.value) && telemetryData.value.length > 0 && selectedIds.value.length === telemetryData.value.length)
const totalCount = computed(() => Array.isArray(telemetryData.value) ? telemetryData.value.length : 0)
const errorLogsCount = computed(() => {
  if (!Array.isArray(telemetryData.value)) return 0
  return telemetryData.value.filter(i => {
    if (i.data_type !== 'log' || !i.content) return false
    try {
      return JSON.stringify(i.content).toLowerCase().includes('error')
    } catch (e) {
      return false
    }
  }).length
})

const canEdit = computed(() => {
  if (filters.value.software === 'all') return false
  const sw = softwares.value.find(s => String(s.id) === String(filters.value.software))
  if (!sw) return false
  return ['owner', 'admin', 'developer'].includes(sw.role)
})

// --- WebSocket 处理 ---
function connectWS() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = window.location.host
  const token = localStorage.getItem('access_token')
  
  // 修正：在开发环境下直接连接 8000 端口绕过 Vite 代理
  const wsBase = host.includes('localhost') || host.includes('127.0.0.1') 
    ? 'localhost:8000' 
    : host
    
  const wsUrl = `${protocol}//${wsBase}/ws/telemetry/?token=${token}`
  
  console.log('[*] 正在连接遥测 WebSocket (含认证):', wsUrl.split('?')[0])
  ws.value = new WebSocket(wsUrl)

  ws.value.onopen = () => { 
    console.log('[+] 遥测 WebSocket 连接成功')
    connected.value = true 
  }
  
  ws.value.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      if (data.type === 'telemetry') {
        // 只有当符合当前过滤器条件时，才实时添加到列表
        const item = data.data
        const matchSoftware = filters.value.software === 'all' || String(item.software) === String(filters.value.software)
        const matchType = filters.value.data_type === 'all' || item.data_type === filters.value.data_type
        
        if (matchSoftware && matchType) {
          telemetryData.value.unshift(item)
          // 限制列表长度，防止内存占用过高
          if (telemetryData.value.length > 200) {
            telemetryData.value.pop()
          }
        }
      }
    } catch (err) {
      console.error('[-] 解析 WebSocket 消息失败:', err)
    }
  }
  
  ws.value.onclose = (e) => {
    console.log('[-] 遥测 WebSocket 连接关闭:', e.code, e.reason)
    connected.value = false
    // 5秒后尝试重连
    setTimeout(connectWS, 5000)
  }
  
  ws.value.onerror = (err) => {
    console.error('[-] 遥测 WebSocket 发生错误:', err)
  }
}

// --- 数据加载 ---
async function loadSoftwares() {
  const res = await softwareApi.list()
  softwares.value = res.data
}

async function loadData() {
  loading.value = true
  try {
    const params: any = {}
    if (filters.value.software !== 'all') params.software = filters.value.software
    if (filters.value.data_type !== 'all') params.data_type = filters.value.data_type
    if (filters.value.version !== 'all') params.version = filters.value.version
    if (filters.value.environment !== 'all') params.environment = filters.value.environment
    
    const res = await telemetryApi.list(params)
    telemetryData.value = res.data

    // 如果选择了软件，异步加载该软件的所有可用版本和环境
    if (filters.value.software !== 'all' && (availableVersions.value.length === 0 || availableEnvironments.value.length === 0)) {
      updateFilterOptions()
    }
  } finally {
    loading.value = false
  }
}

async function updateFilterOptions() {
  if (filters.value.software === 'all') return
  try {
    // 这里简单的从当前已加载的数据中提取，或者调用专门的元数据接口
    // 为了简单，我们直接从原始数据列表获取（如果列表被过滤了可能不全，但作为快捷方式足够）
    // 更好的做法是后端 stats 接口返回所有可用选项
    const rawRes = await telemetryApi.list({ software: filters.value.software, limit: 1000 })
    const data = rawRes.data
    availableVersions.value = [...new Set(data.map((i: any) => i.version))].filter(Boolean).sort()
    availableEnvironments.value = [...new Set(data.map((i: any) => i.environment))].filter(Boolean).sort()
  } catch (e) {
    console.error('加载过滤选项失败', e)
  }
}

async function loadStats() {
  if (filters.value.software === 'all') return
  statsLoading.value = true
  try {
    const statParams: any = {}
    if (filters.value.version !== 'all') statParams.version = filters.value.version
    if (filters.value.environment !== 'all') statParams.environment = filters.value.environment
    if (filters.value.data_type !== 'all') statParams.data_type = filters.value.data_type

    const res = await telemetryApi.stats(filters.value.software, statParams)
    stats.value = res.data
    // 同时加载定义列表
    const defRes = await telemetryApi.definitions.list({ software: filters.value.software })
    definitions.value = defRes.data
  } finally {
    statsLoading.value = false
  }
}

async function loadIssues() {
  if (filters.value.software === 'all') return
  loading.value = true
  try {
    const res = await telemetryApi.issues.list({ software: filters.value.software })
    issues.value = res.data
  } finally {
    loading.value = false
  }
}

async function viewIssueDetail(issue: any) {
  selectedIssue.value = issue
  loadingIssueLogs.value = true
  try {
    const res = await telemetryApi.issues.logs(issue.id)
    issueLogs.value = res.data
  } finally {
    loadingIssueLogs.value = false
  }
}

async function updateIssueStatus(issue: any, status: string) {
  try {
    await telemetryApi.issues.update(issue.id, { ...issue, status })
    issue.status = status
  } catch (error) {
    alert('更新失败')
  }
}

async function handleSaveDefinition() {
  if (filters.value.software === 'all') return
  try {
    const payload = {
      ...definitionForm.value,
      software: filters.value.software
    }
    if (editingDefinition.value) {
      await telemetryApi.definitions.update(editingDefinition.value.id, payload)
    } else {
      await telemetryApi.definitions.create(payload)
    }
    showDefinitionDialog.value = false
    loadStats()
  } catch (error) {
    alert('保存失败')
  }
}

async function handleDeleteDefinition(id: number) {
  if (!confirm('确定删除此指标定义吗？')) return
  await telemetryApi.definitions.delete(id)
  loadStats()
}

function openCreateDefinition() {
  editingDefinition.value = null
  definitionForm.value = { label: '', field_path: 'content.', data_type: 'metric', aggregation: 'avg' }
  showDefinitionDialog.value = true
}

// --- 操作处理 ---
function toggleSelect(id: number) {
  const index = selectedIds.value.indexOf(id)
  if (index > -1) selectedIds.value.splice(index, 1)
  else selectedIds.value.push(id)
}

function toggleSelectAll() {
  if (allSelected.value) selectedIds.value = []
  else selectedIds.value = telemetryData.value.map(i => i.id)
}

async function handleBatchDelete() {
  if (!confirm(`确定要批量删除这 ${selectedIds.value.length} 条遥测数据吗？`)) return
  try {
    await telemetryApi.batchDelete(selectedIds.value)
    selectedIds.value = []
    await loadData()
  } catch (error) {
    alert('批量删除失败')
  }
}

// --- 辅助函数 ---
function formatDate(dateStr: string) { return new Date(dateStr).toLocaleString('zh-CN') }
function formatTime(dateStr: string) { return new Date(dateStr).toLocaleTimeString('zh-CN') }
function formatSummary(content: any) {
  const str = typeof content === 'string' ? content : JSON.stringify(content)
  return str.length > 80 ? str.slice(0, 80) + '...' : str
}

function getDataTypeVariant(type: string): any {
  if (type === 'trace') return 'secondary'
  if (type === 'metric') return 'default'
  return 'outline'
}

function getDataTypeIcon(type: string) {
  if (type === 'trace') return History
  if (type === 'metric') return LineChart
  return Terminal
}

function getDataTypeBg(type: string) {
  if (type === 'trace') return 'bg-blue-500/10 text-blue-500'
  if (type === 'metric') return 'bg-green-500/10 text-green-500'
  return 'bg-slate-500/10 text-slate-500'
}

function viewDetail(item: TelemetryData) { selectedItem.value = item }

// --- 生命周期与监听 ---
watch(() => filters.value.software, () => {
  // 当切换软件时，重置版本和环境选项
  availableVersions.value = []
  availableEnvironments.value = []
  filters.value.version = 'all'
  filters.value.environment = 'all'
})

watch(filters, () => {
  loadData()
  if (activeTab.value === 'stats') loadStats()
  if (activeTab.value === 'issues') loadIssues()
}, { deep: true })

watch(activeTab, (val) => {
  if (val === 'stats') loadStats()
  if (val === 'issues') loadIssues()
})

onMounted(() => {
  loadSoftwares()
  loadData()
  connectWS()
})

onUnmounted(() => {
  ws.value?.close()
})
</script>
