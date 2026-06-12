/**
 * 表单校验规则 Mixin — 根据配置中的 rules 动态生成校验函数
 *
 * 支持的规则类型：
 * - required: 必填
 * - min/max: 长度/数值范围
 * - pattern: 正则校验
 * - custom: 自定义校验函数
 */

const BUILT_IN_RULES = {
  // 必填
  required: (value, label) => {
    if (value === undefined || value === null || value === '') {
      return `${label}不能为空`
    }
    if (Array.isArray(value) && value.length === 0) {
      return `请选择${label}`
    }
    return null
  },

  // 手机号
  phone: (value, label) => {
    if (!value) return null
    const phoneReg = /^1[3-9]\d{9}$/
    return phoneReg.test(value) ? null : `${label}格式不正确`
  },

  // 邮箱
  email: (value, label) => {
    if (!value) return null
    const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailReg.test(value) ? null : `${label}格式不正确`
  },

  // 身份证
  idCard: (value, label) => {
    if (!value) return null
    const idReg = /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/
    return idReg.test(value) ? null : `${label}格式不正确`
  },

  // 正整数
  positiveInt: (value, label) => {
    if (value === undefined || value === null || value === '') return null
    return /^\d+$/.test(String(value)) ? null : `${label}必须为正整数`
  },

  // URL
  url: (value, label) => {
    if (!value) return null
    const urlReg = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/
    return urlReg.test(value) ? null : `${label}格式不正确`
  }
}

export default {
  methods: {
    /**
     * 根据字段配置生成校验函数
     * @param {Object} field - 字段配置对象
     * @returns {Function} 校验函数 (value, formData) => errorMsg | null
     */
    createFieldValidator(field) {
      const { label, rules = [] } = field
      const validators = []

      rules.forEach(rule => {
        if (typeof rule === 'string') {
          // 内置规则名
          const fn = BUILT_IN_RULES[rule]
          if (fn) {
            validators.push((value) => fn(value, label))
          }
        } else if (typeof rule === 'object') {
          // 自定义规则对象
          if (rule.validator) {
            // 自定义校验函数
            validators.push((value, formData) => rule.validator(value, formData))
          }
          if (rule.required) {
            validators.push((value) => BUILT_IN_RULES.required(value, label))
          }
          if (rule.min !== undefined) {
            validators.push((value) => {
              if (value === undefined || value === null || value === '') return null
              const num = Number(value)
              if (isNaN(num) || num < rule.min) {
                return `${label}不能小于${rule.min}`
              }
              return null
            })
          }
          if (rule.max !== undefined) {
            validators.push((value) => {
              if (value === undefined || value === null || value === '') return null
              const num = Number(value)
              if (isNaN(num) || num > rule.max) {
                return `${label}不能大于${rule.max}`
              }
              return null
            })
          }
          if (rule.minLength !== undefined) {
            validators.push((value) => {
              if (!value) return null
              if (String(value).length < rule.minLength) {
                return `${label}长度不能少于${rule.minLength}个字符`
              }
              return null
            })
          }
          if (rule.maxLength !== undefined) {
            validators.push((value) => {
              if (!value) return null
              if (String(value).length > rule.maxLength) {
                return `${label}长度不能超过${rule.maxLength}个字符`
              }
              return null
            })
          }
          if (rule.pattern) {
            validators.push((value) => {
              if (!value) return null
              const reg = typeof rule.pattern === 'string'
                ? new RegExp(rule.pattern)
                : rule.pattern
              return reg.test(String(value)) ? null : (rule.message || `${label}格式不正确`)
            })
          }
        }
      })

      return (value, formData = {}) => {
        for (const validator of validators) {
          const error = validator(value, formData)
          if (error) return error
        }
        return null
      }
    },

    /**
     * 校验整个表单
     * @param {Object} formData - 表单数据
     * @param {Array} fields - 字段配置数组
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateForm(formData, fields) {
      const errors = {}
      let valid = true

      fields.forEach(field => {
        const validator = this.createFieldValidator(field)
        const error = validator(formData[field.key], formData)
        if (error) {
          errors[field.key] = error
          valid = false
        }
      })

      return { valid, errors }
    }
  }
}
