/**
 * 配置加载器 — 从后端 API 拉取页面配置
 *
 * 特性：
 * - 请求缓存（避免重复请求）
 * - 预加载（页面 onLoad 时提前拉取）
 * - 降级策略（API 失败时使用本地兜底配置）
 * - 加载态 / 错误态 / 空态
 *
 * 使用方式：
 * import { loadConfig, preloadConfigs } from '@/utils/config-loader.js'
 *
 * // 单个加载
 * const config = await loadConfig('user:form')
 *
 * // 预加载（在 app.vue 或首页调用）
 * await preloadConfigs(['user:form', 'user:table', 'user:detail'])
 */

import * as api from './api-bridge.js'

// ==================== 缓存 ====================

/** 配置缓存：{ 'user:form': { config, expireAt } } */
const cache = new Map()

/** 默认缓存时间（毫秒），0 表示永不过期 */
const DEFAULT_CACHE_TTL = 5 * 60 * 1000 // 5 分钟

let cacheTTL = DEFAULT_CACHE_TTL

/**
 * 设置缓存时间
 * @param {number} ttl 毫秒，0 表示永不过期
 */
export const setCacheTTL = (ttl) => { cacheTTL = ttl }

/**
 * 清除所有缓存（租户切换时调用）
 */
export const clearCache = () => { cache.clear() }

/**
 * 清除指定页面的缓存
 */
export const clearPageCache = (pageCode) => { cache.delete(pageCode) }

// ==================== 降级配置 ====================

/** 本地降级配置映射 */
const fallbackConfigs = new Map()

/**
 * 注册降级配置（API 不可用时的兜底方案）
 * @param {string} pageCode
 * @param {Object} config
 */
export const registerFallback = (pageCode, config) => {
  fallbackConfigs.set(pageCode, config)
}

// ==================== 核心方法 ====================

/**
 * 加载单个页面配置
 *
 * @param {string} pageCode - 页面编码，如 'user:form'
 * @param {Object} [options]
 * @param {boolean} [options.force=false] - 是否强制刷新（跳过缓存）
 * @param {boolean} [options.useFallback=true] - 失败时是否使用降级配置
 * @param {number} [options.timeout=10000] - 请求超时
 * @returns {Promise<Object|null>} 页面配置对象
 */
export const loadConfig = async (pageCode, options = {}) => {
  const { force = false, useFallback = true, timeout = 10000 } = options

  // 1. 检查缓存
  if (!force) {
    const cached = cache.get(pageCode)
    if (cached && (cacheTTL === 0 || Date.now() < cached.expireAt)) {
      return cached.config
    }
  }

  // 2. 请求 API
  try {
    const config = await api.request({
      url: `/page-config/${pageCode}`,
      method: 'GET',
      timeout,
      showLoading: false   // 不自动显示 loading，由页面控制
    })

    if (config) {
      // 缓存
      cache.set(pageCode, {
        config,
        expireAt: cacheTTL > 0 ? Date.now() + cacheTTL : Infinity
      })
      return config
    }
  } catch (err) {
    console.warn(`[ConfigLoader] 加载配置失败 [${pageCode}]:`, err.message)
  }

  // 3. 降级
  if (useFallback && fallbackConfigs.has(pageCode)) {
    console.warn(`[ConfigLoader] 使用降级配置 [${pageCode}]`)
    return fallbackConfigs.get(pageCode)
  }

  return null
}

/**
 * 预加载多个页面配置（批量请求）
 *
 * @param {string[]} pageCodes - 页面编码数组
 * @param {Object} [options]
 * @returns {Promise<Object>} { 'user:form': config, ... }
 */
export const preloadConfigs = async (pageCodes, options = {}) => {
  if (!pageCodes || pageCodes.length === 0) return {}

  // 过滤出未缓存或已过期的
  const toFetch = pageCodes.filter(code => {
    const cached = cache.get(code)
    return !cached || (cacheTTL > 0 && Date.now() >= cached.expireAt)
  })

  if (toFetch.length === 0) {
    // 全部命中缓存
    const result = {}
    pageCodes.forEach(code => {
      result[code] = cache.get(code).config
    })
    return result
  }

  try {
    // 批量请求
    const data = await api.request({
      url: '/page-config/batch',
      method: 'POST',
      data: { pageCodes: toFetch },
      showLoading: false
    })

    if (data && typeof data === 'object') {
      Object.entries(data).forEach(([code, config]) => {
        if (config) {
          cache.set(code, {
            config,
            expireAt: cacheTTL > 0 ? Date.now() + cacheTTL : Infinity
          })
        }
      })
    }
  } catch (err) {
    console.warn('[ConfigLoader] 批量预加载失败:', err.message)
  }

  // 返回所有请求的配置（含缓存命中 + 降级）
  const result = {}
  pageCodes.forEach(code => {
    const cached = cache.get(code)
    if (cached) {
      result[code] = cached.config
    } else if (fallbackConfigs.has(code)) {
      result[code] = fallbackConfigs.get(code)
    } else {
      result[code] = null
    }
  })

  return result
}

/**
 * 获取缓存状态（调试用）
 */
export const getCacheStatus = () => {
  const items = []
  cache.forEach((value, key) => {
    items.push({
      pageCode: key,
      expired: cacheTTL > 0 && Date.now() >= value.expireAt
    })
  })
  return { size: cache.size, items }
}

export default { loadConfig, preloadConfigs, clearCache, clearPageCache, registerFallback, setCacheTTL, getCacheStatus }
