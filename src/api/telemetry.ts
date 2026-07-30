import client from './client'

export interface TelemetryData {
  id: number
  software: string
  software_name: string
  data_type: 'trace' | 'metric' | 'log'
  content: any
  timestamp: string
  service_name: string
  environment: string
  version: string
  ip_address?: string
  device_id?: string
}

export const telemetryApi = {
  list(params?: any) {
    return client.get<TelemetryData[]>('/telemetry/data/', { params })
  },
  get(id: number) {
    return client.get<TelemetryData>(`/telemetry/data/${id}/`)
  },
  delete(id: number) {
    return client.delete(`/telemetry/data/${id}/`)
  },
  batchDelete(ids: number[]) {
    return client.post('/telemetry/data/batch-delete/', { ids })
  },
  stats(softwareId: string, filters?: any) {
    return client.get('/telemetry/data/stats/', { params: { software: softwareId, ...filters } })
  },
  // 指标定义
  definitions: {
    list(params?: any) {
      return client.get('/telemetry/definitions/', { params })
    },
    create(data: any) {
      return client.post('/telemetry/definitions/', data)
    },
    update(id: number, data: any) {
      return client.put(`/telemetry/definitions/${id}/`, data)
    },
    delete(id: number) {
      return client.delete(`/telemetry/definitions/${id}/`)
    }
  },
  // 异常聚类
  issues: {
    list(params?: any) {
      return client.get<any[]>('/telemetry/issues/', { params })
    },
    get(id: number) {
      return client.get<any>(`/telemetry/issues/${id}/`)
    },
    update(id: number, data: any) {
      return client.put<any>(`/telemetry/issues/${id}/`, data)
    },
    delete(id: number) {
      return client.delete(`/telemetry/issues/${id}/`)
    },
    logs(id: number) {
      return client.get<TelemetryData[]>(`/telemetry/issues/${id}/logs/`)
    }
  }
}
