<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <Button variant="ghost" size="icon" @click="router.push({ name: 'osgames-games' })">
        <ArrowLeft class="h-5 w-5" />
      </Button>
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ isEdit ? '编辑游戏' : '创建游戏' }}</h1>
        <p class="text-muted-foreground mt-1">{{ isEdit ? '修改游戏信息' : '填写游戏信息以发布到 OS Games' }}</p>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="pageLoading" class="flex justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin" />
    </div>

    <!-- 加载失败：不渲染表单，避免用空表单覆盖已有数据 -->
    <Card v-else-if="loadError">
      <CardContent class="p-6 text-center space-y-4">
        <p class="text-destructive">加载游戏数据失败: {{ loadError }}</p>
        <Button variant="outline" @click="router.push({ name: 'osgames-games' })">
          <ArrowLeft class="mr-2 h-4 w-4" />返回
        </Button>
      </CardContent>
    </Card>

    <template v-else>
      <Card>
        <CardContent class="p-6 space-y-6">
          <!-- 基本信息 -->
          <div>
            <h3 class="text-lg font-semibold mb-4">基本信息</h3>
            <div class="space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>游戏名称 *</Label>
                  <Input v-model="form.name" placeholder="游戏名称" />
                </div>
                <div class="space-y-2">
                  <Label>副标题</Label>
                  <Input v-model="form.subtitle" placeholder="一句话介绍" />
                </div>
              </div>
              <div class="space-y-2">
                <Label>简短描述 *</Label>
                <Input v-model="form.short_description" placeholder="最多 500 字" />
              </div>
              <div class="space-y-2">
                <Label>详细描述</Label>
                <Textarea v-model="form.description" placeholder="详细介绍游戏玩法和特点..." class="min-h-[120px]" />
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>分类</Label>
                  <select v-model="form.category" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="">选择分类</option>
                    <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
                  </select>
                </div>
                <div class="space-y-2">
                  <Label>标签（逗号分隔）</Label>
                  <Input v-model="tagsText" placeholder="如：RPG, 冒险, 像素" />
                </div>
              </div>
            </div>
          </div>

          <!-- 平台与价格 -->
          <div class="border-t pt-6">
            <h3 class="text-lg font-semibold mb-4">平台与价格</h3>
            <div class="space-y-4">
              <div class="space-y-2">
                <Label>支持平台</Label>
                <div class="flex flex-wrap gap-2 mt-1">
                  <Badge v-for="p in platformOptions" :key="p"
                    :variant="form.platforms.includes(p) ? 'default' : 'outline'"
                    class="cursor-pointer" @click="togglePlatform(p)">{{ p }}</Badge>
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>价格类型</Label>
                  <select v-model="form.price_type" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="free">免费</option>
                    <option value="paid">付费</option>
                    <option value="donation">捐赠支持</option>
                  </select>
                </div>
                <div v-if="form.price_type === 'paid'" class="space-y-2">
                  <Label>价格</Label>
                  <Input v-model.number="form.price" type="number" step="0.01" placeholder="0.00" />
                </div>
                <div v-if="form.price_type === 'donation'" class="space-y-2">
                  <Label>捐赠链接</Label>
                  <Input v-model="form.donation_url" placeholder="https://..." />
                </div>
              </div>
            </div>
          </div>

          <!-- 媒体资源 -->
          <div class="border-t pt-6">
            <h3 class="text-lg font-semibold mb-4">媒体资源</h3>
            <div class="space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>图标 URL</Label>
                  <Input v-model="form.icon_url" placeholder="https://..." />
                </div>
                <div class="space-y-2">
                  <Label>封面 URL</Label>
                  <Input v-model="form.cover_url" placeholder="https://..." />
                </div>
              </div>
              <div class="space-y-2">
                <Label>截图 URL</Label>
                <div class="space-y-2">
                  <div v-for="(s, idx) in screenshots" :key="idx" class="flex gap-2">
                    <Input v-model="s.image_url" :placeholder="`截图 ${idx + 1} URL`" />
                    <Button variant="ghost" size="icon" class="h-10 w-10 flex-shrink-0 text-destructive" @click="removeScreenshot(idx)">
                      <X class="h-4 w-4" />
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" @click="addScreenshot">
                    <Plus class="mr-2 h-4 w-4" />添加截图
                  </Button>
                </div>
              </div>

              <!-- 自定义链接 -->
              <div class="space-y-2">
                <Label>自定义链接</Label>
                <p class="text-sm text-muted-foreground">添加更多相关链接，如社区、文档、视频等</p>
                <div class="space-y-2">
                  <div v-for="(link, idx) in form.custom_links" :key="idx" class="flex gap-2 items-center">
                    <Input v-model="link.label" placeholder="链接名称" class="w-28 flex-shrink-0 h-10" />
                    <Input v-model="link.url" placeholder="https://..." class="flex-1 h-10" />
                    <select v-model="link.action" class="flex h-10 w-24 flex-shrink-0 rounded-md border border-input bg-background px-2 py-2 text-sm">
                      <option value="open">直接打开</option>
                      <option value="copy">复制链接</option>
                    </select>
                    <Button variant="ghost" size="icon" class="h-10 w-10 flex-shrink-0 text-destructive" @click="removeCustomLink(idx)">
                      <X class="h-4 w-4" />
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" @click="addCustomLink">
                    <Plus class="mr-2 h-4 w-4" />添加链接
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <!-- 仓库绑定 -->
          <div class="border-t pt-6">
            <h3 class="text-lg font-semibold mb-4">仓库绑定</h3>
            <div class="space-y-4">
              <div class="space-y-2">
                <Label>仓库来源</Label>
                <select v-model="repoSource" @change="onRepoSourceChange(repoSource)" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="none">无</option>
                  <option value="gitea">Gitea 仓库</option>
                  <option value="github">GitHub 仓库</option>
                  <option value="software">关联分发软件</option>
                </select>
              </div>

              <!-- Gitea 仓库选择 -->
              <div v-if="repoSource === 'gitea'" class="space-y-2">
                <Label>选择 Gitea 仓库</Label>
                <div v-if="loadingGiteaRepos" class="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 class="h-4 w-4 animate-spin" />
                  加载仓库列表...
                </div>
                <select v-else v-model="form.gitea_repo_full_name" @change="onGiteaRepoChange(form.gitea_repo_full_name)" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">选择仓库</option>
                  <option v-for="repo in giteaRepos" :key="repo.id" :value="repo.full_name">
                    {{ repo.full_name }} {{ repo.private ? '(私有)' : '' }}
                  </option>
                </select>
                <p v-if="giteaReposError" class="text-sm text-destructive">
                  {{ giteaReposError }}
                  <router-link to="/profile" class="underline ml-1">前往个人中心检查 Gitea 绑定</router-link>
                </p>
                <p v-else-if="giteaRepos.length === 0 && !loadingGiteaRepos" class="text-sm text-muted-foreground">
                  未找到 Gitea 仓库，请先在个人中心绑定 Gitea 账号
                </p>
              </div>

              <!-- GitHub 仓库选择 -->
              <div v-if="repoSource === 'github'" class="space-y-2">
                <Label>选择 GitHub 仓库</Label>
                <div v-if="loadingGithubRepos" class="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 class="h-4 w-4 animate-spin" />
                  加载仓库列表...
                </div>
                <select v-else v-model="form.github_repo_full_name" @change="onGithubRepoChange(form.github_repo_full_name)" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">选择仓库</option>
                  <option v-for="repo in githubRepos" :key="repo.id" :value="repo.full_name">
                    {{ repo.full_name }} {{ repo.private ? '(私有)' : '' }}
                  </option>
                </select>
                <p v-if="githubReposError" class="text-sm text-destructive">
                  {{ githubReposError }}
                  <router-link to="/profile" class="underline ml-1">前往个人中心检查 GitHub 绑定</router-link>
                </p>
                <p v-else-if="githubRepos.length === 0 && !loadingGithubRepos" class="text-sm text-muted-foreground">
                  未找到 GitHub 仓库，请先在个人中心绑定 GitHub 账号
                </p>
                <div class="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>或手动输入：</span>
                  <Input v-model="form.github_repo" placeholder="owner/repo" class="flex-1" />
                </div>
              </div>

              <!-- 关联分发软件 -->
              <div v-if="repoSource === 'software'" class="space-y-2">
                <Label>选择分发软件</Label>
                <select v-model="form.distribute_software" @change="onSoftwareChange(form.distribute_software)" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">选择软件</option>
                  <option v-for="sw in softwares" :key="sw.id" :value="sw.id">{{ sw.name }} {{ sw.github_repo ? `(GitHub: ${sw.github_repo})` : '(未配置 GitHub)' }}</option>
                </select>
                <p v-if="form.github_repo && form.distribute_software" class="text-sm text-green-600">
                  <Github class="h-4 w-4 inline mr-1" />
                  将自动关联 GitHub 仓库: {{ form.github_repo }}
                </p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label>官网 URL</Label>
                  <Input v-model="form.website_url" placeholder="https://..." />
                </div>
                <div class="space-y-2">
                  <Label>源码 URL</Label>
                  <Input v-model="form.source_url" placeholder="https://github.com/..." />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- 操作按钮 -->
      <div class="flex gap-4 justify-end">
        <Button variant="outline" @click="router.push({ name: 'osgames-games' })">取消</Button>
        <Button :disabled="submitting" @click="submitForm">
          <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
          <Save v-else class="mr-2 h-4 w-4" />
          {{ isEdit ? '保存修改' : '创建游戏' }}
        </Button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Loader2, Plus, X, Save, Github } from 'lucide-vue-next'
import { osgamesApi, type OSGamesCategory } from '@/api/osgames'
import { softwareApi, type Software } from '@/api/distribute'
import { giteaApi, type GiteaRepo } from '@/api/gitea'
import { githubApi, type GitHubRepo } from '@/api/github'

const router = useRouter()
const route = useRoute()
const pageLoading = ref(false)
const loadError = ref('')
const submitting = ref(false)
const categories = ref<OSGamesCategory[]>([])
const softwares = ref<Software[]>([])
const tagsText = ref('')
const screenshots = ref<Array<{ id?: string; image_url: string; video_url: string; sort_order: number }>>([])

// 仓库相关
const repoSource = ref<'none' | 'gitea' | 'github' | 'software'>('none')
const giteaRepos = ref<GiteaRepo[]>([])
const giteaReposError = ref('')
const githubRepos = ref<GitHubRepo[]>([])
const githubReposError = ref('')
const loadingGiteaRepos = ref(false)
const loadingGithubRepos = ref(false)

const isEdit = computed(() => !!route.params.id)

const platformOptions = ['Windows', 'macOS', 'Linux', 'Web', 'Android', 'iOS']

const form = ref({
  name: '',
  subtitle: '',
  short_description: '',
  description: '',
  category: '',
  tags: [] as string[],
  platforms: [] as string[],
  price_type: 'free' as 'free' | 'paid' | 'donation',
  price: 0,
  donation_url: '',
  icon_url: '',
  cover_url: '',
  website_url: '',
  source_url: '',
  gitea_repo: '',
  gitea_repo_full_name: '',
  gitea_repo_url: '',
  gitea_repo_id: '',
  github_repo: '',
  github_repo_full_name: '',
  github_repo_url: '',
  github_repo_id: '',
  distribute_software: '',
  custom_links: [] as { label: string; url: string; action: 'open' | 'copy' }[],
})

function togglePlatform(p: string) {
  const idx = form.value.platforms.indexOf(p)
  if (idx >= 0) form.value.platforms.splice(idx, 1)
  else form.value.platforms.push(p)
}

function addScreenshot() {
  screenshots.value.push({ image_url: '', video_url: '', sort_order: screenshots.value.length })
}

function removeScreenshot(idx: number) {
  screenshots.value.splice(idx, 1)
}

function addCustomLink() {
  form.value.custom_links.push({ label: '', url: '', action: 'open' })
}

function removeCustomLink(idx: number) {
  form.value.custom_links.splice(idx, 1)
}

// 监听仓库来源变化
function onRepoSourceChange(source: 'none' | 'gitea' | 'github' | 'software') {
  repoSource.value = source

  // 清空所有仓库相关字段
  form.value.gitea_repo = ''
  form.value.gitea_repo_full_name = ''
  form.value.gitea_repo_url = ''
  form.value.gitea_repo_id = ''
  form.value.github_repo = ''
  form.value.github_repo_full_name = ''
  form.value.github_repo_url = ''
  form.value.github_repo_id = ''
  form.value.distribute_software = ''

  if (source === 'gitea') {
    loadGiteaRepos()
  } else if (source === 'github') {
    loadGithubRepos()
  }
}

async function loadGiteaRepos() {
  loadingGiteaRepos.value = true
  giteaReposError.value = ''
  try {
    const res = await giteaApi.getRepos()
    giteaRepos.value = res.data || []
  } catch (e: any) {
    giteaRepos.value = []
    // 未绑定 Gitea（400）时静默失败；其它错误（授权失效 / 服务异常等）显示后端返回的可读信息
    if (e.response?.status !== 400) {
      giteaReposError.value = e.response?.data?.error || '获取 Gitea 仓库列表失败'
      console.error('获取 Gitea 仓库列表失败:', giteaReposError.value)
    }
  } finally {
    loadingGiteaRepos.value = false
  }
}

async function loadGithubRepos() {
  loadingGithubRepos.value = true
  githubReposError.value = ''
  try {
    const res = await githubApi.getRepos()
    githubRepos.value = res.data || []
  } catch (e: any) {
    githubRepos.value = []
    // 未绑定 GitHub（400）时静默失败；其它错误（授权失效 / 限流等）显示后端返回的可读信息
    if (e.response?.status !== 400) {
      githubReposError.value = e.response?.data?.error || '获取 GitHub 仓库列表失败'
      console.error('获取 GitHub 仓库列表失败:', githubReposError.value)
    }
  } finally {
    loadingGithubRepos.value = false
  }
}

function onGithubRepoChange(repoFullName: string) {
  const repo = githubRepos.value.find(r => r.full_name === repoFullName)
  if (repo) {
    form.value.github_repo = repo.full_name
    form.value.github_repo_full_name = repo.full_name
    form.value.github_repo_url = repo.html_url
    form.value.github_repo_id = String(repo.id)
  }
}

function onGiteaRepoChange(repoFullName: string) {
  const repo = giteaRepos.value.find(r => r.full_name === repoFullName)
  if (repo) {
    form.value.gitea_repo = repo.full_name
    form.value.gitea_repo_full_name = repo.full_name
    form.value.gitea_repo_url = repo.html_url
    form.value.gitea_repo_id = String(repo.id)
  }
}

function onSoftwareChange(softwareId: string) {
  form.value.distribute_software = softwareId
  const software = softwares.value.find(s => s.id === softwareId)
  if (software && software.github_repo) {
    form.value.github_repo = software.github_repo
    form.value.github_repo_full_name = software.github_repo
    form.value.github_repo_url = `https://github.com/${software.github_repo}`
  }
}

async function loadGameData() {
  if (!route.params.id) return
  pageLoading.value = true
  try {
    const res = await osgamesApi.get(route.params.id as string)
    const game = res.data
    form.value = {
      name: game.name || '',
      subtitle: game.subtitle || '',
      short_description: game.short_description || '',
      description: game.description || '',
      category: game.category || '',
      tags: game.tags || [],
      platforms: game.platforms || [],
      price_type: game.price_type || 'free',
      price: game.price || 0,
      donation_url: game.donation_url || '',
      icon_url: game.icon_url || '',
      cover_url: game.cover_url || '',
      website_url: game.website_url || '',
      source_url: game.source_url || '',
      gitea_repo: game.gitea_repo || '',
      gitea_repo_full_name: game.gitea_repo_full_name || '',
      gitea_repo_url: game.gitea_repo_url || '',
      gitea_repo_id: game.gitea_repo_id || '',
      github_repo: game.github_repo || '',
      github_repo_full_name: game.github_repo_full_name || '',
      github_repo_url: game.github_repo_url || '',
      github_repo_id: game.github_repo_id || '',
      distribute_software: game.distribute_software || '',
      custom_links: game.custom_links || [],
    }
    tagsText.value = (game.tags || []).join(', ')
    screenshots.value = (game.screenshots || []).map(s => ({ id: s.id, image_url: s.image_url || '', video_url: s.video_url || '', sort_order: s.sort_order || 0 }))

    // 设置仓库来源
    if (game.gitea_repo) {
      repoSource.value = 'gitea'
      await loadGiteaRepos()
    } else if (game.github_repo && game.distribute_software) {
      repoSource.value = 'software'
    } else if (game.github_repo) {
      repoSource.value = 'github'
      await loadGithubRepos()
    } else {
      repoSource.value = 'none'
    }
  } catch (e: any) {
    const d = e.response?.data
    loadError.value = d?.error || d?.detail || (typeof d === 'object' && d !== null ? JSON.stringify(d) : d) || e.message
    alert('加载游戏数据失败: ' + loadError.value)
  } finally {
    pageLoading.value = false
  }
}

// 校验所有链接必须以 http:// 或 https:// 开头，返回不合法的字段名列表
function validateUrls(): string[] {
  const bad: string[] = []
  const check = (label: string, url: string) => {
    if (url && !/^https?:\/\//i.test(url)) bad.push(label)
  }
  check('图标 URL', form.value.icon_url)
  check('封面 URL', form.value.cover_url)
  check('官网 URL', form.value.website_url)
  check('源码 URL', form.value.source_url)
  check('捐赠链接', form.value.donation_url)
  screenshots.value.forEach((s, i) => check(`截图 ${i + 1}`, s.image_url))
  form.value.custom_links.forEach((l, i) => check(`自定义链接 ${i + 1}`, l.url))
  return bad
}

async function submitForm() {
  if (!form.value.name || !form.value.short_description) {
    alert('请填写游戏名称和简短描述')
    return
  }
  const badUrls = validateUrls()
  if (badUrls.length) {
    alert('以下链接必须以 http:// 或 https:// 开头: ' + badUrls.join('、'))
    return
  }
  submitting.value = true
  try {
    const data = {
      ...form.value,
      tags: tagsText.value ? tagsText.value.split(',').map(t => t.trim()).filter(Boolean) : [],
      custom_links: form.value.custom_links.filter(l => l.label.trim() || l.url.trim()),
      screenshots: screenshots.value.filter(s => s.image_url).map(s => ({ image_url: s.image_url, video_url: s.video_url || '', sort_order: s.sort_order || 0 })),
    }
    if (isEdit.value) {
      await osgamesApi.update(route.params.id as string, data)
    } else {
      await osgamesApi.create(data)
    }
    router.push({ name: 'osgames-games' })
  } catch (e: any) {
    const errors = e.response?.data
    if (errors) {
      const msgs = Object.entries(errors).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
      alert('保存失败:\n' + msgs)
    } else {
      alert('保存失败: ' + e.message)
    }
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const [catRes, swRes] = await Promise.all([
      osgamesApi.categories(),
      softwareApi.list().catch(() => ({ data: [] })),
    ])
    categories.value = catRes.data
    softwares.value = swRes.data
  } catch (e) { /* ignore */ }

  if (isEdit.value) {
    await loadGameData()
  }
})
</script>
