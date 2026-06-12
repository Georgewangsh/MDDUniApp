<!--
  活动落地页 — 配置驱动的营销活动页

  路由：/pages/landing/activity
-->
<template>
  <view class="activity-page">
    <dynamic-renderer
      :config="landingConfig"
      @page-event="onPageEvent"
    />
  </view>
</template>

<script>
import DynamicRenderer from '@/components/renderer/dynamic-renderer.vue'
import landingConfig from '@/configs/landing-demo.js'

export default {
  components: { DynamicRenderer },

  data() {
    return { landingConfig }
  },

  methods: {
    onPageEvent({ type, data }) {
      switch (type) {
        case 'componentClick':
          this.handleComponentClick(data.comp, data.data)
          break

        case 'swiperChange':
          // Banner 切换埋点
          console.log('Banner 切换:', data.current)
          break

        case 'tabChange':
          // 选项卡切换埋点
          console.log('Tab 切换:', data.index)
          break

        default:
          console.log('落地页事件:', type, data)
      }
    },

    /**
     * 组件点击 — 统一处理跳转和埋点
     */
    handleComponentClick(section, eventData) {
      const { item, type } = eventData

      // 埋点上报
      this.reportClick({
        section_type: section.type,
        item_id: item?.id || '',
        item_name: item?.name || item?.text || '',
        position: eventData.index
      })

      // 跳转逻辑（如果 item 有 link，已由组件内部处理）
      if (item?.link) {
        // 组件内部已调用 onNavigate
        return
      }

      // 特殊交互处理
      if (section.type === 'coupon') {
        this.handleCouponClick(item)
      }
    },

    /** 优惠券领取 */
    handleCouponClick(item) {
      uni.showModal({
        title: '领取优惠券',
        content: `确定领取 ¥${item.value} 优惠券吗？`,
        success: (res) => {
          if (res.confirm) {
            uni.showToast({ title: '领取成功', icon: 'success' })
          }
        }
      })
    },

    /** 埋点上报 */
    reportClick(params) {
      // 接入你的埋点 SDK
      console.log('[埋点] 组件点击:', params)
    }
  }
}
</script>

<style scoped>
.activity-page {
  min-height: 100vh;
}
</style>
