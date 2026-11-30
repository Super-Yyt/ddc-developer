<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-2">
      <h1 class="text-3xl font-bold tracking-tight">Dynamic</h1>
      <p class="text-muted-foreground">动态内容管理模块</p>
      <p v-if="loadError" class="text-sm text-destructive">{{ loadError }}</p>
    </div>

    <div class="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ t('dashboard.dynamic.softwareCount') }}</CardTitle>
          <Package class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stats.software_count }}</div>
          <p class="text-xs text-muted-foreground mt-1">已注册软件</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">版本总数</CardTitle>
          <Tag class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stats.version_count }}</div>
          <p class="text-xs text-muted-foreground mt-1">已发布版本</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ t('dashboard.dynamic.downloads') }}</CardTitle>
          <Download class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ formatNumber(stats.download_count) }}</div>
          <p class="text-xs text-muted-foreground mt-1">累计下载</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">存储配置</CardTitle>
          <HardDriveIcon class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stats.storage_count }}</div>
          <p class="text-xs text-muted-foreground mt-1">存储后端</p>
        </CardContent>
      </Card>
    </div>

    <!-- 最近版本 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <div>
            <CardTitle>{{ t('dashboard.dynamic.recentVersions') }}</CardTitle>
            <CardDescription>{{ t('dashboard.dynamic.recentVersionsDescription') }}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="flex justify-center py-8">
          <Loader2 class="h-6 w-6 animate-spin" />
        </div>
        <div v-else-if="recentVersions.length === 0" class="text-center py-8 text-muted-foreground">
          暂无版本记录
        </div>
        <div v-else class="space-y-4">
          <div v-for="version in recentVersions" :key="version.id" class="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
            <div class="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Package class="h-5 w-5 text-primary" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span class="font-medium text-sm">{{ version.software_name }}</span>
                <Badge :variant="getVersionBadgeVariant(version.version_type)">{{ version.version }}</Badge>
                <Badge :variant="getStatusVariant(version.status)">{{ getStatusName(version.status) }}</Badge>
              </div>
              <p class="text-sm text-foreground">{{ version.title }}</p>
              <div class="flex items-center gap-4 mt-2">
                <span class="text-xs text-muted-foreground">{{ formatDate(version.published_at || version.created_at) }}</span>
                <span v-if="version.file_size" class="text-xs text-muted-foreground">{{ formatFileSize(version.file_size) }}</span>
                <span v-if="version.download_count" class="text-xs text-muted-foreground flex items-center gap-1">
                  <Download class="h-3 w-3" />{{ version.download_count }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Package, Tag, Download, HardDriveIcon, Loader2 } from 'lucide-vue-next'
import { softwareApi, storageApi } from '@/api/distribute'

const { t } = useI18n()
const loading = ref(true)
const stats = ref({
  software_count: 0,
  version_count: 0,
  download_count: 0,
  storage_count: 0,
})

const recentVersions = ref<any[]>([])
const loadError = ref('')

async function loadStats() {
  loading.value = true
  loadError.value = ''
  try {
    const [softwaresRes, storagesRes] = await Promise.all([
      softwareApi.list(),
      storageApi.list(),
    ])
    
    const softwares = softwaresRes.data
    const storages = storagesRes.data
    
    stats.value.software_count = softwares.length
    stats.value.storage_count = storages.length
    
    // 获取所有版本：并发请求，避免 N 个软件串行阻塞首屏；单个失败不影响整体
    let allVersions: any[] = []
    let totalDownloads = 0
    let failedCount = 0
    
    const versionsResults = await Promise.allSettled(softwares.map(s => softwareApi.versions(s.id)))
    versionsResults.forEach((result, idx) => {
      if (result.status === 'rejected') {
        failedCount++
        return
      }
      const software = softwares[idx]
      if (!software) return
      const versions = result.value.data
      allVersions = allVersions.concat(versions.map((v: any) => ({
        ...v,
        software_name: software.name,
      })))
      totalDownloads += versions.reduce((sum: number, v: any) => sum + (v.download_count || 0), 0)
    })
    if (failedCount > 0) loadError.value = `${failedCount} 个软件的版本加载失败，统计可能不完整`
    
    stats.value.version_count = allVersions.length
    stats.value.download_count = totalDownloads
    
    // 按时间排序，取最近 5 条
    recentVersions.value = allVersions
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
  } catch (e: any) {
    const d = e.response?.data
    loadError.value = '加载概览失败: ' + (d?.error || d?.detail || (d && typeof d === 'object' ? JSON.stringify(d) : e.message))
  } finally {
    loading.value = false
  }
}

function formatNumber(num: number) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getVersionBadgeVariant(type: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const map: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    major: 'destructive',
    minor: 'default',
    patch: 'secondary',
  }
  return map[type] || 'secondary'
}

function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const map: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    released: 'default',
    testing: 'outline',
    draft: 'secondary',
    deprecated: 'destructive',
  }
  return map[status] || 'secondary'
}

function getStatusName(status: string) {
  const key = `dashboard.dynamic.statuses.${status}`
  const translated = t(key)
  return translated === key ? status : translated
}

onMounted(loadStats)
</script>
