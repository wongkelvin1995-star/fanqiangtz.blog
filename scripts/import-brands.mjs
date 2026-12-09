#!/usr/bin/env node
/**
 * 品牌资料导入：data-source/brands/*.md（原始资料，只读）→ src/data/generated/brands.json
 * 同时输出 docs/navigation-data-report.md（缺失字段、冲突、敏感信息检查）。
 *
 * 规则：不修改原始事实；缺失字段保持缺失（页面显示“暂无资料/待核查”）；
 * 不自动标记为已核实（全部为 provider-claimed：品牌方提供、站长整理）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'data-source', 'brands');
const OUT = path.join(ROOT, 'src', 'data', 'generated', 'brands.json');
const REPORT = path.join(ROOT, 'docs', 'navigation-data-report.md');
const map = JSON.parse(fs.readFileSync(path.join(SRC, 'brand-map.json'), 'utf8')).brands;
// 站长核实的官网地址（单独维护，优先于资料库 MD 中的“官网”字段）
const OFFICIAL_FILE = path.join(SRC, 'official-sites.json');
const officialSites = fs.existsSync(OFFICIAL_FILE) ? JSON.parse(fs.readFileSync(OFFICIAL_FILE, 'utf8')) : { sites: {} };

const SENSITIVE = [
  { name: '订阅 token', re: /[?&](token|sub|subscribe)=[A-Za-z0-9_-]{8,}/i },
  { name: '订阅接口', re: /\/api\/v\d\/client\/subscribe/i },
  { name: '节点分享链接', re: /\b(ss|ssr|vmess|vless|trojan|hysteria2?|tuic):\/\/\S+/i },
  { name: '密码', re: /(password|密码)\s*[:：=]\s*\S+/i },
];
const CYCLE_KEYS = ['月付', '季付', '半年付', '年付', '两年付', '三年付'];
const CYCLE_MONTHS = { 月付: 1, 季付: 3, 半年付: 6, 年付: 12, 两年付: 24, 三年付: 36 };

const num = (s) => (s == null ? undefined : Number(String(s).replace(/[^\d.]/g, '')));
const kv = (line) => {
  const m = line.match(/^\s*([^：:]{1,14}?)\s*[：:]\s*(.*)$/);
  return m ? [m[1].trim(), m[2].trim()] : null;
};
const splitList = (s) => (s ? s.split(/[、,，;；]/).map((x) => x.trim()).filter(Boolean) : []);

function parseTraffic(gb, unit) {
  const n = Number(gb);
  return unit === 'TB' ? Math.round(n * 1000) : n;
}

function parseCollection(text, file) {
  const lines = text.split(/\r?\n/);
  const updated = (text.match(/更新日期[：:]\s*(\d{4}-\d{2}-\d{2})/) || [])[1];
  // 索引表：机场 → 推广链接、序号
  const index = {};
  for (const l of lines) {
    const m = l.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(https?:\/\/\S+?)\s*\|$/);
    if (m) index[m[2]] = { order: Number(m[1]), url: m[3] };
  }
  // 品牌块
  const heads = [];
  for (let i = 0; i < lines.length - 1; i++) {
    if (/^={6,}/.test(lines[i + 1]) && /品牌资料\s*$/.test(lines[i])) heads.push(i);
  }
  const appendix = lines.findIndex((l) => /^#\s*宽带节点实测图/.test(l));
  const blocks = heads.map((h, k) => ({
    head: lines[h],
    body: lines.slice(h + 2, k + 1 < heads.length ? heads[k + 1] : appendix > h ? appendix : lines.length),
  }));
  return { updated, index, blocks, file };
}

function sectionize(body) {
  const sections = { _intro: [] };
  let cur = '_intro';
  for (let i = 0; i < body.length; i++) {
    const l = body[i];
    const m = l.match(/^([一二三四五六七八九十]+)、(.+)$/);
    if (m && /^-{6,}/.test(body[i + 1] || '')) {
      cur = m[2].trim();
      sections[cur] = [];
      i++;
      continue;
    }
    sections[cur].push(l);
  }
  return sections;
}

function parsePlans(lines, issues) {
  const out = { cyclic: [], longCycle: [], mini: [], packs: [], custom: [] };
  let group = null;
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const header = raw.match(/^(\S.*?)[：:]\s*$/);
    if (header && !/^\s/.test(raw)) {
      const h = header[1];
      group = /周期套餐/.test(h) ? 'cyclic' : /长周期/.test(h) ? 'longCycle' : /年付/.test(h) ? 'mini' : /不限时/.test(h) ? 'packs' : /独享|定制/.test(h) ? 'custom' : 'other';
      continue;
    }
    const l = raw.trim();
    if (group === 'longCycle' || group === 'other') { out.longCycle.push(l); continue; }
    if (group === 'cyclic') {
      const m = l.match(/^(.+?)[：:]\s*([\d.]+)\s*(GB|TB)\/月，(.+)$/);
      if (!m) { issues.push(`无法解析的周期套餐行：${l}`); continue; }
      const prices = {};
      let note;
      const rest = m[4].replace(/（(.+?)）\s*$/, (_, n) => { note = n; return ''; });
      for (const part of rest.split('｜')) {
        const p = part.match(/(月付|季付|半年付|年付|两年付|三年付)\s*¥([\d.]+)/);
        if (p) prices[p[1]] = Number(p[2]);
        else {
          const s = part.match(/¥([\d.]+)\/月/);
          if (s) prices['月付'] = Number(s[1]);
        }
      }
      if (!Object.keys(prices).length) issues.push(`周期套餐「${m[1]}」未识别到价格`);
      out.cyclic.push({ name: m[1].trim(), gbPerMonth: parseTraffic(m[2], m[3]), prices, ...(note && { note }) });
      continue;
    }
    if (group === 'mini') {
      const m = l.match(/^(.+?)[：:]\s*([\d.]+)\s*GB\/月，¥([\d.]+)\/年(?:（(.+)）)?/);
      if (m) out.mini.push({ name: m[1].trim(), gbPerMonth: Number(m[2]), yearPrice: Number(m[3]), ...(m[4] && { note: m[4] }) });
      else issues.push(`无法解析的年付小包行：${l}`);
      continue;
    }
    if (group === 'packs') {
      const m = l.match(/^(.+?)[：:]\s*([\d.]+)\s*GB，¥([\d.]+)(?:（(.+)）)?/);
      if (m) out.packs.push({ name: m[1].trim(), gb: Number(m[2]), price: Number(m[3]), ...(m[4] && { note: m[4] }) });
      else issues.push(`无法解析的流量包行：${l}`);
      continue;
    }
    if (group === 'custom') {
      const m = l.match(/^(.+?)[：:]\s*(?:([\d.]+)\s*GB\/月，)?(?:流量按需定制，)?¥([\d.]+)\/月[，,]?\s*(?:（(.+)）)?(.*)$/);
      if (m) out.custom.push({ name: m[1].trim(), ...(m[2] && { gbPerMonth: Number(m[2]) }), monthPrice: Number(m[3]), note: [m[4], m[5]].filter((x) => x && x.trim()).join('；') || undefined });
      else issues.push(`无法解析的定制线路行：${l}`);
    }
  }
  return out;
}

function parseKV(lines) {
  const o = {};
  const extra = [];
  for (const l of lines) {
    if (!l.trim()) continue;
    const p = kv(l);
    if (p && !/^\s{2,}/.test(l) && p[1] !== '') {
      if (o[p[0]]) o[p[0]] += '；' + p[1];
      else o[p[0]] = p[1];
    } else extra.push(l.trim());
  }
  return { o, extra };
}

function parseTests(lines) {
  const tests = [];
  let cur = null;
  for (const l of lines) {
    if (!l.trim()) continue;
    const h = l.match(/^【(.+?)】\s*(.*)$/);
    if (h) {
      cur = { kind: h[1], header: h[2].trim(), lines: [] };
      cur.type = /宽带节点实测图/.test(h[1]) ? 'latency-chart' : /站长实测/.test(h[1]) ? 'owner-test' : /品牌方/.test(h[1]) ? 'provider-test' : 'other';
      tests.push(cur);
      continue;
    }
    if (cur) cur.lines.push(l.replace(/\s+$/, ''));
    else if (/待观察|待补充/.test(l)) tests.push({ type: 'pending', kind: '待观察', header: l.trim(), lines: [] });
  }
  for (const t of tests) {
    const dateM = (t.header.match(/(\d{4}-\d{2}-\d{2})/) || [])[1];
    t.date = dateM;
    if (t.type === 'latency-chart' && t.lines.some((x) => /待补充/.test(x))) t.pending = true;
  }
  return tests;
}

function thirdPartyLevel(s) {
  if (!s) return 'unknown';
  if (/不支持/.test(s)) return 'no';
  if (/不推荐/.test(s)) return 'discouraged';
  if (/客服/.test(s) && !/^支持/.test(s)) return 'ask';
  if (/支持/.test(s)) return 'yes';
  return 'unknown';
}
function subscriptionLevel(s) {
  if (!s) return 'unknown';
  if (/^提供|可用于/.test(s)) return 'yes';
  if (/不提供|不对外|不再提供/.test(s)) return 'no';
  if (/不推荐/.test(s)) return 'discouraged';
  if (/客服/.test(s)) return 'ask';
  if (/^支持/.test(s)) return 'yes';
  return 'unknown';
}

function main() {
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
  const brands = [];
  const report = { files: [], brandIssues: {}, global: [] };
  for (const file of files) {
    const text = fs.readFileSync(path.join(SRC, file), 'utf8');
    const sens = SENSITIVE.filter((s) => s.re.test(text)).map((s) => s.name);
    report.files.push({ file, sensitive: sens });
    if (sens.length) { report.global.push(`${file} 含疑似敏感信息（${sens.join('、')}），已整体跳过`); continue; }
    const col = parseCollection(text, file);
    report.declared = (text.match(/推荐机场资料库（(\d+)\s*家）/) || [])[1];
    for (const b of col.blocks) {
      const issues = [];
      const sec = sectionize(b.body);
      const basic = parseKV(sec['基本信息'] || []).o;
      const name = basic['中文名'] || b.head.replace(/（.*$|\s*品牌资料$/g, '').trim();
      const cfg = map[name];
      if (!cfg) { report.global.push(`未在 brand-map.json 中配置 slug：${name}`); continue; }
      const lineSec = parseKV(sec['线路与节点'] || []);
      const plans = parsePlans(sec['套餐与价格'] || [], issues);
      const traffic = (sec['流量规则'] || []).map((x) => x.trim()).filter(Boolean);
      const dev = parseKV(sec['设备与客户端'] || []).o;
      const media = parseKV(sec['流媒体与 AI'] || []);
      const coupon = parseKV(sec['优惠码'] || []).o;
      const svc = parseKV(sec['客服与防骗'] || []);
      const steps = (sec['购买流程'] || []).map((x) => x.trim()).filter((x) => /^\d+\./.test(x)).map((x) => x.replace(/^\d+\.\s*/, ''));
      const tests = parseTests(sec['节点测速与实测'] || []);
      const idx = col.index[name] || col.index[Object.keys(col.index).find((k) => k.startsWith(name))];
      const affiliateUrl = basic['推广链接'] || idx?.url;
      if (idx && basic['推广链接'] && idx.url !== basic['推广链接']) issues.push('索引表推广链接与品牌正文推广链接不一致');
      const mdOfficial = (basic['官网'] || '').trim();
      const ownerOfficial = officialSites.sites[cfg.slug];
      const official = ownerOfficial || mdOfficial;
      if (ownerOfficial && mdOfficial && new URL(ownerOfficial).hostname !== new URL(mdOfficial).hostname) issues.push(`站长核实官网 ${ownerOfficial} 与资料库官网 ${mdOfficial} 域名不同（以站长核实为准）`);
      if (ownerOfficial && affiliateUrl && new URL(ownerOfficial).hostname === new URL(affiliateUrl).hostname) issues.push('官网域名与推广链接域名相同，请确认');

      // 节点
      const regionCounts = [];
      const rc = lineSec.o['各地区节点数'];
      if (rc) for (const part of rc.replace(/（[^）]*）/g, '').split('、')) {
        const m = part.match(/^\s*(\S+?)\s*(\d+)/);
        if (m) regionCounts.push({ region: m[1], count: Number(m[2]) });
      }
      const nodeText = lineSec.o['节点地区'] || '';
      const nodeCountM = nodeText.match(/共\s*(?:\d+\s*个地区，)?\s*(\d+)\s*(\+?)\s*个节点/) || nodeText.match(/(\d+)\s*(\+?)\s*个节点/);
      const nodeCount = nodeCountM ? Number(nodeCountM[1]) : undefined;
      const nodeCountPlus = !!(nodeCountM && nodeCountM[2]);
      const regions = splitList(nodeText.split('，')[0].replace(/等$/, '').replace(/（.*?）/g, ''));
      const sumRC = regionCounts.reduce((a, r) => a + r.count, 0);
      if (nodeCount && regionCounts.length && (nodeCountPlus ? sumRC < nodeCount : sumRC !== nodeCount)) issues.push(`节点总数 ${nodeCount} 与各地区节点数合计 ${sumRC} 不一致`);
      if (regionCounts.length && regions.length > regionCounts.length) issues.push(`节点地区列出 ${regions.length} 个，但各地区节点数只列出 ${regionCounts.length} 个地区`);
      let lineType = lineSec.o['线路类型'] || lineSec.o['线路类型（按套餐档位）'];
      if (!lineType && lineSec.o['各地区线路类型']) lineType = undefined;
      const lineDetail = lineSec.extra.filter((x) => !/^一共/.test(x));

      // 长周期折扣一致性检查（只报告，不修改数据）
      const disc = {};
      for (const l of plans.longCycle) {
        for (const m of l.matchAll(/(季付|半年付|年付|两年付|三年付)\s*(\d{1,2})\s*折/g)) disc[m[1]] = Number(m[2].length === 1 ? m[2] + '0' : m[2]) / 100;
      }
      for (const p of plans.cyclic) {
        const mo = p.prices['月付'];
        if (!mo) continue;
        for (const [k, d] of Object.entries(disc)) {
          const v = p.prices[k];
          if (v === undefined) continue;
          const exp = +(mo * CYCLE_MONTHS[k] * d).toFixed(2);
          if (Math.abs(exp - v) > 1) issues.push(`价格核对：「${p.name}」${k} 标价 ¥${v}，按“${k} ${d * 10} 折”推算应为 ¥${exp}（仅提示，以官方结算页为准）`);
        }
      }
      // 套餐重名冲突
      const seen = new Set();
      for (const p of plans.cyclic) { if (seen.has(p.name)) issues.push(`套餐重名：${p.name}`); seen.add(p.name); }

      // 派生指标（只用资料中出现的价格计算）
      // 限时开放的活动套餐不参与“月付起”等头条指标（仍在套餐表中展示）
      const monthly = plans.cyclic.filter((p) => p.prices['月付'] !== undefined && !/限时/.test(p.note || ''));
      const minMonthly = monthly.length ? Math.min(...monthly.map((p) => p.prices['月付'])) : undefined;
      const entry = monthly.find((p) => p.prices['月付'] === minMonthly);
      const maxGB = plans.cyclic.length ? Math.max(...plans.cyclic.map((p) => p.gbPerMonth)) : undefined;
      const cycles = CYCLE_KEYS.filter((k) => plans.cyclic.some((p) => p.prices[k] !== undefined));
      const yearlyPerGB = plans.cyclic.filter((p) => p.prices['年付']).map((p) => p.prices['年付'] / 12 / p.gbPerMonth);
      const monthlyPerGB = monthly.map((p) => p.prices['月付'] / p.gbPerMonth);
      const platforms = splitList((dev['支持系统'] || '').replace(/（[^）]*）/g, '')).map((x) => x.replace(/\s*\d.*及以上/, '').trim());
      const devicesUnlimited = /不限/.test(dev['设备数'] || '');
      const latencyTests = tests.filter((t) => t.type === 'latency-chart' && !t.pending);

      const brand = {
        slug: cfg.slug,
        order: idx?.order ?? 99,
        name,
        mono: cfg.mono,
        englishName: basic['英文名'] || basic['英文品牌'] || undefined,
        aliases: [...splitList(basic['别名']), ...(cfg.aliases || [])],
        founded: basic['成立时间'],
        positioning: basic['品牌定位'],
        providerAdvantage: basic['最大优势'] || undefined,
        providerAudience: basic['适合人群'] || undefined,
        affiliateUrl,
        officialUrl: official || undefined,
        officialUrlStatus: ownerOfficial ? 'owner-verified' : official ? 'provider-claimed' : 'missing',
        officialVerifiedAt: ownerOfficial ? officialSites.verifiedAt : undefined,
        nodes: { text: nodeText, count: nodeCount, countPlus: nodeCountPlus, regions, regionCounts, lineType, lineDetail, protocol: lineSec.o['协议'], multiplier: lineSec.o['倍率'] },
        plans,
        trafficRules: traffic,
        devices: {
          deviceText: dev['设备数'], unlimited: devicesUnlimited, platforms, usage: dev['使用方式'],
          // 2026-12-08 版资料把“订阅链接”改为“订阅链接获取”（多为联系客服获取），并新增“可导入 Clash”
          subscription: dev['订阅链接'] ?? dev['订阅链接获取'], subscriptionLevel: subscriptionLevel(dev['订阅链接'] ?? dev['订阅链接获取']),
          clash: dev['可导入 Clash'],
          thirdParty: dev['第三方客户端'], thirdPartyLevel: thirdPartyLevel(dev['第三方客户端']),
          download: dev['下载渠道'], other: dev['电视盒子、软路由等其他设备'],
        },
        media: { streaming: splitList(media.o['流媒体']), ai: splitList(media.o['AI 工具']), crossBorder: media.o['跨境 / 社交'], notes: [...Object.entries(media.o).filter(([k]) => !['流媒体', 'AI 工具', '跨境 / 社交', '说明'].includes(k)).map(([k, v]) => `${k}：${v}`), ...media.extra.filter((x) => !/^解锁/.test(x))], disclaimer: media.o['说明'] },
        coupon: coupon['优惠码'] ? { code: coupon['优惠码'], discount: coupon['折扣'], applies: coupon['适用套餐'], excludes: coupon['不适用'], limit: coupon['使用限制'] } : undefined,
        service: { channels: svc.o['客服渠道'], hours: svc.o['客服时间'], refund: svc.o['退款'], trial: svc.o['试用'], payment: svc.o['付款方式'], antiFraud: svc.o['防骗提醒'], other: svc.extra },
        steps,
        tests,
        derived: {
          minMonthly, entryGB: entry?.gbPerMonth, maxGB, cycles,
          hasHalfYear: cycles.includes('半年付'),
          bestYearlyPerGB: yearlyPerGB.length ? +Math.min(...yearlyPerGB).toFixed(3) : undefined,
          bestMonthlyPerGB: monthlyPerGB.length ? +Math.min(...monthlyPerGB).toFixed(3) : undefined,
          miniYear: plans.mini.length ? Math.min(...plans.mini.map((m) => m.yearPrice)) : undefined,
          hasPacks: plans.packs.length > 0,
          hasCustom: plans.custom.length > 0,
          hasLatencyChart: latencyTests.length > 0,
          hasOwnerTest: tests.some((t) => t.type === 'owner-test'),
          hasProviderTest: tests.some((t) => t.type === 'provider-test'),
          regionCount: regions.length,
        },
        verificationStatus: 'provider-claimed',
        checkedAt: col.updated,
        sources: [`data-source/brands/${file}（品牌资料库，更新日期 ${col.updated}）`],
      };
      const missing = [];
      if (!brand.officialUrl) missing.push('官网地址（资料未提供）');
      if (!brand.service.refund) missing.push('退款政策');
      if (!brand.service.payment) missing.push('付款方式');
      if (!brand.service.channels) missing.push('客服渠道');
      if (!brand.nodes.protocol) missing.push('协议');
      if (!brand.nodes.multiplier) missing.push('倍率');
      if (!brand.coupon?.discount && brand.coupon) missing.push('优惠码折扣幅度');
      if (!monthly.length) missing.push('月付价格');
      if (!tests.length || tests.every((t) => t.type === 'pending' || t.pending)) missing.push('测速资料');
      brand.missing = missing;
      brand.issues = issues;
      brands.push(brand);
      report.brandIssues[name] = { issues, missing, slug: cfg.slug };
    }
  }
  // 重复品牌检测
  const names = new Map();
  for (const b of brands) for (const n of [b.name, b.englishName, ...b.aliases].filter(Boolean)) {
    const k = n.toLowerCase().replace(/\s/g, '');
    if (names.has(k) && names.get(k) !== b.slug) report.global.push(`品牌名/别名重复：${n}（${names.get(k)} 与 ${b.slug}）`);
    names.set(k, b.slug);
  }
  brands.sort((a, b) => a.order - b.order);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(brands, null, 2) + '\n');
  writeReport(brands, report);
  console.log(`[import-brands] ${files.length} 个 MD，导入 ${brands.length} 个品牌；全局问题 ${report.global.length} 条。`);
}

function writeReport(brands, report) {
  const L = [];
  L.push('# 梯子导航数据报告（navigation-data-report）', '');
  L.push(`> 由 \`scripts/import-brands.mjs\` 在每次构建前自动生成。生成时间：${new Date().toISOString().slice(0, 10)}`, '');
  L.push('## 一、导入概况', '');
  L.push(`- 原始资料：${report.files.map((f) => '`data-source/brands/' + f.file + '`').join('、')}（原文件只读保留，未修改）`);
  L.push(`- 资料声明品牌数：${report.declared ?? '未声明'} 家；实际解析品牌数：**${brands.length}** 家`);
  L.push(`- 敏感信息扫描（订阅 token、节点分享链接、密码）：${report.files.every((f) => !f.sensitive.length) ? '未发现' : '发现问题，见下'}`);
  L.push('- 核查状态：全部为 `provider-claimed`（品牌方提供、站长整理）。本站未将任何品牌标记为“已独立核实”。');
  const ownerV = brands.filter((b) => b.officialUrlStatus === 'owner-verified').map((b) => b.name);
  const provider = brands.filter((b) => b.officialUrlStatus === 'provider-claimed').map((b) => b.name);
  L.push('- 链接性质：资料中的品牌链接均为推广链接（带邀请码），前台一律标注“推广链接”并使用 `rel="sponsored nofollow noopener"`。');
  L.push(`- 官网地址：站长核实（\`data-source/brands/official-sites.json\`，${officialSites.verifiedAt ?? '—'}）${ownerV.length} 家：${ownerV.join('、') || '无'}；仅资料库提供、未核实 ${provider.length} 家${provider.length ? '：' + provider.join('、') : ''}。官网链接不带邀请码，使用 \`rel="nofollow noopener"\`。`);
  L.push('- 品牌顺序（order）取自资料库索引表的“排名”列，是站长编辑推荐顺序，不是测试排名。', '');
  if (report.global.length) { L.push('### 全局问题', ''); for (const g of report.global) L.push(`- ⚠️ ${g}`); L.push(''); }
  L.push('## 二、品牌数据总表', '', '| 序 | 品牌 | slug | 月付起 | 入门流量 | 最高月流量 | 计费周期 | 设备 | 测速资料 |', '|---:|---|---|---:|---:|---:|---|---|---|');
  for (const b of brands) {
    const d = b.derived;
    const t = [d.hasLatencyChart && '延迟整理图', d.hasOwnerTest && '站长测速', d.hasProviderTest && '品牌方测速'].filter(Boolean).join('、') || '暂无';
    L.push(`| ${b.order} | ${b.name} | ${b.slug} | ${d.minMonthly != null ? '¥' + d.minMonthly : '—'} | ${d.entryGB ?? '—'} GB | ${d.maxGB ?? '—'} GB | ${d.cycles.join('/') || '—'} | ${b.devices.unlimited ? '不限' : b.devices.deviceText || '—'} | ${t} |`);
  }
  L.push('', '## 三、逐品牌检查（冲突与缺失）', '');
  for (const b of brands) {
    L.push(`### ${b.name}（${b.slug}）`, '');
    if (!b.issues.length && !b.missing.length) L.push('- ✅ 无问题');
    for (const i of b.issues) L.push(`- ⚠️ ${i}`);
    if (b.missing.length) L.push(`- 待补充：${b.missing.join('、')}`);
    L.push('');
  }
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, L.join('\n'));
}

main();
