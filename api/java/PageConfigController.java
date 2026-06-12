/**
 * 配置查询 API — Java Spring Boot 版本
 *
 * 核心接口：
 *   GET  /api/page-config/{pageCode}               → 获取最新发布配置
 *   GET  /api/page-config/{pageCode}?tenantId=xxx  → 获取租户合并配置
 *   GET  /api/page-config/{pageCode}/versions      → 获取版本列表
 *   POST /api/page-config                          → 创建/更新配置
 *   POST /api/page-config/{pageCode}/publish/{id}  → 发布指定版本
 *
 * 依赖：MyBatis + MySQL (Flyway 管理 DDL)
 */

// ============================================================================
// 1. Controller
// ============================================================================

package com.example.controller;

import com.example.entity.PageConfig;
import com.example.entity.TenantPageConfig;
import com.example.service.PageConfigService;
import com.example.vo.ApiResult;
import com.example.vo.PageConfigVO;
import org.springframework.web.bind.annotation.*;

import javax.annotation.Resource;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/page-config")
public class PageConfigController {

    @Resource
    private PageConfigService pageConfigService;

    /**
     * 获取页面配置（自动合并租户配置）
     *
     * @param pageCode 页面编码，如 user:form
     * @param tenantId 租户 ID（可选，不传则返回 base 默认配置）
     */
    @GetMapping("/{pageCode}")
    public ApiResult<Map<String, Object>> getConfig(
            @PathVariable String pageCode,
            @RequestParam(required = false) String tenantId) {

        Map<String, Object> config = pageConfigService.getMergedConfig(pageCode, tenantId);
        if (config == null) {
            return ApiResult.fail(404, "配置不存在: " + pageCode);
        }
        return ApiResult.ok(config);
    }

    /**
     * 获取版本列表
     */
    @GetMapping("/{pageCode}/versions")
    public ApiResult<List<PageConfigVO>> getVersions(@PathVariable String pageCode) {
        return ApiResult.ok(pageConfigService.getVersions(pageCode));
    }

    /**
     * 保存配置（创建新版本）
     */
    @PostMapping
    public ApiResult<Long> saveConfig(@RequestBody PageConfig config) {
        Long id = pageConfigService.saveConfig(config);
        return ApiResult.ok(id);
    }

    /**
     * 发布指定版本（同时将其他版本归档）
     */
    @PostMapping("/{pageCode}/publish/{id}")
    public ApiResult<Void> publish(@PathVariable String pageCode, @PathVariable Long id) {
        pageConfigService.publish(pageCode, id);
        return ApiResult.ok();
    }

    /**
     * 保存租户差异化配置
     */
    @PostMapping("/tenant")
    public ApiResult<Long> saveTenantConfig(@RequestBody TenantPageConfig config) {
        Long id = pageConfigService.saveTenantConfig(config);
        return ApiResult.ok(id);
    }

    /**
     * 批量获取多个页面配置（用于预加载）
     */
    @PostMapping("/batch")
    public ApiResult<Map<String, Map<String, Object>>> batchGetConfig(
            @RequestBody Map<String, Object> params) {
        @SuppressWarnings("unchecked")
        List<String> pageCodes = (List<String>) params.get("pageCodes");
        String tenantId = (String) params.get("tenantId");
        return ApiResult.ok(pageConfigService.batchGetMergedConfig(pageCodes, tenantId));
    }
}


// ============================================================================
// 2. Service — 核心合并逻辑
// ============================================================================

package com.example.service;

import com.alibaba.fastjson.JSON;
import com.alibaba.fastjson.JSONObject;
import com.example.entity.PageConfig;
import com.example.entity.TenantPageConfig;
import com.example.mapper.PageConfigMapper;
import com.example.mapper.TenantPageConfigMapper;
import com.example.mapper.TenantMapper;
import com.example.vo.PageConfigVO;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.annotation.Resource;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class PageConfigService {

    @Resource
    private PageConfigMapper pageConfigMapper;

    @Resource
    private TenantPageConfigMapper tenantPageConfigMapper;

    @Resource
    private TenantMapper tenantMapper;

    /**
     * 获取合并后的配置
     * 1. 查询 base 最新已发布配置
     * 2. 如果 tenantId 非空，查询租户最新已发布配置
     * 3. 深度合并：tenant 覆盖 base
     */
    public Map<String, Object> getMergedConfig(String pageCode, String tenantId) {
        // 1. 获取 base 配置
        PageConfig baseConfig = pageConfigMapper.selectLatestPublished(pageCode);
        if (baseConfig == null) {
            return null;
        }

        Map<String, Object> merged = parseJson(baseConfig.getConfigJson());

        // 2. 合并租户配置
        if (tenantId != null && !tenantId.isEmpty()) {
            TenantPageConfig tenantConfig = tenantPageConfigMapper
                    .selectLatestPublished(tenantId, pageCode);
            if (tenantConfig != null) {
                Map<String, Object> tenantOverride = parseJson(tenantConfig.getConfigJson());
                merged = deepMerge(merged, tenantOverride);
            }
        }

        return merged;
    }

    /**
     * 批量获取合并配置
     */
    public Map<String, Map<String, Object>> batchGetMergedConfig(
            List<String> pageCodes, String tenantId) {

        Map<String, Map<String, Object>> result = new LinkedHashMap<>();
        for (String pageCode : pageCodes) {
            result.put(pageCode, getMergedConfig(pageCode, tenantId));
        }
        return result;
    }

    /**
     * 获取版本列表
     */
    public List<PageConfigVO> getVersions(String pageCode) {
        return pageConfigMapper.selectVersions(pageCode).stream()
                .map(c -> {
                    PageConfigVO vo = new PageConfigVO();
                    vo.setId(c.getId());
                    vo.setVersion(c.getVersion());
                    vo.setName(c.getName());
                    vo.setStatus(c.getStatus());
                    vo.setUpdatedBy(c.getUpdatedBy());
                    vo.setUpdateTime(c.getUpdateTime());
                    return vo;
                })
                .collect(Collectors.toList());
    }

    /**
     * 保存配置（创建新版本）
     */
    @Transactional
    public Long saveConfig(PageConfig config) {
        // 查询当前最大版本号
        Integer maxVersion = pageConfigMapper.selectMaxVersion(config.getPageCode());
        int newVersion = (maxVersion == null) ? 1 : maxVersion + 1;
        config.setVersion(newVersion);
        config.setStatus("draft");
        config.setCreateTime(LocalDateTime.now());
        config.setUpdateTime(LocalDateTime.now());

        pageConfigMapper.insert(config);
        return config.getId();
    }

    /**
     * 发布版本
     */
    @Transactional
    public void publish(String pageCode, Long configId) {
        // 将当前已发布版本归档
        pageConfigMapper.archivePublished(pageCode);
        // 发布新版本
        pageConfigMapper.publish(configId, LocalDateTime.now());
    }

    /**
     * 保存租户差异化配置
     */
    @Transactional
    public Long saveTenantConfig(TenantPageConfig config) {
        Integer maxVersion = tenantPageConfigMapper.selectMaxVersion(
                config.getTenantId(), config.getPageCode());
        int newVersion = (maxVersion == null) ? 1 : maxVersion + 1;
        config.setVersion(newVersion);
        config.setStatus("draft");
        config.setCreateTime(LocalDateTime.now());
        config.setUpdateTime(LocalDateTime.now());

        tenantPageConfigMapper.insert(config);
        return config.getId();
    }

    // ==================== 深度合并 ====================

    /**
     * 深度合并两个 Map
     * - override 中的 null 值会删除 base 中的对应 key
     * - override 中的 undefined 不处理（保留 base 值）
     * - 数组直接替换（不合并）
     * - 嵌套对象递归合并
     */
    @SuppressWarnings("unchecked")
    public static Map<String, Object> deepMerge(
            Map<String, Object> base, Map<String, Object> override) {

        if (override == null || override.isEmpty()) return base;
        if (base == null) return override;

        Map<String, Object> result = new LinkedHashMap<>(base);

        for (Map.Entry<String, Object> entry : override.entrySet()) {
            String key = entry.getKey();
            Object overrideVal = entry.getValue();

            if (overrideVal == null) {
                // null 表示删除该 key
                result.remove(key);
            } else if (overrideVal instanceof Map && result.get(key) instanceof Map) {
                // 嵌套对象递归合并
                result.put(key, deepMerge(
                        (Map<String, Object>) result.get(key),
                        (Map<String, Object>) overrideVal));
            } else {
                // 直接覆盖（包括数组）
                result.put(key, overrideVal);
            }
        }

        return result;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parseJson(String json) {
        return JSON.parseObject(json, Map.class);
    }
}


// ============================================================================
// 3. MyBatis Mapper
// ============================================================================

package com.example.mapper;

import com.example.entity.PageConfig;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper
public interface PageConfigMapper {

    /** 查询最新已发布配置 */
    @Select("SELECT * FROM t_page_config WHERE page_code = #{pageCode} AND status = 'published' " +
            "ORDER BY version DESC LIMIT 1")
    PageConfig selectLatestPublished(@Param("pageCode") String pageCode);

    /** 查询最大版本号 */
    @Select("SELECT COALESCE(MAX(version), 0) FROM t_page_config WHERE page_code = #{pageCode}")
    Integer selectMaxVersion(@Param("pageCode") String pageCode);

    /** 查询所有版本 */
    @Select("SELECT * FROM t_page_config WHERE page_code = #{pageCode} ORDER BY version DESC")
    List<PageConfig> selectVersions(@Param("pageCode") String pageCode);

    /** 插入配置 */
    @Insert("INSERT INTO t_page_config (page_code, version, name, description, config_json, " +
            "config_type, status, created_by, updated_by, create_time, update_time) " +
            "VALUES (#{pageCode}, #{version}, #{name}, #{description}, #{configJson}, " +
            "#{configType}, #{status}, #{createdBy}, #{updatedBy}, #{createTime}, #{updateTime})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(PageConfig config);

    /** 归档已发布配置 */
    @Update("UPDATE t_page_config SET status = 'archived' WHERE page_code = #{pageCode} AND status = 'published'")
    int archivePublished(@Param("pageCode") String pageCode);

    /** 发布配置 */
    @Update("UPDATE t_page_config SET status = 'published', publish_at = #{publishAt}, " +
            "update_time = #{publishAt} WHERE id = #{id}")
    int publish(@Param("id") Long id, @Param("publishAt") java.time.LocalDateTime publishAt);
}


// ============================================================================
// 4. 租户配置 Mapper
// ============================================================================

package com.example.mapper;

import com.example.entity.TenantPageConfig;
import org.apache.ibatis.annotations.*;

@Mapper
public interface TenantPageConfigMapper {

    @Select("SELECT * FROM t_tenant_page_config " +
            "WHERE tenant_id = #{tenantId} AND page_code = #{pageCode} AND status = 'published' " +
            "ORDER BY version DESC LIMIT 1")
    TenantPageConfig selectLatestPublished(@Param("tenantId") String tenantId,
                                           @Param("pageCode") String pageCode);

    @Select("SELECT COALESCE(MAX(version), 0) FROM t_tenant_page_config " +
            "WHERE tenant_id = #{tenantId} AND page_code = #{pageCode}")
    Integer selectMaxVersion(@Param("tenantId") String tenantId,
                             @Param("pageCode") String pageCode);

    @Insert("INSERT INTO t_tenant_page_config (tenant_id, page_code, version, config_json, " +
            "status, created_by, updated_by, create_time, update_time) " +
            "VALUES (#{tenantId}, #{pageCode}, #{version}, #{configJson}, " +
            "#{status}, #{createdBy}, #{updatedBy}, #{createTime}, #{updateTime})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(TenantPageConfig config);
}


// ============================================================================
// 5. 实体类
// ============================================================================

package com.example.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PageConfig {
    private Long id;
    private String pageCode;
    private Integer version;
    private String name;
    private String description;
    private String configJson;
    private String configType;
    private String status;
    private LocalDateTime publishAt;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}

@Data
public class TenantPageConfig {
    private Long id;
    private String tenantId;
    private String pageCode;
    private Integer version;
    private String configJson;
    private String status;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
