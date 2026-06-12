<!--
  管理后台 — 用户表单页面（使用配置化渲染）

  演示三种使用方式：
  1. 静态配置导入（适合固定配置）
  2. 多租户配置（适合多租户场景）
  3. 后端下发配置（适合动态配置）

  路由：/pages/admin/user-form
-->
<template>
  <view class="user-form-page">
    <!-- 方式一：静态配置 -->
    <dynamic-renderer
      :config="formConfig"
      @page-event="onPageEvent"
    />

    <!-- 方式二：多租户（注释掉方式一，启用这个） -->
    <!-- <tenant-renderer
      config-key="page:user:form"
      @page-event="onPageEvent"
    /> -->
  </view>
</template>

<script>
import DynamicRenderer from '@/components/renderer/dynamic-renderer.vue'
// import TenantRenderer from '@/components/renderer/tenant-renderer.vue'
import formConfig from '@/configs/form-demo.js'

export default {
  components: { DynamicRenderer },
  // components: { TenantRenderer },

  data() {
    return {
      formConfig
    }
  },

  methods: {
    /**
     * 统一事件处理
     */
    onPageEvent({ type, data }) {
      console.log('页面事件:', type, data)

      switch (type) {
        case 'formSubmit':
          this.handleFormSubmit(data)
          break

        case 'formCancel':
          uni.navigateBack()
          break

        case 'navigate':
          this.handleNavigate(data)
          break

        case 'showToast':
          uni.showToast({ title: data.title || '操作成功', icon: 'success' })
          break

        default:
          console.warn('未处理的事件:', type, data)
      }
    },

    /**
     * 处理表单提交
     */
    async handleFormSubmit(formData) {
      // 渲染器已经自动调用了 submitApi
      // 这里处理提交后的逻辑
      uni.showToast({ title: '保存成功', icon: 'success' })

      setTimeout(() => {
        uni.navigateBack()
      }, 1500)
    },

    /**
     * 处理导航
     */
    handleNavigate({ url, type }) {
      const fn = type === 'redirectTo' ? uni.redirectTo
        : type === 'switchTab' ? uni.switchTab
        : uni.navigateTo
      fn({ url })
    }
  }
}
</script>

<style scoped>
.user-form-page {
  min-height: 100vh;
  background: #f5f5f5;
}
</style>
