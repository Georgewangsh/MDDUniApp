<!--
  动态渲染器（API 版） — 支持从 API 异步加载配置
  替代 static import 方式，配置由后端下发

  使用方式：
  <api-dynamic-renderer page-code="user:form" @page-event="onPageEvent" />

  Props：
  - pageCode：页面编码（必填），如 'user:form'
  - formValue / detailValue：外部数据
  - fallbackConfig：API 失败时的降级配置（可选）
  - showLoading：是否显示加载中（默认 true）
-->
<template>
  <view class="api-dynamic-renderer">
    <!-- 加载态 -->
    <view v-if="loading" class="adr-loading">
      <text>{{ loadingText }}</text>
    </view>

    <!-- 错误态 -->
    <view v-else-if="error" class="adr-error">
      <text class="error-text">{{ error }}</text>
      <button class="error-retry" size="mini" @click="fetchConfig">重新加载</button>
    </view>

    <!-- 空状态 -->
    <view v-else-if="!config" class="adr-empty">
      <text>配置加载失败</text>
    </view>

    <!-- 渲染 -->
    <dynamic-renderer
      v-else
      :config="config"
      :form-value="formValue"
      :detail-value="detailValue"
      @page-event="onPageEvent"
    />
  </view>
</template>

<script>
import DynamicRenderer from './dynamic-renderer.vue'
import { loadConfig } from '@/utils/config-loader.js'

export default {
  name: 'ApiDynamicRenderer',
  components: { DynamicRenderer },

  props: {
    /** 页面编码 */
    pageCode: {
      type: String,
      required: true
    },
    /** 外部传入的表单初始值 */
    formValue: {
      type: Object,
      default: () => ({})
    },
    /** 外部传入的详情数据 */
    detailValue: {
      type: Object,
      default: null
    },
    /** 降级配置（API 失败时使用） */
    fallbackConfig: {
      type: Object,
      default: null
    },
    /** 是否显示加载中 */
    showLoading: {
      type: Boolean,
      default: true
    },
    /** 加载中文案 */
    loadingText: {
      type: String,
      default: '加载中...'
    },
    /** 是否强制刷新（跳过缓存） */
    forceRefresh: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      config: null,
      loading: false,
      error: ''
    }
  },

  watch: {
    pageCode: {
      immediate: true,
      handler() { this.fetchConfig() }
    },
    forceRefresh(val) {
      if (val) this.fetchConfig()
    }
  },

  methods: {
    async fetchConfig() {
      this.loading = this.showLoading
      this.error = ''

      try {
        const result = await loadConfig(this.pageCode, {
          force: this.forceRefresh,
          useFallback: !!this.fallbackConfig
        })

        if (result) {
          this.config = result
        } else if (this.fallbackConfig) {
          this.config = this.fallbackConfig
          console.warn(`[ApiRenderer] 使用降级配置 [${this.pageCode}]`)
        } else {
          this.error = `配置 "${this.pageCode}" 加载失败`
        }
      } catch (e) {
        if (this.fallbackConfig) {
          this.config = this.fallbackConfig
        } else {
          this.error = e.message || '加载失败'
        }
      } finally {
        this.loading = false
      }
    },

    /** 外部可调用：重新加载 */
    reload() {
      this.fetchConfig()
    },

    /** 外部可调用：获取当前配置 */
    getConfig() {
      return this.config
    },

    onPageEvent(event) {
      this.$emit('page-event', event)
    }
  }
}
</script>

<style scoped>
.api-dynamic-renderer {
  width: 100%;
  min-height: 100vh;
}
.adr-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
  color: #999;
  font-size: 28rpx;
}
.adr-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
}
.error-text {
  color: #ff4d4f;
  font-size: 28rpx;
  margin-bottom: 30rpx;
}
.adr-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
  color: #ccc;
  font-size: 28rpx;
}
</style>
