/**
 * 事件处理 Mixin — 统一处理配置化组件的事件分发
 *
 * 使用方式：
 * - 组件内调用 this.dispatchEvent(eventName, data)
 * - 页面级监听 @page-event="onPageEvent"
 */

import * as api from '@/utils/api-bridge.js'

export default {
  methods: {
    /**
     * 统一事件分发入口
     * @param {string} eventName - 事件名称（对应配置中的 events.xxx）
     * @param {*} data - 事件携带数据
     */
    dispatchEvent(eventName, data) {
      if (!eventName) return

      // 1. 先尝试执行内置事件处理
      if (typeof this[eventName] === 'function') {
        this[eventName](data)
      }

      // 2. 向父组件冒泡
      this.$emit('page-event', { type: eventName, data })

      // 3. 全局事件总线（如有引入）
      if (this.$globalEvent) {
        this.$globalEvent.emit(eventName, data)
      }
    },

    // ==================== 内置通用事件处理 ====================

    /**
     * 导航到指定页面
     */
    onNavigate({ url, type = 'navigateTo' }) {
      const navigateMap = {
        navigateTo: uni.navigateTo,
        redirectTo: uni.redirectTo,
        switchTab: uni.switchTab,
        reLaunch: uni.reLaunch,
        navigateBack: uni.navigateBack
      }
      const fn = navigateMap[type]
      if (fn) {
        fn({ url })
      }
    },

    /**
     * 拨打电话
     */
    onCallPhone({ phone }) {
      uni.makePhoneCall({ phoneNumber: phone })
    },

    /**
     * 复制文本
     */
    onCopy({ text }) {
      uni.setClipboardData({ data: text, showToast: true })
    },

    /**
     * 预览图片
     */
    onPreviewImage({ urls, current }) {
      uni.previewImage({ urls, current: current || urls[0] })
    },

    /**
     * 打开外部链接 (H5)
     */
    onOpenLink({ url }) {
      // #ifdef H5
      window.open(url)
      // #endif
      // #ifndef H5
      // App/小程序可使用 web-view
      uni.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(url)}` })
      // #endif
    },

    /**
     * API 请求封装，方便在配置中声明 API 调用
     */
    async onApiCall({ url, method = 'GET', data, successEvent, errorEvent }) {
      try {
        const result = await api.request({ url, method, data })
        this.dispatchEvent(successEvent || 'onApiSuccess', result)
        return result
      } catch (err) {
        this.dispatchEvent(errorEvent || 'onApiError', err.message)
        throw err
      }
    },

    /**
     * Toast 提示
     */
    onShowToast({ title, icon = 'none', duration = 2000 }) {
      uni.showToast({ title, icon, duration })
    },

    /**
     * 确认弹窗
     */
    onShowConfirm({ title, content, confirmText, cancelText, confirmEvent }) {
      uni.showModal({
        title: title || '提示',
        content: content || '',
        confirmText: confirmText || '确定',
        cancelText: cancelText || '取消',
        success: (res) => {
          if (res.confirm && confirmEvent) {
            this.dispatchEvent(confirmEvent)
          }
        }
      })
    }
  }
}
