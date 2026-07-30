import client from './client'

export interface BlockTemplate {
  id: string
  category: 'data_source' | 'filter' | 'transform' | 'aggregate' | 'logic' | 'output'
  block_type: string
  name: string
  description: string
  icon: string
  inputs: PortConfig[]
  outputs: PortConfig[]
  config_schema: Record<string, any>
  default_config: Record<string, any>
  is_builtin: boolean
  sort_order: number
}

export interface PortConfig {
  name: string
  type: 'any' | 'number' | 'string' | 'boolean' | 'array' | 'object'
  required?: boolean
}

export interface BlockNode {
  id: string
  template_id: string
  block_type: string
  position: { x: number; y: number }
  config: Record<string, any>
  data?: any
}

export interface Connection {
  id: string
  from_node: string
  from_port: string
  to_node: string
  to_port: string
}

export interface CanvasConfig {
  nodes: BlockNode[]
  connections: Connection[]
}

export interface VisualMetric {
  id: string
  software: string
  name: string
  description: string
  canvas_config: CanvasConfig
  is_active: boolean
  auto_refresh: boolean
  refresh_interval: number
  created_at: string
  updated_at: string
  available_templates?: BlockTemplate[]
}

export const visualMetricApi = {
  list: (params?: { software?: string }) =>
    client.get<VisualMetric[]>('/telemetry/visual-metrics/', { params }),

  get: (id: string) =>
    client.get<VisualMetric>(`/telemetry/visual-metrics/${id}/`),

  create: (data: Partial<VisualMetric>) =>
    client.post<VisualMetric>('/telemetry/visual-metrics/', data),

  update: (id: string, data: Partial<VisualMetric>) =>
    client.patch<VisualMetric>(`/telemetry/visual-metrics/${id}/`, data),

  delete: (id: string) =>
    client.delete(`/telemetry/visual-metrics/${id}/`),

  duplicate: (id: string) =>
    client.post<VisualMetric>(`/telemetry/visual-metrics/${id}/duplicate/`),

  execute: (id: string) =>
    client.post(`/telemetry/visual-metrics/${id}/execute/`),
}

export const blockTemplateApi = {
  list: () =>
    client.get<BlockTemplate[]>('/telemetry/block-templates/'),

  getByCategory: () =>
    client.get<Record<string, BlockTemplate[]>>('/telemetry/block-templates/by_category/'),
}
