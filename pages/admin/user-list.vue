<!--
  管理后台 — 用户列表页面（使用配置化渲染）

  路由：/pages/admin/user-list
-->
<template>
  <view class="user-list-page">
    <dynamic-renderer
      :config="tableConfig"
      @page-event="onPageEvent"
    />
  </view>
</template>

<script>
import DynamicRenderer from '@/components/renderer/dynamic-renderer.vue'
import tableConfig from '@/configs/table-demo.js'

export default {
  components: { DynamicRenderer },

  data() {
    return { tableConfig }
  },

  methods: {
    onPageEvent({ type, data }) {
      switch (type) {
        case 'rowClick':
          this.handleRowClick(data)
          break

        case 'action':
          this.handleAction(data.action, data.row)
          break

        case 'pageChange':
          // 分页变化，已由组件内部处理
          break

        default:
          console.log('未处理事件:', type, data)
      }
    },

    /** 行点击 → 跳转详情 */
    handleRowClick(row) {
      uni.navigateTo({
        url: `/pages/admin/user-detail?id=${row.id}`
      })
    },

    /** 操作按钮 */
    handleAction(actionKey, row) {
      switch (actionKey) {
        case 'edit':
          uni.navigateTo({
            url: `/pages/admin/user-form?id=${row.id}`
          })
          break

        case 'detail':
          uni.navigateTo({
            url: `/pages/admin/user-detail?id=${row.id}`
          })
          break

        case 'delete':
          this.handleDelete(row)
          break

        case 'add':
          uni.navigateTo({ url: '/pages/admin/user-form' })
          break

        case 'export':
          uni.showToast({ title: '导出功能开发中', icon: 'none' })
          break

        default:
          console.log('未处理的操作:', actionKey, row)
      }
    },

    /** 删除确认 */
    handleDelete(row) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除用户 "${row.realName}" 吗？`,
        success: async (res) => {
          if (res.confirm) {
            // 调用删除 API
            uni.showToast({ title: '删除成功', icon: 'success' })
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.user-list-page {
  min-height: 100vh;
  background: #f5f5f5;
}
</style>
