<template>
  <div class="space-y-6">
    <!-- 面包屑 -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground">
      <span class="cursor-pointer hover:text-foreground" @click="$router.push('/dashboard/distribute/softwares')">软件管理</span>
      <ChevronRight class="h-4 w-4" />
      <span class="font-medium text-foreground">{{ software?.name }}</span>
    </div>

    <div v-if="loading" class="flex justify-center py-8">
      <Loader2 class="h-8 w-8 animate-spin text-primary" />
    </div>

    <div v-show="!loading" class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center">
          <Box class="h-8 w-8 text-primary" />
        </div>
        <div>
          <h1 class="text-3xl font-bold tracking-tight">{{ software?.name }}</h1>
          <p class="text-muted-foreground">{{ software?.slug }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <Button v-if="isAdmin" variant="outline" size="sm" @click="showEditDialog = true">
          <Edit class="mr-2 h-4 w-4" />编辑软件
        </Button>
        <Button v-if="isOwner" variant="destructive" size="sm" @click="handleDeleteSoftware">
          <Trash2 class="mr-2 h-4 w-4" />删除软件
        </Button>
        <Button size="sm" @click="$router.push(`/dashboard/distribute/softwares/${softwareId}/versions`)">
          <GitBranch class="mr-2 h-4 w-4" />版本管理
        </Button>
      </div>
    </div>

    <!-- 基本信息 -->
    <Card v-show="!loading">
      <CardHeader>
        <CardTitle>基本信息</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p class="text-sm text-muted-foreground">描述</p>
            <p class="font-medium">{{ software?.description || '暂无描述' }}</p>
          </div>
          <div>
            <p class="text-sm text-muted-foreground">支持平台</p>
            <div class="flex gap-1 flex-wrap mt-1">
              <Badge v-for="p in software?.platforms" :key="p" variant="secondary" class="text-xs">{{ p }}</Badge>
            </div>
          </div>
          <div>
            <p class="text-sm text-muted-foreground">版本数</p>
            <p class="font-medium">{{ software?.version_count || 0 }}</p>
          </div>
          <div>
            <p class="text-sm text-muted-foreground">创建时间</p>
            <p class="font-medium">{{ formatDate(software?.created_at) }}</p>
          </div>
        </div>
        <!-- Token 显示区域 -->
        <div v-if="software?.token" class="mt-4 pt-4 border-t">
          <p class="text-sm font-medium mb-3">访问令牌管理</p>
          
          <!-- 主令牌 -->
          <div class="mb-4 p-3 bg-muted/30 rounded-lg">
            <div class="flex items-start justify-between gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <Key class="h-4 w-4 text-primary" />
                  <span class="text-sm font-medium">主访问令牌</span>
                  <Badge variant="outline" class="text-[10px]">通用</Badge>
                </div>
                <p class="font-mono text-xs bg-background px-2 py-1.5 rounded break-all mt-2">{{ visibleTokens['main'] ? software.token : maskToken(software.token) }}</p>
                <p class="text-xs text-muted-foreground mt-1">用于通用API访问认证</p>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="toggleTokenVisibility('main')" :title="visibleTokens['main'] ? '隐藏' : '显示'">
                  <EyeOff v-if="!visibleTokens['main']" class="h-4 w-4" />
                  <Eye v-else class="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="copyToClipboard(software.token, 'main')" title="复制">
                  <Check v-if="tokenCopied === 'main'" class="h-4 w-4 text-green-500" />
                  <Copy v-else class="h-4 w-4" />
                </Button>
                <Button v-if="isAdmin" variant="ghost" size="icon" class="h-8 w-8 text-orange-600 hover:text-orange-700" @click="handleResetToken('main')" title="重置">
                  <RefreshCw class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <!-- 遥测数据令牌 -->
          <div v-if="software.telemetry_token" class="mb-4 p-3 bg-muted/30 rounded-lg">
            <div class="flex items-start justify-between gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <Activity class="h-4 w-4 text-blue-600" />
                  <span class="text-sm font-medium">遥测数据令牌</span>
                  <Badge variant="outline" class="text-[10px]">遥测</Badge>
                </div>
                <p class="font-mono text-xs bg-background px-2 py-1.5 rounded break-all mt-2">{{ visibleTokens['telemetry'] ? software.telemetry_token : maskToken(software.telemetry_token) }}</p>
                <p class="text-xs text-muted-foreground mt-1">客户端上报遥测、性能监控数据时使用</p>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="toggleTokenVisibility('telemetry')" :title="visibleTokens['telemetry'] ? '隐藏' : '显示'">
                  <EyeOff v-if="!visibleTokens['telemetry']" class="h-4 w-4" />
                  <Eye v-else class="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="copyToClipboard(software.telemetry_token, 'telemetry')" title="复制">
                  <Check v-if="tokenCopied === 'telemetry'" class="h-4 w-4 text-green-500" />
                  <Copy v-else class="h-4 w-4" />
                </Button>
                <Button v-if="isAdmin" variant="ghost" size="icon" class="h-8 w-8 text-orange-600 hover:text-orange-700" @click="handleResetToken('telemetry')" title="重置">
                  <RefreshCw class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <!-- 公告令牌 -->
          <div v-if="software.announcement_token" class="mb-4 p-3 bg-muted/30 rounded-lg">
            <div class="flex items-start justify-between gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <Megaphone class="h-4 w-4 text-green-600" />
                  <span class="text-sm font-medium">公告令牌</span>
                  <Badge variant="outline" class="text-[10px]">公告</Badge>
                </div>
                <p class="font-mono text-xs bg-background px-2 py-1.5 rounded break-all mt-2">{{ visibleTokens['announcement'] ? software.announcement_token : maskToken(software.announcement_token) }}</p>
                <p class="text-xs text-muted-foreground mt-1">客户端订阅公告推送、获取公告列表时使用</p>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="toggleTokenVisibility('announcement')" :title="visibleTokens['announcement'] ? '隐藏' : '显示'">
                  <EyeOff v-if="!visibleTokens['announcement']" class="h-4 w-4" />
                  <Eye v-else class="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="copyToClipboard(software.announcement_token, 'announcement')" title="复制">
                  <Check v-if="tokenCopied === 'announcement'" class="h-4 w-4 text-green-500" />
                  <Copy v-else class="h-4 w-4" />
                </Button>
                <Button v-if="isAdmin" variant="ghost" size="icon" class="h-8 w-8 text-orange-600 hover:text-orange-700" @click="handleResetToken('announcement')" title="重置">
                  <RefreshCw class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <!-- 更新检查令牌 -->
          <div v-if="software.update_token" class="mb-4 p-3 bg-muted/30 rounded-lg">
            <div class="flex items-start justify-between gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <Download class="h-4 w-4 text-purple-600" />
                  <span class="text-sm font-medium">更新检查令牌</span>
                  <Badge variant="outline" class="text-[10px]">更新</Badge>
                </div>
                <p class="font-mono text-xs bg-background px-2 py-1.5 rounded break-all mt-2">{{ visibleTokens['update'] ? software.update_token : maskToken(software.update_token) }}</p>
                <p class="text-xs text-muted-foreground mt-1">客户端检查更新、下载新版本时使用</p>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="toggleTokenVisibility('update')" :title="visibleTokens['update'] ? '隐藏' : '显示'">
                  <EyeOff v-if="!visibleTokens['update']" class="h-4 w-4" />
                  <Eye v-else class="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="copyToClipboard(software.update_token, 'update')" title="复制">
                  <Check v-if="tokenCopied === 'update'" class="h-4 w-4 text-green-500" />
                  <Copy v-else class="h-4 w-4" />
                </Button>
                <Button v-if="isAdmin" variant="ghost" size="icon" class="h-8 w-8 text-orange-600 hover:text-orange-700" @click="handleResetToken('update')" title="重置">
                  <RefreshCw class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <p class="text-xs text-muted-foreground mt-3 flex items-center gap-1">
            <Shield class="h-3 w-3" />
            建议为不同功能使用独立令牌，便于权限管理和安全审计。重置令牌后旧令牌立即失效。
          </p>
        </div>
      </CardContent>
    </Card>

    <!-- 渠道管理 (现有的) -->
    <div v-show="!loading" class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- 渠道管理 -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>发布渠道</CardTitle>
            <CardDescription>管理软件的发布渠道</CardDescription>
          </div>
          <Button v-if="isDeveloper" size="sm" @click="openChannelDialog()">
            <Plus class="mr-2 h-4 w-4" />添加渠道
          </Button>
        </CardHeader>
        <CardContent>
          <div v-if="channels.length === 0" class="text-center py-8 text-muted-foreground">
            <Layers class="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>还没有渠道，点击上方按钮添加</p>
          </div>
          <div v-else class="space-y-3">
            <div v-for="channel in channels" :key="channel.id" class="flex items-center justify-between p-4 rounded-lg border">
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-lg flex items-center justify-center" :class="getChannelClass(channel.channel_type)">
                  <Layers class="h-5 w-5" :class="getChannelIconClass(channel.channel_type)" />
                </div>
                <div>
                  <p class="font-medium">{{ channel.name }}</p>
                  <p class="text-sm text-muted-foreground">{{ getChannelTypeName(channel.channel_type) }}</p>
                  <div class="mt-1 flex gap-1">
                    <Badge v-if="channel.access_mode === 'invite'" variant="outline">仅限邀请 · {{ channel.tester_count }} 人</Badge>
                    <Badge v-else-if="channel.access_mode === 'authenticated'" variant="outline">登录用户</Badge>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Badge :variant="channel.is_active ? 'default' : 'secondary'">
                  {{ channel.is_active ? '启用' : '禁用' }}
                </Badge>
                <template v-if="isDeveloper">
                  <Button v-if="channel.access_mode === 'invite'" variant="outline" size="sm" @click="openBetaDialog(channel)">管理内测</Button>
                  <Button variant="ghost" size="icon" class="h-8 w-8" @click="openChannelDialog(channel)">
                    <Edit class="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteChannel(channel.id)">
                    <Trash2 class="h-4 w-4" />
                  </Button>
                </template>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- 团队成员 -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>团队协作</CardTitle>
            <CardDescription>管理软件的开发与维护成员</CardDescription>
          </div>
          <Button v-if="isAdmin" size="sm" @click="closeMemberDialog(); showAddMemberDialog = true">
            <UserPlus class="mr-2 h-4 w-4" />添加成员
          </Button>
        </CardHeader>
        <CardContent>
          <div v-if="members.length === 0" class="text-center py-8 text-muted-foreground">
            <Users class="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>暂无其他成员</p>
          </div>
          <div v-else class="space-y-3">
            <div v-for="member in members" :key="member.id" class="flex items-center justify-between p-4 rounded-lg border">
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                  <User class="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="font-medium">{{ member.username }}</p>
                    <Badge variant="outline" class="text-[10px] uppercase">{{ member.role }}</Badge>
                  </div>
                  <p class="text-xs text-muted-foreground">{{ member.email }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <!-- 编辑角色按钮：admin/owner 可见，但不能改 owner -->
                <Button
                  v-if="isAdmin && member.role !== 'owner'"
                  variant="ghost"
                  size="icon"
                  class="h-8 w-8"
                  title="修改角色"
                  @click="openEditMemberDialog(member)"
                >
                  <Edit class="h-4 w-4" />
                </Button>
                <!-- 退出/踢出按钮 -->
                <Button
                  v-if="canRemoveMember(member)"
                  variant="ghost"
                  size="icon"
                  class="h-8 w-8 text-destructive hover:bg-destructive/10"
                  :title="member.username === currentUser ? '离开团队' : '从团队移除'"
                  @click="handleRemoveMember(member)"
                >
                  <LogOut v-if="member.username === currentUser" class="h-4 w-4" />
                  <Trash2 v-else class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 客户端检查更新 API -->
    <Card v-show="!loading">
      <CardHeader>
        <CardTitle>客户端 API</CardTitle>
        <CardDescription>在客户端使用以下接口检查更新</CardDescription>
      </CardHeader>
      <CardContent>
        <div class="space-y-4">
          <div>
            <p class="text-sm text-muted-foreground mb-2">检查更新接口</p>
            <code class="block p-3 bg-muted rounded-lg text-sm">
              GET {{ apiBase }}/distribute/check/{{ software?.slug }}/?version=1.0.0&os=win10&arch=x64&channel=stable&user_id=xxx
            </code>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p class="font-medium">版本号</p>
              <p class="text-muted-foreground">当前版本号</p>
            </div>
            <div>
              <p class="font-medium">操作系统</p>
              <p class="text-muted-foreground">操作系统（win10、linux 等）</p>
            </div>
            <div>
              <p class="font-medium">系统架构</p>
              <p class="text-muted-foreground">架构 (x64, arm64)</p>
            </div>
            <div>
              <p class="font-medium">发布渠道</p>
              <p class="text-muted-foreground">渠道类型 (stable, beta...)</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 编辑软件对话框 -->
    <Dialog :open="showEditDialog" @update:open="(v) => { if (!v) showEditDialog = false }">
      <DialogContent class="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>编辑软件</DialogTitle>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>软件名称</Label>
            <Input v-model="editForm.name" />
          </div>
          <div class="space-y-2">
            <Label>URL标识 (slug)</Label>
            <Input v-model="editForm.slug" />
          </div>
          <div class="space-y-2">
            <Label>描述</Label>
            <Textarea v-model="editForm.description" rows="3" />
          </div>
          <div class="space-y-2">
            <Label>支持平台</Label>
            <div class="flex gap-2 flex-wrap">
              <Badge
                v-for="platform in ['Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Web']"
                :key="platform"
                :variant="editForm.platforms.includes(platform) ? 'default' : 'outline'"
                class="cursor-pointer"
                @click="togglePlatform(platform)"
              >
                {{ platform }}
              </Badge>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showEditDialog = false">取消</Button>
          <Button :disabled="submitting" @click="saveSoftware">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 渠道对话框 -->
    <Dialog :open="showChannelDialog" @update:open="(v) => { if (!v) closeChannelDialog() }">
      <DialogContent class="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{{ editingChannel ? '编辑渠道' : '添加渠道' }}</DialogTitle>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>渠道名称</Label>
            <Input v-model="channelForm.name" placeholder="例如：稳定版" />
          </div>
          <div class="space-y-2">
            <Label>渠道类型</Label>
            <Input v-model="channelForm.channel_type" placeholder="如 stable、beta、内测通道、华为应用市场等" />
          </div>
          <div class="space-y-2">
            <Label>访问模式</Label>
            <Select v-model="channelForm.access_mode">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="public">公开</SelectItem>
                <SelectItem value="invite">仅限邀请</SelectItem>
                <SelectItem value="authenticated">登录用户</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="channelForm.access_mode === 'invite'" class="space-y-2">
            <Label>最大测试人数</Label>
            <Input
              :model-value="channelForm.max_testers ?? ''"
              type="number"
              min="1"
              placeholder="留空表示不限制"
              @update:model-value="channelForm.max_testers = $event === '' ? null : Number($event)"
            />
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" id="channel-active" v-model="channelForm.is_active" class="h-4 w-4" />
            <Label for="channel-active">启用此渠道</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeChannelDialog">取消</Button>
          <Button :disabled="channelSubmitting" @click="saveChannel">
            <Loader2 v-if="channelSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="showBetaDialog" @update:open="showBetaDialog = $event">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>{{ selectedBetaChannel?.name }} 内测管理</DialogTitle>
          <DialogDescription>通过邮件发送邀请码，并管理已经加入的测试者。</DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-4">
          <Input v-model="inviteForm.email" type="email" placeholder="测试者邮箱" class="sm:col-span-2" />
          <Input v-model="inviteForm.expires_at" type="datetime-local" />
          <Button :disabled="inviteSending || !inviteForm.email" @click="sendBetaInvite"><Mail class="mr-2 h-4 w-4" />发送邀请</Button>
        </div>
        <div v-if="lastInviteUrl" class="rounded-md border bg-muted p-3 text-sm">
          <p class="font-medium">邀请已发送，也可复制链接</p>
          <code class="mt-1 block break-all text-xs">{{ lastInviteUrl }}</code>
        </div>
        <div class="space-y-2">
          <h4 class="font-medium">测试者</h4>
          <p v-if="betaTesters.length === 0" class="text-sm text-muted-foreground">暂无测试者</p>
          <div v-for="tester in betaTesters" :key="tester.id" class="flex items-center justify-between rounded-md border p-3">
            <div><p class="font-medium">{{ tester.username }}</p><p class="text-xs text-muted-foreground">{{ tester.email }} · {{ formatDate(tester.joined_at) }}</p></div>
            <Button variant="ghost" size="icon" class="text-destructive" @click="removeBetaTester(tester.id)"><Trash2 class="h-4 w-4" /></Button>
          </div>
        </div>
        <div class="space-y-2">
          <h4 class="font-medium">邀请记录</h4>
          <div v-for="invite in betaInvites" :key="invite.id" class="flex items-center justify-between rounded-md border p-3">
            <div><p class="font-medium">{{ invite.email }}</p><p class="text-xs text-muted-foreground">已用 {{ invite.used_count }}/{{ invite.max_uses }} · {{ invite.is_active ? '有效' : '已撤销' }}</p></div>
            <Button v-if="invite.is_active" variant="ghost" size="sm" @click="revokeBetaInvite(invite.id)">撤销</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <!-- 添加/编辑成员对话框 -->
    <Dialog :open="showAddMemberDialog" @update:open="(v) => { if (!v) closeMemberDialog() }">
      <DialogContent class="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{{ editingMember ? '修改成员角色' : '添加团队成员' }}</DialogTitle>
          <DialogDescription>{{ editingMember ? '调整该成员的角色和权限。' : '输入用户名并分配权限角色。' }}</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>用户名</Label>
            <Input v-model="memberForm.username" placeholder="输入成员用户名" :disabled="!!editingMember" />
          </div>
          <div class="space-y-2">
            <Label>角色权限</Label>
            <Select v-model="memberForm.role">
              <SelectTrigger>
                <SelectValue placeholder="选择角色" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">管理员 (Admin)</SelectItem>
                <SelectItem value="developer">开发者 (Developer)</SelectItem>
                <SelectItem value="viewer">观察者 (Viewer)</SelectItem>
                <SelectItem value="custom">自定义 (Custom)</SelectItem>
              </SelectContent>
            </Select>
            
            <!-- 自定义权限勾选 -->
            <div v-if="memberForm.role === 'custom'" class="grid grid-cols-2 gap-4 mt-4 p-3 border rounded-md bg-muted/20">
              <div class="flex items-center gap-2">
                <Checkbox id="perm-dist" v-model:checked="memberForm.permissions.distribute" />
                <Label for="perm-dist" class="text-xs cursor-pointer">分发管理</Label>
              </div>
              <div class="flex items-center gap-2">
                <Checkbox id="perm-tele" v-model:checked="memberForm.permissions.telemetry" />
                <Label for="perm-tele" class="text-xs cursor-pointer">遥测监控</Label>
              </div>
              <div class="flex items-center gap-2">
                <Checkbox id="perm-conf" v-model:checked="memberForm.permissions.dyconfig" />
                <Label for="perm-conf" class="text-xs cursor-pointer">云端配置</Label>
              </div>
            </div>
            
            <p class="text-[10px] text-muted-foreground mt-1">
              Admin: 可管理成员; Developer: 可管理版本与配置; Viewer: 仅查看。
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeMemberDialog">取消</Button>
          <Button :disabled="memberSubmitting" @click="saveMember">
            <Loader2 v-if="memberSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ editingMember ? '保存修改' : '确认添加' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import Checkbox from '@/components/ui/Checkbox.vue'
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription 
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthStore } from '@/stores/auth'
import { softwareApi, channelApi, type Software, type Channel, type SoftwareMember, type BetaInvite, type BetaTester } from '@/api/distribute'
import { 
  Box, Edit, GitBranch, Plus, ChevronRight, Layers, 
  Trash2, Loader2, Copy, UserPlus, Users, User, LogOut, RefreshCw,
  Key, Activity, Megaphone, Download, Shield, Mail, Eye, EyeOff, Check
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const softwareId = computed(() => route.params.id as string)
// 对外展示的客户端 API 基地址：优先环境变量，否则同源 /api
const apiBase = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api').replace(/\/+$/, '')

type SoftwareDetail = Software & { owner: number }
type MemberRole = SoftwareMember['role'] | 'custom'
type MemberPermissions = Record<string, boolean>
type SoftwareMemberDetail = Omit<SoftwareMember, 'role'> & {
  role: MemberRole
  permissions: MemberPermissions
}

const software = ref<SoftwareDetail | null>(null)
const channels = ref<Channel[]>([])
const members = ref<SoftwareMemberDetail[]>([])
const loading = ref(false)
const showEditDialog = ref(false)
const submitting = ref(false)
const showChannelDialog = ref(false)
const editingChannel = ref<Channel | null>(null)
const channelSubmitting = ref(false)
const tokenCopied = ref<string | null>(null)
// 令牌默认遮罩，仅显示末 4 位；按类型记录已切换为明文的令牌
const visibleTokens = ref<Record<string, boolean>>({})
function maskToken(token: string) {
  return '••••••' + token.slice(-4)
}
function toggleTokenVisibility(type: string) {
  visibleTokens.value[type] = !visibleTokens.value[type]
}

const currentUser = computed(() => authStore.user?.username)
const currentUserRole = computed(() => {
  if (software.value?.owner === authStore.user?.id) return 'owner'
  const member = members.value.find(m => m.username === currentUser.value)
  if (!member) return 'viewer'
  
  if (member.role === 'custom') {
    // 简化处理：只要有任何一个自定义权限位，就认为具备一定的 Developer 权限
    // 后端会进行精确的模块级校验
    return 'custom'
  }
  return member.role
})

const isOwner = computed(() => currentUserRole.value === 'owner')
const isAdmin = computed(() => ['owner', 'admin'].includes(currentUserRole.value))
const isDeveloper = computed(() => {
  if (['owner', 'admin', 'developer'].includes(currentUserRole.value)) return true
  if (currentUserRole.value === 'custom') {
    const member = members.value.find(m => m.username === currentUser.value)
    // 只要有任何模块的写权限，就显示相关 UI
    return Object.values(member?.permissions || {}).some(v => v === true)
  }
  return false
})

// 成员管理
const showAddMemberDialog = ref(false)
const memberSubmitting = ref(false)
const editingMember = ref<SoftwareMemberDetail | null>(null)
const memberForm = reactive<{
  username: string
  role: Exclude<MemberRole, 'owner'>
  permissions: MemberPermissions
}>({
  username: '',
  role: 'viewer',
  permissions: {
    distribute: false,
    telemetry: false,
    dyconfig: false
  }
})

const editForm = reactive({
  name: '',
  slug: '',
  description: '',
  platforms: [] as string[],
})

const channelForm = reactive({
  name: '',
  channel_type: 'stable',
  access_mode: 'public' as Channel['access_mode'],
  max_testers: null as number | null,
  is_active: true,
})
const showBetaDialog = ref(false)
const selectedBetaChannel = ref<Channel | null>(null)
const betaTesters = ref<BetaTester[]>([])
const betaInvites = ref<BetaInvite[]>([])
const inviteSending = ref(false)
const lastInviteUrl = ref('')
const inviteForm = reactive({ email: '', expires_at: '' })

async function loadData() {
  loading.value = true
  try {
    const [softwareRes, channelsRes, membersRes] = await Promise.all([
      softwareApi.get(softwareId.value),
      softwareApi.channels(softwareId.value),
      softwareApi.members.list(softwareId.value),
    ])
    software.value = softwareRes.data as SoftwareDetail
    channels.value = channelsRes.data
    members.value = membersRes.data.map(member => ({
      ...member,
      role: member.role as MemberRole,
      permissions: (member as SoftwareMember & { permissions?: MemberPermissions }).permissions || {},
    }))
    
    // 初始化编辑表单
    editForm.name = softwareRes.data.name
    editForm.slug = softwareRes.data.slug
    editForm.description = softwareRes.data.description || ''
    editForm.platforms = [...softwareRes.data.platforms]
  } catch (error: any) {
    console.error('加载软件详情失败:', error)
    alert('加载数据失败: ' + errMsg(error, '未知错误'))
  } finally {
    loading.value = false
  }
}

function canRemoveMember(member: SoftwareMemberDetail) {
  // 不能移除软件所有者（无论是踢出还是主动离开）
  if (member.role === 'owner' && software.value?.owner === member.user) return false
  
  // 1. 如果是自己：可以主动离开
  if (member.username === currentUser.value) return true
  
  // 2. 如果是他人：需要当前用户是 Admin 或 Owner 才能踢出
  const myMember = members.value.find(m => m.username === currentUser.value)
  return myMember && ['owner', 'admin'].includes(myMember.role)
}

async function handleRemoveMember(member: SoftwareMemberDetail) {
  const isSelf = member.username === currentUser.value
  const confirmMsg = isSelf 
    ? '确定要离开该团队吗？离开后你将无法再访问该软件的管理后台。' 
    : `确定要将成员 ${member.username} 从团队中移除吗？`
  
  if (!confirm(confirmMsg)) return
  
  try {
    await softwareApi.members.remove(softwareId.value, member.id)
    if (isSelf) {
      // 如果是主动离开，重定向回列表页
      router.push({ name: 'softwares' })
    } else {
      await loadData()
    }
  } catch (error: any) {
    alert(error.response?.data?.detail || '操作失败')
  }
}

async function copyToClipboard(token: string, type: string) {
  try {
    await navigator.clipboard.writeText(token)
    tokenCopied.value = type
    setTimeout(() => { tokenCopied.value = null }, 2000)
  } catch (e) {
    alert('复制失败')
  }
}

async function handleResetToken(type: string) {
  const tokenNames: Record<string, string> = {
    main: '主访问令牌',
    telemetry: '遥测数据令牌',
    announcement: '公告令牌',
    update: '更新检查令牌'
  }
  
  const tokenName = tokenNames[type] || '令牌'
  
  if (!confirm(`确定要重置${tokenName}吗？\n\n⚠️ 重置后旧的${tokenName}将立即失效，所有使用该令牌的客户端需要更新配置！`)) return
  
  try {
    let res
    switch (type) {
      case 'main':
        res = await softwareApi.resetToken(softwareId.value)
        break
      case 'telemetry':
        res = await softwareApi.resetTelemetryToken(softwareId.value)
        break
      case 'announcement':
        res = await softwareApi.resetAnnouncementToken(softwareId.value)
        break
      case 'update':
        res = await softwareApi.resetUpdateToken(softwareId.value)
        break
      default:
        throw new Error('未知的令牌类型')
    }
    
    if (res.data.success) {
      await loadData()
      alert(`${tokenName}已成功重置`)
    }
  } catch (error: any) {
    alert(error.response?.data?.detail || error.response?.data?.message || '操作失败')
  }
}

async function handleDeleteSoftware() {
  if (!confirm('危险！确定要永久删除该软件吗？此操作将删除所有版本、配置和遥测数据，且不可恢复！')) return
  const code = prompt('请输入软件网址标识以确认删除：')
  if (code !== software.value?.slug) {
    alert('输入错误，操作已取消')
    return
  }
  
  try {
    await softwareApi.delete(softwareId.value)
    router.push('/dashboard/distribute/softwares')
  } catch (error: any) {
    alert(error.response?.data?.detail || '删除失败')
  }
}

async function addMember() {
  if (!memberForm.username) return
  memberSubmitting.value = true
  try {
    await softwareApi.members.add(softwareId.value, memberForm)
    await loadData()
    showAddMemberDialog.value = false
    memberForm.username = ''
    memberForm.role = 'viewer'
    memberForm.permissions = {
      distribute: false,
      telemetry: false,
      dyconfig: false
    }
  } catch (error: any) {
    alert(error.response?.data?.detail || '邀请失败')
  } finally {
    memberSubmitting.value = false
  }
}

function openEditMemberDialog(member: SoftwareMemberDetail) {
  editingMember.value = member
  memberForm.username = member.username
  memberForm.role = member.role as Exclude<MemberRole, 'owner'>
  memberForm.permissions = {
    distribute: member.permissions?.distribute || false,
    telemetry: member.permissions?.telemetry || false,
    dyconfig: member.permissions?.dyconfig || false,
  }
  showAddMemberDialog.value = true
}

function closeMemberDialog() {
  showAddMemberDialog.value = false
  editingMember.value = null
  memberForm.username = ''
  memberForm.role = 'viewer'
  memberForm.permissions = {
    distribute: false,
    telemetry: false,
    dyconfig: false
  }
}

async function saveMember() {
  // 编辑模式：调用 update 接口；新建模式：调用 add 接口
  if (editingMember.value) {
    memberSubmitting.value = true
    try {
      await softwareApi.members.update(softwareId.value, editingMember.value.id, {
        role: memberForm.role,
        permissions: memberForm.permissions,
      })
      await loadData()
      closeMemberDialog()
    } catch (error: any) {
      alert(error.response?.data?.detail || '修改失败')
    } finally {
      memberSubmitting.value = false
    }
    return
  }
  await addMember()
}

function togglePlatform(platform: string) {
  const idx = editForm.platforms.indexOf(platform)
  if (idx > -1) {
    editForm.platforms.splice(idx, 1)
  } else {
    editForm.platforms.push(platform)
  }
}

async function saveSoftware() {
  submitting.value = true
  try {
    await softwareApi.update(softwareId.value, editForm)
    await loadData()
    showEditDialog.value = false
  } catch (error: any) {
    alert('保存失败: ' + errMsg(error, '未知错误'))
  } finally {
    submitting.value = false
  }
}

function openChannelDialog(channel?: Channel) {
  if (channel) {
    editingChannel.value = channel
    channelForm.name = channel.name
    channelForm.channel_type = channel.channel_type
    channelForm.access_mode = channel.access_mode
    channelForm.max_testers = channel.max_testers
    channelForm.is_active = channel.is_active
  } else {
    editingChannel.value = null
    channelForm.name = ''
    channelForm.channel_type = ''
    channelForm.access_mode = 'public'
    channelForm.max_testers = null
    channelForm.is_active = true
  }
  showChannelDialog.value = true
}

function closeChannelDialog() {
  showChannelDialog.value = false
  editingChannel.value = null
}

async function saveChannel() {
  channelSubmitting.value = true
  try {
    const data = {
      ...channelForm,
      software: softwareId.value,
    }
    if (editingChannel.value) {
      await channelApi.update(editingChannel.value.id, data)
    } else {
      await channelApi.create(data)
    }
    closeChannelDialog()
    await loadData()
  } catch (error: any) {
    alert('保存渠道失败: ' + errMsg(error, '未知错误'))
  } finally {
    channelSubmitting.value = false
  }
}

async function deleteChannel(id: string) {
  if (!confirm('确定要删除这个渠道吗？')) return
  try {
    await channelApi.delete(id)
    await loadData()
  } catch (error: any) {
    alert('删除渠道失败: ' + errMsg(error, '未知错误'))
  }
}

async function loadBetaData() {
  if (!selectedBetaChannel.value) return
  try {
    const [testersRes, invitesRes] = await Promise.all([
      channelApi.testers(selectedBetaChannel.value.id),
      channelApi.invites(selectedBetaChannel.value.id),
    ])
    betaTesters.value = testersRes.data
    betaInvites.value = invitesRes.data
  } catch (error: any) {
    console.error('加载内测数据失败:', error)
    alert('加载内测数据失败: ' + errMsg(error, '未知错误'))
  }
}

async function openBetaDialog(channel: Channel) {
  selectedBetaChannel.value = channel
  showBetaDialog.value = true
  lastInviteUrl.value = ''
  await loadBetaData()
}

async function sendBetaInvite() {
  if (!selectedBetaChannel.value || !inviteForm.email) return
  inviteSending.value = true
  try {
    const response = await channelApi.invite(selectedBetaChannel.value.id, {
      email: inviteForm.email,
      expires_at: inviteForm.expires_at ? new Date(inviteForm.expires_at).toISOString() : null,
    })
    lastInviteUrl.value = response.data.redeem_url || ''
    inviteForm.email = ''
    inviteForm.expires_at = ''
    await loadBetaData()
  } catch (error: any) {
    alert(error.response?.data?.detail || JSON.stringify(error.response?.data || '发送邀请失败'))
  } finally {
    inviteSending.value = false
  }
}

async function removeBetaTester(testerId: string) {
  if (!selectedBetaChannel.value || !confirm('确定移除该测试者吗？')) return
  try {
    await channelApi.removeTester(selectedBetaChannel.value.id, testerId)
    await loadBetaData()
    await loadData()
  } catch (error: any) {
    alert('移除测试者失败: ' + errMsg(error, '未知错误'))
  }
}

async function revokeBetaInvite(inviteId: string) {
  if (!selectedBetaChannel.value) return
  try {
    await channelApi.revokeInvite(selectedBetaChannel.value.id, inviteId)
    await loadBetaData()
  } catch (error: any) {
    alert('撤销邀请失败: ' + errMsg(error, '未知错误'))
  }
}

function getChannelTypeName(type: string) {
  const map: Record<string, string> = {
    stable: '稳定版',
    beta: '测试版',
    nightly: '夜间版',
    enterprise: '企业版',
  }
  return map[type] || type
}

function getChannelClass(type: string) {
  const map: Record<string, string> = {
    stable: 'bg-green-100',
    beta: 'bg-blue-100',
    nightly: 'bg-purple-100',
    enterprise: 'bg-orange-100',
  }
  return map[type] || 'bg-gray-100'
}

function getChannelIconClass(type: string) {
  const map: Record<string, string> = {
    stable: 'text-green-600',
    beta: 'text-blue-600',
    nightly: 'text-purple-600',
    enterprise: 'text-orange-600',
  }
  return map[type] || 'text-gray-600'
}

function formatDate(date?: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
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
