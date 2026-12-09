export const SITE = {
  name: '翻墙梯子',
  englishName: 'Fanqiang Navigation',
  url: 'https://fanqiangtz.blog',
  author: '啊南',
  authorPath: '/author/anan/',
  lang: 'zh-CN',
  homeTitle: '翻墙梯子｜翻墙知识、梯子导航与机场推荐指南',
  homeH1: '翻墙梯子：翻墙知识与梯子导航中心',
  tagline: '了解翻墙梯子，发现适合自己的机场推荐，根据使用需求、套餐预算与网络时段选择合适的梯子服务。',
  description:
    '翻墙梯子是由啊南编辑的翻墙知识与梯子导航博客，提供梯子品牌查询、机场推荐、套餐价格对比、网络测速解读及原创选购指南，帮助读者认识翻墙与梯子，了解适合自身需求的网络服务。',
  dataDate: '2026-12-08',
  launchDate: '2026-12-08',
  /** 站长公开的反馈邮箱：上线前由站长填写；留空时页面会如实说明尚未开放 */
  feedbackEmail: '',
  contactNote: '在本站任意页面找到错误时，请记下页面地址与错误内容，按「资料纠错」页面说明的方式反馈。',
};

export const NAV = [
  { href: '/', label: '首页' },
  { href: '/fanqiang/', label: '翻墙知识' },
  { href: '/navigation/', label: '梯子导航' },
  { href: '/recommend/', label: '梯子推荐' },
  { href: '/brands/', label: '品牌大全' },
  { href: '/pricing/', label: '价格对比' },
  { href: '/speedtest/', label: '测速研究' },
  { href: '/articles/', label: '原创文章' },
];

export const FOOTER_GROUPS = [
  { title: '知识百科', links: [['/fanqiang/', '什么是翻墙'], ['/ladder/', '什么是翻墙梯子'], ['/knowledge/airport-vpn/', '梯子、机场与VPN'], ['/knowledge/network-proxy/', '网络代理基础'], ['/network/', '节点、线路与流量'], ['/knowledge/', '知识百科总览']] },
  { title: '梯子导航', links: [['/navigation/', '梯子导航中心'], ['/brands/', '梯子品牌大全'], ['/recommend/', '梯子推荐依据'], ['/compare/', '品牌对比'], ['/official-verification/', '官网真伪核查']] },
  { title: '研究中心', links: [['/pricing/', '梯子价格'], ['/budget/', '便宜梯子'], ['/traffic/', '大流量梯子'], ['/tools/', '成本计算工具'], ['/speedtest/', '测速研究'], ['/risk-watch/', '消费风险观察']] },
  { title: '关于本站', links: [['/about/', '关于本站'], ['/author/anan/', '作者啊南'], ['/methodology/', '编辑与测速标准'], ['/disclosure/', '推广披露'], ['/corrections/', '资料纠错'], ['/privacy/', '隐私政策'], ['/contact/', '联系与反馈'], ['/faq/', '常见问题']] },
];
