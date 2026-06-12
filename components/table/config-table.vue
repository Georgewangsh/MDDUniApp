<!--
  配置化表格组件 — 由 JSON 配置驱动的数据表格
  
  能力：
  - 列配置（宽度、对齐、排序、格式化）
  - 搜索栏（支持多种搜索控件）
  - 分页（上拉加载更多 / 传统分页）
  - 操作列（按钮组）
  - 行选择（单选/多选）
  - 空状态 / 加载态 / 错误态
  
  配置示例见 /configs/table-demo.js
-->
<template>
  <view class="config-table">
    <!-- 搜索栏 -->
    <view v-if="config.search && config.search.fields" class="table-search">
      <view class="search-row">
        <view
          v-for="field in config.search.fields"
          :key="field.key"
          class="search-item"
        >
          <input
            v-if="field.type === 'input'"
            v-model="searchParams[field.key]"
            :placeholder="field.placeholder || '搜索' + field.label"
            class="search-input"
            @confirm="onSearch"
          />
          <picker
            v-else-if="field.type === 'select'"
            :value="getSearchSelectIndex(field)"
            :range="getSearchOptionLabels(field)"
            @change="(e) => onSearchSelectChange(field, e)"
          >
            <view class="search-picker">
              {{ getSearchSelectDisplay(field) || field.placeholder || '全部' }}
            </view>
          </picker>
        </view>
        <button class="search-btn" size="mini" type="primary" @click="onSearch">搜索</button>
        <button v-if="config.search.showReset" class="search-btn" size="mini" @click="onResetSearch">重置</button>
      </view>
    </view>

    <!-- 工具栏 -->
    <view v-if="config.toolbar" class="table-toolbar">
      <text v-if="config.toolbar.title" class="toolbar-title">{{ config.toolbar.title }}</text>
      <view class="toolbar-actions">
        <button
          v-for="action in config.toolbar.actions"
          :key="action.key"
          size="mini"
          :type="action.type || 'primary'"
          @click="$emit('action', action.key)"
        >
          {{ action.text }}
        </button>
      </view>
    </view>

    <!-- 加载态 -->
    <view v-if="loading" class="table-loading">
      <text>加载中...</text>
    </view>

    <!-- 错误态 -->
    <view v-else-if="error" class="table-error">
      <text>{{ error }}</text>
      <button size="mini" @click="fetchData">重试</button>
    </view>

    <!-- 空状态 -->
    <view v-else-if="dataList.length === 0" class="table-empty">
      <text>{{ config.emptyText || '暂无数据' }}</text>
    </view>

    <!-- 数据表格 -->
    <view v-else class="table-body">
      <!-- 表头 -->
      <view class="table-header">
        <view
          v-for="col in visibleColumns"
          :key="col.key"
          class="th"
          :style="getColumnStyle(col)"
          @click="col.sortable && onSort(col)"
        >
          <text>{{ col.label }}</text>
          <text v-if="col.sortable && sortKey === col.key" class="sort-icon">
            {{ sortOrder === 'asc' ? '↑' : '↓' }}
          </text>
        </view>
      </view>

      <!-- 表体 -->
      <view
        v-for="(row, rIdx) in dataList"
        :key="row[config.rowKey || 'id'] || rIdx"
        class="table-row"
        :class="{ striped: config.striped && rIdx % 2 === 1, selected: isSelected(row) }"
        @click="onRowClick(row)"
      >
        <!-- 选择列 -->
        <view v-if="config.selection" class="td td-selection">
          <checkbox
            :checked="isSelected(row)"
            @click.stop="toggleSelection(row)"
          />
        </view>

        <!-- 数据列 -->
        <view
          v-for="col in visibleColumns"
          :key="col.key"
          class="td"
          :style="getColumnStyle(col)"
        >
          <!-- 自定义渲染 -->
          <template v-if="col.render">
            <text>{{ col.render(getCellValue(row, col), row, rIdx) }}</text>
          </template>
          <!-- 格式化 -->
          <template v-else-if="col.format">
            <text>{{ formatValue(getCellValue(row, col), col.format, row) }}</text>
          </template>
          <!-- 图片列 -->
          <image
            v-else-if="col.type === 'image'"
            :src="getCellValue(row, col)"
            mode="aspectFill"
            class="td-image"
            @click.stop="previewColumnImage(col, row)"
          />
          <!-- 标签列 -->
          <view v-else-if="col.type === 'tag'">
            <text class="td-tag" :style="getTagStyle(col, row)">
              {{ getTagLabel(col, row) }}
            </text>
          </view>
          <!-- 默认文本 -->
          <text v-else>{{ getCellValue(row, col) ?? col.default ?? '-' }}</text>
        </view>

        <!-- 操作列 -->
        <view v-if="config.actions && config.actions.length" class="td td-actions">
          <text
            v-for="action in getRowActions(row)"
            :key="action.key"
            class="action-link"
            :style="{ color: action.color || '#1890ff' }"
            @click.stop="$emit('action', action.key, row)"
          >
            {{ action.text }}
          </text>
        </view>
      </view>
    </view>

    <!-- 分页 -->
    <view v-if="!loading && total > 0" class="table-pagination">
      <!-- 上拉加载更多模式 -->
      <view v-if="config.pagination?.mode === 'loadMore'">
        <view v-if="loadingMore" class="load-more-tip">加载中...</view>
        <view v-else-if="hasMore" class="load-more-tip" @click="loadMore">加载更多</view>
        <view v-else class="load-more-tip">没有更多了</view>
      </view>

      <!-- 传统分页模式 -->
      <view v-else class="pagination-bar">
        <text class="page-info">共 {{ total }} 条</text>
        <button size="mini" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">上一页</button>
        <text class="page-num">{{ currentPage }} / {{ totalPages }}</text>
        <button size="mini" :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">下一页</button>
      </view>
    </view>
  </view>
</template>

<script>
import * as api from '@/utils/api-bridge.js'

export default {
  name: 'ConfigTable',

  props: {
    config: { type: Object, required: true }
  },

  data() {
    return {
      // 数据状态
      dataList: [],
      loading: false,
      loadingMore: false,
      error: '',

      // 分页
      currentPage: 1,
      pageSize: 10,
      total: 0,

      // 搜索
      searchParams: {},

      // 排序
      sortKey: '',
      sortOrder: '',

      // 选择
      selectedKeys: [],

      // 搜索栏初始化标记
      searchInitialized: false
    }
  },

  computed: {
    /** 可见列（排除 hidden=true 的列） */
    visibleColumns() {
      return (this.config.columns || []).filter(c => !c.hidden)
    },

    /** 总页数 */
    totalPages() {
      return Math.ceil(this.total / this.pageSize) || 1
    },

    /** 是否还有更多 */
    hasMore() {
      return this.dataList.length < this.total
    }
  },

  created() {
    this.initSearchParams()
    this.fetchData()
  },

  methods: {
    // ==================== 数据获取 ====================

    initSearchParams() {
      if (!this.config.search?.fields) return
      this.config.search.fields.forEach(f => {
        this.searchParams[f.key] = f.default ?? ''
      })
    },

    async fetchData(reset = false) {
      if (reset) {
        this.currentPage = 1
        this.dataList = []
      }

      this.loading = true
      this.error = ''

      try {
        // 如果配置了 data（静态数据），直接使用
        if (this.config.data) {
          let data = [...this.config.data]

          // 前端搜索过滤
          if (this.config.search?.fields) {
            data = this.filterDataLocally(data)
          }

          this.total = data.length

          // 前端分页
          if (this.config.pagination?.mode !== 'loadMore') {
            const start = (this.currentPage - 1) * this.pageSize
            data = data.slice(start, start + this.pageSize)
          }

          this.dataList = data
        } else if (this.config.api) {
          // API 请求
          const params = this.buildApiParams()
          const result = await api.fetchPage(this.config.api, params)
          this.dataList = result.list
          this.total = result.total
          this.currentPage = result.page
          this.pageSize = result.pageSize
        }
      } catch (e) {
        this.error = e.message || '加载失败'
      } finally {
        this.loading = false
      }
    },

    buildApiParams() {
      const params = {
        page: this.currentPage,
        pageSize: this.pageSize
      }

      // 搜索参数
      if (this.config.search?.fields) {
        this.config.search.fields.forEach(f => {
          const val = this.searchParams[f.key]
          if (val !== '' && val !== undefined && val !== null) {
            params[f.key] = val
          }
        })
      }

      // 排序参数
      if (this.sortKey) {
        params.sortField = this.sortKey
        params.sortOrder = this.sortOrder
      }

      return params
    },

    /** 本地过滤（静态数据模式） */
    filterDataLocally(data) {
      return data.filter(row => {
        return this.config.search.fields.every(f => {
          const val = this.searchParams[f.key]
          if (!val) return true
          const cellVal = String(this.getCellValue(row, f) || '').toLowerCase()
          return cellVal.includes(String(val).toLowerCase())
        })
      })
    },

    // ==================== 搜索 ====================

    onSearch() {
      this.fetchData(true)
    },

    onResetSearch() {
      this.initSearchParams()
      this.fetchData(true)
    },

    getSearchSelectIndex(field) {
      const val = this.searchParams[field.key]
      if (!val) return 0
      const idx = (field.options || []).findIndex(o => {
        const ov = typeof o === 'object' ? o.value : o
        return ov === val
      })
      return idx >= 0 ? idx : 0
    },

    getSearchOptionLabels(field) {
      return (field.options || []).map(o => typeof o === 'object' ? o.label : o)
    },

    getSearchSelectDisplay(field) {
      const val = this.searchParams[field.key]
      if (!val) return ''
      const opt = (field.options || []).find(o => {
        const ov = typeof o === 'object' ? o.value : o
        return ov === val
      })
      return opt ? (typeof opt === 'object' ? opt.label : opt) : val
    },

    onSearchSelectChange(field, e) {
      const idx = e.detail.value
      const opt = field.options[idx]
      this.searchParams[field.key] = typeof opt === 'object' ? opt.value : opt
    },

    // ==================== 排序 ====================

    onSort(col) {
      if (this.sortKey === col.key) {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc'
      } else {
        this.sortKey = col.key
        this.sortOrder = 'asc'
      }
      this.fetchData(true)
    },

    // ==================== 分页 ====================

    goPage(page) {
      if (page < 1 || page > this.totalPages) return
      this.currentPage = page
      this.fetchData()
    },

    async loadMore() {
      if (this.loadingMore || !this.hasMore) return
      this.loadingMore = true
      this.currentPage++
      try {
        const params = this.buildApiParams()
        const result = await api.fetchPage(this.config.api, params)
        this.dataList = [...this.dataList, ...result.list]
        this.total = result.total
      } catch (e) {
        this.currentPage--
        uni.showToast({ title: '加载失败', icon: 'none' })
      } finally {
        this.loadingMore = false
      }
    },

    // ==================== 行选择 ====================

    isSelected(row) {
      const key = row[this.config.rowKey || 'id']
      return this.selectedKeys.includes(key)
    },

    toggleSelection(row) {
      const key = row[this.config.rowKey || 'id']
      const idx = this.selectedKeys.indexOf(key)

      if (this.config.selection?.mode === 'single') {
        this.selectedKeys = idx >= 0 ? [] : [key]
      } else {
        if (idx >= 0) {
          this.selectedKeys.splice(idx, 1)
        } else {
          this.selectedKeys.push(key)
        }
      }
    },

    /** 获取选中行数据 */
    getSelectedRows() {
      const keyField = this.config.rowKey || 'id'
      return this.dataList.filter(row => this.selectedKeys.includes(row[keyField]))
    },

    // ==================== 行操作 ====================

    onRowClick(row) {
      this.$emit('row-click', row)
    },

    /** 根据行数据过滤可见的操作按钮 */
    getRowActions(row) {
      if (!this.config.actions) return []
      return this.config.actions.filter(action => {
        if (typeof action.visible === 'function') {
          return action.visible(row)
        }
        return action.visible !== false
      })
    },

    // ==================== 单元格取值 ====================

    /**
     * 支持嵌套 key，如 'user.name'
     */
    getCellValue(row, col) {
      const key = col.key
      if (!key.includes('.')) return row[key]

      return key.split('.').reduce((obj, k) => {
        return obj && obj[k] !== undefined ? obj[k] : undefined
      }, row)
    },

    // ==================== 值格式化 ====================

    formatValue(value, format, row) {
      if (value === undefined || value === null) return '-'

      switch (format) {
        case 'money':
          return '¥' + Number(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        case 'percent':
          return (Number(value) * 100).toFixed(2) + '%'
        case 'date':
          return this.formatDate(value)
        case 'datetime':
          return this.formatDateTime(value)
        case 'boolean':
          return value ? '是' : '否'
        default:
          return value
      }
    },

    formatDate(val) {
      if (!val) return '-'
      const d = new Date(val)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    },

    formatDateTime(val) {
      if (!val) return '-'
      const date = this.formatDate(val)
      const d = new Date(val)
      const h = String(d.getHours()).padStart(2, '0')
      const min = String(d.getMinutes()).padStart(2, '0')
      const s = String(d.getSeconds()).padStart(2, '0')
      return `${date} ${h}:${min}:${s}`
    },

    // ==================== 标签列 ====================

    getTagStyle(col, row) {
      const val = this.getCellValue(row, col)
      const map = col.tagMap || {}
      const cfg = map[val] || {}
      return {
        backgroundColor: cfg.color || '#f0f0f0',
        color: cfg.textColor || '#666'
      }
    },

    getTagLabel(col, row) {
      const val = this.getCellValue(row, col)
      const map = col.tagMap || {}
      return map[val]?.label ?? val
    },

    // ==================== 图片 ====================

    previewColumnImage(col, row) {
      const url = this.getCellValue(row, col)
      uni.previewImage({ urls: [url], current: url })
    },

    // ==================== 列样式 ====================

    getColumnStyle(col) {
      const style = {}
      if (col.width) style.width = col.width
      if (col.minWidth) style.minWidth = col.minWidth
      if (col.align) style.textAlign = col.align
      if (col.fixed === 'left') style.position = 'sticky; left: 0; z-index: 1; background: #fff'
      return style
    }
  }
}
</script>

<style scoped>
.config-table {
  background: #fff;
}

/* 搜索栏 */
.table-search {
  padding: 20rpx 30rpx;
  background: #fafafa;
  border-bottom: 2rpx solid #f0f0f0;
}
.search-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16rpx;
}
.search-item {
  flex: 1;
  min-width: 200rpx;
}
.search-input {
  padding: 12rpx 16rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 8rpx;
  font-size: 26rpx;
  background: #fff;
}
.search-picker {
  padding: 12rpx 16rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 8rpx;
  font-size: 26rpx;
  background: #fff;
  color: #333;
}
.search-btn {
  flex-shrink: 0;
}

/* 工具栏 */
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  border-bottom: 2rpx solid #f0f0f0;
}
.toolbar-title {
  font-size: 30rpx;
  font-weight: bold;
}
.toolbar-actions {
  display: flex;
  gap: 16rpx;
}

/* 加载/错误/空 */
.table-loading,
.table-error,
.table-empty {
  padding: 100rpx 0;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}
.table-error button {
  margin-top: 20rpx;
}

/* 表格 */
.table-header {
  display: flex;
  background: #fafafa;
  border-bottom: 2rpx solid #e8e8e8;
  padding: 0 30rpx;
}
.th {
  flex: 1;
  padding: 20rpx 10rpx;
  font-size: 26rpx;
  font-weight: bold;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sort-icon {
  margin-left: 6rpx;
  color: #1890ff;
}
.table-row {
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  border-bottom: 2rpx solid #f5f5f5;
  transition: background 0.2s;
}
.table-row.striped {
  background: #fafafa;
}
.table-row:active {
  background: #f0f0f0;
}
.table-row.selected {
  background: #e6f7ff;
}
.td {
  flex: 1;
  padding: 24rpx 10rpx;
  font-size: 26rpx;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.td-selection {
  flex: 0 0 60rpx;
}
.td-actions {
  flex: 0 0 auto;
  display: flex;
  gap: 20rpx;
}
.action-link {
  font-size: 26rpx;
  padding: 4rpx 0;
}
.td-image {
  width: 60rpx;
  height: 60rpx;
  border-radius: 6rpx;
}
.td-tag {
  display: inline-block;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
}

/* 分页 */
.table-pagination {
  padding: 20rpx 30rpx;
}
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16rpx;
}
.page-info {
  font-size: 24rpx;
  color: #999;
}
.page-num {
  font-size: 26rpx;
  color: #333;
}
.load-more-tip {
  text-align: center;
  padding: 20rpx;
  font-size: 26rpx;
  color: #999;
}
</style>
