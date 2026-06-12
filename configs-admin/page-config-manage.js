/**
 * 自举 — 用配置化表单管理配置本身
 *
 * 这是一个特殊的配置：用我们开发的配置化表单组件，
 * 来编辑 JSON 配置并提交到后端保存。
 *
 * 使用方式：
 * <api-dynamic-renderer page-code="admin:config:form" />
 *
 * 注意：这个配置本身也可以存在数据库中（递归自举），
 * 但初始版本需要以静态文件形式提供作为 bootstrap。
 */

export default {
  type: 'form',
  title: '页面配置管理',
  description: '创建或编辑页面配置 JSON',
  submitApi: '/api/page-config',
  submitMethod: 'POST',
  validateBeforeSubmit: true,

  fields: [
    {
      key: 'pageCode',
      label: '页面编码',
      type: 'input',
      placeholder: '如 user:form, product:list',
      rules: ['required', { pattern: '^[a-z]+:[a-z]+$', message: '格式：小写字母:小写字母' }],
      tip: '格式：模块:类型，如 user:form',
      group: '基本信息'
    },
    {
      key: 'name',
      label: '配置名称',
      type: 'input',
      placeholder: '如 用户表单-标准版',
      group: '基本信息'
    },
    {
      key: 'configType',
      label: '配置类型',
      type: 'radio',
      group: '基本信息',
      options: [
        { label: '表单 (form)', value: 'form' },
        { label: '表格 (table)', value: 'table' },
        { label: '详情 (detail)', value: 'detail' },
        { label: '落地页 (landing)', value: 'landing' }
      ],
      default: 'form',
      rules: ['required']
    },
    {
      key: 'description',
      label: '配置说明',
      type: 'textarea',
      placeholder: '简要描述该配置的用途',
      group: '基本信息',
      maxLength: 200
    },
    {
      key: 'configJson',
      label: '配置 JSON',
      type: 'textarea',
      placeholder: '粘贴完整的页面配置 JSON',
      group: '配置内容',
      rules: ['required'],
      maxLength: 65535,
      showCount: true,
      autoHeight: true
    },
    {
      key: 'status',
      label: '保存为',
      type: 'radio',
      group: '发布设置',
      options: [
        { label: '草稿', value: 'draft' },
        { label: '直接发布', value: 'published' }
      ],
      default: 'draft'
    }
  ],

  actions: [
    { key: 'submit', text: '保存配置', type: 'primary' },
    { key: 'reset', text: '清空' }
  ],

  // 提交前转换：将 configJson 字符串解析为 JSON 对象
  transform: (data) => {
    try {
      const configObj = JSON.parse(data.configJson)
      return {
        pageCode: data.pageCode,
        name: data.name,
        configType: data.configType,
        description: data.description,
        configJson: JSON.stringify(configObj), // 规范化
        status: data.status,
        createdBy: data.createdBy || 'admin'
      }
    } catch (e) {
      uni.showToast({ title: 'JSON 格式错误: ' + e.message, icon: 'none' })
      throw e
    }
  }
}

// ==================== 配置列表（表格） ====================

export const configListConfig = {
  type: 'table',
  api: '/api/page-config/user:form/versions', // 示例：查看某个页面的版本列表
  rowKey: 'id',
  striped: true,
  emptyText: '暂无配置',

  search: {
    fields: [
      { key: 'pageCode', label: '页面编码', type: 'input', placeholder: '搜索页面编码' }
    ]
  },

  toolbar: {
    title: '配置管理',
    actions: [
      { key: 'add', text: '新增配置', type: 'primary' },
      { key: 'preview', text: '预览' }
    ]
  },

  columns: [
    { key: 'pageCode', label: '页面编码', width: '200rpx' },
    { key: 'name', label: '配置名称', width: '240rpx' },
    { key: 'configType', label: '类型', width: '120rpx', align: 'center' },
    { key: 'version', label: '版本', width: '100rpx', align: 'center' },
    {
      key: 'status',
      label: '状态',
      width: '140rpx',
      type: 'tag',
      align: 'center',
      tagMap: {
        published: { label: '已发布', color: '#f6ffed', textColor: '#52c41a' },
        draft: { label: '草稿', color: '#fff7e6', textColor: '#fa8c16' },
        archived: { label: '已归档', color: '#f5f5f5', textColor: '#999' }
      }
    },
    { key: 'updatedBy', label: '修改人', width: '160rpx' },
    { key: 'updateTime', label: '修改时间', width: '200rpx', format: 'datetime' }
  ],

  actions: [
    { key: 'edit', text: '编辑', color: '#1890ff' },
    { key: 'publish', text: '发布', color: '#52c41a',
      visible: (row) => row.status !== 'published' },
    { key: 'preview', text: '预览', color: '#722ed1' },
    { key: 'delete', text: '删除', color: '#ff4d4f',
      visible: (row) => row.status !== 'published' }
  ],

  pagination: { mode: 'page' }
}
