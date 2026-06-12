/**
 * API 桥接层 — 统一封装 uni.request，支持配置化 API 调用
 *
 * 特性：
 * - 自动拼接 baseURL
 * - 请求/响应拦截器
 * - 统一的错误处理
 * - 支持 RESTful 和自定义请求
 * - 多租户 header 注入
 */

// 基础 URL，可在 app.vue 中初始化
let baseURL = ''
let tenantId = ''
let authToken = ''

/**
 * 初始化 API 配置
 */
export const initApi = (options = {}) => {
  if (options.baseURL) baseURL = options.baseURL
  if (options.tenantId) tenantId = options.tenantId
  if (options.token) authToken = options.token
}

/**
 * 设置租户 ID
 */
export const setTenantId = (id) => { tenantId = id }

/**
 * 设置认证 Token
 */
export const setToken = (token) => { authToken = token }

/**
 * 通用请求方法
 * @param {Object} config - 请求配置
 * @param {string} config.url - 请求路径
 * @param {string} [config.method='GET'] - 请求方法
 * @param {Object} [config.data] - 请求参数
 * @param {Object} [config.header] - 自定义请求头
 * @param {boolean} [config.showLoading=true] - 是否显示加载提示
 * @param {string} [config.loadingText='加载中...'] - 加载提示文字
 * @returns {Promise}
 */
export const request = (config = {}) => {
  return new Promise((resolve, reject) => {
    if (config.showLoading !== false) {
      uni.showLoading({ title: config.loadingText || '加载中...', mask: true })
    }

    const headers = {
      'Content-Type': 'application/json',
      ...config.header
    }

    // 注入租户 ID
    if (tenantId) {
      headers['X-Tenant-Id'] = tenantId
    }

    // 注入 Token
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`
    }

    uni.request({
      url: baseURL + config.url,
      method: config.method || 'GET',
      data: config.data,
      header: headers,
      success: (res) => {
        if (config.showLoading !== false) uni.hideLoading()

        const { statusCode, data } = res

        if (statusCode === 200) {
          // 兼容常见后端响应格式
          // { code: 0, data: ..., message: 'ok' }
          // { success: true, data: ... }
          // 直接返回 data
          if (data && data.code !== undefined) {
            if (data.code === 0 || data.code === 200) {
              resolve(data.data !== undefined ? data.data : data)
            } else {
              reject(new Error(data.message || '请求失败'))
            }
          } else if (data && data.success !== undefined) {
            if (data.success) {
              resolve(data.data !== undefined ? data.data : data)
            } else {
              reject(new Error(data.message || '请求失败'))
            }
          } else {
            resolve(data)
          }
        } else if (statusCode === 401) {
          reject(new Error('登录已过期，请重新登录'))
          // 可在此处触发登录跳转
          uni.reLaunch({ url: '/pages/login/index' })
        } else {
          reject(new Error(`请求失败 (${statusCode})`))
        }
      },
      fail: (err) => {
        if (config.showLoading !== false) uni.hideLoading()
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

/**
 * GET 请求
 */
export const get = (url, params = {}, config = {}) => {
  return request({ ...config, url, method: 'GET', data: params })
}

/**
 * POST 请求
 */
export const post = (url, data = {}, config = {}) => {
  return request({ ...config, url, method: 'POST', data })
}

/**
 * PUT 请求
 */
export const put = (url, data = {}, config = {}) => {
  return request({ ...config, url, method: 'PUT', data })
}

/**
 * DELETE 请求
 */
export const del = (url, data = {}, config = {}) => {
  return request({ ...config, url, method: 'DELETE', data })
}

/**
 * 分页请求封装
 * @param {string} url - 请求路径
 * @param {Object} params - 查询参数（自动附加 page/pageSize）
 * @param {number} params.page - 当前页
 * @param {number} params.pageSize - 每页条数
 * @returns {Promise<{list: Array, total: number, page: number, pageSize: number}>}
 */
export const fetchPage = async (url, params = {}) => {
  const result = await request({
    url,
    method: 'GET',
    data: {
      page: params.page || 1,
      pageSize: params.pageSize || 10,
      ...params
    }
  })

  // 兼容不同分页响应格式
  return {
    list: result.list || result.records || result.data || [],
    total: result.total ?? result.totalCount ?? 0,
    page: result.page ?? result.current ?? 1,
    pageSize: result.pageSize ?? result.size ?? 10
  }
}

export default { initApi, setTenantId, setToken, request, get, post, put, del, fetchPage }
