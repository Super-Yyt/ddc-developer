<template>
  <div class="space-y-6">
    <!-- 面包屑 -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground">
      <span class="cursor-pointer hover:text-foreground" @click="$router.push('/dashboard/distribute/softwares')">软件管理</span>
      <ChevronRight class="h-4 w-4" />
      <span class="cursor-pointer hover:text-foreground" @click="$router.push(`/dashboard/distribute/softwares/${softwareId}`)">{{ software?.name }}</span>
      <ChevronRight class="h-4 w-4" />
      <span>版本管理</span>
    </div>

    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">版本管理</h1>
        <p class="text-muted-foreground">管理 {{ software?.name }} 的版本发布</p>
      </div>
      <div class="flex items-center gap-2">
        <Button variant="outline" @click="openAccelDialog" title="配置下载地址的前缀替换规则：分发给用户的下载链接（更新 API / 应用商店）会自动改写">
          <Zap class="mr-2 h-4 w-4" />加速源
          <Badge v-if="activeAccelCount" variant="secondary" class="ml-2 px-1.5">{{ activeAccelCount }}</Badge>
        </Button>
        <Button @click="openCreateDialog">
          <Plus class="mr-2 h-4 w-4" />发布新版本
        </Button>
      </div>
    </div>

    <!-- 版本列表 -->
    <Card>
      <CardHeader>
        <CardTitle>版本列表</CardTitle>
        <CardDescription>共 {{ versions.length }} 个版本</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="flex justify-center py-8">
          <Loader2 class="h-8 w-8 animate-spin text-primary" />
        </div>
        <div v-else-if="versions.length === 0" class="text-center py-8 text-muted-foreground">
          <GitBranch class="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>还没有版本，点击上方按钮发布</p>
        </div>
        <div v-else class="space-y-4">
          <div v-for="version in versions" :key="version.id" class="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
            <div class="mt-1">
              <div class="h-10 w-10 rounded-full flex items-center justify-center" :class="getVersionTypeClass(version.version_type)">
                <Tag class="h-5 w-5" :class="getVersionTypeIconClass(version.version_type)" />
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <span class="font-semibold">v{{ version.version }}</span>
                <Badge :variant="getStatusVariant(version.status)">{{ getStatusText(version.status) }}</Badge>
                <Badge v-if="version.channel_name" variant="outline">{{ version.channel_name }}</Badge>
                <Badge v-if="version.target_os && !version.assets?.length" variant="secondary">{{ version.target_os }}</Badge>
                <Badge v-if="version.target_arch && !version.assets?.length" variant="secondary">{{ version.target_arch }}</Badge>
                <Badge v-if="version.is_ab_test" variant="secondary">AB测试</Badge>
                <Badge v-if="version.assets?.length" variant="secondary">{{ version.assets.length }} 个平台资源</Badge>
              </div>
              <p class="text-sm text-muted-foreground mb-2">{{ version.title }}</p>
              <div class="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span class="flex items-center gap-1"><Download class="h-3 w-3" />{{ version.download_count }} 次下载</span>
                <span v-if="version.file_size">{{ formatFileSize(version.file_size) }}</span>
                <span>{{ formatDate(version.created_at) }}</span>
              </div>
              <div v-if="version.direct_download_url" class="mt-2">
                <code class="text-xs bg-muted px-2 py-1 rounded block truncate max-w-full">{{ version.direct_download_url }}</code>
              </div>
              <!-- 多平台资源列表 -->
              <div v-if="version.assets?.length" class="mt-2 space-y-1">
                <div v-for="asset in version.assets" :key="asset.id || `${asset.os}-${asset.arch}`" class="flex items-center gap-2 text-xs">
                  <Badge variant="outline" class="text-xs font-normal">{{ asset.os || '-' }}</Badge>
                  <Badge variant="outline" class="text-xs font-normal">{{ asset.arch || '-' }}</Badge>
                  <code class="bg-muted px-2 py-0.5 rounded truncate max-w-[300px]">{{ asset.download_url }}</code>
                  <span v-if="asset.file_size" class="text-muted-foreground flex-shrink-0">{{ formatFileSize(asset.file_size) }}</span>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
              <Button v-if="version.status === 'draft'" size="sm" :disabled="publishingId === version.id" @click="publishVersion(version.id)">
                <Loader2 v-if="publishingId === version.id" class="mr-2 h-4 w-4 animate-spin" />
                <Rocket v-else class="mr-2 h-4 w-4" />发布
              </Button>
              <Button v-if="version.status === 'released'" variant="outline" size="sm" @click="showGrayDialog(version)">
                <Percent class="mr-2 h-4 w-4" />灰度
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon" class="h-8 w-8">
                    <MoreVertical class="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="openEditDialog(version)">
                    <Edit class="mr-2 h-4 w-4" />编辑
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="copyDownloadUrl(version.direct_download_url)">
                    <Link class="mr-2 h-4 w-4" />复制链接
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem v-if="version.status === 'released'" class="text-destructive" @click="deprecateVersion(version.id)">
                    <Archive class="mr-2 h-4 w-4" />废弃
                  </DropdownMenuItem>
                  <DropdownMenuItem class="text-destructive" @click="deleteVersion(version.id)">
                    <Trash2 class="mr-2 h-4 w-4" />删除
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 创建/编辑版本对话框 -->
    <DialogRoot :open="dialogOpen" @update:open="onDialogOpenChange">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent
          class="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[90vh] overflow-y-auto"
          @interact-outside.prevent
          @escape-key-down.prevent
        >
          <DialogHeader>
            <DialogTitle>{{ editingVersion ? '编辑版本' : '发布新版本' }}</DialogTitle>
            <DialogDescription>填写版本信息和下载链接</DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>版本号 *</Label>
                <Input v-model="form.version" placeholder="例如：1.0.0" />
              </div>
              <div class="space-y-2">
                <Label>版本代码 *</Label>
                <Input v-model.number="form.version_code" type="number" placeholder="例如：100" />
                <p class="text-xs text-muted-foreground">用于版本比较的数字</p>
              </div>
            </div>
            <div class="space-y-2">
              <Label>版本类型</Label>
              <div class="flex gap-2">
                <Button v-for="type in versionTypes" :key="type" :variant="form.version_type === type ? 'default' : 'outline'" size="sm" @click="form.version_type = type">
                  {{ type === 'major' ? '主版本' : type === 'minor' ? '次版本' : '补丁' }}
                </Button>
              </div>
            </div>
            <div class="space-y-2">
              <Label>发布渠道 *</Label>
              <div class="flex flex-wrap gap-3">
                <label v-for="ch in channels" :key="ch.id" class="flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer hover:bg-muted/50 transition-colors" :class="form.channels.includes(ch.id) ? 'border-primary bg-primary/5' : 'border-input'">
                  <input type="checkbox" :value="ch.id" v-model="form.channels" class="h-4 w-4" />
                  <span class="text-sm">{{ ch.name }} ({{ getChannelTypeName(ch.channel_type) }})</span>
                </label>
              </div>
              <p v-if="channels.length === 0" class="text-xs text-destructive">请先创建渠道</p>
            </div>
            <div class="space-y-2">
              <Label>发布标题 *</Label>
              <Input v-model="form.title" placeholder="例如：v1.0.0 正式发布" />
            </div>
            <div class="space-y-2">
              <Label>更新日志</Label>
              <Textarea v-model="form.release_notes" placeholder="详细描述本次更新的内容..." rows="4" />
            </div>
            <div class="border-t pt-4">
              <h4 class="font-medium mb-3">目标平台</h4>
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>目标操作系统</Label>
                  <Input v-model="form.target_os" placeholder="例如：win10, win11, linux-ubuntu" />
                  <p class="text-xs text-muted-foreground">多个用逗号分隔，如：win10,win11,linux</p>
                </div>
                <div class="space-y-2">
                  <Label>目标架构</Label>
                  <Input v-model="form.target_arch" placeholder="例如：x64, arm64" />
                  <p class="text-xs text-muted-foreground">多个用逗号分隔</p>
                </div>
              </div>
            </div>
            <div class="border-t pt-4">
              <div class="flex items-center justify-between mb-3">
                <h4 class="font-medium">下载配置</h4>
                <div class="flex gap-2">
                  <Button type="button" variant="outline" size="sm" @click="activeAssetIndex = -1; showGithubReleaseSelector = true">
                    <Github class="mr-2 h-4 w-4" />GitHub Release
                  </Button>
                  <Button type="button" variant="outline" size="sm" @click="activeAssetIndex = -1; showStorageFileSelector = true">
                    <HardDrive class="mr-2 h-4 w-4" />从存储选择
                  </Button>
                </div>
              </div>
              <div class="space-y-4">
                <div class="space-y-2">
                  <Label>直接下载链接 <span v-if="!(form.storage && form.file_path)">*</span></Label>
                  <Input v-model="form.direct_download_url" :placeholder="formStorageIsRuntimeSigned ? '私有存储无需填写' : 'https://example.com/download/v1.0.0.zip'" />
                  <p class="text-xs text-muted-foreground">填写完整的下载 URL，或点击上方按钮从存储选择文件</p>
                  <p v-if="form.storage && form.file_path" class="text-xs text-muted-foreground">已关联存储文件：{{ formStorage?.name || form.storage }} / {{ form.file_path }} · {{ linkTypeLabel(formStorage) }}</p>
                </div>
                <div class="grid grid-cols-2 gap-4">
                  <div class="space-y-2">
                    <Label>文件大小 (字节)</Label>
                    <Input v-model.number="form.file_size" type="number" placeholder="例如：10485760" />
                  </div>
                  <div class="space-y-2">
                    <Label>文件哈希 (SHA256)</Label>
                    <Input v-model="form.file_hash" placeholder="可选，用于校验" />
                  </div>
                </div>
              </div>
            </div>
            <!-- 平台资源 -->
            <div class="border-t pt-4">
              <div class="flex items-center justify-between mb-3">
                <h4 class="font-medium">平台资源</h4>
                <Button type="button" variant="outline" size="sm" @click="addAsset">
                  <Plus class="mr-2 h-4 w-4" />添加资源
                </Button>
              </div>
              <p class="text-xs text-muted-foreground mb-3">为不同平台/架构提供独立的下载资源，如不填写则使用上方通用下载链接。</p>
              <div v-if="form.assets.length === 0" class="text-center py-4 text-muted-foreground text-sm border border-dashed rounded-lg">
                暂无平台资源，点击上方按钮添加
              </div>
              <div v-else class="space-y-3">
                <div v-for="(asset, index) in form.assets" :key="index" class="p-3 border rounded-lg space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-medium">资源 #{{ index + 1 }}</span>
                    <div class="flex items-center gap-1">
                      <Button type="button" variant="ghost" size="icon" class="h-7 w-7" title="从存储选择" @click="openStorageForAsset(index)">
                        <HardDrive class="h-3.5 w-3.5" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" class="h-7 w-7" title="从 GitHub Release 选择" @click="openGithubForAsset(index)">
                        <Github class="h-3.5 w-3.5" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" class="h-7 w-7 text-destructive" @click="removeAsset(index)">
                        <Trash2 class="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div class="space-y-1">
                      <Label class="text-xs">操作系统 (os)</Label>
                      <Input v-model="asset.os" placeholder="windows" />
                    </div>
                    <div class="space-y-1">
                      <Label class="text-xs">架构 (arch)</Label>
                      <Input v-model="asset.arch" placeholder="x64" />
                    </div>
                  </div>
                  <div class="space-y-1">
                    <Label class="text-xs">下载链接</Label>
                    <Input v-model="asset.download_url" placeholder="https://example.com/download/app-windows-x64.zip" />
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div class="space-y-1">
                      <Label class="text-xs">文件大小 (字节)</Label>
                      <Input v-model.number="asset.file_size" type="number" placeholder="例如：10485760" />
                    </div>
                    <div class="space-y-1">
                      <Label class="text-xs">文件哈希 (SHA256)</Label>
                      <Input v-model="asset.file_hash" placeholder="可选" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" @click="closeDialog">取消</Button>
            <Button :disabled="submitting" @click="submitForm">
              <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
              {{ editingVersion ? '保存' : '创建' }}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <!-- 灰度配置对话框 -->
    <DialogRoot :open="!!grayVersion" @update:open="(v) => { if (!v) grayVersion = null }">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent class="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg">
          <DialogHeader>
            <DialogTitle>灰度发布配置</DialogTitle>
            <DialogDescription>设置版本灰度发布比例</DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div class="space-y-2">
              <Label>灰度百分比: {{ grayForm.percentage }}%</Label>
              <input type="range" v-model.number="grayForm.percentage" min="0" max="100" step="1" class="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer" />
              <p class="text-xs text-muted-foreground">
                {{ grayForm.percentage === 0 ? '不发布' : grayForm.percentage === 100 ? '全量发布' : `仅 ${grayForm.percentage}% 的用户会收到更新` }}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" @click="grayVersion = null">取消</Button>
            <Button :disabled="graySubmitting" @click="submitGray">
              <Loader2 v-if="graySubmitting" class="mr-2 h-4 w-4 animate-spin" />
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <!-- 存储文件选择对话框 -->
    <DialogRoot :open="showStorageFileSelector" @update:open="(v) => { if (!v) closeStorageSelector() }">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-[110] bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent class="fixed left-[50%] top-[50%] z-[111] grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[80vh] overflow-y-auto" @interact-outside.prevent @open-auto-focus.prevent>
          <DialogHeader>
            <DialogTitle>从存储选择文件</DialogTitle>
            <DialogDescription>选择存储后端和文件</DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div class="space-y-2">
              <Label>选择存储</Label>
              <Select :model-value="selectedStorageId" @update:model-value="onStorageSelect">
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="请选择存储" />
                </SelectTrigger>
                <SelectContent class="z-[200]">
                  <SelectItem v-for="s in availableStorages" :key="s.id" :value="s.id">{{ s.name }} ({{ getStorageTypeLabel(s.storage_type) }})</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div v-if="selectedStorageId" class="space-y-2">
              <div class="flex items-center gap-2">
                <Button v-if="storageCurrentPath" variant="ghost" size="sm" @click="goUpInStorage">
                  <ArrowUp class="h-4 w-4" />
                </Button>
                <span class="text-sm text-muted-foreground">{{ storageCurrentPath || '/' }}</span>
              </div>
              <p class="text-xs text-muted-foreground">链接类型：{{ linkTypeLabel(selectedStorage) }}</p>
              <div v-if="loadingStorageFiles" class="flex justify-center py-4">
                <Loader2 class="h-6 w-6 animate-spin" />
              </div>
              <div v-else-if="storageFiles.length === 0" class="text-center py-4 text-muted-foreground">
                当前目录为空
              </div>
              <div v-else class="border rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
                <table class="w-full text-sm">
                  <tbody>
                    <tr v-for="file in storageFiles" :key="file.key" class="hover:bg-muted/50 cursor-pointer" @click="selectStorageFile(file)">
                      <td class="px-3 py-2">
                        <div class="flex items-center gap-2">
                          <Folder v-if="file.is_directory" class="h-4 w-4 text-blue-500" />
                          <File v-else class="h-4 w-4 text-gray-500" />
                          <span>{{ file.name }}</span>
                        </div>
                      </td>
                      <td class="px-3 py-2 text-right text-muted-foreground">{{ file.size_formatted }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div v-if="selectedStorageFile" class="p-3 bg-muted rounded-lg">
              <p class="font-medium">已选择: {{ selectedStorageFile.name }}</p>
              <p class="text-sm text-muted-foreground">{{ selectedStorageFile.size_formatted }}</p>
            </div>
          </div>
          <p v-if="selectedStorageIsRuntimeSigned" class="text-xs text-muted-foreground mb-2">该存储为私有存储：只保存文件引用，下载地址由平台在每次请求时签名，无需填写链接。</p>
          <DialogFooter>
            <Button variant="outline" @click="closeStorageSelector">取消</Button>
            <Button :disabled="!selectedStorageFile || selectedStorageFile.is_directory" @click="confirmStorageFile">
              确认选择
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <!-- GitHub Release 选择对话框 -->
    <DialogRoot :open="showGithubReleaseSelector" @update:open="(v) => { if (!v) closeGithubSelector() }">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-[120] bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent class="fixed left-[50%] top-[50%] z-[121] grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[80vh] overflow-y-auto" @interact-outside.prevent @open-auto-focus.prevent>
          <DialogHeader>
            <DialogTitle>选择 GitHub Release</DialogTitle>
            <DialogDescription>从 GitHub 仓库选择 Release 作为下载源</DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div v-if="!githubAccount" class="text-center py-8 text-muted-foreground">
              <Github class="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p class="mb-4">请先绑定 GitHub 账号</p>
              <Button variant="outline" @click="router.push('/profile')">前往设置</Button>
            </div>
            <template v-else>
              <div v-if="githubReposError" class="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-center text-sm">
                <p class="text-destructive mb-2">{{ githubReposError }}</p>
                <Button variant="outline" size="sm" @click="router.push('/profile')">前往个人中心检查 GitHub 绑定</Button>
              </div>
              <div v-else class="space-y-2">
                <Label>选择仓库</Label>
                <Select :model-value="selectedGithubRepo" @update:model-value="onGithubRepoSelect">
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="请选择仓库" />
                  </SelectTrigger>
                  <SelectContent class="z-[200]">
                    <SelectItem v-for="repo in githubRepos" :key="repo.id" :value="repo.full_name">{{ repo.full_name }}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div v-if="loadingGithubReleases" class="flex justify-center py-4">
                <Loader2 class="h-6 w-6 animate-spin" />
              </div>
              <div v-else-if="selectedGithubRepo && githubReleases.length === 0" class="text-center py-4 text-muted-foreground">
                该仓库暂无 Release
              </div>
              <div v-else-if="githubReleases.length > 0" class="space-y-2">
                <Label>选择 Release</Label>
                <div class="border rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
                  <div v-for="release in githubReleases" :key="release.id" class="p-3 border-b last:border-b-0 hover:bg-muted/50 cursor-pointer" @click="selectGithubRelease(release)">
                    <div class="flex items-center justify-between mb-1">
                      <span class="font-medium">{{ release.tag_name }}</span>
                      <div class="flex gap-1">
                        <Badge v-if="release.prerelease" variant="outline">预发布</Badge>
                      </div>
                    </div>
                    <p class="text-sm text-muted-foreground truncate">{{ release.name }}</p>
                    <p class="text-xs text-muted-foreground mt-1">{{ release.assets.length }} 个附件</p>
                  </div>
                </div>
              </div>
              <div v-if="selectedGithubRelease" class="space-y-2">
                <Label>选择附件</Label>
                <div class="border rounded-lg overflow-hidden">
                  <div v-for="asset in selectedGithubRelease.assets" :key="asset.id" class="flex items-center justify-between p-3 border-b last:border-b-0 hover:bg-muted/50 cursor-pointer" @click="selectGithubAsset(asset)">
                    <div>
                      <p class="font-medium">{{ asset.name }}</p>
                      <p class="text-xs text-muted-foreground">{{ formatFileSize(asset.size) }} · {{ asset.download_count }} 次下载</p>
                    </div>
                    <Download class="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
              <div v-if="selectedGithubAsset" class="p-3 bg-muted rounded-lg">
                <p class="font-medium">已选择: {{ selectedGithubAsset.name }}</p>
                <p class="text-sm text-muted-foreground">{{ formatFileSize(selectedGithubAsset.size) }}</p>
              </div>
            </template>
          </div>
          <DialogFooter>
            <Button variant="outline" @click="closeGithubSelector">取消</Button>
            <Button :disabled="!selectedGithubAsset" @click="confirmGithubAsset">
              确认选择
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <!-- 下载加速源配置对话框 -->
    <DialogRoot :open="showAccelDialog" @update:open="(v) => { if (!v) closeAccelDialog() }">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-[130] bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent class="fixed left-[50%] top-[50%] z-[131] grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[85vh] overflow-y-auto" @interact-outside.prevent>
          <DialogHeader>
            <DialogTitle>下载加速源</DialogTitle>
            <DialogDescription>
              按「前缀替换」改写分发给用户的下载地址：更新检查 API、下载接口、内测商店、应用商店全部生效。
              规则即时生效、无需重新发布版本；版本里保存的仍是原始地址。
            </DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div v-if="loadingAccel" class="flex justify-center py-6">
              <Loader2 class="h-6 w-6 animate-spin" />
            </div>
            <template v-else>
              <div v-if="accelRules.length === 0" class="text-center py-6 text-sm text-muted-foreground border border-dashed rounded-lg">
                暂无规则，在下方添加。例如把
                <code class="bg-muted px-1 py-0.5 rounded">https://github.com</code> 替换为
                <code class="bg-muted px-1 py-0.5 rounded">https://cdn.example.com/https://github.com</code>
              </div>
              <div v-else class="space-y-2">
                <div v-for="(rule, idx) in accelRules" :key="rule.id" class="flex items-center gap-3 p-3 rounded-lg border" :class="rule.is_active ? '' : 'opacity-60'">
                  <Checkbox :model-value="rule.is_active" @update:model-value="(v: boolean | 'indeterminate') => toggleAccelRule(rule, v === true)" :title="rule.is_active ? '停用' : '启用'" />
                  <div class="flex-1 min-w-0 text-sm">
                    <div class="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" class="font-mono text-xs">#{{ idx + 1 }}</Badge>
                      <code class="bg-muted px-1.5 py-0.5 rounded truncate max-w-[260px]" :title="rule.match">{{ rule.match }}</code>
                      <ArrowRight class="h-4 w-4 text-muted-foreground shrink-0" />
                      <code class="bg-muted px-1.5 py-0.5 rounded truncate max-w-[260px]" :title="rule.replacement">{{ rule.replacement }}</code>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" title="删除规则" @click="deleteAccelRule(rule)">
                    <Trash2 class="h-4 w-4" />
                  </Button>
                </div>
                <p class="text-xs text-muted-foreground">按顺序匹配，首个命中的规则生效。</p>
              </div>
            </template>

            <div class="border-t pt-4 space-y-3">
              <h4 class="font-medium">添加规则</h4>
              <div class="grid grid-cols-[1fr_auto_2fr] gap-2 items-start">
                <div class="space-y-1">
                  <Label class="text-xs">匹配前缀</Label>
                  <Input v-model="accelForm.match" placeholder="https://github.com" />
                </div>
                <ArrowRight class="h-4 w-4 mt-7 text-muted-foreground" />
                <div class="space-y-1">
                  <Label class="text-xs">替换为</Label>
                  <Input v-model="accelForm.replacement" placeholder="https://cdn.example.com/https://github.com" />
                </div>
              </div>
              <p class="text-xs text-muted-foreground">下载 URL 以「匹配前缀」开头时，把该前缀换成「替换为」，其余部分保持不变。</p>
              <div class="space-y-1">
                <Label class="text-xs">预览</Label>
                <Input v-model="accelPreviewInput" placeholder="粘贴一个下载地址，实时查看替换结果" />
                <p v-if="accelPreviewInput.trim()" class="text-xs break-all font-mono">
                  <span class="text-muted-foreground">结果：</span>
                  <span :class="accelPreview.hit ? 'text-green-600' : 'text-muted-foreground'">{{ accelPreview.url }}</span>
                  <span v-if="accelPreview.hit" class="text-muted-foreground ml-1">（命中规则 {{ accelPreview.hit }}<template v-if="accelPreview.pending">，点击「添加规则」保存后才会真正生效</template>）</span>
                  <span v-else class="text-muted-foreground ml-1">（未命中启用中的规则，原样返回）</span>
                </p>
              </div>
              <div class="flex justify-end">
                <Button size="sm" :disabled="savingAccel || !accelForm.match.trim() || !accelForm.replacement.trim()" @click="addAccelRule">
                  <Loader2 v-if="savingAccel" class="mr-2 h-4 w-4 animate-spin" />
                  <Plus v-else class="mr-2 h-4 w-4" />添加规则
                </Button>
              </div>
            </div>

            <div class="text-xs text-muted-foreground border rounded-md p-3 bg-muted/50">
              注意：S3 / OSS / COS 等预签名链接的签名与域名绑定，改写后会失效，系统会自动跳过带签名的链接；请只为公开直链或 GitHub 等固定地址配置规则。
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" @click="closeAccelDialog">完成</Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  DialogRoot, DialogPortal, DialogOverlay, DialogContent,
} from 'radix-vue'
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { softwareApi, versionApi, storageApi, accelerateApi, isRuntimeSignedStorage, linkTypeLabel, type Software, type Version, type VersionAsset, type Channel, type StorageBackend, type AccelerateRule } from '@/api/distribute'
import { githubApi, type GitHubAccount, type GitHubRepo, type GitHubRelease, type GitHubAsset } from '@/api/github'
import { Plus, GitBranch, Loader2, MoreVertical, Edit, Trash2, Rocket, Archive, Download, Tag, ChevronRight, Link, Percent, HardDrive, ArrowUp, Folder, File, Github, Zap, ArrowRight } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const softwareId = computed(() => route.params.id as string)

const software = ref<Software | null>(null)
const versions = ref<Version[]>([])
const channels = ref<Channel[]>([])
const loading = ref(true)
const dialogOpen = ref(false)
const editingVersion = ref<Version | null>(null)
const submitting = ref(false)
// 正在执行发布操作的版本 id，用于按钮 disabled + spinner
const publishingId = ref<string | null>(null)
const versionTypes: Version['version_type'][] = ['major', 'minor', 'patch']
// 标志位：DropdownMenu 关闭期间忽略 Dialog 的关闭事件
let ignoreDialogClose = false

const grayVersion = ref<Version | null>(null)
const graySubmitting = ref(false)
const grayForm = ref({ percentage: 100 })

// 存储文件选择器
const showStorageFileSelector = ref(false)
const availableStorages = ref<StorageBackend[]>([])
const selectedStorageId = ref('')
const storageFiles = ref<any[]>([])
const storageCurrentPath = ref('')
const loadingStorageFiles = ref(false)
const selectedStorageFile = ref<any | null>(null)
const activeAssetIndex = ref<number>(-1) // -1 表示填充到通用字段，>=0 表示填充到 assets[index]

// GitHub Release 选择器
const showGithubReleaseSelector = ref(false)
const githubAccount = ref<GitHubAccount | null>(null)
const githubRepos = ref<GitHubRepo[]>([])
const githubReposError = ref('')
const selectedGithubRepo = ref('')
const loadingGithubReleases = ref(false)
const githubReleases = ref<GitHubRelease[]>([])
const selectedGithubRelease = ref<GitHubRelease | null>(null)
const selectedGithubAsset = ref<GitHubAsset | null>(null)

// 下载加速源（前缀替换规则，见后端 distribute/accelerate.py）
const showAccelDialog = ref(false)
const loadingAccel = ref(false)
const savingAccel = ref(false)
const accelRules = ref<AccelerateRule[]>([])
const accelForm = ref({ match: '', replacement: '' })
const accelPreviewInput = ref('')
const activeAccelCount = computed(() => accelRules.value.filter(r => r.is_active).length)
// 与后端一致：启用中的规则按顺序做前缀匹配，首个命中生效；
// 表单里尚未保存的规则也参与预览（标记为待添加），避免用户填完以为没生效
const accelPreview = computed(() => {
  const url = accelPreviewInput.value.trim()
  const candidates: { match: string; replacement: string; label: string; pending: boolean }[] = accelRules.value
    .filter(r => r.is_active)
    .map(r => ({ match: r.match, replacement: r.replacement, label: `#${accelRules.value.indexOf(r) + 1}`, pending: false }))
  const pendingMatch = accelForm.value.match.trim()
  const pendingReplacement = accelForm.value.replacement.trim()
  if (pendingMatch && pendingReplacement) {
    candidates.push({ match: pendingMatch, replacement: pendingReplacement, label: `#${accelRules.value.length + 1}（待添加）`, pending: true })
  }
  for (const c of candidates) {
    if (url.startsWith(c.match)) {
      return { url: c.replacement + url.slice(c.match.length), hit: c.label, pending: c.pending }
    }
  }
  return { url, hit: '', pending: false }
})

const form = ref({
  version: '',
  version_code: 0,
  version_type: 'patch' as 'major' | 'minor' | 'patch',
  channels: [] as string[],
  title: '',
  release_notes: '',
  direct_download_url: '',
  file_size: 0,
  file_hash: '',
  target_os: '',
  target_arch: '',
  // 关联的存储后端与文件路径：私有存储只保存引用，不持久化签名链接
  storage: null as string | null,
  file_path: '',
  assets: [] as VersionAsset[],
})

// 当前存储选择器选中的存储后端及是否为运行时签名（私有）存储
const selectedStorage = computed(() => availableStorages.value.find(s => s.id === selectedStorageId.value) || null)
const selectedStorageIsRuntimeSigned = computed(() => isRuntimeSignedStorage(selectedStorage.value))
// 表单通用下载链接所关联的存储
const formStorage = computed(() => availableStorages.value.find(s => s.id === form.value.storage) || null)
const formStorageIsRuntimeSigned = computed(() => isRuntimeSignedStorage(formStorage.value))

async function loadData() {
  loading.value = true
  try {
    const [softwareRes, versionsRes, channelsRes, storagesRes, githubAccountRes, accelRes] = await Promise.all([
      softwareApi.get(softwareId.value),
      softwareApi.versions(softwareId.value),
      softwareApi.channels(softwareId.value),
      storageApi.list(),
      githubApi.getAccount().catch(() => ({ data: null })),
      accelerateApi.list(softwareId.value).catch(() => ({ data: [] as AccelerateRule[] })),
    ])
    software.value = softwareRes.data
    versions.value = versionsRes.data
    channels.value = channelsRes.data
    availableStorages.value = storagesRes.data.filter((s: StorageBackend) => s.is_active)
    githubAccount.value = githubAccountRes.data
    accelRules.value = accelRes.data
    
    // 如果已绑定 GitHub，加载仓库列表
    if (githubAccount.value) {
      try {
        const reposRes = await githubApi.getRepos()
        githubRepos.value = reposRes.data
      } catch (e: any) {
        console.error('加载 GitHub 仓库失败', e)
        githubReposError.value = e.response?.data?.error || '加载 GitHub 仓库失败，请稍后重试'
      }
    }
    await nextTick()
  } catch (e: any) {
    console.error('加载数据失败:', e)
    alert('加载数据失败: ' + errMsg(e, '未知错误'))
  } finally {
    loading.value = false
  }
}

function getChannelTypeName(type: string) {
  const map: Record<string, string> = {
    stable: '稳定',
    beta: '测试',
    nightly: '夜间',
    enterprise: '企业',
  }
  return map[type] || type
}

function getVersionTypeClass(type: string) {
  const map: Record<string, string> = {
    major: 'bg-red-100',
    minor: 'bg-blue-100',
    patch: 'bg-green-100',
  }
  return map[type] || 'bg-gray-100'
}

function getVersionTypeIconClass(type: string) {
  const map: Record<string, string> = {
    major: 'text-red-600',
    minor: 'text-blue-600',
    patch: 'text-green-600',
  }
  return map[type] || 'text-gray-600'
}

function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const map: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    draft: 'secondary',
    testing: 'outline',
    released: 'default',
    deprecated: 'destructive',
  }
  return map[status] || 'default'
}

function getStatusText(status: string) {
  const map: Record<string, string> = {
    draft: '草稿',
    testing: '测试中',
    released: '已发布',
    deprecated: '已废弃',
  }
  return map[status] || status
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('zh-CN')
}

function openCreateDialog() {
  editingVersion.value = null
  resetForm()
  dialogOpen.value = true
}

function openEditDialog(version: Version) {
  editingVersion.value = version
  const versionCopies = versions.value.filter(item => item.version === version.version)
  const sourceVersion = versionCopies.find(item => item.assets?.length) || version
  form.value = {
    version: version.version,
    version_code: version.version_code,
    version_type: version.version_type,
    channels: [...new Set(versionCopies.map(item => item.channel).filter(Boolean))],
    title: version.title,
    release_notes: version.release_notes || '',
    direct_download_url: version.direct_download_url,
    file_size: version.file_size,
    file_hash: version.file_hash || '',
    storage: version.storage ?? null,
    file_path: version.file_path || '',
    target_os: version.target_os || '',
    target_arch: version.target_arch || '',
    assets: (sourceVersion.assets || []).map(asset => ({
      os: asset.os,
      arch: asset.arch,
      download_url: asset.download_url,
      file_size: asset.file_size,
      file_hash: asset.file_hash || '',
      storage: asset.storage ?? null,
      file_path: asset.file_path || '',
    })),
  }
  // 设置标志位，防止 DropdownMenu 关闭事件把 Dialog 也关掉
  ignoreDialogClose = true
  dialogOpen.value = true
  setTimeout(() => {
    ignoreDialogClose = false
  }, 300)
}

function onDialogOpenChange(val: boolean) {
  if (!val && ignoreDialogClose) {
    return
  }
  dialogOpen.value = val
  if (!val) {
    editingVersion.value = null
  }
}

function closeDialog() {
  dialogOpen.value = false
  editingVersion.value = null
}

function showGrayDialog(version: Version) {
  grayVersion.value = version
  grayForm.value.percentage = version.gray_percentage
}

async function submitForm() {
  const assets = form.value.assets.map(asset => ({
    os: asset.os.trim(),
    arch: asset.arch.trim(),
    download_url: asset.download_url.trim(),
    file_size: Number(asset.file_size) || 0,
    file_hash: asset.file_hash?.trim() || '',
    storage: asset.storage ?? null,
    file_path: asset.file_path || '',
  }))
  if (assets.some(asset => !asset.os || (!asset.download_url && !(asset.storage && asset.file_path)))) {
    alert('平台资源必须填写操作系统，并填写下载链接或关联存储文件')
    return
  }
  const f = form.value
  if (!f.version.trim()) {
    alert('请填写版本号')
    return
  }
  if (!Number.isFinite(f.version_code) || f.version_code <= 0) {
    alert('版本代码必须是大于 0 的数字')
    return
  }
  if (f.channels.length === 0) {
    alert('请至少选择一个发布渠道')
    return
  }
  if (!f.title.trim()) {
    alert('请填写发布标题')
    return
  }
  const downloadUrl = f.direct_download_url.trim()
  if (!downloadUrl && assets.length === 0 && !(f.storage && f.file_path)) {
    alert('请填写直接下载链接')
    return
  }
  if (downloadUrl && !/^https?:\/\//i.test(downloadUrl)) {
    alert('直接下载链接必须以 http:// 或 https:// 开头')
    return
  }
  submitting.value = true
  try {
    const data: import('@/api/distribute').VersionCreateData = {
      ...form.value,
      assets,
      software: softwareId.value,
    }
    if (editingVersion.value) {
      await versionApi.update(editingVersion.value.id, data)
    } else {
      await versionApi.create(data)
    }
    closeDialog()
    await loadData()
  } catch (e: any) {
    const detail = e.response?.data
    if (detail && typeof detail === 'object') {
      const msgs = Object.entries(detail).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
      alert('保存失败:\n' + msgs)
    } else {
      alert('保存失败: ' + (e.message || '未知错误'))
    }
  } finally {
    submitting.value = false
  }
}

async function submitGray() {
  if (!grayVersion.value) return
  graySubmitting.value = true
  try {
    await versionApi.setGray(grayVersion.value.id, { percentage: grayForm.value.percentage })
    grayVersion.value = null
    await loadData()
  } catch (error: any) {
    alert('保存灰度失败: ' + errMsg(error, '未知错误'))
  } finally {
    graySubmitting.value = false
  }
}

async function publishVersion(id: string) {
  if (!confirm('确定发布该版本？将推送给所有客户端')) return
  publishingId.value = id
  try {
    await versionApi.publish(id)
    await loadData()
  } catch (error: any) {
    alert('发布失败: ' + errMsg(error, '未知错误'))
  } finally {
    publishingId.value = null
  }
}

async function deprecateVersion(id: string) {
  if (!confirm('确定要废弃这个版本吗？')) return
  try {
    await versionApi.deprecate(id)
    await loadData()
  } catch (error: any) {
    alert('废弃失败: ' + errMsg(error, '未知错误'))
  }
}

async function deleteVersion(id: string) {
  if (!confirm('确定要删除这个版本吗？')) return
  try {
    await versionApi.delete(id)
    await loadData()
  } catch (error: any) {
    alert('删除失败: ' + errMsg(error, '未知错误'))
  }
}

async function copyDownloadUrl(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    alert('下载链接已复制')
  } catch {
    alert('复制失败，请手动复制')
  }
}

function resetForm() {
  form.value = {
    version: '',
    version_code: 0,
    version_type: 'patch',
    channels: channels.value[0] ? [channels.value[0].id] : [] as string[],
    title: '',
    release_notes: '',
    direct_download_url: '',
    file_size: 0,
    file_hash: '',
    target_os: '',
    target_arch: '',
    storage: null,
    file_path: '',
    assets: [],
  }
}

function addAsset() {
  form.value.assets.push({ os: '', arch: '', download_url: '', file_size: 0, file_hash: '', storage: null, file_path: '' })
}

function removeAsset(index: number) {
  form.value.assets.splice(index, 1)
}

// 打开存储选择器（指定填充到哪个 asset）
function openStorageForAsset(index: number) {
  activeAssetIndex.value = index
  showStorageFileSelector.value = true
}

// 打开 GitHub Release 选择器（指定填充到哪个 asset）
function openGithubForAsset(index: number) {
  activeAssetIndex.value = index
  showGithubReleaseSelector.value = true
}

// shadcn Select 选中后同步状态（替代原生 <select> 的 @change）
function onStorageSelect(value: any) {
  selectedStorageId.value = value == null ? '' : String(value)
  onStorageChange()
}

function onGithubRepoSelect(value: any) {
  selectedGithubRepo.value = value == null ? '' : String(value)
  onGithubRepoChange()
}

// 下载加速源
function accelErrMsg(e: any, fallback: string) {
  const d = e.response?.data
  if (d && typeof d === 'object') {
    return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
  }
  return d?.detail || d?.error || e.message || fallback
}

async function loadAccelRules() {
  loadingAccel.value = true
  try {
    const res = await accelerateApi.list(softwareId.value)
    accelRules.value = res.data
  } catch (e: any) {
    alert('加载加速规则失败: ' + accelErrMsg(e, '未知错误'))
  } finally {
    loadingAccel.value = false
  }
}

async function openAccelDialog() {
  showAccelDialog.value = true
  await loadAccelRules()
}

function closeAccelDialog() {
  showAccelDialog.value = false
  accelForm.value = { match: '', replacement: '' }
  accelPreviewInput.value = ''
}

async function addAccelRule() {
  savingAccel.value = true
  try {
    await accelerateApi.create({
      software: softwareId.value,
      match: accelForm.value.match.trim(),
      replacement: accelForm.value.replacement.trim(),
    })
    accelForm.value = { match: '', replacement: '' }
    await loadAccelRules()
  } catch (e: any) {
    alert('添加失败:\n' + accelErrMsg(e, '未知错误'))
  } finally {
    savingAccel.value = false
  }
}

async function toggleAccelRule(rule: AccelerateRule, active: boolean) {
  try {
    await accelerateApi.update(rule.id, { is_active: active })
    await loadAccelRules()
  } catch (e: any) {
    alert('更新失败: ' + accelErrMsg(e, '未知错误'))
  }
}

async function deleteAccelRule(rule: AccelerateRule) {
  if (!confirm(`删除规则「${rule.match}」？分发给用户的下载地址将不再改写。`)) return
  try {
    await accelerateApi.delete(rule.id)
    await loadAccelRules()
  } catch (e: any) {
    alert('删除失败: ' + accelErrMsg(e, '未知错误'))
  }
}

// 存储文件选择器相关函数
function closeStorageSelector() {
  showStorageFileSelector.value = false
  selectedStorageId.value = ''
  storageFiles.value = []
  storageCurrentPath.value = ''
  selectedStorageFile.value = null
}

async function onStorageChange() {
  storageCurrentPath.value = ''
  selectedStorageFile.value = null
  if (selectedStorageId.value) {
    await loadStorageFiles()
  }
}

async function loadStorageFiles() {
  if (!selectedStorageId.value) return
  loadingStorageFiles.value = true
  try {
    const res = await storageApi.files(selectedStorageId.value, storageCurrentPath.value)
    storageFiles.value = res.data.files
  } catch (e: any) {
    alert('加载文件失败: ' + (e.response?.data?.error || e.message))
  } finally {
    loadingStorageFiles.value = false
  }
}

function goUpInStorage() {
  const parts = storageCurrentPath.value.split('/').filter(Boolean)
  parts.pop()
  storageCurrentPath.value = parts.join('/')
  loadStorageFiles()
}

async function selectStorageFile(file: any) {
  if (file.is_directory) {
    storageCurrentPath.value = file.path
    await loadStorageFiles()
  } else {
    selectedStorageFile.value = file
  }
}

async function confirmStorageFile() {
  if (!selectedStorageFile.value || !selectedStorageId.value) return
  
  try {
    const storage = availableStorages.value.find(s => s.id === selectedStorageId.value)
    const key = selectedStorageFile.value.key
    const size = selectedStorageFile.value.size

    // 私有存储：只保存 storage + file_path 引用，下载地址由平台在每次请求时现场签名，前端不持久化任何链接
    let url = ''
    if (!isRuntimeSignedStorage(storage)) {
      const linkType = storage?.default_link_type || 'direct'
      const res = await storageApi.generateUrl(selectedStorageId.value, key, linkType, 3600)
      if (!res.data.persistent) {
        alert('该存储返回的是临时签名链接，不能持久化。请将存储的默认链接类型改为「无签名」或「CDN」，或使用私有存储（平台实时签名）。')
        return
      }
      url = res.data.url
    }

    const asset = form.value.assets[activeAssetIndex.value]
    if (activeAssetIndex.value >= 0 && asset) {
      asset.storage = selectedStorageId.value
      asset.file_path = key
      asset.download_url = url
      asset.file_size = size
    } else {
      // 填充到通用下载链接
      form.value.storage = selectedStorageId.value
      form.value.file_path = key
      form.value.direct_download_url = url
      form.value.file_size = size
      form.value.file_hash = ''
    }
    
    closeStorageSelector()
  } catch (e: any) {
    alert('获取文件链接失败: ' + (e.response?.data?.error || e.message))
  }
}

function getStorageTypeLabel(type: string) {
  const map: Record<string, string> = { s3: 'S3', webdav: 'WebDAV', direct: '直接链接' }
  return map[type] || type
}

// GitHub Release 选择相关函数
function closeGithubSelector() {
  showGithubReleaseSelector.value = false
  selectedGithubRepo.value = ''
  githubReleases.value = []
  selectedGithubRelease.value = null
  selectedGithubAsset.value = null
  githubReposError.value = ''
}

async function onGithubRepoChange() {
  githubReleases.value = []
  selectedGithubRelease.value = null
  selectedGithubAsset.value = null
  
  if (!selectedGithubRepo.value) return
  
  loadingGithubReleases.value = true
  try {
    const res = await githubApi.getReleases(selectedGithubRepo.value)
    githubReleases.value = res.data
  } catch (e: any) {
    alert('加载 Release 失败: ' + (e.response?.data?.error || e.message))
  } finally {
    loadingGithubReleases.value = false
  }
}

function selectGithubRelease(release: GitHubRelease) {
  selectedGithubRelease.value = release
  selectedGithubAsset.value = null
}

function selectGithubAsset(asset: GitHubAsset) {
  selectedGithubAsset.value = asset
}

async function confirmGithubAsset() {
  if (!selectedGithubAsset.value) return

  const asset = form.value.assets[activeAssetIndex.value]
  if (activeAssetIndex.value >= 0 && asset) {
    asset.download_url = selectedGithubAsset.value.browser_download_url
    asset.file_size = selectedGithubAsset.value.size
    asset.storage = null
    asset.file_path = ''
  } else {
    // 填充到通用下载链接（改用 GitHub 直链，清空存储引用）
    form.value.direct_download_url = selectedGithubAsset.value.browser_download_url
    form.value.file_size = selectedGithubAsset.value.size
    form.value.file_hash = ''
    form.value.storage = null
    form.value.file_path = ''
  }
  
  // 如果有选中的 Release，填充版本信息（仅通用模式，且仅在新建时；编辑时不覆盖用户已有字段）
  if (activeAssetIndex.value < 0 && selectedGithubRelease.value && !editingVersion.value) {
    const tagName = selectedGithubRelease.value.tag_name
    form.value.version = tagName.startsWith('v') ? tagName.slice(1) : tagName
    if (selectedGithubRelease.value.name) {
      form.value.title = selectedGithubRelease.value.name
    }
    if (selectedGithubRelease.value.body) {
      form.value.release_notes = selectedGithubRelease.value.body
    }
  }
  
  closeGithubSelector()
}

// 统一提取后端错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any, fallback: string) {
  const d = e?.response?.data
  if (d && typeof d === 'object') {
    const msg = d.error || d.detail
    if (typeof msg === 'string' && msg) return msg
    return JSON.stringify(d)
  }
  return d || e?.message || fallback
}

watch(softwareId, () => loadData())
onMounted(loadData)
</script>
