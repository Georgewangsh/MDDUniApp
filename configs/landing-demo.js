/**
 * 场景 2 — 活动落地页：可视化搭建后的 JSON 配置示例
 *
 * 这个配置通常由可视化搭建工具生成，也可以手写。
 * 支持：Banner、商品、倒计时、优惠券、秒杀、公告、宫格导航、图片广告、选项卡
 *
 * 使用方式：
 * <dynamic-renderer :config="landingConfig" @page-event="onPageEvent" />
 */

export default {
  type: 'landing',

  // 页面级样式
  pageStyle: {
    bgColor: '#f5f5f5'
  },

  // ===== 区块列表（从上到下依次渲染） =====
  sections: [
    // 1. Banner 轮播
    {
      type: 'banner',
      height: '400rpx',
      autoplay: true,
      interval: 3000,
      circular: true,
      dots: true,
      dotColor: 'rgba(255,255,255,0.4)',
      dotActiveColor: '#ff4d4f',
      items: [
        {
          image: 'https://example.com/banner1.jpg',
          link: '/pages/activity/detail?id=1'
        },
        {
          image: 'https://example.com/banner2.jpg',
          link: '/pages/activity/detail?id=2'
        },
        {
          image: 'https://example.com/banner3.jpg',
          link: '/pages/activity/detail?id=3'
        }
      ]
    },

    // 2. 公告跑马灯
    {
      type: 'notice',
      items: [
        { text: '【系统通知】618大促即将开始，全场低至5折！' },
        { text: '【优惠提醒】新用户注册即送100元优惠券' },
        { text: '【物流公告】受天气影响部分区域配送延迟' }
      ]
    },

    // 3. 宫格导航
    {
      type: 'grid-nav',
      cols: 5,
      items: [
        { icon: 'https://example.com/icon1.png', label: '限时秒杀', link: '/pages/seckill/index' },
        { icon: 'https://example.com/icon2.png', label: '领券中心', link: '/pages/coupon/index' },
        { icon: 'https://example.com/icon3.png', label: '新品首发', link: '/pages/new/index' },
        { icon: 'https://example.com/icon4.png', label: '品牌特卖', link: '/pages/brand/index' },
        { icon: 'https://example.com/icon5.png', label: '积分商城', link: '/pages/points/index' }
      ]
    },

    // 4. 倒计时
    {
      type: 'countdown',
      label: '距活动结束还剩',
      endTime: '2026-06-18 23:59:59',
      bgColor: '#ff4d4f'
    },

    // 5. 秒杀区块
    {
      type: 'seckill',
      endTime: '2026-06-13 12:00:00',
      items: [
        {
          image: 'https://example.com/sk1.jpg',
          price: '9.9',
          originalPrice: '99',
          link: '/pages/product/detail?id=101'
        },
        {
          image: 'https://example.com/sk2.jpg',
          price: '19.9',
          originalPrice: '199',
          link: '/pages/product/detail?id=102'
        },
        {
          image: 'https://example.com/sk3.jpg',
          price: '29.9',
          originalPrice: '299',
          link: '/pages/product/detail?id=103'
        },
        {
          image: 'https://example.com/sk4.jpg',
          price: '39.9',
          originalPrice: '399',
          link: '/pages/product/detail?id=104'
        }
      ]
    },

    // 6. 优惠券
    {
      type: 'coupon',
      items: [
        {
          value: '50',
          condition: '满200可用',
          color: '#ff4d4f',
          btnText: '立即领取',
          link: '/pages/coupon/receive?id=1'
        },
        {
          value: '100',
          condition: '满500可用',
          color: '#ff7a45',
          btnText: '立即领取',
          link: '/pages/coupon/receive?id=2'
        },
        {
          value: '200',
          condition: '满1000可用',
          color: '#fa8c16',
          btnText: '立即领取',
          link: '/pages/coupon/receive?id=3'
        }
      ]
    },

    // 7. 图片广告
    {
      type: 'image-ad',
      image: 'https://example.com/ad1.jpg',
      link: '/pages/activity/special',
      margin: '20rpx'
    },

    // 8. 选项卡
    {
      type: 'tab-bar',
      tabs: [
        {
          label: '热门推荐',
          sections: [
            {
              type: 'product',
              layout: 'double',
              items: [
                { image: 'https://example.com/p1.jpg', name: '热门商品1', price: '99', originalPrice: '199' },
                { image: 'https://example.com/p2.jpg', name: '热门商品2', price: '129', originalPrice: '259' },
                { image: 'https://example.com/p3.jpg', name: '热门商品3', price: '79', originalPrice: '159' },
                { image: 'https://example.com/p4.jpg', name: '热门商品4', price: '199', originalPrice: '399' }
              ]
            }
          ]
        },
        {
          label: '新品上市',
          sections: [
            {
              type: 'product',
              layout: 'double',
              items: [
                { image: 'https://example.com/n1.jpg', name: '新品1', price: '149', originalPrice: '299' },
                { image: 'https://example.com/n2.jpg', name: '新品2', price: '89', originalPrice: '179' }
              ]
            }
          ]
        },
        {
          label: '猜你喜欢',
          sections: [
            {
              type: 'product',
              layout: 'single',
              items: [
                { image: 'https://example.com/r1.jpg', name: '推荐商品', price: '59', desc: '超值好物推荐' }
              ]
            }
          ]
        }
      ]
    },

    // 9. 更多商品
    {
      type: 'product',
      title: '为你推荐',
      moreLink: '/pages/product/list',
      layout: 'double',
      margin: '20rpx 0',
      items: [
        {
          image: 'https://example.com/prod1.jpg',
          name: '高品质无线蓝牙耳机',
          desc: '降噪 HiFi 长续航',
          price: '299',
          originalPrice: '599',
          sold: '1.2万',
          link: '/pages/product/detail?id=201'
        },
        {
          image: 'https://example.com/prod2.jpg',
          name: '智能手表运动版',
          desc: '心率血氧监测',
          price: '499',
          originalPrice: '899',
          sold: '8567',
          link: '/pages/product/detail?id=202'
        }
      ]
    }
  ],

  // 悬浮客服按钮
  floatBtn: {
    icon: 'https://example.com/service-icon.png',
    bottom: '120rpx',
    right: '30rpx',
    bgColor: '#ff4d4f',
    link: '/pages/service/chat'
  }
}
