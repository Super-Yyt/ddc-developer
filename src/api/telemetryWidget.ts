import client from './client'

export type WidgetComponent = 'stat' | 'line' | 'bar' | 'pie' | 'table'
export type WidgetSource = 'stats' | 'series' | 'data'

export interface WidgetDataConfig {
  source: WidgetSource
  params?: Record<string, unknown>
}

export interface TelemetryWidget {
  id: string
  software: string
  software_name: string
  title: string
  js_code: string
  component: WidgetComponent
  data_config: WidgetDataConfig
  position: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export const widgetsApi = {
  list: (software: string) =>
    client.get<TelemetryWidget[]>('/telemetry/widgets/', { params: { software } }),
  get: (id: string) => client.get<TelemetryWidget>(`/telemetry/widgets/${id}/`),
  create: (data: Partial<TelemetryWidget>) =>
    client.post<TelemetryWidget>('/telemetry/widgets/', data),
  update: (id: string, data: Partial<TelemetryWidget>) =>
    client.patch<TelemetryWidget>(`/telemetry/widgets/${id}/`, data),
  remove: (id: string) => client.delete(`/telemetry/widgets/${id}/`),
}

/** 按卡片的数据源配置拉取原始数据 */
export async function fetchWidgetData(
  software: string,
  config: WidgetDataConfig
): Promise<unknown> {
  const params = { ...(config.params || {}) }
  if (config.source === 'stats') {
    const resp = await client.get('/telemetry/data/stats/', {
      params: { software, ...params },
    })
    return resp.data
  }
  if (config.source === 'series') {
    const resp = await client.get('/telemetry/data/metrics-series/', { params })
    return resp.data
  }
  // 原始数据列表（分页，取第一页 results）
  const resp = await client.get('/telemetry/data/', {
    params: { software, page_size: 100, ...params },
  })
  return resp.data?.results ?? resp.data
}
