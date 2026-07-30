/**
 * 可视化指标数据流执行引擎
 *
 * 这个模块提供了完整的数据流执行功能，
 * 包括：数据源读取、过滤、转换、聚合、逻辑判断、图表输出
 */

import { telemetryApi } from '@/api/telemetry'
import type { BlockNode, Connection, CanvasConfig, VisualMetric } from '@/api/visualMetric'
import { debug } from './debug'

// 执行结果类型
export interface ExecutionResult {
  type: 'single' | 'array' | 'raw' | 'error' | 'multi-output'
  value?: any
  title?: string
  unit?: string
  formatted?: string
  chartData?: Array<{ label: string; value: number }>
  count?: number
  error?: string
  outputs?: Array<{
    id: string
    type: string
    result: ExecutionResult
  }>
}

/**
 * 主执行函数：执行完整的可视化指标数据流
 */
export async function executeVisualMetric(metric: VisualMetric): Promise<ExecutionResult> {
  debug.log('🚀 [执行引擎] 开始执行指标:', metric.name)

  const canvasConfig: CanvasConfig = metric.canvas_config
  const nodes: BlockNode[] = canvasConfig.nodes || []
  const connections: Connection[] = canvasConfig.connections || []

  if (nodes.length === 0) {
    return { type: 'error', error: '没有可执行的节点' }
  }

  debug.log(`📊 [执行引擎] 节点数量: ${nodes.length}, 连接数量: ${connections.length}`)

  // 存储每个节点的执行结果
  const nodeResults = new Map<string, any>()

  // 获取拓扑排序（确保依赖顺序正确）
  const order = getTopologicalOrder(nodes, connections)
  debug.log(`🔀 [执行引擎] 拓扑排序完成，共 ${order.length} 个节点`)

  // 按顺序执行每个节点
  for (const [index, nodeId] of order.entries()) {
    const node = nodes.find(n => n.id === nodeId)

    if (!node) {
      debug.warn(`⚠️ [执行引擎] 节点不存在: ${nodeId}`)
      continue
    }

    debug.log(`\n${index + 1}. 📍 执行节点: ${node.block_type} (${nodeId.slice(0, 8)})`)

    try {
      // 收集输入数据
      const inputs = getInputData(nodeId, connections, nodeResults)

      // 根据节点类型执行不同的逻辑
      const result = await executeNode(node, inputs)

      nodeResults.set(nodeId, result)
      debug.log(`   ✅ 完成，结果类型: ${typeof result}, 值:`, result)

    } catch (error: any) {
      debug.error(`   ❌ 节点执行失败:`, error.message || error)
      nodeResults.set(nodeId, { error: error.message })
    }
  }

  // 返回最终结果（优先返回输出节点的结果）
  return getFinalResult(nodes, nodeResults, connections)
}

/**
 * 获取节点的输入数据
 */
function getInputData(
  nodeId: string,
  connections: Connection[],
  nodeResults: Map<string, any>
): any[] {
  const inputConnections = connections.filter(c => c.to_node === nodeId)

  if (inputConnections.length === 0) {
    return [] // 数据源节点没有输入
  }

  return inputConnections.map(conn => {
    const result = nodeResults.get(conn.from_node)
    debug.log(`   📥 输入来自 ${conn.from_node.slice(0, 8)}:`, result ? '有数据' : '无')
    return result
  })
}

/**
 * 执行单个节点
 */
async function executeNode(node: BlockNode, inputs: any[]): Promise<any> {
  switch (node.block_type) {
    case 'telemetry_data_source':
      return await executeDataSource(node)

    case 'aggregation':
    case 'rate_calculator':
      return executeAggregate(node, inputs)

    case 'filter':
      return executeFilter(node, inputs)

    case 'transform':
      return executeTransform(node, inputs)

    case 'if_else':
      return executeLogic(node, inputs)

    case 'digital_card':
    case 'line_chart':
    case 'bar_chart':
    case 'pie_chart':
    case 'gauge_chart':
    case 'table_output':
    // 支持 _output 后缀的类型（如 bar_chart_output, line_chart_output 等）
    case 'digital_card_output':
    case 'line_chart_output':
    case 'bar_chart_output':
    case 'pie_chart_output':
    case 'gauge_chart_output':
    case 'table_output_output':
      return executeOutput(node, inputs)

    default:
      debug.warn(`⚠️ [执行引擎] 未知的节点类型: ${node.block_type}`)
      return null
  }
}

/**
 * 执行数据源节点：从遥测 API 读取数据
 */
async function executeDataSource(node: BlockNode): Promise<any> {
  debug.log(`📥 [数据源] 开始读取:`, node.config)

  try {
    const params: any = {
      data_type: node.config.data_type || 'metric',
      page_size: Math.min(node.config.limit || 50, 100)
    }

    if (node.config.software) {
      params.software = node.config.software
    }

    const response = await telemetryApi.list(params)
    let rawData: any[] = []
    const responseData: unknown = response.data

    // 解析响应格式
    if (Array.isArray(responseData)) {
      rawData = responseData
    } else if (responseData && typeof responseData === 'object') {
      const payload = responseData as { results?: unknown; data?: unknown }
      if (Array.isArray(payload.results)) rawData = payload.results
      else if (Array.isArray(payload.data)) rawData = payload.data
    }

    debug.log(`✅ [数据源] 获取到 ${rawData.length} 条记录`)

    // 如果指定了字段路径，提取该字段
    if (node.config.field_path && rawData.length > 0) {
      const fieldPath = node.config.field_path

      const extractedData = rawData.map(item => {
        let value = item

        // 尝试从 content 字段获取
        if (item.content !== undefined && item.content !== null) {
          value = item.content
        }

        // 提取嵌套字段
        const paths = fieldPath.split('.')
        for (const path of paths) {
          if (value && typeof value === 'object' && path in value) {
            value = value[path]
          } else {
            return null
          }
        }

        return value
      }).filter(v => v !== undefined && v !== null && v !== '')

      debug.log(`📊 [数据源] 提取了 ${extractedData.length} 个值 "${fieldPath}"`)
      if (extractedData.length > 0) {
        debug.log('   前5个值:', extractedData.slice(0, 5))
      }

      return extractedData
    }

    return rawData

  } catch (error: any) {
    debug.error('❌ [数据源] 读取失败:', error.message)

    // 使用模拟数据作为后备方案
    debug.log('🔄 [数据源] 使用模拟数据作为后备')
    return generateMockDataSourceData(node.config.field_path, node.config.mock_value)
  }
}

/**
 * 执行聚合函数
 */
function executeAggregate(node: BlockNode, inputs: any[]): any {
  const data = inputs[0] || []

  if (!Array.isArray(data) || data.length === 0) {
    debug.warn('⚠️ [聚合] 输入数据为空')
    return 0
  }

  // 提取数值
  const numbers = data.map(item => typeof item === 'number' ? item : parseFloat(item)).filter(n => !isNaN(n))
  debug.log(`✅ [聚合] 输入数据共 ${data.length} 条记录，成功解析 ${numbers.length} 个数值`)

  if (numbers.length === 0) {
    debug.warn('⚠️ [聚合] 无法解析为数值')
    return 0
  }

  const funcType = node.config.function || 'avg'
  debug.log(`📊 [聚合] 计算 ${funcType}，共 ${numbers.length} 个数值`)

  let result: number

  switch (funcType) {
    case 'avg':
      result = numbers.reduce((a, b) => a + b, 0) / numbers.length
      break
    case 'sum':
      result = numbers.reduce((a, b) => a + b, 0)
      break
    case 'min':
      result = Math.min(...numbers)
      break
    case 'max':
      result = Math.max(...numbers)
      break
    case 'count':
      result = numbers.length
      break
    default:
      result = numbers.reduce((a, b) => a + b, 0) / numbers.length
  }

  debug.log(`✅ [聚合] 结果: ${result}`)
  return result
}

/**
 * 执行过滤操作
 */
function executeFilter(node: BlockNode, inputs: any[]): any[] {
  const data = inputs[0] || []

  if (!Array.isArray(data)) return data

  const threshold = parseFloat(node.config.threshold) || 0
  const operator = node.config.operator || 'gt'

  debug.log(`🔍 [过滤] ${operator} ${threshold}`)

  return data.filter(val => {
    const numVal = typeof val === 'number' ? val : parseFloat(val)
    if (isNaN(numVal)) return true

    switch (operator) {
      case 'gt': return numVal > threshold
      case 'lt': return numVal < threshold
      case 'eq': return numVal === threshold
      case 'gte': return numVal >= threshold
      case 'lte': return numVal <= threshold
      default: return true
    }
  })
}

/**
 * 执行转换操作
 */
function executeTransform(node: BlockNode, inputs: any[]): any[] {
  const data = inputs[0] || []

  if (!Array.isArray(data)) return data

  const operation = node.config.operation || '+'
  const operandB = parseFloat(node.config.operand_b) || 0

  debug.log(`🔄 [转换] ${operation} ${operandB}`)

  return data.map(item => {
    const val = typeof item === 'number' ? item : parseFloat(item)
    if (isNaN(val)) return item

    switch (operation) {
      case '+': return val + operandB
      case '-': return val - operandB
      case '*': return val * operandB
      case '/': return operandB !== 0 ? val / operandB : val
      case '%': return operandB !== 0 ? val % operandB : val
      default: return val
    }
  })
}

/**
 * 执行逻辑判断
 */
function executeLogic(node: BlockNode, inputs: any[]): any {
  const inputData = inputs[0]
  const conditionValue = node.config.condition_value
  const operator = node.config.operator || '=='

  let conditionResult = false
  switch (operator) {
    case '==': conditionResult = inputData == conditionValue; break
    case '!=': conditionResult = inputData != conditionValue; break
    case '>': conditionResult = inputData > conditionValue; break
    case '<': conditionResult = inputData < conditionValue; break
  }

  return conditionResult ? (node.config.true_value || inputData) : (node.config.false_value || null)
}

/**
 * 执行输出/图表节点
 */
function executeOutput(node: BlockNode, inputs: any[]): ExecutionResult {
  const inputData = inputs[0]
  const title = node.config.title || '指标'
  const unit = node.config.unit || ''

  debug.log(`📈 [输出] 类型: ${node.block_type}, 标题: ${title}`)

  if (typeof inputData === 'number') {
    return {
      type: 'single',
      value: inputData,
      title,
      unit,
      formatted: `${inputData.toFixed(2)} ${unit}`.trim(),
      chartData: [{ label: title, value: inputData }]
    }
  }

  if (Array.isArray(inputData)) {
    return {
      type: 'array',
      value: inputData,
      title,
      unit,
      count: inputData.length,
      chartData: inputData.slice(0, 20).map((val, idx) => ({
        label: `T${idx}`,
        value: typeof val === 'number' ? val : parseFloat(val) || 0
      }))
    }
  }

  return {
    type: 'raw',
    value: inputData,
    title,
    unit,
    formatted: JSON.stringify(inputData),
    chartData: []
  }
}

/**
 * 获取最终结果 - 支持多输出节点
 */
function getFinalResult(
  nodes: BlockNode[],
  nodeResults: Map<string, any>,
  connections: Connection[]
): ExecutionResult {
  // 查找所有输出类节点
  const outputNodes = nodes.filter(n => {
    const blockType = n.block_type
    return [
      'digital_card', 'line_chart', 'bar_chart',
      'pie_chart', 'gauge_chart', 'table_output',
      'digital_card_output', 'line_chart_output',
      'bar_chart_output', 'pie_chart_output',
      'gauge_chart_output', 'table_output_output'
    ].includes(blockType)
  })

  if (outputNodes.length > 0) {
    // 收集所有输出节点的结果
    const outputs: ExecutionResult[] = []

    for (const outputNode of outputNodes) {
      const outputResult = nodeResults.get(outputNode.id)

      if (outputResult && !outputResult.error) {
        debug.log(`✅ [执行引擎] 收集输出节点: ${outputNode.block_type}`)
        outputs.push(outputResult)
      }
    }

    // 如果只有一个输出节点，直接返回
    if (outputs.length === 1) {
      debug.log(`✅ [执行引擎] 返回单个输出节点结果`)
      return outputs[0] ?? { type: 'error', error: '输出结果为空' }
    }

    // 如果有多个输出节点，返回组合结果
    if (outputs.length > 1) {
      debug.log(`✅ [执行引擎] 返回 ${outputs.length} 个输出节点结果`)

      return {
        type: 'multi-output',
        value: outputs,
        title: `${outputs.length} 个图表`,
        count: outputs.length,
        outputs: outputNodes.flatMap((node, index) => {
          const result = outputs[index]
          return result ? [{ id: node.id, type: node.block_type, result }] : []
        })
      }
    }
  }

  // 策略2：返回最后一个节点的结果
  if (nodes.length > 0) {
    const lastNode = nodes.at(-1)
    if (!lastNode) return { type: 'error', error: '无法获取执行节点' }
    const lastResult = nodeResults.get(lastNode.id)

    debug.log(`⚠️ [执行引擎] 无输出节点，返回最后一个节点: ${lastNode.block_type}`)

    if (lastResult && lastResult.error) {
      return { type: 'error', error: lastResult.error }
    }

    // 包装成友好格式
    if (Array.isArray(lastResult)) {
      return {
        type: 'array',
        value: lastResult,
        title: lastNode.block_type,
        count: lastResult.length,
        chartData: lastResult.slice(0, 20).map((val, idx) => ({
          label: `T${idx}`,
          value: typeof val === 'number' ? val : parseFloat(val) || 0
        }))
      }
    } else if (typeof lastResult === 'number') {
      return {
        type: 'single',
        value: lastResult,
        title: lastNode.block_type,
        formatted: lastResult.toFixed(2),
        chartData: [{ label: '数值', value: lastResult }]
      }
    }

    return lastResult || { type: 'error', error: '执行结果为空' }
  }

  return { type: 'error', error: '无法获取执行结果' }
}

/**
 * 拓扑排序：确定节点执行顺序（使用 Kahn's 算法）
 */
function getTopologicalOrder(nodes: BlockNode[], connections: Connection[]): string[] {
  const inDegree = new Map<string, number>()
  const adjList = new Map<string, string[]>()

  // 初始化
  nodes.forEach(node => {
    inDegree.set(node.id, 0)
    adjList.set(node.id, [])
  })

  // 构建邻接表和入度
  connections.forEach(conn => {
    if (adjList.has(conn.from_node)) {
      adjList.get(conn.from_node)!.push(conn.to_node)
      inDegree.set(conn.to_node, (inDegree.get(conn.to_node) || 0) + 1)
    }
  })

  // Kahn's algorithm
  const queue: string[] = []
  inDegree.forEach((deg, nodeId) => {
    if (deg === 0) queue.push(nodeId)
  })

  const result: string[] = []

  while (queue.length > 0) {
    const current = queue.shift()!
    result.push(current)

    const neighbors = adjList.get(current) || []
    neighbors.forEach(neighbor => {
      const newDeg = (inDegree.get(neighbor) || 1) - 1
      inDegree.set(neighbor, newDeg)
      if (newDeg === 0) {
        queue.push(neighbor)
      }
    })
  }

  // 如果存在环，返回所有节点（允许部分执行）
  if (result.length !== nodes.length) {
    debug.warn('⚠️ [执行引擎] 检测到循环依赖，将按原序执行剩余节点')
    nodes.forEach(node => {
      if (!result.includes(node.id)) {
        result.push(node.id)
      }
    })
  }

  return result
}

/**
 * 生成模拟数据（当 API 失败时使用）
 */
function generateMockDataSourceData(fieldPath?: string, mockValue?: any): number[] {
  const baseValue = parseFloat(mockValue) || (
    fieldPath === 'fps' ? 60 :
    fieldPath === 'memory' ? 512 :
    fieldPath === 'cpu' ? 45 :
    fieldPath === 'ping' ? 30 : 50
  )

  const count = 10 + Math.floor(Math.random() * 10)

  debug.log(`🎲 [数据源] 生成 ${count} 个模拟数据，基准值: ${baseValue}`)

  return Array.from({ length: count }, () =>
    baseValue + (Math.random() - 0.5) * baseValue * 0.3
  )
}
