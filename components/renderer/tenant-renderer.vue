<!--
  多租户动态渲染器 — 自动根据当前租户获取配置并渲染
  租户切换时自动重新获取配置并重新渲染

  使用方式：
  <tenant-renderer config-key="page:user:form" @page-event="onPageEvent" />
-->
<template>
  <view class="tenant-renderer">
    <!-- 加载中 -->
    <view v-if="!mergedConfig" class="tr-loading">
      <text>加载配置中...</text>
    </view>

    <!-- 渲染 -->
    <dynamic-renderer
      v-else
      :config="mergedConfig"
      :form-value="formValue"
      :detail-value="detailValue"
      @page-event="onPageEvent"
    />

    <!-- 调试信息（开发环境） -->
    <!-- #ifdef H5 -->
    <view v-if="showDebug" class="tr-debug">
      <text class="debug-title">[DEBUG] 当前租户：{{ tenantName }}</text>
      <text class="debug-hint">配置键：{{ configKey }}</text>
    </view>
    <!-- #endif -->
  </view>
</template>

<script>
import DynamicRenderer from './dynamic-renderer.vue'
import {
  getTenantConfig,
  getCurrentTenant,
  getCurrentTenantInfo,
  onTenantChange
} from '@/utils/tenant-config.js'

export default {
  name: 'TenantRenderer',
  components: { DynamicRenderer },

  props: {
    /** 配置键，如 'page:user:form' */
    configKey: {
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
    /** 是否显示调试信息 */
    showDebug: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      mergedConfig: null,
      currentTenant: '',
      tenantName: '',
      unsubscribe: null
    }
  },

  created() {
    this.loadConfig()

    // 监听租户切换
    this.unsubscribe = onTenantChange((newId) => {
      this.currentTenant = newId
      this.loadConfig()
    })
  },

  beforeDestroy() {
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  },

  methods: {
    loadConfig() {
      this.mergedConfig = getTenantConfig(this.configKey)
      this.currentTenant = getCurrentTenant()
      const info = getCurrentTenantInfo()
      this.tenantName = info.name || '默认'
    },

    /** 外部可调用：重新加载配置 */
    reload() {
      this.loadConfig()
    },

    onPageEvent(event) {
      this.$emit('page-event', event)
    }
  }
}
</script>

<style scoped>
.tenant-renderer {
  width: 100%;
  min-height: 100vh;
}
.tr-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 200rpx;
  color: #999;
}
.tr-debug {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.75);
  padding: 12rpx 20rpx;
  z-index: 9999;
}
.debug-title {
  color: #52c41a;
  font-size: 22rpx;
}
.debug-hint {
  color: rgba(255, 255, 255, 0.6);
  font-size: 20rpx;
  margin-left: 20rpx;
}
</style>
