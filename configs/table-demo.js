/**
 * 场景 1 — 管理后台：配置化表格示例
 *
 * 使用方式：
 * <dynamic-renderer :config="tableConfig" @page-event="onPageEvent" />
 */

export default {
  type: 'table',

  // 行数据唯一键
  rowKey: 'id',

  // 斑马纹
  striped: true,

  // 空状态文案
  emptyText: '暂无用户数据',

  // 数据源：二选一
  api: '/api/user/list',   // API 模式
  // data: [...]           // 静态数据模式

  // ===== 搜索栏 =====
  search: {
    showReset: true,
    fields: [
      {
        key: 'keyword',
        label: '关键词',
        type: 'input',
        placeholder: '用户名/姓名/手机号'
      },
      {
        key: 'department',
        label: '部门',
        type: 'select',
        options: [
          { label: '全部', value: '' },
          { label: '技术部', value: 'tech' },
          { label: '产品部', value: 'product' },
          { label: '市场部', value: 'market' }
        ]
      },
      {
        key: 'status',
        label: '状态',
        type: 'select',
        options: [
          { label: '全部', value: '' },
          { label: '启用', value: 1 },
          { label: '禁用', value: 0 }
        ]
      }
    ]
  },

  // ===== 工具栏 =====
  toolbar: {
    title: '用户列表',
    actions: [
      { key: 'add', text: '新增用户', type: 'primary' },
      { key: 'export', text: '导出' },
      { key: 'batchDelete', text: '批量删除', type: 'warn', disabled: true }
    ]
  },

  // ===== 列定义 =====
  columns: [
    {
      key: 'id',
      label: 'ID',
      width: '80rpx',
      align: 'center'
    },
    {
      key: 'username',
      label: '用户名',
      width: '200rpx',
      sortable: true
    },
    {
      key: 'realName',
      label: '姓名',
      width: '160rpx'
    },
    {
      key: 'phone',
      label: '手机号',
      width: '220rpx'
    },
    {
      key: 'department',
      label: '部门',
      width: '160rpx',
      // 枚举映射
      format: 'enum',
      enumMap: {
        tech: '技术部',
        product: '产品部',
        market: '市场部',
        ops: '运营部'
      }
    },
    {
      key: 'status',
      label: '状态',
      width: '120rpx',
      type: 'tag',
      align: 'center',
      tagMap: {
        1: { label: '启用', color: '#e6f7ff', textColor: '#1890ff' },
        0: { label: '禁用', color: '#fff2f0', textColor: '#ff4d4f' }
      }
    },
    {
      key: 'createTime',
      label: '创建时间',
      width: '200rpx',
      format: 'datetime'
    },
    {
      key: 'avatar',
      label: '头像',
      width: '100rpx',
      type: 'image',
      align: 'center'
    }
  ],

  // ===== 操作列 =====
  actions: [
    {
      key: 'edit',
      text: '编辑',
      color: '#1890ff'
    },
    {
      key: 'detail',
      text: '详情',
      color: '#52c41a'
    },
    {
      key: 'delete',
      text: '删除',
      color: '#ff4d4f',
      // 仅管理员可见删除按钮
      visible: (row) => row.role === 'admin'
    }
  ],

  // ===== 分页 =====
  pagination: {
    mode: 'page'     // 'page' 传统分页 | 'loadMore' 上拉加载更多
  }
}
