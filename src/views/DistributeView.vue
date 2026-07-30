<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-2">
      <h1 class="text-3xl font-bold tracking-tight">更新分发</h1>
      <p class="text-muted-foreground">管理软件版本、发布更新和分发渠道</p>
    </div>

    <!-- 统计卡片 -->
    <div class="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">软件总数</CardTitle>
          <Package class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">6</div>
          <p class="text-xs text-muted-foreground mt-1">已注册软件</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">活跃版本</CardTitle>
          <GitBranch class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">18</div>
          <p class="text-xs text-muted-foreground mt-1">当前可用版本</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">总下载量</CardTitle>
          <Download class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">45.2K</div>
          <p class="text-xs text-muted-foreground mt-1">累计下载次数</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">分发渠道</CardTitle>
          <Globe class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">4</div>
          <p class="text-xs text-muted-foreground mt-1">已配置渠道</p>
        </CardContent>
      </Card>
    </div>

    <!-- 软件列表 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <div>
            <CardTitle>软件列表</CardTitle>
            <CardDescription>管理你的软件和版本发布</CardDescription>
          </div>
          <Button size="sm">
            <Plus class="mr-2 h-4 w-4" />添加软件
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div class="rounded-md border">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b bg-muted/50">
                <th class="text-left p-3 font-medium">软件名称</th>
                <th class="text-left p-3 font-medium">最新版本</th>
                <th class="text-left p-3 font-medium">平台</th>
                <th class="text-left p-3 font-medium">下载量</th>
                <th class="text-left p-3 font-medium">更新时间</th>
                <th class="text-left p-3 font-medium">状态</th>
                <th class="text-right p-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in apps" :key="app.id" class="border-b last:border-0 hover:bg-muted/30 transition-colors">
                <td class="p-3">
                  <div class="flex items-center gap-3">
                    <div class="h-8 w-8 rounded bg-primary/10 flex items-center justify-center">
                      <component :is="app.icon" class="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p class="font-medium">{{ app.name }}</p>
                      <p class="text-xs text-muted-foreground">{{ app.description }}</p>
                    </div>
                  </div>
                </td>
                <td class="p-3">
                  <code class="text-xs bg-muted px-1.5 py-0.5 rounded">v{{ app.version }}</code>
                </td>
                <td class="p-3">
                  <div class="flex gap-1">
                    <span v-for="p in app.platforms" :key="p" class="text-xs px-1.5 py-0.5 rounded bg-muted">{{ p }}</span>
                  </div>
                </td>
                <td class="p-3 text-muted-foreground">{{ app.downloads }}</td>
                <td class="p-3 text-muted-foreground">{{ app.updatedAt }}</td>
                <td class="p-3">
                  <span :class="['text-xs font-medium px-2 py-0.5 rounded-full', app.status === '稳定' ? 'bg-green-100 text-green-700' : app.status === '测试' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700']">
                    {{ app.status }}
                  </span>
                </td>
                <td class="p-3 text-right">
                  <Button variant="ghost" size="sm">管理</Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- 分发渠道 -->
    <Card>
      <CardHeader>
        <CardTitle>分发渠道</CardTitle>
        <CardDescription>配置软件的分发和更新通道</CardDescription>
      </CardHeader>
      <CardContent>
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div v-for="channel in channels" :key="channel.name" class="rounded-lg border p-4 hover:shadow-sm transition-shadow">
            <div class="flex items-center gap-3 mb-3">
              <component :is="channel.icon" class="h-5 w-5 text-primary" />
              <span class="font-medium text-sm">{{ channel.name }}</span>
            </div>
            <p class="text-xs text-muted-foreground mb-3">{{ channel.description }}</p>
            <div class="flex items-center justify-between">
              <span class="text-xs text-muted-foreground">{{ channel.apps }} 个软件</span>
              <span :class="['h-2 w-2 rounded-full', channel.active ? 'bg-green-500' : 'bg-gray-300']" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 最近发布 -->
    <Card>
      <CardHeader>
        <CardTitle>最近发布</CardTitle>
        <CardDescription>版本发布记录</CardDescription>
      </CardHeader>
      <CardContent>
        <div class="space-y-4">
          <div v-for="release in releases" :key="release.id" class="flex items-start gap-4">
            <div class="mt-1">
              <div class="h-8 w-8 rounded-full flex items-center justify-center" :class="release.type === 'major' ? 'bg-red-100' : release.type === 'minor' ? 'bg-blue-100' : 'bg-green-100'">
                <ArrowUp :class="['h-4 w-4', release.type === 'major' ? 'text-red-600' : release.type === 'minor' ? 'text-blue-600' : 'text-green-600']" />
              </div>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <span class="font-medium text-sm">{{ release.appName }}</span>
                <code class="text-xs bg-muted px-1.5 py-0.5 rounded">v{{ release.version }}</code>
                <span :class="['text-xs px-1.5 py-0.5 rounded', release.type === 'major' ? 'bg-red-100 text-red-700' : release.type === 'minor' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700']">
                  {{ release.type === 'major' ? '主版本' : release.type === 'minor' ? '次版本' : '补丁' }}
                </span>
              </div>
              <p class="text-sm text-muted-foreground">{{ release.notes }}</p>
              <p class="text-xs text-muted-foreground mt-1">{{ release.time }}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Package, GitBranch, Download, Globe, Plus, ArrowUp,
  Monitor, Smartphone, Terminal, Cpu, Cloud, HardDrive, Server,
  FlaskConical, Moon, Building2,
} from 'lucide-vue-next'

const apps = [
  { id: 1, name: 'DevStudio', description: '集成开发环境', version: '3.2.1', platforms: ['Windows', 'macOS', 'Linux'], downloads: '12.5K', updatedAt: '2 小时前', status: '稳定', icon: Monitor },
  { id: 2, name: 'CloudSync', description: '云端同步工具', version: '1.8.0', platforms: ['Windows', 'macOS'], downloads: '8.3K', updatedAt: '昨天', status: '稳定', icon: Cloud },
  { id: 3, name: 'TermX', description: '增强终端模拟器', version: '2.1.0-beta', platforms: ['Linux', 'macOS'], downloads: '5.1K', updatedAt: '3 天前', status: '测试', icon: Terminal },
  { id: 4, name: 'SysMonitor', description: '系统监控面板', version: '1.0.5', platforms: ['Windows', 'Linux'], downloads: '3.8K', updatedAt: '1 周前', status: '稳定', icon: Cpu },
  { id: 5, name: 'PocketDev', description: '移动端开发助手', version: '0.9.2', platforms: ['Android', 'iOS'], downloads: '9.7K', updatedAt: '2 周前', status: '测试', icon: Smartphone },
  { id: 6, name: 'DataVault', description: '本地数据库管理', version: '2.3.0', platforms: ['Windows', 'macOS', 'Linux'], downloads: '5.8K', updatedAt: '1 月前', status: '稳定', icon: HardDrive },
]

const channels = [
  { name: '稳定通道', description: '经过完整测试的正式版本', apps: 4, active: true, icon: Server },
  { name: '测试通道', description: '新功能预览和测试版本', apps: 2, active: true, icon: FlaskConical },
  { name: '夜间构建', description: '每日自动构建的最新版本', apps: 3, active: true, icon: Moon },
  { name: '企业内网', description: '内网私有化部署分发', apps: 1, active: false, icon: Building2 },
]

const releases = [
  { id: 1, appName: 'DevStudio', version: '3.2.1', type: 'patch' as const, notes: '修复了代码格式化在特定场景下的崩溃问题', time: '2 小时前' },
  { id: 2, appName: 'CloudSync', version: '1.8.0', type: 'minor' as const, notes: '新增增量同步功能，支持选择性文件同步', time: '昨天' },
  { id: 3, appName: 'TermX', version: '2.1.0-beta', type: 'major' as const, notes: '全新 UI 重构，支持分屏和标签页', time: '3 天前' },
  { id: 4, appName: 'SysMonitor', version: '1.0.5', type: 'patch' as const, notes: '优化内存占用，修复 CPU 温度显示异常', time: '1 周前' },
]
</script>
