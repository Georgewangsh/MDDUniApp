/**
 * 场景 1 — 管理后台：配置化详情页示例
 *
 * 使用方式：
 * <dynamic-renderer :config="detailConfig" @page-event="onPageEvent" />
 */

export default {
  type: 'detail',

  // 数据获取 API（如无外部传入 data）
  api: '/api/user/detail',
  method: 'GET',
  apiParams: { id: '' },  // 由页面层注入实际 ID

  // 页面标题（支持 {{fieldKey}} 模板语法）
  title: '用户详情 - {{realName}}',
  subtitle: 'ID: {{id}} | 创建于 {{createTime}}',

  // 操作按钮
  actions: [
    { key: 'edit', text: '编辑', type: 'primary' },
    { key: 'delete', text: '删除', type: 'warn' },
    { key: 'back', text: '返回' }
  ],

  // ===== 分组展示 =====
  groups: [
    {
      title: '基本信息',
      extra: '编辑',
      action: 'editBasicInfo',
      layout: 'list',    // 'list' 描述列表 | 'card' 卡片
      fields: [
        { key: 'username', label: '用户名' },
        { key: 'realName', label: '真实姓名' },
        { key: 'phone', label: '手机号' },
        { key: 'email', label: '邮箱', selectable: true },
        {
          key: 'gender',
          label: '性别',
          enumMap: { 1: '男', 2: '女', 0: '保密' }
        },
        {
          key: 'status',
          label: '状态',
          type: 'status',
          statusMap: {
            1: { label: '启用', color: '#52c41a' },
            0: { label: '禁用', color: '#ff4d4f' }
          }
        }
      ]
    },
    {
      title: '详细信息',
      layout: 'list',
      fields: [
        { key: 'birthday', label: '出生日期', format: 'date' },
        {
          key: 'department',
          label: '所属部门',
          enumMap: {
            tech: '技术部', product: '产品部',
            market: '市场部', ops: '运营部'
          }
        },
        { key: 'role', label: '角色' },
        {
          key: 'salary',
          label: '薪资',
          format: 'money',
          visible: (data) => data.salary > 0
        },
        { key: 'remark', label: '备注', span: 'full' }
      ]
    },
    {
      title: '技能标签',
      layout: 'card',
      fields: [
        {
          key: 'skills',
          label: '掌握技能',
          type: 'tags',
          tagMap: {
            java: { color: '#fff7e6', textColor: '#fa8c16' },
            vue: { color: '#e6f7ff', textColor: '#1890ff' },
            python: { color: '#f6ffed', textColor: '#52c41a' },
            go: { color: '#f0f5ff', textColor: '#2f54eb' }
          }
        }
      ]
    },
    {
      title: '附件',
      fields: [
        {
          key: 'avatar',
          label: '头像',
          type: 'image',
          imageStyle: { width: '120rpx', height: '120rpx', borderRadius: '12rpx' }
        },
        {
          key: 'photos',
          label: '照片',
          type: 'images',
          visible: (data) => data.photos && data.photos.length > 0
        }
      ]
    }
  ]
}
