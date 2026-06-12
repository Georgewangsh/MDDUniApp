<!--
  活动落地页渲染引擎 — 解析可视化搭建工具输出的 JSON 配置
  
  支持的组件类型：
  - banner       → 轮播 Banner
  - product      → 商品卡片
  - countdown    → 倒计时
  - coupon       → 优惠券
  - seckill      → 秒杀区块
  - notice       → 公告/跑马灯
  - grid-nav     → 宫格导航
  - image-ad     → 图片广告
  - video        → 视频播放
  - rich-text    → 富文本
  - tab-bar      → 选项卡
  - float-btn    → 悬浮按钮
  
  配置示例见 /configs/landing-demo.js
-->
<template>
  <view class="config-landing">
    <!-- 页面背景 -->
    <view class="landing-content" :style="pageStyle">
      <!-- 遍历渲染各区块 -->
      <view
        v-for="(section, sIdx) in config.sections"
        :key="'s' + sIdx"
        class="landing-section"
        :style="getSectionStyle(section)"
      >
        <!-- ===== Banner 轮播 ===== -->
        <view v-if="section.type === 'banner'" class="comp-banner">
          <swiper
            :autoplay="section.autoplay !== false"
            :interval="section.interval || 3000"
            :circular="section.circular !== false"
            :indicator-dots="section.dots !== false"
            :indicator-color="section.dotColor || 'rgba(255,255,255,0.5)'"
            :indicator-active-color="section.dotActiveColor || '#fff'"
            :style="{ height: section.height || '360rpx' }"
            @change="onSwiperChange(section, $event)"
          >
            <swiper-item
              v-for="(item, bIdx) in section.items"
              :key="'b' + bIdx"
              @click="onComponentClick(section, item, bIdx)"
            >
              <image :src="item.image" mode="aspectFill" class="banner-image" />
            </swiper-item>
          </swiper>
        </view>

        <!-- ===== 商品卡片 ===== -->
        <view v-else-if="section.type === 'product'" class="comp-product">
          <!-- 区块标题 -->
          <view v-if="section.title" class="section-header">
            <text class="section-title">{{ section.title }}</text>
            <text v-if="section.moreLink" class="section-more" @click="onNavigate(section.moreLink)">
              更多 >
            </text>
          </view>

          <!-- 商品列表：单列/双列/横滑 -->
          <view :class="['product-list', 'layout-' + (section.layout || 'double')]">
            <view
              v-for="(item, pIdx) in section.items"
              :key="'p' + pIdx"
              class="product-item"
              @click="onComponentClick(section, item, pIdx)"
            >
              <image :src="item.image" mode="aspectFill" class="product-image" />
              <view class="product-info">
                <text class="product-name">{{ item.name }}</text>
                <text v-if="item.desc" class="product-desc">{{ item.desc }}</text>
                <view class="product-price-row">
                  <text class="product-price">¥{{ item.price }}</text>
                  <text v-if="item.originalPrice" class="product-original">¥{{ item.originalPrice }}</text>
                </view>
                <text v-if="item.sold" class="product-sold">已售 {{ item.sold }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- ===== 倒计时 ===== -->
        <view v-else-if="section.type === 'countdown'" class="comp-countdown">
          <view class="countdown-inner" :style="{ background: section.bgColor || '#ff4d4f' }">
            <text class="countdown-label">{{ section.label || '距活动结束' }}</text>
            <view class="countdown-numbers">
              <text class="count-num">{{ countdown.days }}</text><text class="count-unit">天</text>
              <text class="count-num">{{ countdown.hours }}</text><text class="count-unit">时</text>
              <text class="count-num">{{ countdown.minutes }}</text><text class="count-unit">分</text>
              <text class="count-num">{{ countdown.seconds }}</text><text class="count-unit">秒</text>
            </view>
          </view>
        </view>

        <!-- ===== 优惠券 ===== -->
        <view v-else-if="section.type === 'coupon'" class="comp-coupon">
          <scroll-view scroll-x class="coupon-scroll" :show-scrollbar="false">
            <view
              v-for="(item, cIdx) in section.items"
              :key="'c' + cIdx"
              class="coupon-item"
              :style="{ background: item.color || '#ff4d4f' }"
              @click="onComponentClick(section, item, cIdx)"
            >
              <view class="coupon-left">
                <text class="coupon-value">¥{{ item.value }}</text>
                <text class="coupon-condition">{{ item.condition }}</text>
              </view>
              <view class="coupon-right">
                <text class="coupon-btn">{{ item.btnText || '立即领取' }}</text>
              </view>
            </view>
          </scroll-view>
        </view>

        <!-- ===== 秒杀区块 ===== -->
        <view v-else-if="section.type === 'seckill'" class="comp-seckill">
          <view class="seckill-header">
            <text class="seckill-title">⏰ 限时秒杀</text>
            <view class="seckill-countdown">
              <text class="sc-num">{{ seckillCountdown.hours }}</text>
              <text>:</text>
              <text class="sc-num">{{ seckillCountdown.minutes }}</text>
              <text>:</text>
              <text class="sc-num">{{ seckillCountdown.seconds }}</text>
            </view>
          </view>
          <scroll-view scroll-x class="seckill-scroll">
            <view
              v-for="(item, skIdx) in section.items"
              :key="'sk' + skIdx"
              class="seckill-item"
              @click="onComponentClick(section, item, skIdx)"
            >
              <image :src="item.image" mode="aspectFill" class="seckill-image" />
              <text class="seckill-price">¥{{ item.price }}</text>
              <text class="seckill-original">¥{{ item.originalPrice }}</text>
            </view>
          </scroll-view>
        </view>

        <!-- ===== 公告/跑马灯 ===== -->
        <view v-else-if="section.type === 'notice'" class="comp-notice">
          <view class="notice-icon">📢</view>
          <swiper
            class="notice-swiper"
            vertical
            autoplay
            circular
            :interval="section.interval || 3000"
          >
            <swiper-item
              v-for="(item, nIdx) in section.items"
              :key="'n' + nIdx"
              @click="onComponentClick(section, item, nIdx)"
            >
              <text class="notice-text">{{ item.text }}</text>
            </swiper-item>
          </swiper>
        </view>

        <!-- ===== 宫格导航 ===== -->
        <view v-else-if="section.type === 'grid-nav'" class="comp-grid-nav">
          <view
            v-for="(item, gIdx) in section.items"
            :key="'g' + gIdx"
            class="grid-item"
            :style="{ width: (100 / (section.cols || 4)) + '%' }"
            @click="onComponentClick(section, item, gIdx)"
          >
            <image :src="item.icon" mode="aspectFit" class="grid-icon" />
            <text class="grid-label">{{ item.label }}</text>
          </view>
        </view>

        <!-- ===== 图片广告 ===== -->
        <view v-else-if="section.type === 'image-ad'" class="comp-image-ad">
          <image
            :src="section.image"
            mode="widthFix"
            class="ad-image"
            @click="onComponentClick(section, section)"
          />
        </view>

        <!-- ===== 富文本 ===== -->
        <view v-else-if="section.type === 'rich-text'" class="comp-rich-text">
          <rich-text :nodes="section.content" />
        </view>

        <!-- ===== 选项卡 ===== -->
        <view v-else-if="section.type === 'tab-bar'" class="comp-tab-bar">
          <scroll-view scroll-x class="tab-header">
            <view
              v-for="(tab, tIdx) in section.tabs"
              :key="'t' + tIdx"
              class="tab-item"
              :class="{ active: activeTab === tIdx }"
              @click="switchTab(tIdx, section)"
            >
              <text>{{ tab.label }}</text>
            </view>
          </scroll-view>
          <view class="tab-content">
            <!-- 根据 activeTab 渲染对应内容 -->
            <config-landing
              v-if="section.tabs[activeTab]"
              :config="{ sections: section.tabs[activeTab].sections || [] }"
              @component-click="onChildClick"
              @dispatch="onChildDispatch"
            />
          </view>
        </view>
      </view>
    </view>

    <!-- 悬浮按钮 -->
    <view
      v-if="config.floatBtn"
      class="float-btn"
      :style="floatBtnStyle"
      @click="onComponentClick(config.floatBtn, config.floatBtn)"
    >
      <image v-if="config.floatBtn.icon" :src="config.floatBtn.icon" class="float-icon" />
      <text v-else class="float-text">{{ config.floatBtn.text || '客服' }}</text>
    </view>
  </view>
</template>

<script>
export default {
  name: 'ConfigLanding',

  props: {
    config: { type: Object, required: true }
  },

  data() {
    return {
      // 倒计时
      countdown: { days: '00', hours: '00', minutes: '00', seconds: '00' },
      countdownTimer: null,
      seckillCountdown: { hours: '00', minutes: '00', seconds: '00' },
      seckillTimer: null,

      // 选项卡
      activeTab: 0
    }
  },

  computed: {
    pageStyle() {
      const s = this.config.pageStyle || {}
      return {
        backgroundColor: s.bgColor || '#f5f5f5',
        ...s
      }
    },
    floatBtnStyle() {
      if (!this.config.floatBtn) return {}
      return {
        position: 'fixed',
        bottom: this.config.floatBtn.bottom || '100rpx',
        right: this.config.floatBtn.right || '30rpx',
        width: this.config.floatBtn.width || '100rpx',
        height: this.config.floatBtn.height || '100rpx',
        borderRadius: '50%',
        background: this.config.floatBtn.bgColor || '#ff4d4f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4rpx 20rpx rgba(0,0,0,0.15)',
        zIndex: 999
      }
    }
  },

  mounted() {
    this.initCountdowns()
  },

  beforeDestroy() {
    this.clearTimers()
  },

  methods: {
    // ==================== 倒计时 ====================

    initCountdowns() {
      // 查找倒计时区块
      const cdSection = (this.config.sections || []).find(s => s.type === 'countdown')
      if (cdSection && cdSection.endTime) {
        this.startCountdown(cdSection.endTime)
      }

      // 查找秒杀区块
      const skSection = (this.config.sections || []).find(s => s.type === 'seckill')
      if (skSection && skSection.endTime) {
        this.startSeckillCountdown(skSection.endTime)
      }
    },

    startCountdown(endTime) {
      this.clearTimer('countdownTimer')
      const tick = () => {
        const diff = new Date(endTime).getTime() - Date.now()
        if (diff <= 0) {
          this.countdown = { days: '00', hours: '00', minutes: '00', seconds: '00' }
          this.clearTimer('countdownTimer')
          return
        }
        const days = Math.floor(diff / 86400000)
        const hours = Math.floor((diff % 86400000) / 3600000)
        const minutes = Math.floor((diff % 3600000) / 60000)
        const seconds = Math.floor((diff % 60000) / 1000)
        this.countdown = {
          days: String(days).padStart(2, '0'),
          hours: String(hours).padStart(2, '0'),
          minutes: String(minutes).padStart(2, '0'),
          seconds: String(seconds).padStart(2, '0')
        }
      }
      tick()
      this.countdownTimer = setInterval(tick, 1000)
    },

    startSeckillCountdown(endTime) {
      this.clearTimer('seckillTimer')
      const tick = () => {
        const diff = new Date(endTime).getTime() - Date.now()
        if (diff <= 0) {
          this.seckillCountdown = { hours: '00', minutes: '00', seconds: '00' }
          this.clearTimer('seckillTimer')
          return
        }
        const hours = Math.floor(diff / 3600000)
        const minutes = Math.floor((diff % 3600000) / 60000)
        const seconds = Math.floor((diff % 60000) / 1000)
        this.seckillCountdown = {
          hours: String(hours).padStart(2, '0'),
          minutes: String(minutes).padStart(2, '0'),
          seconds: String(seconds).padStart(2, '0')
        }
      }
      tick()
      this.seckillTimer = setInterval(tick, 1000)
    },

    clearTimer(name) {
      if (this[name]) {
        clearInterval(this[name])
        this[name] = null
      }
    },

    clearTimers() {
      this.clearTimer('countdownTimer')
      this.clearTimer('seckillTimer')
    },

    // ==================== 事件 ====================

    onComponentClick(section, item, index) {
      const eventData = {
        section,
        item,
        index,
        type: section.type
      }

      // 如果配置了 link，自动跳转
      if (item && item.link) {
        this.onNavigate(item.link)
      }

      this.$emit('component-click', section, eventData)
    },

    onSwiperChange(section, e) {
      this.$emit('dispatch', 'swiperChange', {
        section,
        current: e.detail.current
      })
    },

    onNavigate(link) {
      if (!link) return
      if (link.startsWith('/pages/')) {
        uni.navigateTo({ url: link })
      } else if (link.startsWith('http')) {
        // #ifdef H5
        window.location.href = link
        // #endif
        // #ifndef H5
        uni.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(link)}` })
        // #endif
      }
    },

    switchTab(index, section) {
      this.activeTab = index
      this.$emit('dispatch', 'tabChange', { section, index })
    },

    // ==================== 嵌套事件 ====================

    onChildClick(section, data) {
      this.$emit('component-click', section, data)
    },

    onChildDispatch(eventName, data) {
      this.$emit('dispatch', eventName, data)
    },

    // ==================== 样式 ====================

    getSectionStyle(section) {
      const style = {}
      if (section.margin) style.margin = section.margin
      if (section.padding) style.padding = section.padding
      if (section.bgColor) style.backgroundColor = section.bgColor
      if (section.bgImage) {
        style.backgroundImage = `url(${section.bgImage})`
        style.backgroundSize = 'cover'
      }
      return style
    }
  }
}
</script>

<style scoped>
.config-landing {
  min-height: 100vh;
}
.landing-content {
  padding-bottom: 40rpx;
}
.landing-section {
  margin-bottom: 20rpx;
}

/* ===== Banner ===== */
.banner-image {
  width: 100%;
  height: 100%;
}

/* ===== 区块标题 ===== */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx 30rpx 20rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}
.section-more {
  font-size: 26rpx;
  color: #999;
}

/* ===== 商品 ===== */
.product-list {
  padding: 0 20rpx;
}
.layout-double {
  display: flex;
  flex-wrap: wrap;
}
.layout-double .product-item {
  width: calc(50% - 10rpx);
  margin: 0 5rpx 16rpx;
}
.layout-single .product-item {
  margin-bottom: 16rpx;
}
.layout-scroll {
  white-space: nowrap;
}
.layout-scroll .product-item {
  display: inline-block;
  width: 300rpx;
  margin-right: 16rpx;
}
.product-item {
  background: #fff;
  border-radius: 12rpx;
  overflow: hidden;
}
.product-image {
  width: 100%;
  height: 340rpx;
}
.product-info {
  padding: 16rpx 20rpx;
}
.product-name {
  font-size: 28rpx;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.product-desc {
  font-size: 24rpx;
  color: #999;
  margin-top: 6rpx;
}
.product-price-row {
  display: flex;
  align-items: baseline;
  margin-top: 10rpx;
}
.product-price {
  font-size: 32rpx;
  font-weight: bold;
  color: #ff4d4f;
}
.product-original {
  font-size: 24rpx;
  color: #ccc;
  text-decoration: line-through;
  margin-left: 10rpx;
}
.product-sold {
  font-size: 22rpx;
  color: #bbb;
  margin-top: 4rpx;
}

/* ===== 倒计时 ===== */
.comp-countdown {
  margin: 20rpx 20rpx;
}
.countdown-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  border-radius: 12rpx;
  color: #fff;
}
.countdown-label {
  font-size: 28rpx;
  margin-right: 20rpx;
}
.countdown-numbers {
  display: flex;
  align-items: baseline;
}
.count-num {
  font-size: 32rpx;
  font-weight: bold;
  background: rgba(0,0,0,0.3);
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  margin: 0 4rpx;
}
.count-unit {
  font-size: 24rpx;
  margin-right: 8rpx;
}

/* ===== 优惠券 ===== */
.coupon-scroll {
  white-space: nowrap;
  padding: 20rpx;
}
.coupon-item {
  display: inline-flex;
  border-radius: 12rpx;
  overflow: hidden;
  margin-right: 20rpx;
  width: 340rpx;
  color: #fff;
}
.coupon-left {
  flex: 1;
  padding: 30rpx 20rpx;
  text-align: center;
}
.coupon-value {
  font-size: 48rpx;
  font-weight: bold;
}
.coupon-condition {
  font-size: 22rpx;
  opacity: 0.8;
  margin-top: 6rpx;
  display: block;
}
.coupon-right {
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  background: rgba(255,255,255,0.2);
}
.coupon-btn {
  font-size: 28rpx;
  font-weight: bold;
}

/* ===== 秒杀 ===== */
.seckill-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  background: linear-gradient(90deg, #ff4d4f, #ff7875);
}
.seckill-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #fff;
}
.seckill-countdown {
  display: flex;
  align-items: center;
  color: #fff;
  font-size: 26rpx;
}
.sc-num {
  background: rgba(0,0,0,0.3);
  padding: 2rpx 10rpx;
  border-radius: 4rpx;
  margin: 0 4rpx;
}
.seckill-scroll {
  white-space: nowrap;
  padding: 20rpx;
  background: #fff;
}
.seckill-item {
  display: inline-block;
  width: 200rpx;
  margin-right: 16rpx;
  text-align: center;
}
.seckill-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 8rpx;
}
.seckill-price {
  font-size: 30rpx;
  font-weight: bold;
  color: #ff4d4f;
}
.seckill-original {
  font-size: 22rpx;
  color: #ccc;
  text-decoration: line-through;
  margin-left: 8rpx;
}

/* ===== 公告 ===== */
.comp-notice {
  display: flex;
  align-items: center;
  padding: 16rpx 30rpx;
  background: #fff;
}
.notice-icon {
  font-size: 32rpx;
  margin-right: 16rpx;
  flex-shrink: 0;
}
.notice-swiper {
  flex: 1;
  height: 40rpx;
}
.notice-text {
  font-size: 26rpx;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

/* ===== 宫格导航 ===== */
.comp-grid-nav {
  display: flex;
  flex-wrap: wrap;
  padding: 20rpx;
  background: #fff;
}
.grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 0;
}
.grid-icon {
  width: 80rpx;
  height: 80rpx;
}
.grid-label {
  font-size: 24rpx;
  color: #333;
  margin-top: 10rpx;
}

/* ===== 图片广告 ===== */
.ad-image {
  width: 100%;
  display: block;
}

/* ===== 选项卡 ===== */
.tab-header {
  white-space: nowrap;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}
.tab-item {
  display: inline-block;
  padding: 20rpx 32rpx;
  font-size: 28rpx;
  color: #666;
  position: relative;
}
.tab-item.active {
  color: #ff4d4f;
  font-weight: bold;
}
.tab-item.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 40rpx;
  height: 4rpx;
  background: #ff4d4f;
  border-radius: 2rpx;
}

/* ===== 悬浮按钮 ===== */
.float-icon {
  width: 60%;
  height: 60%;
}
.float-text {
  color: #fff;
  font-size: 24rpx;
}
</style>
