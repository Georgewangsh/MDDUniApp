<!--
  多租户页面 — 演示租户切换和配置动态生效

  路由：/pages/tenant/index
-->
<template>
  <view class="tenant-page">
    <!-- 租户切换栏 -->
    <view class="tenant-bar">
      <text class="bar-label">当前租户：</text>
      <view class="tenant-selector">
        <picker
          :value="tenantIndex"
          :range="tenantNames"
          @change="onTenantChange"
        >
          <view class="tenant-picker">
            <text>{{ currentTenantName }}</text>
            <text class="picker-arrow">▼</text>
          </view>
        </picker>
      </view>
      <text class="bar-version">{{ currentTenantDesc }}</text>
    </view>

    <!-- Tab 切换：表单 / 列表 / 详情 -->
    <view class="page-tabs">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="page-tab"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </view>
    </view>

    <!-- 多租户动态渲染 -->
    <tenant-renderer
      :key="renderKey"
      :config-key="currentConfigKey"
      :form-value="formValue"
      :detail-value="detailValue"
      show-debug
      @page-event="onPageEvent"
    />
  </view>
</template>

<script>
import TenantRenderer from '@/components/renderer/tenant-renderer.vue'
import { initTenantConfig, setTenant, getCurrentTenant, getTenantList } from '@/utils/tenant-config.js'
import { baseConfigs, tenantConfigs, tenantInfo } from '@/configs/tenant-demo.js'

export default {
  components: { TenantRenderer },

  data() {
    return {
      activeTab: 'form',
      renderKey: 0,
      formValue: {},
      detailValue: null,

      tabs: [
        { key: 'form', label: '表单' },
        { key: 'table', label: '列表' },
        { key: 'detail', label: '详情' }
      ]
    }
  },

  computed: {
    /** 当前配置键 */
    currentConfigKey() {
      return `page:user:${this.activeTab}`
    },

    /** 租户名称列表 */
    tenantNames() {
      const list = getTenantList()
      return ['默认', ...list.map(id => tenantInfo[id]?.name || id)]
    },

    /** 当前租户在列表中的索引 */
    tenantIndex() {
      const tid = getCurrentTenant()
      if (!tid) return 0
      const list = getTenantList()
      const idx = list.indexOf(tid)
      return idx >= 0 ? idx + 1 : 0
    },

    /** 当前租户显示名 */
    currentTenantName() {
      return this.tenantNames[this.tenantIndex] || '默认'
    },

    /** 当前租户描述 */
    currentTenantDesc() {
      const tid = getCurrentTenant()
      if (!tid) return '（全局默认配置）'
      const theme = tenantInfo[tid]?.theme
      return theme ? `主题色: ${theme.primary}` : ''
    }
  },

  created() {
    // 初始化多租户配置
    initTenantConfig({
      base: baseConfigs,
      tenants: tenantConfigs,
      tenantInfo
    })
  },

  methods: {
    /** 切换租户 */
    onTenantChange(e) {
      const idx = e.detail.value
      if (idx === 0) {
        setTenant('') // 默认
      } else {
        const list = getTenantList()
        setTenant(list[idx - 1])
      }

      // 强制重新渲染
      this.renderKey++
    },

    /** 统一事件处理 */
    onPageEvent({ type, data }) {
      console.log(`[租户: ${this.currentTenantName}] 事件:`, type, data)

      switch (type) {
        case 'formSubmit':
          uni.showToast({ title: '保存成功', icon: 'success' })
          break

        case 'formCancel':
          uni.showToast({ title: '已取消', icon: 'none' })
          break

        case 'rowClick':
          // 模拟加载详情数据
          this.detailValue = data
          this.activeTab = 'detail'
          break

        case 'action':
          if (data.action === 'edit') {
            this.formValue = data.row
            this.activeTab = 'form'
          }
          break

        default:
          break
      }
    }
  }
}
</script>

<style scoped>
.tenant-page {
  min-height: 100vh;
  background: #f5f5f5;
}

/* 租户切换栏 */
.tenant-bar {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}
.bar-label {
  font-size: 28rpx;
  color: #666;
}
.tenant-selector {
  flex: 1;
  margin: 0 20rpx;
}
.tenant-picker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12rpx 20rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 8rpx;
  font-size: 28rpx;
  color: #333;
}
.picker-arrow {
  font-size: 22rpx;
  color: #999;
}
.bar-version {
  font-size: 24rpx;
  color: #bbb;
}

/* 页面 Tab */
.page-tabs {
  display: flex;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}
.page-tab {
  flex: 1;
  text-align: center;
  padding: 24rpx 0;
  font-size: 28rpx;
  color: #666;
  position: relative;
}
.page-tab.active {
  color: #1890ff;
  font-weight: bold;
}
.page-tab.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60rpx;
  height: 4rpx;
  background: #1890ff;
  border-radius: 2rpx;
}
</style>
