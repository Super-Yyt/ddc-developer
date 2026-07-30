/**
 * 调试工具 - 全局控制日志输出
 * 
 * 使用方法：
 * import { debug } from '@/views/telemetry/utils/debug'
 * debug.log('消息')  // 仅在调试模式下输出
 * debug.enable()      // 启用调试
 * debug.disable()     // 禁用调试
 */

class DebugLogger {
  private _enabled: boolean = false
  private _storageKey: string = 'telemetry-debug-mode'

  constructor() {
    // 从 localStorage 恢复状态
    try {
      const saved = localStorage.getItem(this._storageKey)
      this._enabled = saved === 'true'
    } catch {
      this._enabled = false
    }
  }

  get enabled(): boolean {
    return this._enabled
  }

  enable(): void {
    this._enabled = true
    this.persist()
    console.log('✅ [调试] 已启用')
  }

  disable(): void {
    this._enabled = false
    this.persist()
    console.log('❌ [调试] 已禁用')
  }

  toggle(): void {
    if (this._enabled) {
      this.disable()
    } else {
      this.enable()
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this._storageKey, String(this._enabled))
    } catch {
      // 忽略存储错误
    }
  }

  log(...args: any[]): void {
    if (this._enabled) {
      console.log('[Telemetry]', ...args)
    }
  }

  warn(...args: any[]): void {
    if (this._enabled) {
      console.warn('[Telemetry]', ...args)
    }
  }

  error(...args: any[]): void {
    // 错误信息始终显示
    console.error('[Telemetry]', ...args)
  }

  info(...args: any[]): void {
    if (this._enabled) {
      console.info('[Telemetry]', ...args)
    }
  }
}

// 导出单例实例
export const debug = new DebugLogger()

// 默认禁用（用户可手动开启）
debug.disable()
