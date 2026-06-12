<!--
  通用动态渲染器 — 根据配置 type 渲染对应业务组件
  
  支持的 type：
  - form      → 配置化表单
  - table     → 配置化表格
  - detail    → 配置化详情页
  - landing   → 活动落地页
  
  使用方式：
  <dynamic-renderer :config="pageConfig" @page-event="onPageEvent" />
-->
<template>
  <view class="dynamic-renderer">
    <!-- 配置化表单 -->
    <config-form
      v-if="config.type === 'form'"
      :config="config"
      :value="formData"
      @input="onFormInput"
      @submit="onFormSubmit"
      @cancel="onFormCancel"
      @dispatch="onDispatch"
    />

    <!-- 配置化表格 -->
    <config-table
      v-else-if="config.type === 'table'"
      :config="config"
      @row-click="(row) => onDispatch('rowClick', row)"
      @action="(action, row) => onDispatch('action', { action, row })"
      @page-change="(page) => onDispatch('pageChange', page)"
      @dispatch="onDispatch"
    />

    <!-- 配置化详情 -->
    <config-detail
      v-else-if="config.type === 'detail'"
      :config="config"
      :data="detailData"
      @action="(action) => onDispatch('action', action)"
      @dispatch="onDispatch"
    />

    <!-- 活动落地页 -->
    <config-landing
      v-else-if="config.type === 'landing'"
      :config="config"
      @component-click="(comp, data) => onDispatch('componentClick', { comp, data })"
      @dispatch="onDispatch"
    />

    <!-- 未知类型 -->
    <view v-else class="renderer-empty">
      <text>暂不支持该页面类型：{{ config.type }}</text>
    </view>
  </view>
</template>

<script>
import ConfigForm from '@/components/form/config-form.vue'
import ConfigTable from '@/components/table/config-table.vue'
import ConfigDetail from '@/components/detail/config-detail.vue'
import ConfigLanding from '@/components/landing/config-landing.vue'
import eventMixin from '@/mixins/event-handler.js'

export default {
  name: 'DynamicRenderer',
  components: { ConfigForm, ConfigTable, ConfigDetail, ConfigLanding },
  mixins: [eventMixin],

  props: {
    /** 页面配置对象 */
    config: {
      type: Object,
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
    }
  },

  data() {
    return {
      formData: { ...this.formValue },
      detailData: this.detailValue
    }
  },

  watch: {
    formValue: {
      handler(val) { this.formData = { ...val } },
      deep: true
    },
    detailValue(val) {
      this.detailData = val
    }
  },

  methods: {
    /** 表单值变化 */
    onFormInput(data) {
      this.formData = { ...this.formData, ...data }
    },

    /** 表单提交 */
    onFormSubmit(data) {
      this.dispatchEvent('formSubmit', data)
    },

    /** 表单取消 */
    onFormCancel() {
      this.dispatchEvent('formCancel')
    },

    /** 子组件事件统一分发 */
    onDispatch(eventName, data) {
      this.dispatchEvent(eventName, data)
    },

    /** 外部可调用：获取当前表单数据 */
    getFormData() {
      return this.formData
    },

    /** 外部可调用：设置表单数据 */
    setFormData(data) {
      this.formData = { ...this.formData, ...data }
    },

    /** 外部可调用：重置表单 */
    resetForm() {
      this.formData = { ...this.formValue }
    }
  }
}
</script>

<style scoped>
.dynamic-renderer {
  width: 100%;
  min-height: 100vh;
}
.renderer-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 100rpx;
  color: #999;
  font-size: 28rpx;
}
</style>
