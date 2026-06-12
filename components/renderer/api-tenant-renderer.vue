<!--
  多租户渲染器（API 版） — 自动感知租户切换，从 API 拉取合并配置

  与 tenant-renderer.vue 的区别：
  - 配置来源：API 动态拉取（而非本地 import）
  - 自动在 URL 上附带 ?tenantId=xxx
  - 租户切换时自动清除缓存并重新拉取

  使用方式：
  <api-tenant-renderer page-code="user:form" @page-event="onPageEvent" />
-->
<template>
  <view class="api-tenant-renderer">
    <!-- 加载中 -->
    <view v-if="loading" class="atr-loading">
      <text>{{ loadingText }}</text>
    </view>

    <!-- 错误态 -->
    <view v-else-if="error" class="atr-error">
      <text>{{ error }}</text>
      <button size="mini" @click="fetchConfig">重试</button>
    </view>

    <!-- 空状态 -->
    <view v-else-if="!config" class="atr-empty">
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

    <!-- 调试信息（开发环境） -->
    <!-- #ifdef H5 -->
    <view v-if="showDebug" class="atr-debug">
      <text class="debug-tenant">租户: {{ currentTenant || '默认' }}</text>
      <text class="debug-page">页面: {{ pageCode }}</text>
    </view>
    <!-- #endif -->
  </view>
</template>

<script>
import DynamicRenderer from './dynamic-renderer.vue'
import * as api from '@/utils/api-bridge.js'
import { getCurrentTenant, onTenantChange } from '@/utils/tenant-config.js'
import { clearPageCache } from '@/utils/config-loader.js'

export default {
  name: 'ApiTenantRenderer',
  components: { DynamicRenderer },

  props: {
    pageCode: { type: String, required: true },
    formValue: { type: Object, default: () => ({}) },
    detailValue: { type: Object, default: null },
    fallbackConfig: { type: Object, default: null },
    showLoading: { type: Boolean, default: true },
    loadingText: { type: String, default: '加载配置中...' },
    showDebug: { type: Boolean, default: false }
  },

  data() {
    return {
      config: null,
      loading: false,
      error: '',
      currentTenant: '',
      unsubscribe: null
    }
  },

  created() {
    this.currentTenant = getCurrentTenant()
    this.fetchConfig()

    // 监听租户切换：清除缓存 + 重新拉取
    this.unsubscribe = onTenantChange((newTenantId) => {
      this.currentTenant = newTenantId
      clearPageCache(this.pageCode)
      this.fetchConfig()
    })
  },

  beforeDestroy() {
    if (this.unsubscribe) this.unsubscribe()
  },

  methods: {
    async fetchConfig() {
      this.loading = this.showLoading
      this.error = ''

      try {
        // 构建带租户参数的 URL
        let url = `/page-config/${this.pageCode}`
        const tenantId = this.currentTenant
        if (tenantId) {
          url += `?tenantId=${encodeURIComponent(tenantId)}`
        }

        const result = await api.request({ url, method: 'GET', showLoading: false })

        if (result) {
          this.config = result
        } else if (this.fallbackConfig) {
          this.config = this.fallbackConfig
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

    reload() {
      clearPageCache(this.pageCode)
      this.fetchConfig()
    },

    onPageEvent(event) {
      this.$emit('page-event', event)
    }
  }
}
</script>

<style scoped>
.api-tenant-renderer {
  width: 100%;
  min-height: 100vh;
}
.atr-loading,
.atr-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
  color: #999;
  font-size: 28rpx;
}
.atr-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
  color: #ff4d4f;
  font-size: 28rpx;
}
.atr-error button {
  margin-top: 20rpx;
}
.atr-debug {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.75);
  padding: 12rpx 20rpx;
  z-index: 9999;
}
.debug-tenant {
  color: #52c41a;
  font-size: 22rpx;
}
.debug-page {
  color: rgba(255, 255, 255, 0.6);
  font-size: 20rpx;
  margin-left: 20rpx;
}
</style>
