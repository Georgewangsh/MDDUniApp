/**
 * App.vue 初始化示例 — 预加载配置 + 注册降级
 *
 * 在 app.vue 的 onLaunch 中调用，提前拉取常用页面配置，
 * 用户进入页面时直接命中缓存，零等待。
 */

// ==================== app.vue 示例代码 ====================

/*
<script>
import { initApi } from '@/utils/api-bridge.js'
import { preloadConfigs, registerFallback } from '@/utils/config-loader.js'
import { initTenantConfig } from '@/utils/tenant-config.js'

// 降级配置（可选，API 不可用时的兜底）
import formConfig from '@/configs/form-demo.js'
import tableConfig from '@/configs/table-demo.js'

export default {
  async onLaunch() {
    // 1. 初始化 API 基础配置
    initApi({
      baseURL: 'https://your-api.com',
      token: uni.getStorageSync('token') || ''
    })

    // 2. 注册降级配置
    registerFallback('user:form', formConfig)
    registerFallback('user:table', tableConfig)

    // 3. 预加载常用页面配置（后台静默拉取）
    //    用户进入页面时直接命中缓存
    preloadConfigs([
      'user:form',
      'user:table',
      'user:detail',
      'product:list',
      'product:form'
    ]).then(result => {
      console.log('预加载完成:', Object.keys(result).filter(k => result[k]).length, '个配置')
    })

    // 4. 初始化多租户（从登录信息获取）
    const tenantId = uni.getStorageSync('tenantId') || ''
    // setTenant(tenantId) // 如有多租户
  }
}
</script>
*/

// ==================== 说明文档 ====================

export const usageGuide = `
=== 从静态 import 切换到 API 加载的步骤 ===

1. 数据库：执行 db/schema.sql 创建表并插入初始数据

2. 后端：部署 PageConfigController（Java）或注册路由（Node.js）

3. 前端改造：

   【改前】静态 import
   <template>
     <dynamic-renderer :config="formConfig" />
   </template>
   <script>
   import formConfig from '@/configs/form-demo.js'
   export default {
     data: () => ({ formConfig })
   }
   </script>

   【改后】API 动态加载
   <template>
     <api-dynamic-renderer page-code="user:form" />
   </template>
   <script>
   import ApiDynamicRenderer from '@/components/renderer/api-dynamic-renderer.vue'
   export default {
     components: { ApiDynamicRenderer }
   }
   </script>

4. 多租户场景：
   使用 api-tenant-renderer 替代 api-dynamic-renderer，
   自动感知当前租户并在 API 请求中附带 tenantId

5. 配置管理：
   使用 /configs-admin/page-config-manage.js 作为管理后台配置，
   通过配置化表单编辑 JSON 配置并提交到后端保存
`
