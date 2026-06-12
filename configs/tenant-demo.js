/**
 * 场景 3 — 多租户差异化配置示例
 *
 * 演示三个租户在同一个页面上的不同表现：
 * - 租户A（标准版）：完整功能
 * - 租户B（精简版）：部分字段隐藏，简化操作
 * - 租户C（定制版）：额外字段，不同品牌色
 *
 * 使用方式：
 * import { initTenantConfig, setTenant } from '@/utils/tenant-config.js'
 * import { baseConfigs, tenantConfigs } from '@/configs/tenant-demo.js'
 *
 * initTenantConfig({ base: baseConfigs, tenants: tenantConfigs })
 * setTenant('tenantB') // 切换到租户B
 */

// ==================== 全局默认配置 ====================

export const baseConfigs = {
  // 用户表单默认配置
  'page:user:form': {
    type: 'form',
    title: '用户信息',
    validateBeforeSubmit: true,
    submitApi: '/api/user/create',
    submitMethod: 'POST',
    fields: [
      {
        key: 'username', label: '用户名', type: 'input',
        placeholder: '请输入用户名',
        rules: ['required', { minLength: 3, maxLength: 20 }]
      },
      {
        key: 'realName', label: '真实姓名', type: 'input',
        placeholder: '请输入真实姓名',
        rules: ['required']
      },
      {
        key: 'phone', label: '手机号', type: 'input',
        rules: ['required', 'phone']
      },
      {
        key: 'email', label: '邮箱', type: 'input',
        rules: ['email']
      },
      {
        key: 'gender', label: '性别', type: 'radio',
        options: [
          { label: '男', value: 1 },
          { label: '女', value: 2 }
        ]
      },
      {
        key: 'department', label: '部门', type: 'select',
        options: [
          { label: '技术部', value: 'tech' },
          { label: '产品部', value: 'product' },
          { label: '市场部', value: 'market' }
        ]
      },
      {
        key: 'status', label: '状态', type: 'switch', default: true
      },
      {
        key: 'remark', label: '备注', type: 'textarea',
        placeholder: '请输入备注',
        maxLength: 200
      }
    ],
    actions: [
      { key: 'submit', text: '提交', type: 'primary' },
      { key: 'reset', text: '重置' },
      { key: 'cancel', text: '取消', plain: true }
    ]
  },

  // 用户表格默认配置
  'page:user:table': {
    type: 'table',
    rowKey: 'id',
    striped: true,
    api: '/api/user/list',
    search: {
      showReset: true,
      fields: [
        { key: 'keyword', label: '关键词', type: 'input', placeholder: '用户名/姓名' },
        { key: 'department', label: '部门', type: 'select',
          options: [
            { label: '全部', value: '' },
            { label: '技术部', value: 'tech' },
            { label: '产品部', value: 'product' }
          ]
        }
      ]
    },
    columns: [
      { key: 'username', label: '用户名', width: '200rpx' },
      { key: 'realName', label: '姓名', width: '160rpx' },
      { key: 'phone', label: '手机号', width: '220rpx' },
      { key: 'department', label: '部门', width: '160rpx' },
      { key: 'status', label: '状态', width: '120rpx', type: 'tag',
        tagMap: {
          1: { label: '启用', color: '#e6f7ff', textColor: '#1890ff' },
          0: { label: '禁用', color: '#fff2f0', textColor: '#ff4d4f' }
        }
      },
      { key: 'createTime', label: '创建时间', width: '200rpx', format: 'datetime' }
    ],
    actions: [
      { key: 'edit', text: '编辑', color: '#1890ff' },
      { key: 'delete', text: '删除', color: '#ff4d4f' }
    ],
    pagination: { mode: 'page' }
  },

  // 用户详情默认配置
  'page:user:detail': {
    type: 'detail',
    api: '/api/user/detail',
    title: '用户详情 - {{realName}}',
    groups: [
      {
        title: '基本信息',
        fields: [
          { key: 'username', label: '用户名' },
          { key: 'realName', label: '真实姓名' },
          { key: 'phone', label: '手机号' },
          { key: 'email', label: '邮箱' },
          { key: 'gender', label: '性别', enumMap: { 1: '男', 2: '女' } },
          { key: 'status', label: '状态', type: 'status',
            statusMap: { 1: { label: '启用', color: '#52c41a' }, 0: { label: '禁用', color: '#ff4d4f' } }
          }
        ]
      }
    ],
    actions: [
      { key: 'edit', text: '编辑', type: 'primary' },
      { key: 'back', text: '返回' }
    ]
  }
}

// ==================== 租户差异化配置 ====================

export const tenantConfigs = {
  // 租户A — 标准版：基本使用默认配置，只微调标题
  tenantA: {
    'page:user:form': {
      title: '员工信息录入（标准版）'
    }
  },

  // 租户B — 精简版：隐藏高级字段，简化操作
  tenantB: {
    'page:user:form': {
      title: '用户注册',
      submitApi: '/api/tenant-b/user/create',   // 独立的 API 端点
      fields: [
        // 只保留必要字段，其余删除
        {
          key: 'email', hidden: true            // 隐藏邮箱字段
        },
        {
          key: 'department', hidden: true       // 隐藏部门字段
        },
        {
          key: 'remark', hidden: true           // 隐藏备注字段
        }
      ],
      actions: [
        { key: 'submit', text: '注册', type: 'primary' },
        // 精简版不需要取消按钮
        { key: 'cancel', text: null }           // null 表示删除该按钮
      ]
    },

    'page:user:table': {
      api: '/api/tenant-b/user/list',
      search: null,                              // 精简版不需要搜索
      columns: [
        // 精简列
        { key: 'phone', hidden: true },          // 隐藏手机号
        { key: 'department', hidden: true }      // 隐藏部门
      ],
      actions: [
        { key: 'delete', text: null }            // 不允许删除
      ]
    }
  },

  // 租户C — 定制版：额外字段，不同品牌色
  tenantC: {
    'page:user:form': {
      title: '成员管理（企业版）',
      submitApi: '/api/tenant-c/user/create',
      // 添加租户C独有的字段
      fields: [
        {
          key: 'employeeNo', label: '工号', type: 'input',
          placeholder: '请输入工号',
          rules: ['required'],
          group: '企业信息'
        },
        {
          key: 'position', label: '职位', type: 'input',
          placeholder: '请输入职位',
          group: '企业信息'
        },
        {
          key: 'joinDate', label: '入职日期', type: 'date',
          group: '企业信息'
        },
        {
          key: 'contractType', label: '合同类型', type: 'select',
          group: '企业信息',
          options: [
            { label: '正式合同', value: 'full' },
            { label: '劳务合同', value: 'labor' },
            { label: '实习协议', value: 'intern' }
          ]
        },
        {
          key: 'level', label: '职级', type: 'picker',
          group: '企业信息',
          options: [
            { label: 'P1', value: 'p1' },
            { label: 'P2', value: 'p2' },
            { label: 'P3', value: 'p3' },
            { label: 'P4', value: 'p4' },
            { label: 'P5', value: 'p5' }
          ]
        }
      ]
    },

    'page:user:table': {
      api: '/api/tenant-c/user/list',
      search: {
        showReset: true,
        fields: [
          { key: 'keyword', label: '关键词', type: 'input', placeholder: '用户名/姓名/工号' },
          { key: 'department', label: '部门', type: 'select',
            options: [
              { label: '全部', value: '' },
              { label: '技术部', value: 'tech' },
              { label: '产品部', value: 'product' },
              { label: '市场部', value: 'market' },
              { label: '财务部', value: 'finance' }     // 租户C独有部门
            ]
          }
        ]
      },
      columns: [
        { key: 'employeeNo', label: '工号', width: '140rpx' },
        { key: 'position', label: '职位', width: '160rpx' },
        { key: 'level', label: '职级', width: '100rpx', align: 'center',
          type: 'tag',
          tagMap: {
            p1: { label: 'P1', color: '#f6ffed', textColor: '#52c41a' },
            p2: { label: 'P2', color: '#e6f7ff', textColor: '#1890ff' },
            p3: { label: 'P3', color: '#fff7e6', textColor: '#fa8c16' },
            p4: { label: 'P4', color: '#fff2f0', textColor: '#ff4d4f' },
            p5: { label: 'P5', color: '#f9f0ff', textColor: '#722ed1' }
          }
        }
      ],
      actions: [
        { key: 'edit', text: '编辑', color: '#1890ff' },
        { key: 'detail', text: '详情', color: '#52c41a' },  // 租户C有详情入口
        { key: 'delete', text: '删除', color: '#ff4d4f' }
      ]
    },

    'page:user:detail': {
      groups: [
        {
          title: '企业信息',
          fields: [
            { key: 'employeeNo', label: '工号' },
            { key: 'position', label: '职位' },
            { key: 'joinDate', label: '入职日期', format: 'date' },
            { key: 'contractType', label: '合同类型',
              enumMap: { full: '正式合同', labor: '劳务合同', intern: '实习协议' }
            },
            { key: 'level', label: '职级' }
          ]
        }
      ]
    }
  }
}

// ==================== 租户基本信息 ====================

export const tenantInfo = {
  tenantA: {
    name: '标准版',
    logo: '/static/logo-a.png',
    theme: { primary: '#1890ff' }
  },
  tenantB: {
    name: '精简版',
    logo: '/static/logo-b.png',
    theme: { primary: '#52c41a' }
  },
  tenantC: {
    name: '企业版',
    logo: '/static/logo-c.png',
    theme: { primary: '#722ed1' }
  }
}
