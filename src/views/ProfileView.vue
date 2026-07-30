<template>
  <div class="max-w-2xl mx-auto space-y-6">
    <!-- 基本信息 -->
    <Card>
      <CardHeader>
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-4">
            <div class="h-20 w-20 rounded-full overflow-hidden bg-muted flex items-center justify-center">
              <img v-if="authStore.user?.avatar" :src="authStore.user.avatar" alt="头像" class="h-full w-full object-cover" />
              <User v-else class="h-10 w-10 text-muted-foreground" />
            </div>
            <div>
              <CardTitle class="text-2xl">{{ authStore.user?.nickname || authStore.user?.username || '用户' }}</CardTitle>
              <CardDescription>{{ authStore.user?.email }}</CardDescription>
            </div>
          </div>
          <Button variant="outline" size="sm" @click="handleLogout">
            <LogOut class="mr-2 h-4 w-4" />退出登录
          </Button>
        </div>
      </CardHeader>
    </Card>

    <!-- 个人信息 -->
    <Card>
      <CardHeader>
        <CardTitle>个人信息</CardTitle>
        <CardDescription>更新您的个人资料</CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div class="grid gap-4 md:grid-cols-2">
          <div class="space-y-2"><Label>用户名</Label><Input :value="authStore.user?.username" disabled /></div>
          <div class="space-y-2"><Label>邮箱</Label><Input :value="authStore.user?.email" disabled /></div>
        </div>
        <div class="grid gap-4 md:grid-cols-2">
          <div class="space-y-2"><Label for="nickname">昵称</Label><Input id="nickname" v-model="form.nickname" /></div>
          <div class="space-y-2"><Label for="phone">手机号</Label><Input id="phone" v-model="form.phone" /></div>
        </div>
        <div class="space-y-2">
          <Label for="bio">个人简介</Label>
          <textarea id="bio" v-model="form.bio" class="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" rows="3" />
        </div>
        <div class="flex justify-end">
          <Button @click="handleSave" :disabled="authStore.isLoading">
            <Save class="mr-2 h-4 w-4" />{{ authStore.isLoading ? '保存中...' : '保存修改' }}
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- GitHub 账号绑定 -->
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <Github class="h-5 w-5" />
          GitHub 账号绑定
        </CardTitle>
        <CardDescription>绑定 GitHub 账号后可选择仓库 Release 作为更新包</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loadingGithub" class="flex justify-center py-4">
          <Loader2 class="h-6 w-6 animate-spin" />
        </div>
        <div v-else-if="githubAccount" class="space-y-4">
          <div class="flex items-center gap-4 p-4 rounded-lg border bg-muted/50">
            <img :src="githubAccount.github_avatar" class="h-12 w-12 rounded-full" />
            <div class="flex-1">
              <p class="font-medium">{{ githubAccount.github_name || githubAccount.github_login }}</p>
              <p class="text-sm text-muted-foreground">@{{ githubAccount.github_login }}</p>
            </div>
            <Button variant="outline" size="sm" @click="handleUnbindGithub" :disabled="unlinking">
              <Unlink class="mr-2 h-4 w-4" />解绑
            </Button>
          </div>
          <p class="text-xs text-muted-foreground">
            绑定时间: {{ formatDate(githubAccount.created_at) }}
          </p>
        </div>
        <div v-else class="text-center py-8">
          <Github class="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p class="text-muted-foreground mb-4">绑定 GitHub 账号以使用仓库 Release 功能</p>
          <Button @click="handleBindGithub" :disabled="linking">
            <Loader2 v-if="linking" class="mr-2 h-4 w-4 animate-spin" />
            <Github class="mr-2 h-4 w-4" />绑定 GitHub
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- Gitea 账号绑定 -->
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <GitBranch class="h-5 w-5" />
          OSGame.net 账号绑定
        </CardTitle>
        <CardDescription>绑定 OSGame.net 账号后可选择仓库作为游戏源码</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loadingGitea" class="flex justify-center py-4">
          <Loader2 class="h-6 w-6 animate-spin" />
        </div>
        <div v-else-if="giteaAccount?.connected" class="space-y-4">
          <div class="flex items-center gap-4 p-4 rounded-lg border bg-muted/50">
            <div class="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <GitBranch class="h-6 w-6 text-primary" />
            </div>
            <div class="flex-1">
              <p class="font-medium">{{ giteaAccount.gitea_username }}</p>
              <p class="text-sm text-muted-foreground">OSGame.net ID: {{ giteaAccount.gitea_id }}</p>
            </div>
            <Button variant="outline" size="sm" @click="handleUnbindGitea" :disabled="giteaUnlinking">
              <Unlink class="mr-2 h-4 w-4" />解绑
            </Button>
          </div>
          <p class="text-xs text-muted-foreground">
            绑定时间: {{ formatDate(giteaAccount.gitea_connected_at) }}
          </p>
        </div>
        <div v-else class="text-center py-8">
          <GitBranch class="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p class="text-muted-foreground mb-4">绑定 开源游戏仓库 账号以使用仓库功能</p>
          <Button @click="handleBindGitea" :disabled="giteaLinking">
            <Loader2 v-if="giteaLinking" class="mr-2 h-4 w-4 animate-spin" />
            <GitBranch class="mr-2 h-4 w-4" />绑定 OSGame.net
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- GitHub 加速镜像 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <div>
            <CardTitle>GitHub 加速镜像</CardTitle>
            <CardDescription>配置自定义加速域名，加快 GitHub 文件下载速度</CardDescription>
          </div>
          <Button size="sm" @click="showAddMirrorDialog = true">
            <Plus class="mr-2 h-4 w-4" />添加镜像
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="loadingMirrors" class="flex justify-center py-4">
          <Loader2 class="h-6 w-6 animate-spin" />
        </div>
        <div v-else-if="mirrors.length === 0" class="text-center py-8 text-muted-foreground">
          <Server class="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>暂无加速镜像配置</p>
          <p class="text-xs mt-2">添加镜像后，GitHub 文件下载将自动使用加速</p>
        </div>
        <div v-else class="space-y-3">
          <div v-for="mirror in mirrors" :key="mirror.id" class="flex items-center justify-between p-3 rounded-lg border">
            <div class="flex items-center gap-3">
              <div :class="['h-2 w-2 rounded-full', mirror.is_active ? 'bg-green-500' : 'bg-gray-400']" />
              <div>
                <p class="font-medium">{{ mirror.name }}</p>
                <p class="text-xs text-muted-foreground">{{ mirror.base_url }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs text-muted-foreground">优先级: {{ mirror.priority }}</span>
              <Button variant="ghost" size="icon" class="h-8 w-8" @click="editMirror(mirror)">
                <Pencil class="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteMirror(mirror.id)">
                <Trash2 class="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 账号信息 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <CardTitle>账号安全</CardTitle>
          <Button variant="link" size="sm" class="h-auto p-0 text-primary" @click="goToAuthCenter">
            <ExternalLink class="mr-1 h-3 w-3" />云认证账号管理
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div class="space-y-4">
          <div class="bg-primary/5 border border-primary/20 rounded-lg p-3 flex items-start gap-3">
            <ShieldCheck class="h-5 w-5 text-primary mt-0.5" />
            <div class="text-sm">
              <p class="font-semibold text-primary">账号安全提醒</p>
              <p class="text-muted-foreground leading-relaxed">
                为了您的账号安全，修改<strong>邮箱</strong>或<strong>登录密码</strong>请前往云认证中心进行操作。
              </p>
            </div>
          </div>

          <div class="space-y-3">
            <div class="flex items-center justify-between py-2 border-b"><span class="text-muted-foreground">注册时间</span><span class="font-medium">{{ formatDate(authStore.user?.date_joined) }}</span></div>
            <div class="flex items-center justify-between py-2 border-b"><span class="text-muted-foreground">最后登录</span><span class="font-medium">{{ formatDate(authStore.user?.last_login) }}</span></div>
            <div class="flex items-center justify-between py-2">
              <span class="text-muted-foreground">账号状态</span>
              <span :class="['px-2 py-1 rounded text-xs font-medium', authStore.user?.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200']">
                {{ authStore.user?.is_active ? '正常' : '禁用' }}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 添加/编辑镜像对话框 -->
    <Dialog :open="showAddMirrorDialog" @update:open="(v) => { if (!v) closeMirrorDialog() }">
      <DialogContent class="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{{ editingMirror ? '编辑镜像' : '添加镜像' }}</DialogTitle>
          <DialogDescription>配置 GitHub 加速镜像</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>镜像名称</Label>
            <Input v-model="mirrorForm.name" placeholder="如: ghproxy" />
          </div>
          <div class="space-y-2">
            <Label>基础 URL</Label>
            <Input v-model="mirrorForm.base_url" placeholder="如: https://mirror.ghproxy.com" />
            <p class="text-xs text-muted-foreground">下载链接会拼接为: {基础URL}/{原始URL}</p>
          </div>
          <div class="space-y-2">
            <Label>优先级</Label>
            <Input v-model.number="mirrorForm.priority" type="number" placeholder="数字越小越优先" />
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" id="mirror-active" v-model="mirrorForm.is_active" class="rounded" />
            <Label for="mirror-active">启用</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeMirrorDialog">取消</Button>
          <Button :disabled="savingMirror" @click="saveMirror">
            <Loader2 v-if="savingMirror" class="mr-2 h-4 w-4 animate-spin" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { 
  User, LogOut, Save, Github, Loader2, Unlink, Plus, 
  Server, Pencil, Trash2, GitBranch, ExternalLink, ShieldCheck 
} from 'lucide-vue-next'
import { githubApi, type GitHubAccount, type GitHubMirror } from '@/api/github'
import { giteaApi, type GiteaAccount } from '@/api/gitea'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const form = ref({ nickname: '', phone: '', bio: '' })

// GitHub 绑定
const loadingGithub = ref(false)
const githubAccount = ref<GitHubAccount | null>(null)
const linking = ref(false)
const unlinking = ref(false)

// Gitea 绑定
const loadingGitea = ref(false)
const giteaAccount = ref<GiteaAccount | null>(null)
const giteaLinking = ref(false)
const giteaUnlinking = ref(false)

// 加速镜像
const loadingMirrors = ref(false)
const mirrors = ref<GitHubMirror[]>([])
const showAddMirrorDialog = ref(false)
const editingMirror = ref<GitHubMirror | null>(null)
const savingMirror = ref(false)
const mirrorForm = ref({
  name: '',
  base_url: '',
  is_active: true,
  priority: 0,
})

onMounted(async () => {
  if (!authStore.user) await authStore.fetchUser()
  form.value = { nickname: authStore.user?.nickname || '', phone: authStore.user?.phone || '', bio: authStore.user?.bio || '' }

  // 加载 GitHub 绑定信息
  await loadGithubAccount()
  // 加载 Gitea 绑定信息
  await loadGiteaAccount()
  await loadMirrors()

  // 检查 OAuth 回调结果
  const githubResult = route.query.github
  if (githubResult === 'success') {
    alert('GitHub 绑定成功！')
    router.replace({ query: {} })
  } else if (githubResult === 'error') {
    alert('GitHub 绑定失败: ' + route.query.msg)
    router.replace({ query: {} })
  }

  // 检查 Gitea OAuth 回调结果
  const giteaResult = route.query.gitea
  if (giteaResult === 'success') {
    alert('Gitea 绑定成功！')
    router.replace({ query: {} })
    await loadGiteaAccount()
  } else if (giteaResult === 'error') {
    alert('Gitea 绑定失败: ' + route.query.msg)
    router.replace({ query: {} })
  }
})

async function loadGithubAccount() {
  loadingGithub.value = true
  try {
    const res = await githubApi.getAccount()
    githubAccount.value = res.data
  } finally {
    loadingGithub.value = false
  }
}

async function loadGiteaAccount() {
  loadingGitea.value = true
  try {
    const res = await giteaApi.getAccount()
    giteaAccount.value = res.data
  } finally {
    loadingGitea.value = false
  }
}

async function loadMirrors() {
  loadingMirrors.value = true
  try {
    const res = await githubApi.getMirrors()
    mirrors.value = res.data
  } finally {
    loadingMirrors.value = false
  }
}

async function handleBindGithub() {
  linking.value = true
  try {
    const res = await githubApi.getOAuthUrl()
    window.location.href = res.data.auth_url
  } catch (e: any) {
    alert('获取授权链接失败: ' + (e.response?.data?.error || e.message))
  } finally {
    linking.value = false
  }
}

async function handleUnbindGithub() {
  if (!confirm('确定要解绑 GitHub 账号吗？')) return
  unlinking.value = true
  try {
    await githubApi.unbind()
    githubAccount.value = null
    alert('解绑成功')
  } catch (e: any) {
    alert('解绑失败: ' + (e.response?.data?.error || e.message))
  } finally {
    unlinking.value = false
  }
}

async function handleBindGitea() {
  giteaLinking.value = true
  try {
    const res = await giteaApi.getOAuthUrl()
    if (res.data.state) localStorage.setItem('gitea_oauth_state', res.data.state)
    window.location.href = res.data.auth_url
  } catch (e: any) {
    alert('获取授权链接失败: ' + (e.response?.data?.error || e.message))
  } finally {
    giteaLinking.value = false
  }
}

async function handleUnbindGitea() {
  if (!confirm('确定要解绑 Gitea 账号吗？')) return
  giteaUnlinking.value = true
  try {
    await giteaApi.unbind()
    giteaAccount.value = null
    alert('解绑成功')
  } catch (e: any) {
    alert('解绑失败: ' + (e.response?.data?.error || e.message))
  } finally {
    giteaUnlinking.value = false
  }
}

function editMirror(mirror: GitHubMirror) {
  editingMirror.value = mirror
  mirrorForm.value = {
    name: mirror.name,
    base_url: mirror.base_url,
    is_active: mirror.is_active,
    priority: mirror.priority,
  }
  showAddMirrorDialog.value = true
}

function closeMirrorDialog() {
  showAddMirrorDialog.value = false
  editingMirror.value = null
  mirrorForm.value = { name: '', base_url: '', is_active: true, priority: 0 }
}

async function saveMirror() {
  if (!mirrorForm.value.name || !mirrorForm.value.base_url) {
    alert('请填写完整信息')
    return
  }
  savingMirror.value = true
  try {
    if (editingMirror.value) {
      await githubApi.updateMirror(editingMirror.value.id, mirrorForm.value)
    } else {
      await githubApi.createMirror(mirrorForm.value)
    }
    closeMirrorDialog()
    await loadMirrors()
  } catch (e: any) {
    alert('保存失败: ' + (e.response?.data?.error || e.message))
  } finally {
    savingMirror.value = false
  }
}

async function deleteMirror(id: string) {
  if (!confirm('确定要删除这个镜像吗？')) return
  try {
    await githubApi.deleteMirror(id)
    await loadMirrors()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.error || e.message))
  }
}

async function handleSave() {
  try { await authStore.updateUser(form.value); alert('保存成功') }
  catch (err) { alert('保存失败: ' + (err as Error).message) }
}

async function handleLogout() { await authStore.logout(); router.push('/login') }

function goToAuthCenter() {
  window.open('https://auth.yun/account/security', '_blank')
}

function formatDate(dateString?: string) {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}
</script>
