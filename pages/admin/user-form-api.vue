<!--
  使用示例：从 API 加载配置的页面

  与之前静态 import 的区别：
  - 只需传 pageCode，无需 import 配置对象
  - 配置由后端下发，修改配置无需发版
  - 支持租户自动适配

  路由：/pages/admin/user-form-api
-->
<template>
  <view class="user-form-api-page">
    <!-- 方式 A：普通页面（无租户） -->
    <api-dynamic-renderer
      page-code="user:form"
      :form-value="formData"
      :fallback-config="fallbackConfig"
      @page-event="onPageEvent"
    />

    <!-- 方式 B：多租户页面 -->
    <!-- <api-tenant-renderer
      page-code="user:form"
      :fallback-config="fallbackConfig"
      @page-event="onPageEvent"
    /> -->
  </view>
</template>

<script>
import ApiDynamicRenderer from '@/components/renderer/api-dynamic-renderer.vue'
// import ApiTenantRenderer from '@/components/renderer/api-tenant-renderer.vue'
import { registerFallback } from '@/utils/config-loader.js'
import fallbackFormConfig from '@/configs/form-demo.js' // 降级配置（可选）

export default {
  components: { ApiDynamicRenderer },

  data() {
    return {
      formData: {},
      fallbackConfig: fallbackFormConfig
    }
  },

  created() {
    // 注册降级配置（API 不可用时使用本地兜底）
    registerFallback('user:form', fallbackFormConfig)
  },

  onLoad(options) {
    // 编辑模式：加载已有数据
    if (options.id) {
      this.loadFormData(options.id)
    }
  },

  methods: {
    async loadFormData(id) {
      try {
        const data = await this.$api.get(`/user/${id}`)
        this.formData = data
      } catch (e) {
        uni.showToast({ title: '加载数据失败', icon: 'none' })
      }
    },

    onPageEvent({ type, data }) {
      switch (type) {
        case 'formSubmit':
          this.handleSubmit(data)
          break
        case 'formCancel':
          uni.navigateBack()
          break
        default:
          console.log('事件:', type, data)
      }
    },

    async handleSubmit(formData) {
      // 配置中的 submitApi 已由表单组件自动调用
      // 这里处理提交后的逻辑
      uni.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => uni.navigateBack(), 1500)
    }
  }
}
</script>

<style scoped>
.user-form-api-page {
  min-height: 100vh;
  background: #f5f5f5;
}
</style>
