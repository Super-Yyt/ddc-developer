<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-2">
      <h1 class="text-3xl font-bold tracking-tight">OSGames</h1>
      <p class="text-muted-foreground">开源游戏模块</p>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">游戏总数</CardTitle>
          <Gamepad2 class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">24</div>
          <p class="text-xs text-muted-foreground mt-1">已上架游戏</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">在线玩家</CardTitle>
          <Users class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">1,024</div>
          <p class="text-xs text-muted-foreground mt-1">当前在线</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">今日对局</CardTitle>
          <Swords class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">5,678</div>
          <p class="text-xs text-muted-foreground mt-1">累计对局次数</p>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <div>
            <CardTitle>游戏列表</CardTitle>
            <CardDescription>可用的开源游戏</CardDescription>
          </div>
          <Button size="sm">
            <Plus class="mr-2 h-4 w-4" />添加游戏
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="game in games" :key="game.id" class="group rounded-lg border p-4 hover:shadow-md transition-all cursor-pointer">
            <div class="aspect-video rounded-md bg-muted flex items-center justify-center mb-3 overflow-hidden">
              <component :is="game.icon" class="h-12 w-12 text-muted-foreground/50 group-hover:text-primary transition-colors" />
            </div>
            <h3 class="font-semibold text-sm mb-1">{{ game.name }}</h3>
            <p class="text-xs text-muted-foreground mb-3 line-clamp-2">{{ game.description }}</p>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1">
                <span class="h-2 w-2 rounded-full" :class="game.online ? 'bg-green-500' : 'bg-gray-300'" />
                <span class="text-xs text-muted-foreground">{{ game.online ? `${game.players} 在线` : '维护中' }}</span>
              </div>
              <span class="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{{ game.category }}</span>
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
import { Gamepad2, Users, Swords, Plus, Terminal, Puzzle, Cpu, Globe, Shield } from 'lucide-vue-next'

const games = [
  { id: 1, name: '终端大冒险', description: '在命令行世界中探索，完成各种编程挑战任务。', icon: Terminal, online: true, players: 256, category: '冒险' },
  { id: 2, name: '内核拼图', description: '拼装操作系统内核组件，理解 OS 运行原理。', icon: Puzzle, online: true, players: 128, category: '益智' },
  { id: 3, name: 'CPU 战场', description: '模拟 CPU 调度算法，与其他玩家竞争资源。', icon: Cpu, online: true, players: 384, category: '策略' },
  { id: 4, name: '网络攻防', description: '模拟网络安全攻防对抗，保护你的服务器。', icon: Shield, online: true, players: 192, category: '对战' },
  { id: 5, name: '全球化部署', description: '在全球各地部署服务器节点，优化延迟。', icon: Globe, online: false, players: 0, category: '模拟' },
  { id: 6, name: '进程管理器', description: '管理进程优先级和资源分配，保持系统稳定。', icon: Swords, online: true, players: 64, category: '策略' },
]
</script>
