-- ============================================================================
-- 页面配置存储 — MySQL DDL
-- 支持：版本管理、多租户差异化、发布/回滚、审计追踪
-- ============================================================================

-- 1. 页面配置主表（全局默认配置 + 版本管理）
CREATE TABLE IF NOT EXISTS `t_page_config` (
    `id`              BIGINT          NOT NULL AUTO_INCREMENT  COMMENT '主键',
    `page_code`       VARCHAR(64)     NOT NULL                 COMMENT '页面编码（如 user:form, product:list）',
    `version`         INT             NOT NULL DEFAULT 1       COMMENT '版本号（同 page_code 下自增）',
    `name`            VARCHAR(128)    DEFAULT NULL             COMMENT '配置名称（人类可读）',
    `description`     VARCHAR(512)    DEFAULT NULL             COMMENT '配置说明',
    `config_json`     LONGTEXT        NOT NULL                 COMMENT '配置 JSON（完整页面配置）',
    `config_type`     VARCHAR(32)     NOT NULL DEFAULT 'form'  COMMENT '配置类型：form / table / detail / landing',
    `status`          VARCHAR(16)     NOT NULL DEFAULT 'draft' COMMENT '状态：draft / published / archived',
    `publish_at`      DATETIME        DEFAULT NULL             COMMENT '发布时间',
    `created_by`      VARCHAR(64)     DEFAULT NULL             COMMENT '创建人',
    `updated_by`      VARCHAR(64)     DEFAULT NULL             COMMENT '最后修改人',
    `create_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '修改时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_page_version` (`page_code`, `version`),
    KEY `idx_page_code` (`page_code`),
    KEY `idx_status` (`status`),
    KEY `idx_config_type` (`config_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='页面配置表';


-- 2. 多租户页面配置表（租户差异化覆盖）
CREATE TABLE IF NOT EXISTS `t_tenant_page_config` (
    `id`              BIGINT          NOT NULL AUTO_INCREMENT  COMMENT '主键',
    `tenant_id`       VARCHAR(64)     NOT NULL                 COMMENT '租户 ID',
    `page_code`       VARCHAR(64)     NOT NULL                 COMMENT '页面编码',
    `version`         INT             NOT NULL DEFAULT 1       COMMENT '版本号',
    `config_json`     LONGTEXT        NOT NULL                 COMMENT '租户差异配置 JSON（仅包含与 base 不同的部分）',
    `status`          VARCHAR(16)     NOT NULL DEFAULT 'draft' COMMENT '状态：draft / published / archived',
    `created_by`      VARCHAR(64)     DEFAULT NULL             COMMENT '创建人',
    `updated_by`      VARCHAR(64)     DEFAULT NULL             COMMENT '最后修改人',
    `create_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '修改时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_tenant_page_version` (`tenant_id`, `page_code`, `version`),
    KEY `idx_tenant_page` (`tenant_id`, `page_code`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='多租户页面配置表';


-- 3. 租户信息表
CREATE TABLE IF NOT EXISTS `t_tenant` (
    `id`              BIGINT          NOT NULL AUTO_INCREMENT  COMMENT '主键',
    `tenant_id`       VARCHAR(64)     NOT NULL                 COMMENT '租户唯一标识',
    `tenant_name`     VARCHAR(128)    NOT NULL                 COMMENT '租户名称',
    `logo`            VARCHAR(512)    DEFAULT NULL             COMMENT 'Logo URL',
    `theme_json`      JSON            DEFAULT NULL             COMMENT '主题配置 JSON（如 primary 色值）',
    `status`          VARCHAR(16)     NOT NULL DEFAULT 'active' COMMENT '状态：active / disabled',
    `create_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `update_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_tenant_id` (`tenant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='租户信息表';


-- 4. 配置变更历史表（审计追踪 + 回滚支持）
CREATE TABLE IF NOT EXISTS `t_page_config_history` (
    `id`              BIGINT          NOT NULL AUTO_INCREMENT  COMMENT '主键',
    `config_id`       BIGINT          NOT NULL                 COMMENT '关联 t_page_config.id 或 t_tenant_page_config.id',
    `config_type`     VARCHAR(16)     NOT NULL                 COMMENT 'base / tenant（区分来源表）',
    `page_code`       VARCHAR(64)     NOT NULL                 COMMENT '页面编码',
    `tenant_id`       VARCHAR(64)     DEFAULT NULL             COMMENT '租户 ID（tenant 类型时有值）',
    `version`         INT             NOT NULL                 COMMENT '变更时的版本号',
    `config_json`     LONGTEXT        NOT NULL                 COMMENT '变更时的完整配置快照',
    `change_summary`  VARCHAR(512)    DEFAULT NULL             COMMENT '变更摘要',
    `operator`        VARCHAR(64)     DEFAULT NULL             COMMENT '操作人',
    `create_time`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '变更时间',
    PRIMARY KEY (`id`),
    KEY `idx_config_id` (`config_id`),
    KEY `idx_page_code` (`page_code`),
    KEY `idx_tenant_page` (`tenant_id`, `page_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='配置变更历史表';


-- ============================================================================
-- 常用查询 SQL
-- ============================================================================

-- [查询] 获取某页面的最新发布配置
-- SELECT config_json FROM t_page_config
-- WHERE page_code = 'user:form' AND status = 'published'
-- ORDER BY version DESC LIMIT 1;

-- [查询] 获取租户差异化配置（合并 base + tenant override）
-- 逻辑：先查 base，再查 tenant override，由后端/服务层做深度合并

-- [查询] 获取某页面所有历史版本
-- SELECT version, name, status, updated_by, update_time
-- FROM t_page_config WHERE page_code = 'user:form' ORDER BY version DESC;

-- [查询] 将某版本设为发布（同时将其他版本取消发布）
-- UPDATE t_page_config SET status = 'archived' WHERE page_code = 'user:form' AND status = 'published';
-- UPDATE t_page_config SET status = 'published', publish_at = NOW() WHERE id = ?;


-- ============================================================================
-- 示例数据
-- ============================================================================

INSERT INTO `t_page_config` (`page_code`, `version`, `name`, `config_type`, `status`, `config_json`) VALUES
('user:form', 1, '用户表单 - 标准版', 'form', 'published', '{
  "type": "form",
  "title": "新增用户",
  "submitApi": "/api/user/create",
  "submitMethod": "POST",
  "fields": [
    {"key":"username","label":"用户名","type":"input","rules":["required"]},
    {"key":"realName","label":"真实姓名","type":"input","rules":["required"]},
    {"key":"phone","label":"手机号","type":"input","rules":["required","phone"]},
    {"key":"email","label":"邮箱","type":"input","rules":["email"]},
    {"key":"gender","label":"性别","type":"radio","options":[{"label":"男","value":1},{"label":"女","value":2}]},
    {"key":"department","label":"部门","type":"select","options":[{"label":"技术部","value":"tech"},{"label":"产品部","value":"product"}]},
    {"key":"remark","label":"备注","type":"textarea"}
  ],
  "actions": [
    {"key":"submit","text":"提交","type":"primary"},
    {"key":"cancel","text":"取消","plain":true}
  ]
}'),

('user:table', 1, '用户列表 - 标准版', 'table', 'published', '{
  "type": "table",
  "api": "/api/user/list",
  "rowKey": "id",
  "striped": true,
  "search": {
    "showReset": true,
    "fields": [
      {"key":"keyword","label":"关键词","type":"input","placeholder":"用户名/姓名"},
      {"key":"status","label":"状态","type":"select","options":[{"label":"全部","value":""},{"label":"启用","value":1},{"label":"禁用","value":0}]}
    ]
  },
  "columns": [
    {"key":"username","label":"用户名","width":"200rpx"},
    {"key":"realName","label":"姓名","width":"160rpx"},
    {"key":"phone","label":"手机号","width":"220rpx"},
    {"key":"department","label":"部门","width":"160rpx"},
    {"key":"status","label":"状态","width":"120rpx","type":"tag","tagMap":{"1":{"label":"启用","color":"#e6f7ff","textColor":"#1890ff"},"0":{"label":"禁用","color":"#fff2f0","textColor":"#ff4d4f"}}},
    {"key":"createTime","label":"创建时间","width":"200rpx","format":"datetime"}
  ],
  "actions": [
    {"key":"edit","text":"编辑","color":"#1890ff"},
    {"key":"delete","text":"删除","color":"#ff4d4f"}
  ],
  "pagination": {"mode": "page"}
}');


INSERT INTO `t_tenant` (`tenant_id`, `tenant_name`, `theme_json`) VALUES
('tenantA', '标准版', '{"primary": "#1890ff"}'),
('tenantB', '精简版', '{"primary": "#52c41a"}'),
('tenantC', '企业版', '{"primary": "#722ed1"}');


-- 租户B的精简版配置（仅存储与 base 不同的部分）
INSERT INTO `t_tenant_page_config` (`tenant_id`, `page_code`, `version`, `config_json`, `status`) VALUES
('tenantB', 'user:form', 1, '{
  "title": "用户注册",
  "submitApi": "/api/tenant-b/user/create",
  "fields": [
    {"key":"department","hidden":true},
    {"key":"remark","hidden":true}
  ],
  "actions": [
    {"key":"cancel","text":null}
  ]
}', 'published');

-- 租户C的企业版配置（新增字段 + 不同搜索条件）
INSERT INTO `t_tenant_page_config` (`tenant_id`, `page_code`, `version`, `config_json`, `status`) VALUES
('tenantC', 'user:form', 1, '{
  "title": "成员管理（企业版）",
  "submitApi": "/api/tenant-c/user/create",
  "fields": [
    {"key":"employeeNo","label":"工号","type":"input","rules":["required"],"group":"企业信息"},
    {"key":"position","label":"职位","type":"input","group":"企业信息"},
    {"key":"joinDate","label":"入职日期","type":"date","group":"企业信息"},
    {"key":"level","label":"职级","type":"picker","group":"企业信息","options":[{"label":"P1","value":"p1"},{"label":"P2","value":"p2"},{"label":"P3","value":"p3"}]}
  ]
}', 'published');
