import client from './client'

export interface ConfigItem {
  id: number
  software: string
  key: string
  value: any
  description: string
  is_active: boolean
  updated_at: string
}

export const dyConfigApi = {
  list(params?: any) {
    return client.get<ConfigItem[]>('/config/items/', { params })
  },
  create(data: any) {
    return client.post<ConfigItem>('/config/items/', data)
  },
  update(id: number, data: any) {
    return client.put<ConfigItem>(`/config/items/${id}/`, data)
  },
  delete(id: number) {
    return client.delete(`/config/items/${id}/`)
  },
  pull(token: string) {
    return client.get<Record<string, any>>('/config/client/pull/', { params: { token } })
  }
}
