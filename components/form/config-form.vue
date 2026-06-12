<!--
  配置化表单组件 — 完全由 JSON 配置驱动的动态表单
  
  支持的字段类型：
  input, textarea, number, password    → 文本输入类
  picker, date, datetime              → 选择器类
  select, radio, checkbox             → 选项类
  switch                              → 开关
  upload                              → 图片上传
  editor                              → 富文本（条件编译）
  hidden                              → 隐藏域
  
  配置示例见 /configs/form-demo.js
-->
<template>
  <view class="config-form">
    <!-- 表单标题 -->
    <view v-if="config.title" class="form-header">
      <text class="form-title">{{ config.title }}</text>
      <text v-if="config.description" class="form-desc">{{ config.description }}</text>
    </view>

    <!-- 分组表单 -->
    <view v-for="(group, gIdx) in formGroups" :key="'g' + gIdx" class="form-group">
      <view v-if="group.title" class="group-title">{{ group.title }}</view>

      <!-- 字段列表 -->
      <view
        v-for="field in group.fields"
        :key="field.key"
        v-show="isFieldVisible(field)"
        class="form-item"
      >
        <!-- 标签 -->
        <view class="form-label" :class="{ required: isRequired(field) }">
          <text>{{ field.label }}</text>
          <text v-if="field.tip" class="label-tip">{{ field.tip }}</text>
        </view>

        <!-- ===== 文本输入类 ===== -->
        <view v-if="['input','text','text'].includes(field.type)" class="form-control">
          <input
            :value="localData[field.key]"
            :placeholder="field.placeholder || '请输入' + field.label"
            :disabled="field.disabled"
            :maxlength="field.maxLength"
            :type="getInputType(field)"
            :password="field.type === 'password'"
            @input="onFieldChange(field.key, $event.detail.value)"
          />
        </view>

        <!-- textarea -->
        <view v-else-if="field.type === 'textarea'" class="form-control">
          <textarea
            :value="localData[field.key]"
            :placeholder="field.placeholder || '请输入' + field.label"
            :disabled="field.disabled"
            :maxlength="field.maxLength || 500"
            :auto-height="field.autoHeight !== false"
            @input="onFieldChange(field.key, $event.detail.value)"
          />
          <text v-if="field.showCount" class="char-count">
            {{ (localData[field.key] || '').length }}/{{ field.maxLength || 500 }}
          </text>
        </view>

        <!-- number -->
        <view v-else-if="field.type === 'number'" class="form-control">
          <input
            :value="localData[field.key]"
            type="number"
            :placeholder="field.placeholder || '请输入' + field.label"
            :disabled="field.disabled"
            :min="field.min"
            :max="field.max"
            @input="onFieldChange(field.key, $event.detail.value)"
          />
          <text v-if="field.unit" class="input-unit">{{ field.unit }}</text>
        </view>

        <!-- ===== 选择器类 ===== -->
        <!-- picker 普通选择器 -->
        <view v-else-if="field.type === 'picker'" class="form-control">
          <picker
            :value="getPickerIndex(field)"
            :range="field.options"
            :range-key="field.rangeKey || 'label'"
            :disabled="field.disabled"
            @change="onPickerChange(field, $event)"
          >
            <view class="picker-value" :class="{ placeholder: !localData[field.key] }">
              {{ getPickerDisplay(field) || field.placeholder || '请选择' + field.label }}
            </view>
          </picker>
        </view>

        <!-- date 日期 -->
        <view v-else-if="field.type === 'date'" class="form-control">
          <picker
            mode="date"
            :value="localData[field.key] || ''"
            :start="field.start"
            :end="field.end"
            :disabled="field.disabled"
            @change="onFieldChange(field.key, $event.detail.value)"
          >
            <view class="picker-value" :class="{ placeholder: !localData[field.key] }">
              {{ localData[field.key] || field.placeholder || '请选择日期' }}
            </view>
          </picker>
        </view>

        <!-- datetime 日期时间 -->
        <view v-else-if="field.type === 'datetime'" class="form-control">
          <picker
            mode="date"
            :value="localData[field.key] || ''"
            :start="field.start"
            :end="field.end"
            :disabled="field.disabled"
            @change="onFieldChange(field.key, $event.detail.value)"
          >
            <view class="picker-value" :class="{ placeholder: !localData[field.key] }">
              {{ localData[field.key] || field.placeholder || '请选择日期时间' }}
            </view>
          </picker>
        </view>

        <!-- ===== 选项类 ===== -->
        <!-- select 下拉 -->
        <view v-else-if="field.type === 'select'" class="form-control">
          <picker
            :value="getSelectIndex(field)"
            :range="getOptionLabels(field)"
            :disabled="field.disabled"
            @change="onSelectChange(field, $event)"
          >
            <view class="picker-value" :class="{ placeholder: localData[field.key] === undefined }">
              {{ getSelectDisplay(field) || field.placeholder || '请选择' + field.label }}
            </view>
          </picker>
        </view>

        <!-- radio 单选 -->
        <view v-else-if="field.type === 'radio'" class="form-control form-radio-group">
          <label
            v-for="opt in field.options"
            :key="opt.value"
            class="radio-item"
            @click="onFieldChange(field.key, opt.value)"
          >
            <view class="radio-icon" :class="{ checked: localData[field.key] === opt.value }" />
            <text>{{ opt.label }}</text>
          </label>
        </view>

        <!-- checkbox 多选 -->
        <view v-else-if="field.type === 'checkbox'" class="form-control form-checkbox-group">
          <label
            v-for="opt in field.options"
            :key="opt.value"
            class="checkbox-item"
            @click="onCheckboxChange(field, opt.value)"
          >
            <view class="checkbox-icon" :class="{ checked: (localData[field.key] || []).includes(opt.value) }" />
            <text>{{ opt.label }}</text>
          </label>
        </view>

        <!-- ===== 其他 ===== -->
        <!-- switch 开关 -->
        <view v-else-if="field.type === 'switch'" class="form-control">
          <switch
            :checked="!!localData[field.key]"
            :disabled="field.disabled"
            @change="onFieldChange(field.key, $event.detail.value)"
          />
        </view>

        <!-- upload 图片上传 -->
        <view v-else-if="field.type === 'upload'" class="form-control form-upload">
          <view
            v-for="(img, idx) in (localData[field.key] || [])"
            :key="idx"
            class="upload-item"
            @click="onPreviewImage(field, idx)"
          >
            <image :src="img" mode="aspectFill" />
            <view class="upload-remove" @click.stop="removeImage(field, idx)">×</view>
          </view>
          <view
            v-if="(localData[field.key] || []).length < (field.maxCount || 9)"
            class="upload-add"
            @click="chooseImage(field)"
          >
            <text class="add-icon">+</text>
          </view>
        </view>

        <!-- editor 富文本 (仅 App/H5 支持) -->
        <!-- #ifdef APP-PLUS || H5 -->
        <view v-else-if="field.type === 'editor'" class="form-control form-editor">
          <editor
            :placeholder="field.placeholder || '请输入内容'"
            :read-only="field.disabled"
            @ready="onEditorReady(field.key, $event)"
            @input="onEditorInput(field.key, $event)"
          />
        </view>
        <!-- #endif -->

        <!-- 错误提示 -->
        <view v-if="fieldErrors[field.key]" class="form-error">
          {{ fieldErrors[field.key] }}
        </view>
      </view>
    </view>

    <!-- 操作按钮 -->
    <view v-if="config.actions" class="form-actions">
      <button
        v-for="(action, aIdx) in config.actions"
        :key="'a' + aIdx"
        :type="action.type || 'default'"
        :plain="action.plain"
        :disabled="action.disabled"
        :loading="actionLoading === action.key"
        @click="handleAction(action)"
      >
        {{ action.text }}
      </button>
    </view>
  </view>
</template>

<script>
import formRulesMixin from '@/mixins/form-rules.js'

export default {
  name: 'ConfigForm',
  mixins: [formRulesMixin],

  props: {
    config: { type: Object, required: true },
    /** v-model 双向绑定 */
    value: { type: Object, default: () => ({}) }
  },

  data() {
    return {
      localData: { ...this.value },
      fieldErrors: {},
      actionLoading: null,
      editorCtx: {}     // 富文本编辑器实例
    }
  },

  computed: {
    /**
     * 将 fields 按 group 分组
     * 如果字段有 group 属性则归入对应分组，否则归入默认分组
     */
    formGroups() {
      const fields = this.config.fields || []
      const groups = []
      const groupMap = {}

      fields.forEach(field => {
        const groupName = field.group || '__default__'
        if (!groupMap[groupName]) {
          groupMap[groupName] = { title: groupName === '__default__' ? '' : groupName, fields: [] }
          groups.push(groupMap[groupName])
        }
        groupMap[groupName].fields.push(field)
      })

      return groups
    }
  },

  watch: {
    value: {
      handler(val) {
        this.localData = { ...val }
      },
      deep: true
    }
  },

  methods: {
    // ==================== 字段变更 ====================

    onFieldChange(key, value) {
      this.localData = { ...this.localData, [key]: value }
      this.$emit('input', this.localData)

      // 实时校验（如果配置了 validateOnChange）
      const field = this.findField(key)
      if (field && field.validateOnChange) {
        this.validateField(key)
      }
    },

    // ==================== 选择器 ====================

    getPickerIndex(field) {
      const val = this.localData[field.key]
      if (!val) return 0
      const idx = field.options.findIndex(o => {
        const optVal = typeof o === 'object' ? o.value : o
        return optVal === val
      })
      return idx >= 0 ? idx : 0
    },

    getPickerDisplay(field) {
      const val = this.localData[field.key]
      if (!val) return ''
      const opt = field.options.find(o => {
        const optVal = typeof o === 'object' ? o.value : o
        return optVal === val
      })
      if (!opt) return val
      return typeof opt === 'object' ? opt.label : opt
    },

    onPickerChange(field, e) {
      const idx = e.detail.value
      const opt = field.options[idx]
      const value = typeof opt === 'object' ? opt.value : opt
      this.onFieldChange(field.key, value)
    },

    // ==================== Select ====================

    getOptionLabels(field) {
      return (field.options || []).map(o => typeof o === 'object' ? o.label : o)
    },

    getSelectIndex(field) {
      const val = this.localData[field.key]
      if (val === undefined || val === null) return -1
      const idx = (field.options || []).findIndex(o => {
        const optVal = typeof o === 'object' ? o.value : o
        return optVal === val
      })
      return idx
    },

    getSelectDisplay(field) {
      const val = this.localData[field.key]
      if (val === undefined || val === null) return ''
      const opt = (field.options || []).find(o => {
        const optVal = typeof o === 'object' ? o.value : o
        return optVal === val
      })
      if (!opt) return val
      return typeof opt === 'object' ? opt.label : opt
    },

    onSelectChange(field, e) {
      const idx = e.detail.value
      const opt = field.options[idx]
      const value = typeof opt === 'object' ? opt.value : opt
      this.onFieldChange(field.key, value)
    },

    // ==================== Checkbox ====================

    onCheckboxChange(field, optValue) {
      const current = [...(this.localData[field.key] || [])]
      const idx = current.indexOf(optValue)
      if (idx >= 0) {
        current.splice(idx, 1)
      } else {
        current.push(optValue)
      }
      this.onFieldChange(field.key, current)
    },

    // ==================== 上传 ====================

    chooseImage(field) {
      const count = (field.maxCount || 9) - (this.localData[field.key] || []).length
      uni.chooseImage({
        count,
        sizeType: field.sizeType || ['compressed'],
        sourceType: field.sourceType || ['album', 'camera'],
        success: (res) => {
          const current = [...(this.localData[field.key] || [])]
          // 如果有上传 API，先上传再赋值
          if (field.uploadApi) {
            this.uploadImages(field, res.tempFilePaths, current)
          } else {
            this.onFieldChange(field.key, [...current, ...res.tempFilePaths])
          }
        }
      })
    },

    async uploadImages(field, tempPaths, current) {
      for (const path of tempPaths) {
        try {
          // 调用配置的上传 API
          const url = await this.$emit('upload', { field, filePath: path })
          current.push(url)
        } catch (e) {
          uni.showToast({ title: '上传失败', icon: 'none' })
        }
      }
      this.onFieldChange(field.key, current)
    },

    removeImage(field, idx) {
      const current = [...(this.localData[field.key] || [])]
      current.splice(idx, 1)
      this.onFieldChange(field.key, current)
    },

    onPreviewImage(field, idx) {
      uni.previewImage({
        urls: this.localData[field.key] || [],
        current: idx
      })
    },

    // ==================== 富文本 ====================

    onEditorReady(key, e) {
      // #ifdef APP-PLUS || H5
      this.editorCtx[key] = e.context || (e.detail && e.detail.context)
      // #endif
    },

    onEditorInput(key, e) {
      this.onFieldChange(key, e.detail.html || e.detail.text)
    },

    // ==================== 字段查找与校验 ====================

    findField(key) {
      return (this.config.fields || []).find(f => f.key === key)
    },

    isFieldVisible(field) {
      if (!field.visible) return true
      if (typeof field.visible === 'function') {
        return field.visible(this.localData)
      }
      return true
    },

    isRequired(field) {
      if (!field.rules) return false
      return field.rules.some(r => {
        if (typeof r === 'string') return r === 'required'
        if (typeof r === 'object') return r.required
        return false
      })
    },

    getInputType(field) {
      if (field.type === 'number') return 'number'
      if (field.type === 'password') return 'text' // password 用属性控制
      return 'text'
    },

    validateField(key) {
      const field = this.findField(key)
      if (!field) return null

      const validator = this.createFieldValidator(field)
      const error = validator(this.localData[key], this.localData)

      if (error) {
        this.fieldErrors = { ...this.fieldErrors, [key]: error }
      } else {
        const newErrors = { ...this.fieldErrors }
        delete newErrors[key]
        this.fieldErrors = newErrors
      }

      return error
    },

    /**
     * 校验整个表单
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateAll() {
      const result = this.validateForm(this.localData, this.config.fields || [])
      this.fieldErrors = result.errors
      return result
    },

    // ==================== 操作按钮 ====================

    async handleAction(action) {
      if (action.key === 'submit') {
        // 提交前校验
        if (this.config.validateBeforeSubmit !== false) {
          const { valid, errors } = this.validateAll()
          if (!valid) {
            uni.showToast({ title: Object.values(errors)[0] || '请完善表单信息', icon: 'none' })
            return
          }
        }

        this.actionLoading = 'submit'

        // 数据转换（如有配置 transform）
        let submitData = { ...this.localData }
        if (this.config.transform) {
          submitData = this.config.transform(submitData)
        }

        this.$emit('submit', submitData)

        // 如果配置了 api，自动请求
        if (this.config.submitApi) {
          try {
            const result = await this.$emit('api-request', {
              url: this.config.submitApi,
              method: this.config.submitMethod || 'POST',
              data: submitData
            })
            this.$emit('submit-success', result)
          } catch (e) {
            this.$emit('submit-error', e)
          }
        }

        this.actionLoading = null
      } else if (action.key === 'cancel') {
        this.$emit('cancel')
      } else if (action.key === 'reset') {
        this.localData = { ...this.value }
        this.fieldErrors = {}
        this.$emit('input', this.localData)
      } else {
        // 自定义操作
        this.$emit('action', { key: action.key, data: this.localData })
      }
    }
  }
}
</script>

<style scoped>
.config-form {
  padding: 30rpx;
}
.form-header {
  margin-bottom: 30rpx;
  padding-bottom: 20rpx;
  border-bottom: 2rpx solid #f0f0f0;
}
.form-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}
.form-desc {
  display: block;
  font-size: 26rpx;
  color: #999;
  margin-top: 10rpx;
}
.form-group {
  margin-bottom: 30rpx;
}
.group-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  padding: 20rpx 0;
  margin-bottom: 10rpx;
}
.form-item {
  margin-bottom: 24rpx;
}
.form-label {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 12rpx;
  display: flex;
  align-items: center;
}
.form-label.required::before {
  content: '*';
  color: #e74c3c;
  margin-right: 6rpx;
}
.label-tip {
  font-size: 22rpx;
  color: #bbb;
  margin-left: 10rpx;
}
.form-control {
  position: relative;
}
.form-control input,
.form-control textarea {
  width: 100%;
  padding: 20rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 8rpx;
  font-size: 28rpx;
  background: #fff;
  box-sizing: border-box;
}
.form-control input:focus,
.form-control textarea:focus {
  border-color: #1890ff;
}
.input-unit {
  position: absolute;
  right: 20rpx;
  top: 50%;
  transform: translateY(-50%);
  color: #999;
  font-size: 26rpx;
}
.char-count {
  text-align: right;
  font-size: 22rpx;
  color: #bbb;
  margin-top: 8rpx;
}
.picker-value {
  padding: 20rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 8rpx;
  font-size: 28rpx;
  background: #fff;
  color: #333;
}
.picker-value.placeholder {
  color: #bbb;
}

/* Radio */
.form-radio-group,
.form-checkbox-group {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}
.radio-item,
.checkbox-item {
  display: flex;
  align-items: center;
  font-size: 28rpx;
}
.radio-icon,
.checkbox-icon {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid #ddd;
  margin-right: 10rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.radio-icon {
  border-radius: 50%;
}
.checkbox-icon {
  border-radius: 6rpx;
}
.radio-icon.checked {
  border-color: #1890ff;
  background: #1890ff;
}
.radio-icon.checked::after {
  content: '';
  width: 14rpx;
  height: 14rpx;
  background: #fff;
  border-radius: 50%;
}
.checkbox-icon.checked {
  border-color: #1890ff;
  background: #1890ff;
}
.checkbox-icon.checked::after {
  content: '✓';
  color: #fff;
  font-size: 24rpx;
}

/* Upload */
.form-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.upload-item {
  width: 160rpx;
  height: 160rpx;
  position: relative;
  border-radius: 8rpx;
  overflow: hidden;
}
.upload-item image {
  width: 100%;
  height: 100%;
}
.upload-remove {
  position: absolute;
  top: -4rpx;
  right: -4rpx;
  width: 40rpx;
  height: 40rpx;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
}
.upload-add {
  width: 160rpx;
  height: 160rpx;
  border: 2rpx dashed #ddd;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.add-icon {
  font-size: 60rpx;
  color: #ccc;
}

/* Error */
.form-error {
  color: #e74c3c;
  font-size: 24rpx;
  margin-top: 8rpx;
}

/* Actions */
.form-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 40rpx;
  padding-top: 30rpx;
  border-top: 2rpx solid #f0f0f0;
}
.form-actions button {
  flex: 1;
  font-size: 30rpx;
}
</style>
