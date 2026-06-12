/**
 * 场景 1 — 管理后台：配置化表单示例
 *
 * 使用方式：
 * <dynamic-renderer :config="formConfig" @page-event="onPageEvent" />
 */

export default {
  type: 'form',
  title: '新增用户',
  description: '请填写用户基本信息',

  // 提交 API（由渲染器自动调用）
  submitApi: '/api/user/create',
  submitMethod: 'POST',

  // 提交前是否校验（默认 true）
  validateBeforeSubmit: true,

  // 数据转换函数（可选）
  // transform: (data) => { data.createTime = Date.now(); return data },

  fields: [
    // ===== 基础信息 =====
    {
      key: 'username',
      label: '用户名',
      type: 'input',
      placeholder: '请输入用户名',
      group: '基础信息',
      rules: ['required', { minLength: 3, maxLength: 20 }],
      validateOnChange: true,
      tip: '3-20个字符'
    },
    {
      key: 'realName',
      label: '真实姓名',
      type: 'input',
      placeholder: '请输入真实姓名',
      group: '基础信息',
      rules: ['required']
    },
    {
      key: 'phone',
      label: '手机号',
      type: 'input',
      placeholder: '请输入手机号',
      group: '基础信息',
      rules: ['required', 'phone']
    },
    {
      key: 'email',
      label: '邮箱',
      type: 'input',
      placeholder: '请输入邮箱',
      group: '基础信息',
      rules: ['email']
    },
    {
      key: 'gender',
      label: '性别',
      type: 'radio',
      group: '基础信息',
      options: [
        { label: '男', value: 1 },
        { label: '女', value: 2 },
        { label: '保密', value: 0 }
      ],
      default: 0
    },

    // ===== 详细信息 =====
    {
      key: 'birthday',
      label: '出生日期',
      type: 'date',
      group: '详细信息',
      start: '1950-01-01',
      end: '2026-12-31'
    },
    {
      key: 'department',
      label: '所属部门',
      type: 'select',
      group: '详细信息',
      placeholder: '请选择部门',
      rules: ['required'],
      options: [
        { label: '技术部', value: 'tech' },
        { label: '产品部', value: 'product' },
        { label: '市场部', value: 'market' },
        { label: '运营部', value: 'ops' }
      ]
    },
    {
      key: 'role',
      label: '角色',
      type: 'picker',
      group: '详细信息',
      options: [
        { label: '普通用户', value: 'user' },
        { label: '管理员', value: 'admin' },
        { label: '超级管理员', value: 'super' }
      ],
      rules: ['required']
    },
    {
      key: 'skills',
      label: '技能',
      type: 'checkbox',
      group: '详细信息',
      options: [
        { label: 'Java', value: 'java' },
        { label: 'Vue', value: 'vue' },
        { label: 'Python', value: 'python' },
        { label: 'Go', value: 'go' }
      ]
    },
    {
      key: 'salary',
      label: '薪资',
      type: 'number',
      group: '详细信息',
      placeholder: '请输入薪资',
      unit: '元',
      rules: [{ min: 0, message: '薪资不能为负' }]
    },
    {
      key: 'status',
      label: '状态',
      type: 'switch',
      group: '详细信息',
      default: true
    },
    {
      key: 'remark',
      label: '备注',
      type: 'textarea',
      group: '详细信息',
      placeholder: '请输入备注信息',
      maxLength: 200,
      showCount: true
    },

    // ===== 附件 =====
    {
      key: 'avatar',
      label: '头像',
      type: 'upload',
      group: '附件',
      maxCount: 1,
      uploadApi: '/api/upload/image'
    },
    {
      key: 'photos',
      label: '照片',
      type: 'upload',
      group: '附件',
      maxCount: 6
    },

    // ===== 条件可见字段 =====
    {
      key: 'adminRemark',
      label: '管理员备注',
      type: 'textarea',
      group: '详细信息',
      placeholder: '仅管理员角色可见',
      // 当 role === 'admin' 时显示
      visible: (formData) => formData.role === 'admin' || formData.role === 'super'
    }
  ],

  // 操作按钮
  actions: [
    { key: 'submit', text: '提交', type: 'primary' },
    { key: 'reset', text: '重置' },
    { key: 'cancel', text: '取消', plain: true }
  ]
}
