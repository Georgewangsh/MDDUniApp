/**
 * 配置校验工具 — 在开发阶段校验配置结构合法性
 * 可在 H5 开发模式下启用，生产环境打包时剔除
 */

const FIELD_TYPES = ['input', 'textarea', 'number', 'picker', 'date', 'datetime',
  'select', 'radio', 'checkbox', 'switch', 'upload', 'editor', 'password', 'hidden']

const required = (value, label) => {
  if (value === undefined || value === null || value === '') {
    return `${label} 不能为空`
  }
  return null
}

/**
 * 校验表单字段配置
 */
const validateField = (field, index) => {
  const errors = []
  const prefix = `fields[${index}]`

  if (!field.key) errors.push(`${prefix}.key 必填`)
  if (!field.label) errors.push(`${prefix}.label 必填`)
  if (!field.type) {
    errors.push(`${prefix}.type 必填`)
  } else if (!FIELD_TYPES.includes(field.type)) {
    errors.push(`${prefix}.type 无效值 "${field.type}"，可选：${FIELD_TYPES.join(', ')}`)
  }

  // select/radio/checkbox 必须有 options
  if (['select', 'radio', 'checkbox', 'picker'].includes(field.type) && !field.options) {
    errors.push(`${prefix}.options 必填 (type=${field.type})`)
  }

  return errors
}

/**
 * 校验表格列配置
 */
const validateColumn = (col, index) => {
  const errors = []
  const prefix = `columns[${index}]`

  if (!col.key) errors.push(`${prefix}.key 必填`)
  if (!col.label) errors.push(`${prefix}.label 必填`)

  return errors
}

/**
 * 校验完整页面配置
 * @param {Object} config 页面配置对象
 * @returns {string[]} 错误信息数组，空数组表示通过
 */
export const validatePageConfig = (config) => {
  const errors = []

  if (!config) {
    return ['配置对象不能为空']
  }

  if (!config.type) {
    errors.push('config.type 必填 (form / table / detail / landing)')
  }

  // 表单校验
  if (config.type === 'form') {
    if (!config.fields || !Array.isArray(config.fields)) {
      errors.push('表单配置必须包含 fields 数组')
    } else {
      config.fields.forEach((field, i) => {
        errors.push(...validateField(field, i))
      })
    }
  }

  // 表格校验
  if (config.type === 'table') {
    if (!config.columns || !Array.isArray(config.columns)) {
      errors.push('表格配置必须包含 columns 数组')
    } else {
      config.columns.forEach((col, i) => {
        errors.push(...validateColumn(col, i))
      })
    }
    if (!config.api && !config.data) {
      errors.push('表格配置必须包含 api 或 data')
    }
  }

  // 详情校验
  if (config.type === 'detail') {
    if (!config.fields || !Array.isArray(config.fields)) {
      errors.push('详情配置必须包含 fields 数组')
    }
  }

  // 落地页校验
  if (config.type === 'landing') {
    if (!config.sections || !Array.isArray(config.sections)) {
      errors.push('落地页配置必须包含 sections 数组')
    }
  }

  return errors
}

export default { validatePageConfig }
