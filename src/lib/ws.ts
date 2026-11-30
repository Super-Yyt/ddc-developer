/**
 * 统一构造 WebSocket 地址。
 *
 * 优先级：
 *   1. VITE_WS_BASE_URL —— 独立 WS 域名（如 wss://ws.example.com），适用于 WS 与 REST 分开部署
 *   2. VITE_API_BASE_URL —— 取其 origin + 路径前缀（如 https://dev-api.dy.ci/api → wss://dev-api.dy.ci/api），
 *      后端 Channels 路由同时接受 /api/ws/... 与 /ws/...，因此与 REST 同前缀即可，反向代理无需额外放行 /ws/
 *   3. 当前页面 origin —— 本地开发未配置 API 地址时，走 vite 的 /ws 代理
 *
 * 绝不能直接用 window.location.host：生产环境前端是静态站（GitHub Pages），不转发 WebSocket。
 */
export function buildWsUrl(path: string): string {
  const suffix = path.startsWith('/') ? path : `/${path}`

  const explicit = (import.meta.env.VITE_WS_BASE_URL as string | undefined)?.trim()
  if (explicit) return explicit.replace(/\/+$/, '') + suffix

  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
  if (apiBase) {
    const u = new URL(apiBase)
    const protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
    const prefix = u.pathname.replace(/\/+$/, '')
    return `${protocol}//${u.host}${prefix}${suffix}`
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}${suffix}`
}
