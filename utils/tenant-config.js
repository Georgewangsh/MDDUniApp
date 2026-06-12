/**
 * 多租户配置引擎 — 支持配置继承、覆盖、运行时动态切换
 *
 * 核心机制：
 * 1. 全局默认配置 (base)
 * 2. 租户差异化配置 (tenant override)
 * 3. 深度合并：租户配置覆盖默认配置的对应字段
 * 4. 运行时切换租户，配置即时生效
 *
 * 使用方式：
 * import { getTenantConfig, setTenant, getCurrentTenant } from '@/utils/tenant-config.js'
 *
 * // 初始化
 * initTenantConfig({
 *   base: defaultConfig,
 *   tenants: { tenantA: {...}, tenantB: {...} }
 * })
 *
 * // 获取合并后的配置
 * const config = getTenantConfig('page:user:form')
 *
 * // 切换租户
 * setTenant('tenantB')
 */

import { setTenantId } from './api-bridge.js'

// ==================== 内部状态 ====================

/** 全局默认配置 */
let baseConfigs = {}

/** 各租户的差异化配置 */
let tenantConfigs = {}

/** 当前租户 ID */
let currentTenant = ''

/** 租户信息 */
let tenantInfo = {}

/** 配置变更监听器 */
const listeners = []

// ==================== 深度合并工具 ====================

/**
 * 深度合并对象
 * - tenant 中的 undefined 值会保留 base 的值（不覆盖）
 * - tenant 中的 null 值会覆盖 base 的值为 null
 * - 数组直接替换（不合并）
 */
const deepMerge = (base, override) => {
  if (!override || typeof override !== 'object') return override ?? base
  if (!base || typeof base !== 'object') return override
  if (Array.isArray(base) && Array.isArray(override)) return override

  const result = { ...base }

  Object.keys(override).forEach(key => {
    const overrideVal = override[key]
    if (overrideVal === undefined) {
      // undefined 表示不覆盖，保留 base 值
      return
    }
    if (overrideVal === null) {
      result[key] = null
    } else if (typeof overrideVal === 'object' && !Array.isArray(overrideVal)) {
      result[key] = deepMerge(base[key] || {}, overrideVal)
    } else {
      result[key] = overrideVal
    }
  })

  return result
}

// ==================== 初始化 ====================

/**
 * 初始化多租户配置
 * @param {Object} options
 * @param {Object} options.base - 全局默认配置 { 'page:user:form': {...}, 'page:user:table': {...} }
 * @param {Object} options.tenants - 租户配置 { tenantA: { 'page:user:form': {...} }, ... }
 * @param {Object} options.tenantInfo - 租户基本信息 { tenantA: { name: '租户A', logo: '...' } }
 */
export const initTenantConfig = (options = {}) => {
  baseConfigs = options.base || {}
  tenantConfigs = options.tenants || {}
  tenantInfo = options.tenantInfo || {}
}

/**
 * 注册租户配置（动态添加租户）
 */
export const registerTenant = (tenantId, configs, info = {}) => {
  tenantConfigs[tenantId] = configs
  if (info) tenantInfo[tenantId] = info
}

// ==================== 切换租户 ====================

/**
 * 切换当前租户
 * @param {string} tenantId - 租户 ID，传空字符串表示使用默认配置
 */
export const setTenant = (tenantId) => {
  const oldTenant = currentTenant
  currentTenant = tenantId || ''

  // 同步设置 API 层的租户 ID
  setTenantId(currentTenant)

  // 通知所有监听器
  listeners.forEach(fn => {
    try { fn(currentTenant, oldTenant) } catch (e) { console.error(e) }
  })

  return currentTenant
}

/**
 * 获取当前租户 ID
 */
export const getCurrentTenant = () => currentTenant

/**
 * 获取当前租户信息
 */
export const getCurrentTenantInfo = () => {
  if (!currentTenant) return { id: '', name: '默认' }
  return tenantInfo[currentTenant] || { id: currentTenant, name: currentTenant }
}

// ==================== 配置获取 ====================

/**
 * 获取合并后的页面配置
 *
 * 合并策略：
 *   base[key] ← tenant[key] 深度合并
 *   未注册租户或未配置的 key → 返回 base 默认值
 *
 * @param {string} configKey - 配置键，如 'page:user:form'
 * @param {string} [tenantId] - 指定租户，不传则使用当前租户
 * @returns {Object} 合并后的配置
 */
export const getTenantConfig = (configKey, tenantId) => {
  const tid = tenantId || currentTenant
  const baseConfig = baseConfigs[configKey]

  if (!tid || !tenantConfigs[tid]) {
    return baseConfig ? JSON.parse(JSON.stringify(baseConfig)) : null
  }

  const tenantOverride = tenantConfigs[tid][configKey]

  if (!tenantOverride) {
    return baseConfig ? JSON.parse(JSON.stringify(baseConfig)) : null
  }

  return deepMerge(
    baseConfig ? JSON.parse(JSON.stringify(baseConfig)) : {},
    JSON.parse(JSON.stringify(tenantOverride))
  )
}

/**
 * 获取所有已注册的租户 ID 列表
 */
export const getTenantList = () => Object.keys(tenantConfigs)

// ==================== 监听器 ====================

/**
 * 注册租户切换监听器
 * @param {Function} fn - (newTenantId, oldTenantId) => void
 * @returns {Function} 取消监听的函数
 */
export const onTenantChange = (fn) => {
  listeners.push(fn)
  return () => {
    const idx = listeners.indexOf(fn)
    if (idx >= 0) listeners.splice(idx, 1)
  }
}

// ==================== 便捷方法 ====================

/**
 * 在 Vue 组件中使用，返回响应式的配置
 * 用法：在 computed 中调用
 *
 * computed: {
 *   formConfig() { return useTenantConfig('page:user:form') }
 * }
 */
export const useTenantConfig = (configKey) => {
  return getTenantConfig(configKey)
}

export default {
  initTenantConfig,
  registerTenant,
  setTenant,
  getCurrentTenant,
  getCurrentTenantInfo,
  getTenantConfig,
  getTenantList,
  onTenantChange,
  useTenantConfig
}
