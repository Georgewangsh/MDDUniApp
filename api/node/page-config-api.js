/**
 * 配置查询 API — Node.js 版本（Express / Koa / Fastify 通用）
 *
 * 如果你后端不是 Java，这个版本可以直接用。
 * 数据库驱动：mysql2
 */

const mysql = require('mysql2/promise');

// ============================================================================
// 数据库连接池
// ============================================================================

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'metadata',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

// ============================================================================
// 深度合并（与前端 tenant-config.js 逻辑一致）
// ============================================================================

function deepMerge(base, override) {
  if (!override || typeof override !== 'object') return override ?? base;
  if (!base || typeof base !== 'object') return override;
  if (Array.isArray(base) && Array.isArray(override)) return override;

  const result = { ...base };

  for (const key of Object.keys(override)) {
    const overrideVal = override[key];

    if (overrideVal === null) {
      // null 表示删除该 key
      delete result[key];
    } else if (overrideVal === undefined) {
      // undefined 保留 base 值
      continue;
    } else if (
      typeof overrideVal === 'object' &&
      !Array.isArray(overrideVal) &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key], overrideVal);
    } else {
      result[key] = overrideVal;
    }
  }

  return result;
}

// ============================================================================
// 数据访问层
// ============================================================================

/**
 * 获取 base 最新已发布配置
 */
async function getBaseConfig(pageCode) {
  const [rows] = await pool.query(
    `SELECT config_json FROM t_page_config
     WHERE page_code = ? AND status = 'published'
     ORDER BY version DESC LIMIT 1`,
    [pageCode]
  );
  if (rows.length === 0) return null;
  return typeof rows[0].config_json === 'string'
    ? JSON.parse(rows[0].config_json)
    : rows[0].config_json;
}

/**
 * 获取租户最新已发布配置
 */
async function getTenantConfig(tenantId, pageCode) {
  const [rows] = await pool.query(
    `SELECT config_json FROM t_tenant_page_config
     WHERE tenant_id = ? AND page_code = ? AND status = 'published'
     ORDER BY version DESC LIMIT 1`,
    [tenantId, pageCode]
  );
  if (rows.length === 0) return null;
  return typeof rows[0].config_json === 'string'
    ? JSON.parse(rows[0].config_json)
    : rows[0].config_json;
}

/**
 * 获取合并后的配置
 */
async function getMergedConfig(pageCode, tenantId) {
  const baseConfig = await getBaseConfig(pageCode);
  if (!baseConfig) return null;

  if (!tenantId) return baseConfig;

  const tenantOverride = await getTenantConfig(tenantId, pageCode);
  if (!tenantOverride) return baseConfig;

  return deepMerge(baseConfig, tenantOverride);
}

/**
 * 批量获取
 */
async function batchGetConfig(pageCodes, tenantId) {
  const result = {};
  for (const code of pageCodes) {
    result[code] = await getMergedConfig(code, tenantId);
  }
  return result;
}

// ============================================================================
// Express 路由
// ============================================================================

/**
 * 在 Express app 中注册路由
 *
 * const express = require('express');
 * const app = express();
 * const { registerPageConfigRoutes } = require('./page-config-api');
 * registerPageConfigRoutes(app);
 */
function registerPageConfigRoutes(app) {

  // GET /api/page-config/:pageCode
  // Query: ?tenantId=xxx
  app.get('/api/page-config/:pageCode', async (req, res) => {
    try {
      const { pageCode } = req.params;
      const { tenantId } = req.query;

      const config = await getMergedConfig(pageCode, tenantId || '');
      if (!config) {
        return res.status(404).json({ code: 404, message: `配置不存在: ${pageCode}` });
      }

      res.json({ code: 0, data: config });
    } catch (err) {
      console.error('获取页面配置失败:', err);
      res.status(500).json({ code: 500, message: err.message });
    }
  });

  // POST /api/page-config/batch
  // Body: { pageCodes: ["user:form", "user:table"], tenantId: "tenantB" }
  app.post('/api/page-config/batch', async (req, res) => {
    try {
      const { pageCodes, tenantId } = req.body;
      if (!Array.isArray(pageCodes)) {
        return res.status(400).json({ code: 400, message: 'pageCodes 必须是数组' });
      }

      const result = await batchGetConfig(pageCodes, tenantId || '');
      res.json({ code: 0, data: result });
    } catch (err) {
      console.error('批量获取配置失败:', err);
      res.status(500).json({ code: 500, message: err.message });
    }
  });

  // GET /api/page-config/:pageCode/versions
  app.get('/api/page-config/:pageCode/versions', async (req, res) => {
    try {
      const { pageCode } = req.params;
      const [rows] = await pool.query(
        `SELECT id, version, name, status, updated_by, update_time
         FROM t_page_config WHERE page_code = ? ORDER BY version DESC`,
        [pageCode]
      );
      res.json({ code: 0, data: rows });
    } catch (err) {
      res.status(500).json({ code: 500, message: err.message });
    }
  });

  // POST /api/page-config — 保存配置
  app.post('/api/page-config', async (req, res) => {
    try {
      const { pageCode, name, configJson, configType, createdBy } = req.body;
      if (!pageCode || !configJson) {
        return res.status(400).json({ code: 400, message: 'pageCode 和 configJson 必填' });
      }

      // 查询当前最大版本号
      const [maxRows] = await pool.query(
        `SELECT COALESCE(MAX(version), 0) AS max_ver FROM t_page_config WHERE page_code = ?`,
        [pageCode]
      );
      const newVersion = maxRows[0].max_ver + 1;

      const configJsonStr = typeof configJson === 'string' ? configJson : JSON.stringify(configJson);

      const [result] = await pool.query(
        `INSERT INTO t_page_config (page_code, version, name, config_json, config_type, status, created_by)
         VALUES (?, ?, ?, ?, ?, 'draft', ?)`,
        [pageCode, newVersion, name || '', configJsonStr, configType || 'form', createdBy || '']
      );

      res.json({ code: 0, data: { id: result.insertId, version: newVersion } });
    } catch (err) {
      res.status(500).json({ code: 500, message: err.message });
    }
  });

  // POST /api/page-config/:pageCode/publish/:id
  app.post('/api/page-config/:pageCode/publish/:id', async (req, res) => {
    try {
      const { pageCode, id } = req.params;
      const now = new Date();

      // 归档当前已发布版本
      await pool.query(
        `UPDATE t_page_config SET status = 'archived' WHERE page_code = ? AND status = 'published'`,
        [pageCode]
      );
      // 发布指定版本
      await pool.query(
        `UPDATE t_page_config SET status = 'published', publish_at = ? WHERE id = ? AND page_code = ?`,
        [now, id, pageCode]
      );

      res.json({ code: 0, message: '发布成功' });
    } catch (err) {
      res.status(500).json({ code: 500, message: err.message });
    }
  });
}

// ============================================================================
// 导出
// ============================================================================

module.exports = {
  pool,
  getMergedConfig,
  batchGetConfig,
  deepMerge,
  registerPageConfigRoutes
};
