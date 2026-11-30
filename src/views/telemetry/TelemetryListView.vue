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
        <div v-else-if="wsUnavailable" class="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/30">
          <span class="inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          实时推送不可用
          <button type="button" class="underline underline-offset-2 hover:text-foreground" @click="retryWS">重连</button>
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
        <p v-if="softwaresError" class="mt-3 text-xs text-destructive">软件列表加载失败：{{ softwaresError }}</p>
      </CardContent>
    </Card>

    <Tabs v-model="activeTab" class="space-y-4">
      <TabsList>
        <TabsTrigger value="monitor">实时监控</TabsTrigger>
        <TabsTrigger value="issues">问题追踪</TabsTrigger>
        <TabsTrigger value="data">原始数据</TabsTrigger>
        <TabsTrigger value="stats">统计分析</TabsTrigger>
        <Button variant="outline" size="sm" as-child class="ml-2 gap-1.5">
          <router-link :to="{ name: 'telemetry-widgets', query: { software: filters.software && filters.software !== 'all' ? filters.software : undefined } }">
            <Puzzle class="w-4 h-4" />
            自定义卡片
          </router-link>
        </Button>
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
              <div class="text-2xl font-bold">{{ totalItems }}</div>
              <p class="text-xs text-muted-foreground">数据库累计总量</p>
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
          <div v-if="issuesError" class="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>加载异常聚类失败：{{ issuesError }}</span>
            <Button size="sm" variant="outline" @click="loadIssues">重试</Button>
          </div>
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
          <div v-if="issues.length === 0 && !loading && !issuesError" class="text-center py-12 text-muted-foreground">
            未发现异常聚类
          </div>
        </div>
      </TabsContent>

      <!-- 原始数据面板 -->
      <TabsContent value="data" class="space-y-4">
        <Card>
          <CardContent class="p-0">
            <div v-if="dataError" class="flex items-center justify-between gap-3 px-4 py-3 text-sm text-destructive bg-destructive/10 border-b">
              <span>加载遥测数据失败：{{ dataError }}</span>
              <Button size="sm" variant="outline" @click="loadData">重试</Button>
            </div>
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
                  <tr v-else-if="telemetryData.length === 0 && !dataError" class="bg-background">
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
            <!-- 分页控件 -->
            <div class="flex items-center justify-between px-4 py-3 border-t text-xs text-muted-foreground">
              <div>共 {{ totalItems }} 条，第 {{ currentPage }} / {{ totalPages || 1 }} 页</div>
              <div class="flex gap-2">
                <Button size="sm" variant="outline" :disabled="currentPage <= 1" @click="goToPage(currentPage - 1)">上一页</Button>
                <Button size="sm" variant="outline" :disabled="!hasNextPage" @click="goToPage(currentPage + 1)">下一页</Button>
              </div>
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
          <div v-else-if="statsError" class="flex flex-col items-center justify-center gap-3 py-12 text-sm text-destructive">
            <span>加载统计数据失败：{{ statsError }}</span>
            <Button size="sm" variant="outline" @click="loadStats">重试</Button>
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
          <Button @click="handleSaveDefinition" :disabled="savingDefinition">{{ savingDefinition ? '保存中...' : '保存配置' }}</Button>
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
              <div v-else-if="issueLogsError" class="p-8 text-center text-sm text-destructive">加载日志失败：{{ issueLogsError }}</div>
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
import { telemetryApi, unwrapList, type TelemetryData } from '@/api/telemetry'
import { buildWsUrl } from '@/lib/ws'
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
import { 
  RefreshCcw, Activity, Trash2, AlertCircle, 
  BarChart3, LineChart, History, Terminal, Plus, User
} from 'lucide-vue-next'

const loading = ref(false)
const statsLoading = ref(false)
// 各数据区的错误状态（请求失败时提示用户，而不是显示成"暂无数据"）
const dataError = ref<string | null>(null)
const statsError = ref<string | null>(null)
const issuesError = ref<string | null>(null)
const softwaresError = ref<string | null>(null)
const issueLogsError = ref<string | null>(null)
// 请求序号：快速切换筛选/问题时丢弃过期响应，避免旧响应覆盖新响应
let dataSeq = 0
let statsSeq = 0
let issuesSeq = 0
let issueLogsSeq = 0
const telemetryData = ref<TelemetryData[]>([])
// 分页状态：后端已开启分页，避免一次性拉取海量数据导致前端卡死
const currentPage = ref(1)
const pageSize = ref(20)
const totalItems = ref(0)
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

const totalPages = computed(() => pageSize.value > 0 ? Math.ceil(totalItems.value / pageSize.value) : 1)
const hasNextPage = computed(() => currentPage.value * pageSize.value < totalItems.value)

const canEdit = computed(() => {
  if (filters.value.software === 'all') return false
  const sw = softwares.value.find(s => String(s.id) === String(filters.value.software))
  if (!sw) return false
  return ['owner', 'admin', 'developer'].includes(sw.role)
})

// --- WebSocket 处理 ---
// 重连定时器与停止标志：组件卸载后必须停止重连，否则会留下永不关闭的后台连接
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let wsStopped = false
// 连续失败计数：指数退避（5s→10s→20s…，上限 60s），达到上限后停止重连并提示用户
const WS_MAX_ATTEMPTS = 8
let wsAttempts = 0
const wsUnavailable = ref(false)
function connectWS() {
  wsStopped = false
  const token = localStorage.getItem('access_token')
  if (!token) return
  wsUnavailable.value = false

  // 地址统一从 API 地址派生（生产为 wss://<api-host>/api/ws/telemetry/）；本地开发回退到页面 origin 走 vite 代理。
  // 之前用 window.location.host 拼接，生产环境连的是静态站域名，WebSocket 从未连通过。
  const wsUrl = `${buildWsUrl('/ws/telemetry/')}?token=${encodeURIComponent(token)}`
  const socket = new WebSocket(wsUrl)
  ws.value = socket

  socket.onopen = () => {
    connected.value = true
    wsAttempts = 0
  }
  
  ws.value.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      if (data.type === 'telemetry') {
        // 只有当符合当前过滤器条件时，才实时添加到列表
        const item = data.data
        const matchSoftware = filters.value.software === 'all' || String(item.software) === String(filters.value.software)
        const matchType = filters.value.data_type === 'all' || item.data_type === filters.value.data_type
        const matchVersion = filters.value.version === 'all' || String(item.version) === String(filters.value.version)
        const matchEnvironment = filters.value.environment === 'all' || String(item.environment) === String(filters.value.environment)
        
        // 仅在第 1 页时插入，避免把新数据混进其他页码的分页结果
        if (matchSoftware && matchType && matchVersion && matchEnvironment && currentPage.value === 1) {
          telemetryData.value.unshift(item)
          totalItems.value += 1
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
  
  ws.value.onclose = () => {
    connected.value = false
    // 组件已卸载，或该连接已被更新的连接替换：不再重连
    if (wsStopped || ws.value !== socket) return
    wsAttempts += 1
    if (wsAttempts >= WS_MAX_ATTEMPTS) {
      wsUnavailable.value = true
      return
    }
    const delay = Math.min(5000 * 2 ** (wsAttempts - 1), 60000)
    reconnectTimer = setTimeout(connectWS, delay)
  }

  // onerror 之后必然触发 onclose，重连策略统一在 onclose 处理
  ws.value.onerror = () => {
    console.warn('[telemetry] WebSocket 连接失败，将按退避策略重连')
  }
}

function retryWS() {
  wsAttempts = 0
  connectWS()
}

// --- 数据加载 ---
// 统一提取后端错误文案：error / detail / 整个响应对象 / Error.message
function getErrMsg(e: unknown): string {
  const resp = (e as any)?.response?.data
  if (resp && typeof resp === 'object') {
    if (resp.error) return typeof resp.error === 'string' ? resp.error : JSON.stringify(resp.error)
    if (resp.detail) return typeof resp.detail === 'string' ? resp.detail : JSON.stringify(resp.detail)
    try { return JSON.stringify(resp) } catch { /* 忽略序列化失败 */ }
  }
  return e instanceof Error ? e.message : String(e)
}

async function loadSoftwares() {
  try {
    const res = await softwareApi.list()
    softwares.value = res.data
    softwaresError.value = null
  } catch (e) {
    softwaresError.value = getErrMsg(e)
  }
}

async function loadData() {
  const seq = ++dataSeq
  loading.value = true
  dataError.value = null
  try {
    const params: any = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    if (filters.value.software !== 'all') params.software = filters.value.software
    if (filters.value.data_type !== 'all') params.data_type = filters.value.data_type
    if (filters.value.version !== 'all') params.version = filters.value.version
    if (filters.value.environment !== 'all') params.environment = filters.value.environment

    const res = await telemetryApi.list(params)
    // 过期响应（用户已切换筛选/页码）：丢弃
    if (seq !== dataSeq) return
    const payload = res.data as any
    // 兼容分页对象 {count,next,previous,results} 与数组两种格式
    telemetryData.value = Array.isArray(payload) ? payload : (payload.results ?? [])
    totalItems.value = Array.isArray(payload) ? payload.length : (payload.count ?? 0)

    // 如果选择了软件，异步加载该软件的所有可用版本和环境
    if (filters.value.software !== 'all' && (availableVersions.value.length === 0 || availableEnvironments.value.length === 0)) {
      updateFilterOptions()
    }
  } catch (e) {
    if (seq === dataSeq) dataError.value = getErrMsg(e)
  } finally {
    if (seq === dataSeq) loading.value = false
  }
}

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  selectedIds.value = []
  loadData()
}

async function updateFilterOptions() {
  if (filters.value.software === 'all') return
  try {
    // 复用 stats 接口的 version_distribution / environment_distribution，
    // 避免再拉取一次列表数据（原 limit:1000 在数据量大时会卡死前端）
    const res = await telemetryApi.stats(filters.value.software)
    const s = (res.data as any) || {}
    availableVersions.value = (s.version_distribution || [])
      .map((v: any) => v.version)
      .filter(Boolean)
      .sort()
    availableEnvironments.value = (s.environment_distribution || [])
      .map((v: any) => v.environment)
      .filter(Boolean)
      .sort()
  } catch (e) {
    console.error('加载过滤选项失败', e)
  }
}

async function loadStats() {
  if (filters.value.software === 'all') return
  const seq = ++statsSeq
  statsLoading.value = true
  statsError.value = null
  try {
    const statParams: any = {}
    if (filters.value.version !== 'all') statParams.version = filters.value.version
    if (filters.value.environment !== 'all') statParams.environment = filters.value.environment
    if (filters.value.data_type !== 'all') statParams.data_type = filters.value.data_type

    const res = await telemetryApi.stats(filters.value.software, statParams)
    if (seq !== statsSeq) return
    stats.value = res.data
    // 同时加载定义列表
    const defRes = await telemetryApi.definitions.list({ software: filters.value.software })
    if (seq !== statsSeq) return
    definitions.value = unwrapList(defRes.data as any)
  } catch (e) {
    if (seq === statsSeq) statsError.value = getErrMsg(e)
  } finally {
    if (seq === statsSeq) statsLoading.value = false
  }
}

async function loadIssues() {
  if (filters.value.software === 'all') return
  const seq = ++issuesSeq
  loading.value = true
  issuesError.value = null
  try {
    const res = await telemetryApi.issues.list({ software: filters.value.software })
    if (seq !== issuesSeq) return
    issues.value = unwrapList(res.data as any)
  } catch (e) {
    if (seq === issuesSeq) issuesError.value = getErrMsg(e)
  } finally {
    if (seq === issuesSeq) loading.value = false
  }
}

async function viewIssueDetail(issue: any) {
  selectedIssue.value = issue
  // 清空上一次问题的日志，避免加载期间显示串台的旧日志
  issueLogs.value = []
  issueLogsError.value = null
  const seq = ++issueLogsSeq
  loadingIssueLogs.value = true
  try {
    const res = await telemetryApi.issues.logs(issue.id)
    if (seq !== issueLogsSeq) return
    issueLogs.value = res.data
  } catch (e) {
    if (seq === issueLogsSeq) issueLogsError.value = getErrMsg(e)
  } finally {
    if (seq === issueLogsSeq) loadingIssueLogs.value = false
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

// 保存指标定义进行中：禁用保存按钮，防止重复提交
const savingDefinition = ref(false)

async function handleSaveDefinition() {
  if (filters.value.software === 'all') return
  if (savingDefinition.value) return
  if (!definitionForm.value.label.trim()) {
    alert('请填写指标名称')
    return
  }
  if (!definitionForm.value.field_path.trim()) {
    alert('请填写 JSON 字段路径')
    return
  }
  savingDefinition.value = true
  try {
    const payload = {
      ...definitionForm.value,
      label: definitionForm.value.label.trim(),
      field_path: definitionForm.value.field_path.trim(),
      software: filters.value.software
    }
    if (editingDefinition.value) {
      // 当前 UI 未提供编辑入口（editingDefinition 仅在 openCreateDefinition 置 null），分支保留以备后续接入编辑功能
      await telemetryApi.definitions.update(editingDefinition.value.id, payload)
    } else {
      await telemetryApi.definitions.create(payload)
    }
    showDefinitionDialog.value = false
    loadStats()
  } catch (error) {
    alert('保存失败：' + getErrMsg(error))
  } finally {
    savingDefinition.value = false
  }
}

async function handleDeleteDefinition(id: number) {
  if (!confirm('确定删除此指标定义吗？')) return
  try {
    await telemetryApi.definitions.delete(id)
    loadStats()
  } catch (error) {
    alert('删除失败：' + getErrMsg(error))
  }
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
  // 过滤条件变化时回到第一页，避免请求不存在的页码
  currentPage.value = 1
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
  wsStopped = true
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  ws.value?.close()
})
</script>
