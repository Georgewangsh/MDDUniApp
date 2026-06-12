<!--
  配置化详情页组件 — 由 JSON 配置驱动的数据详情展示
  
  能力：
  - 分组展示
  - 多种字段类型（文本、图片、标签、链接等）
  - 描述列表 / 卡片 / 表格三种布局
  - 操作按钮
  - 加载态 / 错误态
  
  配置示例见 /configs/detail-demo.js
-->
<template>
  <view class="config-detail">
    <!-- 加载态 -->
    <view v-if="loading" class="detail-loading">
      <text>加载中...</text>
    </view>

    <!-- 错误态 -->
    <view v-else-if="error" class="detail-error">
      <text>{{ error }}</text>
      <button size="mini" @click="fetchData">重试</button>
    </view>

    <!-- 详情内容 -->
    <template v-else-if="detailData">
      <!-- 页面标题 -->
      <view v-if="config.title" class="detail-header">
        <text class="detail-title">{{ resolveTemplate(config.title) }}</text>
        <text v-if="config.subtitle" class="detail-subtitle">{{ resolveTemplate(config.subtitle) }}</text>
      </view>

      <!-- 按分组渲染 -->
      <view
        v-for="(group, gIdx) in config.groups || [defaultGroup]"
        :key="'g' + gIdx"
        class="detail-group"
      >
        <!-- 分组标题 -->
        <view v-if="group.title" class="group-header">
          <text class="group-title">{{ group.title }}</text>
          <text v-if="group.extra" class="group-extra" @click="handleGroupAction(group)">
            {{ group.extra }}
          </text>
        </view>

        <!-- 描述列表布局 -->
        <view v-if="!group.layout || group.layout === 'list'" class="detail-list">
          <view
            v-for="field in group.fields"
            :key="field.key"
            v-show="isFieldVisible(field)"
            class="detail-item"
            :class="field.span === 'full' ? 'item-full' : ''"
          >
            <text class="item-label">{{ field.label }}</text>
            <view class="item-value">
              <!-- 文本 -->
              <text v-if="!field.type || field.type === 'text'" :selectable="field.selectable">
                {{ formatFieldValue(field) || '-' }}
              </text>

              <!-- 图片 -->
              <image
                v-else-if="field.type === 'image'"
                :src="getFieldValue(field)"
                :mode="field.mode || 'aspectFill'"
                :style="field.imageStyle || { width: '200rpx', height: '200rpx' }"
                class="detail-image"
                @click="previewFieldImage(field)"
              />

              <!-- 多图 -->
              <view v-else-if="field.type === 'images'" class="detail-images">
                <image
                  v-for="(img, idx) in getFieldValue(field)"
                  :key="idx"
                  :src="img"
                  mode="aspectFill"
                  class="detail-img-item"
                  @click="previewImages(getFieldValue(field), idx)"
                />
              </view>

              <!-- 标签 -->
              <view v-else-if="field.type === 'tag'">
                <text
                  class="detail-tag"
                  :style="getFieldTagStyle(field)"
                >
                  {{ getFieldTagLabel(field) }}
                </text>
              </view>

              <!-- 多标签 -->
              <view v-else-if="field.type === 'tags'" class="detail-tags">
                <text
                  v-for="(tag, tIdx) in getFieldValue(field)"
                  :key="tIdx"
                  class="detail-tag"
                  :style="getTagsStyle(field, tag)"
                >
                  {{ tag }}
                </text>
              </view>

              <!-- 链接 -->
              <text
                v-else-if="field.type === 'link'"
                class="detail-link"
                @click="handleFieldLink(field)"
              >
                {{ field.linkText || getFieldValue(field) }}
              </text>

              <!-- 状态点 -->
              <view v-else-if="field.type === 'status'" class="detail-status">
                <view
                  class="status-dot"
                  :style="{ background: getStatusColor(field) }"
                />
                <text>{{ getStatusLabel(field) }}</text>
              </view>

              <!-- 自定义渲染 -->
              <text v-else-if="field.render">
                {{ field.render(getFieldValue(field), detailData) }}
              </text>

              <!-- 默认 -->
              <text v-else :selectable="field.selectable">
                {{ formatFieldValue(field) || '-' }}
              </text>
            </view>
          </view>
        </view>

        <!-- 卡片布局 -->
        <view v-else-if="group.layout === 'card'" class="detail-card">
          <view v-for="field in group.fields" :key="field.key" class="card-field">
            <text class="card-label">{{ field.label }}</text>
            <text class="card-value">{{ formatFieldValue(field) || '-' }}</text>
          </view>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view v-if="config.actions" class="detail-actions">
        <button
          v-for="action in config.actions"
          :key="action.key"
          :type="action.type || 'default'"
          :plain="action.plain"
          :disabled="action.disabled"
          @click="handleAction(action)"
        >
          {{ action.text }}
        </button>
      </view>
    </template>
  </view>
</template>

<script>
import * as api from '@/utils/api-bridge.js'

export default {
  name: 'ConfigDetail',

  props: {
    config: { type: Object, required: true },
    /** 外部传入的数据（优先使用） */
    data: { type: Object, default: null }
  },

  data() {
    return {
      detailData: null,
      loading: false,
      error: ''
    }
  },

  computed: {
    defaultGroup() {
      return { fields: this.config.fields || [] }
    }
  },

  watch: {
    data: {
      immediate: true,
      handler(val) {
        if (val) {
          this.detailData = val
        }
      }
    }
  },

  created() {
    if (!this.data && this.config.api) {
      this.fetchData()
    } else if (this.data) {
      this.detailData = this.data
    }
  },

  methods: {
    async fetchData() {
      this.loading = true
      this.error = ''

      try {
        const result = await api.request({
          url: this.config.api,
          method: this.config.method || 'GET',
          data: this.config.apiParams
        })
        this.detailData = result
      } catch (e) {
        this.error = e.message || '加载失败'
      } finally {
        this.loading = false
      }
    },

    // ==================== 字段取值 ====================

    getFieldValue(field) {
      if (!this.detailData) return undefined
      const key = field.key
      if (!key.includes('.')) return this.detailData[key]

      return key.split('.').reduce((obj, k) => {
        return obj && obj[k] !== undefined ? obj[k] : undefined
      }, this.detailData)
    },

    formatFieldValue(field) {
      const value = this.getFieldValue(field)
      if (value === undefined || value === null) return null

      if (field.format === 'money') {
        return '¥' + Number(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      }
      if (field.format === 'date') {
        return this.formatDate(value)
      }
      if (field.format === 'datetime') {
        return this.formatDateTime(value)
      }
      if (field.format === 'boolean') {
        return value ? '是' : '否'
      }

      // 枚举映射
      if (field.enumMap && field.enumMap[value] !== undefined) {
        return field.enumMap[value]
      }

      return value
    },

    formatDate(val) {
      if (!val) return '-'
      const d = new Date(val)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },

    formatDateTime(val) {
      if (!val) return '-'
      const date = this.formatDate(val)
      const d = new Date(val)
      const h = String(d.getHours()).padStart(2, '0')
      const min = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${date} ${h}:${min}:${s}`
    },

    // ==================== 模板解析 ====================

    /** 支持 {{fieldKey}} 模板语法 */
    resolveTemplate(template) {
      if (!template || !this.detailData) return template
      return template.replace(/\{\{(\w+(\.\w+)*)\}\}/g, (match, key) => {
        const val = key.includes('.')
          ? key.split('.').reduce((o, k) => o?.[k], this.detailData)
          : this.detailData[key]
        return val ?? match
      })
    },

    // ==================== 字段可见性 ====================

    isFieldVisible(field) {
      if (!field.visible) return true
      if (typeof field.visible === 'function') {
        return field.visible(this.detailData)
      }
      return true
    },

    // ==================== 标签 ====================

    getFieldTagStyle(field) {
      const val = this.getFieldValue(field)
      const map = field.tagMap || {}
      const cfg = map[val] || {}
      return {
        backgroundColor: cfg.color || '#f0f0f0',
        color: cfg.textColor || '#666'
      }
    },

    getFieldTagLabel(field) {
      const val = this.getFieldValue(field)
      const map = field.tagMap || {}
      return map[val]?.label ?? val
    },

    getTagsStyle(field, tag) {
      const map = field.tagMap || {}
      const cfg = map[tag] || {}
      return {
        backgroundColor: cfg.color || '#f0f0f0',
        color: cfg.textColor || '#666'
      }
    },

    // ==================== 状态点 ====================

    getStatusColor(field) {
      const val = this.getFieldValue(field)
      const map = field.statusMap || {}
      return map[val]?.color || '#999'
    },

    getStatusLabel(field) {
      const val = this.getFieldValue(field)
      const map = field.statusMap || {}
      return map[val]?.label ?? val
    },

    // ==================== 图片 ====================

    previewFieldImage(field) {
      uni.previewImage({ urls: [this.getFieldValue(field)] })
    },

    previewImages(urls, current) {
      uni.previewImage({ urls, current })
    },

    // ==================== 链接 ====================

    handleFieldLink(field) {
      const url = field.linkUrl
        ? this.resolveTemplate(field.linkUrl)
        : this.getFieldValue(field)

      if (field.linkType === 'navigate') {
        uni.navigateTo({ url })
      } else if (field.linkType === 'phone') {
        uni.makePhoneCall({ phoneNumber: url })
      } else {
        // #ifdef H5
        window.open(url)
        // #endif
      }
    },

    // ==================== 分组操作 ====================

    handleGroupAction(group) {
      if (group.action) {
        this.$emit('action', group.action)
      }
    },

    // ==================== 操作按钮 ====================

    handleAction(action) {
      if (action.event) {
        this.$emit('action', { key: action.key, data: this.detailData })
      }
      if (action.navigate) {
        const url = this.resolveTemplate(action.navigate)
        uni.navigateTo({ url })
      }
    }
  }
}
</script>

<style scoped>
.config-detail {
  background: #fff;
  min-height: 100vh;
}

/* 加载/错误 */
.detail-loading,
.detail-error {
  padding: 200rpx 0;
  text-align: center;
  color: #999;
}
.detail-error button {
  margin-top: 20rpx;
}

/* 头部 */
.detail-header {
  padding: 40rpx 30rpx 30rpx;
  background: linear-gradient(135deg, #1890ff, #096dd9);
}
.detail-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
  display: block;
}
.detail-subtitle {
  font-size: 26rpx;
  color: rgba(255,255,255,0.8);
  margin-top: 8rpx;
  display: block;
}

/* 分组 */
.detail-group {
  margin-bottom: 20rpx;
}
.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx 30rpx 20rpx;
  border-bottom: 2rpx solid #f0f0f0;
}
.group-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}
.group-extra {
  font-size: 26rpx;
  color: #1890ff;
}

/* 描述列表 */
.detail-list {
  padding: 0 30rpx;
  display: flex;
  flex-wrap: wrap;
}
.detail-item {
  display: flex;
  padding: 24rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
  width: 100%;
}
.detail-item:not(.item-full) {
  width: 50%;
}
.item-label {
  flex-shrink: 0;
  width: 160rpx;
  font-size: 28rpx;
  color: #999;
}
.item-value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  word-break: break-all;
}

/* 图片 */
.detail-image {
  border-radius: 8rpx;
}
.detail-images {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.detail-img-item {
  width: 160rpx;
  height: 160rpx;
  border-radius: 8rpx;
}

/* 标签 */
.detail-tag {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: 6rpx;
  font-size: 24rpx;
}
.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

/* 链接 */
.detail-link {
  color: #1890ff;
  font-size: 28rpx;
}

/* 状态 */
.detail-status {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
}

/* 卡片布局 */
.detail-card {
  margin: 0 30rpx;
  padding: 30rpx;
  background: #fafafa;
  border-radius: 12rpx;
}
.card-field {
  display: flex;
  justify-content: space-between;
  padding: 16rpx 0;
}
.card-label {
  font-size: 28rpx;
  color: #999;
}
.card-value {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

/* 操作按钮 */
.detail-actions {
  display: flex;
  gap: 20rpx;
  padding: 40rpx 30rpx;
}
.detail-actions button {
  flex: 1;
}
</style>
