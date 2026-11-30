/**
 * 用户自定义卡片代码的浏览器沙箱执行器。
 *
 * 用户代码必须是纯函数风格：定义 transform(data) 处理拉取到的遥测数据并返回
 * 结构化结果。代码在同源 Worker 中执行：无 DOM、无项目上下文、读不到 localStorage；
 * 但与页面同源，仍可发起网络请求（fetch/importScripts），因此卡片代码应视为可信代码，
 * 仅允许 owner/admin 编写。
 *   - 主线程 3 秒超时强制 terminate
 *   - 输出仅作为纯数据交给选定的展示组件渲染，绝不注入 HTML
 */

export interface WidgetRunResult {
  ok: boolean
  data?: unknown
  error?: string
}

const RUN_TIMEOUT_MS = 3000
const MAX_OUTPUT_BYTES = 512 * 1024

function buildWorkerSource(): string {
  // 在 Worker 里重组用户代码并调用 transform
  return [
    'self.onmessage = function (e) {',
    '  var code = e.data.code;',
    '  var payload = e.data.payload;',
    '  try {',
    '    var factory = new Function(code + "\n;return typeof transform === \"function\" ? transform : null;");',
    '    var transform = factory();',
    '    if (!transform) {',
    '      self.postMessage({ __widget_error: "代码未定义 transform(data) 函数" });',
    '      return;',
    '    }',
    '    var result = transform(payload);',
    '    var out = JSON.stringify({ __widget_result: result === undefined ? null : result });',
    '    if (out.length > ' + MAX_OUTPUT_BYTES + ') {',
    '      self.postMessage({ __widget_error: "transform 输出超过 512KB 限制" });',
    '      return;',
    '    }',
    '    self.postMessage(out);',
    '  } catch (err) {',
    '    self.postMessage({ __widget_error: String(err && err.message ? err.message : err) });',
    '  }',
    '};',
  ].join(String.fromCharCode(10))
}

/** 在一次性 Worker 沙箱中执行用户 transform 代码 */
export function runWidgetCode(code: string, payload: unknown): Promise<WidgetRunResult> {
  return new Promise((resolve) => {
    let worker: Worker
    let url = ''
    try {
      const blob = new Blob([buildWorkerSource()], { type: 'application/javascript' })
      url = URL.createObjectURL(blob)
      worker = new Worker(url)
    } catch (err) {
      if (url) URL.revokeObjectURL(url)
      resolve({ ok: false, error: '无法创建沙箱 Worker：' + String(err) })
      return
    }

    const timer = setTimeout(() => {
      worker.terminate()
      URL.revokeObjectURL(url)
      resolve({ ok: false, error: '执行超时（3 秒限制）' })
    }, RUN_TIMEOUT_MS)

    worker.onmessage = (e: MessageEvent) => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(url)
      try {
        const raw = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
        if (raw && raw.__widget_error) {
          resolve({ ok: false, error: String(raw.__widget_error) })
          return
        }
        if (raw && '__widget_result' in raw) {
          resolve({ ok: true, data: raw.__widget_result })
          return
        }
        resolve({ ok: false, error: '沙箱返回了意外结构' })
      } catch {
        resolve({ ok: false, error: '沙箱返回了无法解析的输出' })
      }
    }
    worker.onerror = (e) => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(url)
      resolve({ ok: false, error: '脚本错误：' + (e.message || 'unknown') })
    }

    worker.postMessage({ code, payload })
  })
}
