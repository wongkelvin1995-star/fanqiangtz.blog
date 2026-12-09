#!/usr/bin/env node
/**
 * 生成 docs/seo-keyword-map.csv（300 个候选关键词研究体系）。
 * 不含搜索量、难度、竞争排名等数据——本站没有这些数据的真实来源，不做虚构。
 * 300 个关键词是内容研究候选，不意味着每个词都需要独立页面；多数词映射到已有页面。
 */
import fs from 'node:fs';
import path from 'node:path';

const brands = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/generated/brands.json'), 'utf8'));
const exists = (url) => {
  const p = path.join(process.cwd(), 'dist', url, 'index.html');
  return fs.existsSync(p) ? '已发布' : '未发布';
};

// [关键词, 目标URL, 搜索意图, 页面类型, 资料需求, 冲突风险, 优化方向]
const K = [];
const add = (prio, rows, intent, type, need = '已有知识内容', risk = '低', next = '跟踪 Bing 曝光与点击后调整标题摘要') =>
  rows.forEach(([kw, url, i, t, n, r, x]) => K.push([kw, i ?? intent, prio, url, t ?? type, n ?? need, r ?? risk, x ?? next]));

// 001–050 核心与基础知识
add('SSS', [['翻墙', '/fanqiang/', '信息', '专题页'], ['翻墙梯子', '/', '综合/导航', '首页'], ['梯子导航', '/navigation/', '导航', '工具+专题']], '核心', '核心', '已有知识内容', '中：首页与专题页需保持分工', '每月复核标题、H1 与正文是否回应主意图');
add('SS', [
  ['翻墙推荐', '/recommend/', '商业调查'], ['翻墙梯子推荐', '/recommend/', '商业调查'], ['翻墙导航', '/navigation/', '导航'], ['梯子推荐', '/recommend/', '商业调查'],
  ['翻墙工具', '/knowledge/network-proxy/', '信息'], ['梯子大全', '/brands/', '导航'], ['翻墙梯子导航', '/navigation/', '导航'], ['网络梯子', '/ladder/', '信息'],
  ['科学上网梯子', '/ladder/', '信息'], ['魔法梯子', '/articles/magic-ladder-terms/', '信息'], ['梯子机场', '/knowledge/airport-vpn/', '信息'], ['VPN梯子', '/knowledge/airport-vpn/', '信息'],
], '', '专题页', '品牌资料库', '中：推荐类词与导航页需区分', '补充分类推荐规则说明');
add('S', [
  ['翻墙机场', '/knowledge/airport-vpn/', '信息', '专题页', '已有知识内容', '高：与关联站 fanqiangjichang.blog 主题重合，本站只做解释'],
  ['翻墙机场推荐', '/recommend/', '商业调查', '专题页', '品牌资料库', '高：关联站主词，本站不作主攻'], ['机场翻墙推荐', '/recommend/', '商业调查', '专题页', '品牌资料库', '高：关联站主词'],
  ['机场推荐', '/recommend/', '商业调查', '专题页', '品牌资料库', '高：关联站主词'], ['机场梯子', '/knowledge/airport-vpn/', '信息'], ['VPN机场推荐', '/recommend/', '商业调查'],
  ['便宜梯子', '/budget/', '商业调查'], ['稳定梯子', '/articles/judge-stability/', '信息', '文章', '需要长期测速记录'], ['高性价比梯子', '/articles/value-ladder/', '商业调查'],
  ['大流量梯子', '/traffic/', '商业调查'], ['梯子套餐', '/pricing/', '商业调查'], ['梯子价格', '/pricing/', '商业调查'], ['梯子品牌', '/brands/', '导航'],
  ['梯子对比', '/compare/', '商业调查', '工具'], ['梯子选购', '/guides/', '商业调查'],
], '', '专题页', '品牌资料库');
add('A', [
  ['什么是翻墙', '/fanqiang/'], ['什么是梯子', '/ladder/'], ['什么是翻墙梯子', '/ladder/'], ['什么是梯子导航', '/navigation/'], ['翻墙是什么意思', '/articles/fanqiang-meaning/'],
  ['梯子是什么意思', '/articles/magic-ladder-terms/'], ['梯子和VPN有什么区别', '/knowledge/airport-vpn/'], ['梯子和机场有什么区别', '/knowledge/airport-vpn/'], ['网络代理是什么', '/knowledge/network-proxy/'],
  ['科学上网是什么意思', '/articles/magic-ladder-terms/'], ['翻墙梯子的原理', '/knowledge/network-proxy/'], ['梯子网络线路', '/network/'], ['梯子网络延迟', '/speedtest/'], ['梯子稳定性', '/articles/judge-stability/'],
  ['梯子节点是什么', '/network/'], ['梯子流量是什么', '/network/'], ['梯子节点倍率', '/network/'], ['梯子服务安全性', '/articles/privacy-consumer-risks/'], ['梯子隐私保护', '/articles/privacy-consumer-risks/'], ['梯子消费风险', '/risk-watch/'],
], '信息', '知识专题');

// 051–100 梯子导航与品牌查询
add('B', [
  ['梯子导航网站', '/navigation/'], ['梯子导航怎么选', '/articles/choose-ladder-navigation/'], ['梯子导航推荐', '/navigation/'], ['翻墙梯子大全', '/brands/'], ['梯子品牌大全', '/brands/'],
  ['梯子品牌排行', '/recommend/', '商业调查', '专题页', '品牌资料库', '中：本站不做测试排名，需在页面说明'], ['梯子品牌有哪些', '/brands/'], ['翻墙梯子品牌', '/brands/'], ['梯子官网', '/official-verification/'], ['梯子官网入口', '/official-verification/'],
  ['梯子官网真假', '/official-verification/'], ['梯子品牌查询', '/navigation/'], ['梯子资料库', '/brands/'], ['机场品牌大全', '/brands/', '导航', '列表页', '品牌资料库', '中：关联站主题'], ['梯子分类', '/navigation/'],
  ['梯子筛选', '/navigation/'], ['梯子搜索', '/navigation/'], ['梯子品牌对比', '/compare/'], ['梯子对比工具', '/compare/'], ['梯子品牌怎么选', '/articles/choose-ladder-navigation/'],
  ['梯子品牌资料', '/articles/read-navigation-data/'], ['梯子推荐依据', '/recommend/'], ['梯子推荐标准', '/articles/choose-ladder-navigation/'], ['新手梯子推荐', '/guides/beginners/'], ['新手梯子', '/guides/beginners/'],
  ['新手翻墙', '/guides/beginners/'], ['翻墙入门', '/guides/beginners/'], ['梯子入门', '/guides/beginners/'], ['梯子怎么选', '/guides/'], ['翻墙梯子怎么选', '/guides/'],
  ['梯子官方客户端', '/articles/read-navigation-data/'], ['梯子订阅链接', '/articles/read-navigation-data/'], ['梯子第三方客户端', '/compare/'], ['梯子客户端支持', '/compare/'], ['梯子IEPL', '/network/'],
  ['梯子IPLC', '/network/'], ['IEPL专线梯子', '/network/'], ['IPLC专线梯子', '/network/'], ['BGP梯子', '/network/'], ['专线梯子', '/network/'],
  ['梯子推广链接', '/disclosure/'], ['梯子优惠码', '/articles/read-navigation-data/'], ['梯子邀请码', '/disclosure/'], ['梯子品牌介绍', '/brands/'], ['梯子品牌评价', '/methodology/', '信息', '编辑标准', '不虚构评价', '中：不能生成用户评价'],
  ['梯子资料核查', '/methodology/'], ['梯子推荐榜', '/recommend/', '商业调查', '专题页', '品牌资料库', '中：说明非测试排名'], ['可靠梯子', '/articles/judge-stability/'], ['梯子导航站', '/navigation/'], ['梯子导航中心', '/navigation/'],
], '导航/商业调查', '导航相关页', '品牌资料库');

// 101–150 套餐价格与消费者决策
add('B', [
  ['梯子多少钱', '/pricing/'], ['翻墙梯子多少钱', '/pricing/'], ['梯子一个月多少钱', '/pricing/'], ['梯子年付', '/articles/monthly-vs-yearly/'], ['梯子月付', '/articles/monthly-vs-yearly/'],
  ['梯子月付和年付', '/articles/monthly-vs-yearly/'], ['梯子年付折月', '/tools/'], ['梯子每GB价格', '/articles/value-ladder/'], ['梯子流量价格', '/pricing/'], ['梯子流量包', '/traffic/'],
  ['不限时流量包', '/traffic/'], ['梯子年付小包', '/budget/'], ['便宜梯子推荐', '/budget/'], ['低价梯子', '/budget/'], ['平价梯子', '/budget/'],
  ['学生梯子', '/budget/'], ['梯子性价比', '/articles/value-ladder/'], ['性价比梯子推荐', '/articles/value-ladder/'], ['大流量梯子推荐', '/traffic/'], ['1000G梯子', '/traffic/'],
  ['1T流量梯子', '/traffic/'], ['梯子流量够用吗', '/tools/'], ['梯子流量计算', '/tools/'], ['梯子套餐计算器', '/tools/', '工具', '工具'], ['梯子成本计算', '/tools/', '工具', '工具'],
  ['梯子套餐对比', '/compare/'], ['梯子价格对比', '/pricing/'], ['梯子价格表', '/pricing/'], ['梯子季付', '/articles/monthly-vs-yearly/'], ['梯子半年付', '/articles/monthly-vs-yearly/'],
  ['梯子长期订阅', '/articles/monthly-vs-yearly/'], ['梯子续费', '/articles/monthly-vs-yearly/'], ['梯子退款', '/risk-watch/'], ['梯子能退款吗', '/risk-watch/'], ['梯子试用', '/risk-watch/'],
  ['梯子免费试用', '/risk-watch/', '信息', '专题页', '品牌资料库', '中：多数品牌资料写明无免费试用'], ['梯子付款方式', '/risk-watch/'], ['梯子支付宝', '/risk-watch/'], ['梯子购买前注意', '/articles/pre-purchase-checklist/'], ['梯子购买清单', '/articles/pre-purchase-checklist/'],
  ['买梯子注意什么', '/articles/pre-purchase-checklist/'], ['梯子不限设备', '/compare/'], ['梯子设备数', '/compare/'], ['梯子定制线路', '/traffic/'], ['独享梯子', '/traffic/'],
  ['梯子优惠', '/articles/read-navigation-data/'], ['梯子折扣码', '/articles/read-navigation-data/'], ['梯子价格差异', '/pricing/'], ['为什么梯子价格不同', '/pricing/'], ['梯子贵和便宜区别', '/budget/'],
], '商业调查', '价格研究页', '品牌资料库');

// 151–200 网络知识与测速研究
add('B', [
  ['梯子测速', '/speedtest/'], ['梯子测速怎么看', '/speedtest/'], ['梯子延迟', '/speedtest/'], ['梯子延迟高', '/articles/why-speedtest-varies/'], ['梯子ping值', '/speedtest/'],
  ['梯子抖动', '/speedtest/'], ['梯子丢包', '/speedtest/'], ['梯子丢包率', '/speedtest/'], ['梯子下载速度', '/speedtest/'], ['梯子上传速度', '/speedtest/'],
  ['梯子晚高峰', '/articles/why-speedtest-varies/'], ['梯子晚高峰卡顿', '/articles/why-speedtest-varies/'], ['梯子测速结果不同', '/articles/why-speedtest-varies/'], ['梯子速度慢', '/articles/why-speedtest-varies/'], ['梯子稳定吗', '/articles/judge-stability/'],
  ['怎么判断梯子稳定', '/articles/judge-stability/'], ['梯子响应率', '/speedtest/'], ['梯子超时', '/speedtest/'], ['TLS延迟', '/speedtest/'], ['节点延迟', '/speedtest/'],
  ['香港节点延迟', '/speedtest/', '信息', '测速档案', '站长测速'], ['日本节点延迟', '/speedtest/', '信息', '测速档案', '站长测速'], ['新加坡节点延迟', '/speedtest/', '信息', '测速档案', '站长测速'], ['台湾节点延迟', '/speedtest/', '信息', '测速档案', '站长测速'], ['美国节点延迟', '/speedtest/', '信息', '测速档案', '站长测速'],
  ['梯子节点地区', '/network/'], ['梯子节点数量', '/network/'], ['节点越多越好吗', '/network/'], ['梯子出口IP', '/network/'], ['原生IP梯子', '/network/'],
  ['梯子线路类型', '/network/'], ['IEPL是什么', '/network/'], ['IPLC是什么', '/network/'], ['中转线路', '/network/'], ['直连线路', '/network/'],
  ['梯子协议', '/network/'], ['VLESS协议', '/network/'], ['Shadowsocks是什么', '/knowledge/network-proxy/'], ['Trojan协议', '/network/'], ['梯子倍率是什么', '/network/'],
  ['梯子流量重置', '/network/'], ['梯子流量结转', '/network/'], ['IPCheck测速', '/speedtest/'], ['Cloudflare测速', '/speedtest/'], ['测速机器人', '/articles/why-speedtest-varies/'],
  ['梯子测速档案', '/speedtest/'], ['梯子实测', '/speedtest/'], ['梯子测速图', '/speedtest/'], ['网络环境差异', '/articles/why-access-differs/'], ['不同地区网络访问', '/articles/why-access-differs/'],
], '信息', '知识/测速页', '站长测速与知识内容');

// 201–250 设备兼容性与常见问题
add('C', [
  ['梯子支持哪些设备', '/compare/'], ['梯子Windows', '/compare/'], ['梯子Mac', '/compare/'], ['梯子iOS', '/compare/'], ['梯子安卓', '/compare/'],
  ['梯子Linux', '/navigation/'], ['梯子路由器', '/navigation/'], ['软路由梯子', '/navigation/'], ['电视盒子梯子', '/compare/'], ['梯子多设备', '/compare/'],
  ['梯子同时在线', '/compare/'], ['梯子客户端', '/articles/read-navigation-data/'], ['梯子Clash', '/compare/', '信息', '对比工具', '品牌资料库', '低', '只说明订阅政策，不写配置教程'], ['梯子小火箭', '/compare/', '信息', '对比工具', '品牌资料库', '低', '只说明订阅政策，不写配置教程'], ['梯子订阅不能用', '/faq/'],
  ['梯子常见问题', '/faq/'], ['翻墙常见问题', '/faq/'], ['梯子FAQ', '/faq/'], ['梯子是什么原理', '/knowledge/network-proxy/'], ['翻墙合法吗', '/fanqiang/', '信息', '专题页', '需审慎表述', '中：只提醒遵守所在地法律，不作法律意见'],
  ['翻墙安全吗', '/articles/privacy-consumer-risks/'], ['梯子会泄露隐私吗', '/articles/privacy-consumer-risks/'], ['梯子日志', '/articles/privacy-consumer-risks/'], ['梯子跑路', '/risk-watch/'], ['梯子跑路怎么办', '/risk-watch/'],
  ['梯子售后', '/risk-watch/'], ['梯子客服', '/risk-watch/'], ['梯子工单', '/risk-watch/'], ['梯子AI', '/brands/', '信息', '列表页', '品牌资料库', '中：可用性为品牌说明'], ['梯子ChatGPT', '/brands/', '信息', '列表页', '品牌资料库', '中：不保证可用性'],
  ['梯子Netflix', '/brands/', '信息', '列表页', '品牌资料库', '中：不保证解锁'], ['梯子YouTube', '/brands/', '信息', '列表页', '品牌资料库', '中：不保证解锁'], ['梯子TikTok', '/brands/', '信息', '列表页', '品牌资料库', '中：不保证可用性'], ['梯子流媒体解锁', '/network/'], ['梯子看视频流量', '/tools/'],
  ['梯子一个月用多少流量', '/tools/'], ['翻墙流量', '/tools/'], ['梯子和代理区别', '/knowledge/network-proxy/'], ['梯子和加速器区别', '/knowledge/airport-vpn/'], ['机场是什么意思', '/knowledge/airport-vpn/'],
  ['机场和VPN区别', '/knowledge/airport-vpn/'], ['翻墙术语', '/articles/magic-ladder-terms/'], ['梯子术语', '/articles/magic-ladder-terms/'], ['墙是什么意思', '/articles/fanqiang-meaning/'], ['翻墙一词由来', '/articles/fanqiang-meaning/'],
  ['魔法上网', '/articles/magic-ladder-terms/'], ['科学上网', '/articles/magic-ladder-terms/'], ['翻墙知识', '/knowledge/'], ['梯子知识', '/knowledge/'], ['梯子百科', '/knowledge/'],
], '信息', '知识/FAQ', '已有知识内容');

// 251–300 品牌长尾与消费风险
const brandRows = [];
for (const b of brands) {
  const n = b.name.replace(/（.*）/, '');
  brandRows.push([`${n}怎么样`, `/brands/${b.slug}/`, '商业调查', '品牌资料页', '品牌资料库', '中：品牌词需与品牌官网区分', '品牌资料更新后同步复核']);
  brandRows.push([`${n}套餐价格`, `/brands/${b.slug}/`, '商业调查', '品牌资料页', '品牌资料库', '低', '价格变化时更新资料库并重新构建']);
}
add('C', brandRows, '商业调查', '品牌资料页', '品牌资料库');
add('C', [
  ['梯子诈骗', '/risk-watch/'], ['假梯子官网', '/official-verification/'], ['梯子钓鱼网站', '/official-verification/'], ['梯子1折码', '/official-verification/'], ['梯子9.9', '/official-verification/'],
  ['梯子长期订阅风险', '/risk-watch/'], ['梯子消费维权', '/risk-watch/'], ['梯子消费陷阱', '/risk-watch/'], ['梯子订阅外泄', '/articles/privacy-consumer-risks/'], ['梯子账号安全', '/articles/privacy-consumer-risks/'],
  ['梯子推广返利', '/disclosure/'], ['梯子导航可信吗', '/methodology/'],
], '信息', '风险观察页', '品牌资料库', '低', '持续收集品牌防骗提醒并注明来源');

if (K.length !== 300) { console.error(`[keywords] 关键词数量为 ${K.length}，应为 300`); process.exit(1); }
const esc = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const head = ['编号', '关键词', '搜索意图', '优先级', '目标URL', '页面类型', '内容状态', '资料需求', '冲突风险', '后续优化方向'];
const lines = [head.join(',')];
K.forEach((k, i) => {
  const [kw, intent, prio, url, type, need, risk, next] = k;
  lines.push([String(i + 1).padStart(3, '0'), kw, intent, prio, url, type, exists(url), need, risk, next].map(esc).join(','));
});
fs.writeFileSync(path.join(process.cwd(), 'docs/seo-keyword-map.csv'), '﻿' + lines.join('\n') + '\n');
const dupes = K.map((k) => k[0]).filter((k, i, a) => a.indexOf(k) !== i);
console.log(`[keywords] 写入 300 个关键词；重复 ${dupes.length} 个${dupes.length ? '：' + dupes.join('、') : ''}`);
