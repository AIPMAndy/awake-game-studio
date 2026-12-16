/* 品牌与渠道配置 —— 开新游戏时只改这一个文件。
 * channel: 'web' 独立站（展示微信 / 个人官网 / 公司官网入口）
 *          'minigame' 微信小游戏等受限渠道（自动关闭所有站外入口）
 */
window.BRAND_CONFIG = {
  channel: 'web',
  game: {
    name: '星灯守夜',
    nameEn: 'Star Lantern',
    slug: 'star-lantern'
  },
  author: {
    name: 'AI酋长Andy',
    nameEn: 'AI酋长Andy'
  },
  links: {
    wechat: 'AIPMAndy',
    personal: 'https://metaver.vip/',
    company: 'https://www.a6no1.cn/',
    hub: 'https://game.a6no1.cn/',
    github: 'https://github.com/AIPMAndy'
  }
};