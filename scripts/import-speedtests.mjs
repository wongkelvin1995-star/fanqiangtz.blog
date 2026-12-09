#!/usr/bin/env node
/**
 * 测速档案导入：读取 brands.json 中【宽带节点实测图】记录 + data-source/speedtests/manifest.json 图片映射
 * → src/data/generated/speedtests.json，并输出 docs/speedtest-audit.md。
 * 只解析资料中出现的数值；图片未显示的指标（下载、上传、抖动、丢包）一律为 null。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/brands.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-source/speedtests/manifest.json'), 'utf8')).images;
const notesDir = path.join(ROOT, 'src/content/speedtests');
const OUT = path.join(ROOT, 'src/data/generated/speedtests.json');
const AUDIT = path.join(ROOT, 'docs/speedtest-audit.md');

const field = (lines, key) => {
  const l = lines.find((x) => x.trim().startsWith(key + '：') || x.trim().startsWith(key + ':'));
  return l ? l.trim().slice(key.length + 1).trim() : undefined;
};

const records = [];
const audit = [];
for (const b of brands) {
  for (const t of b.tests.filter((x) => x.type === 'latency-chart')) {
    const tm = t.header.match(/北京时间\s*(\d{2}):(\d{2})[–-](\d{2}:\d{2})/);
    if (!tm) { audit.push({ brand: b.name, id: '-', problems: ['无法识别测试时段'] }); continue; }
    const id = `${b.slug}-${tm[1]}${tm[2]}`;
    const problems = [];
    if (t.pending) {
      audit.push({ brand: b.name, id, problems: ['实测数据待补充（站长原图未提供），不生成档案页'] });
      continue;
    }
    const dates = [...t.header.matchAll(/(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
    const nodeLine = field(t.lines, '节点') || '';
    const total = Number((nodeLine.match(/(\d+)\s*个/) || [])[1]);
    const allOk = /全部(有效)?响应/.test(nodeLine);
    const responded = allOk ? total : Number((nodeLine.match(/响应\s*(\d+)\s*个/) || [])[1]);
    const toM = nodeLine.match(/超时\s*(\d+)\s*个（(.+?)）/);
    const timeouts = toM ? Number(toM[1]) : allOk ? 0 : total - responded;
    const timeoutNodes = toM ? toM[2].split('、').map((s) => s.trim()) : [];
    const rateM = nodeLine.match(/响应率\s*([\d.]+)%/) || nodeLine.match(/（([\d.]+)%）/);
    const rate = rateM ? Number(rateM[1]) : undefined;
    const avg = Number((nodeLine.match(/平均延迟\s*([\d.]+)\s*ms/) || [])[1]);
    const min = Number((nodeLine.match(/最低\s*([\d.]+)\s*ms/) || [])[1]);
    const max = Number((nodeLine.match(/最高\s*([\d.]+)\s*ms/) || [])[1]);
    const regions = [];
    for (const l of t.lines) {
      const m = l.match(/^\s+(\S+?)（(\d+)\s*个(?:，(\d+)\s*个响应)?）[：:]\s*(.+)$/);
      if (!m) continue;
      const rest = m[4];
      const r = { region: m[1], nodes: Number(m[2]), responded: m[3] !== undefined ? Number(m[3]) : Number(m[2]) };
      const a = rest.match(/(?:平均\s*)?([\d.]+)\s*ms/);
      const rg = rest.match(/（([\d.]+)–([\d.]+)\s*ms）/);
      r.avg = a ? Number(a[1]) : null;
      r.min = rg ? Number(rg[1]) : r.avg;
      r.max = rg ? Number(rg[2]) : r.avg;
      if (/超时/.test(rest) && !a) r.timeoutOnly = true;
      regions.push(r);
    }
    // 一致性检查
    const sumNodes = regions.reduce((s, r) => s + r.nodes, 0);
    const sumResp = regions.reduce((s, r) => s + r.responded, 0);
    if (sumNodes !== total) problems.push(`各地区节点合计 ${sumNodes} ≠ 节点总数 ${total}`);
    if (sumResp !== responded) problems.push(`各地区响应合计 ${sumResp} ≠ 响应数 ${responded}`);
    if (rate !== undefined && Math.abs((responded / total) * 100 - rate) > 0.06) problems.push(`响应率 ${rate}% 与 ${responded}/${total} 计算值不符`);
    const valid = regions.filter((r) => r.avg != null);
    if (valid.length && Math.min(...valid.map((r) => r.min)) !== min) problems.push('全局最低延迟与地区最低值不一致');
    if (valid.length && Math.max(...valid.map((r) => r.max)) !== max) problems.push('全局最高延迟与地区最高值不一致');
    const weighted = valid.reduce((s, r) => s + r.avg * r.responded, 0) / valid.reduce((s, r) => s + r.responded, 0);
    if (Math.abs(weighted - avg) > 0.6) problems.push(`按地区加权平均 ${weighted.toFixed(1)} ms 与全局平均 ${avg} ms 差异较大`);

    const img = manifest[id];
    if (!img) problems.push('无测速图片（只有文字资料）');
    else if (!fs.existsSync(path.join(ROOT, 'public', img.file))) problems.push(`图片文件不存在：${img.file}`);
    if (!fs.existsSync(path.join(notesDir, `${id}.md`))) problems.push('缺少原创解说文件');

    records.push({
      id, brandSlug: b.slug, brandName: b.name,
      dateText: dates.length === 2 ? `${dates[0]} 至 ${dates[1]} 之间（具体日期未注明）` : dates[0] ?? '未注明',
      dateExact: dates.length === 1 ? dates[0] : null,
      dateRange: dates,
      timeWindow: `${tm[1]}:${tm[2]}–${tm[3]}`,
      location: '中国测试（不含具体地区）',
      isp: null, device: null, software: null,
      period: field(t.lines, '网络时段'),
      source: field(t.lines, '数据来源'),
      protocol: field(t.lines, '协议') ?? null,
      metric: '客户端节点延迟（ms）',
      total, responded, timeouts, timeoutNodes, rate: rate ?? +((responded / total) * 100).toFixed(1),
      avg, min, max, regions,
      auxiliary: field(t.lines, '辅助策略（不计入统计）') ?? null,
      lowNodes: field(t.lines, '低延迟节点') ?? null,
      highNodes: field(t.lines, '高延迟节点') ?? null,
      abnormal: field(t.lines, '异常节点') ?? null,
      nodeNote: field(t.lines, '节点说明') ?? null,
      download: null, upload: null, jitter: null, packetLoss: null,
      image: img ? { src: img.file, width: img.width, height: img.height } : null,
      verification: 'owner-provided',
    });
    audit.push({ brand: b.name, id, problems, image: !!img });
  }
}
records.sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(OUT, JSON.stringify(records, null, 2) + '\n');

const L = ['# 测速资料审计（speedtest-audit）', '', `> 由 \`scripts/import-speedtests.mjs\` 自动生成。生成时间：${new Date().toISOString().slice(0, 10)}`, ''];
L.push('## 一、资料范围', '');
L.push('- 测速档案只来自品牌资料库中的【宽带节点实测图】记录（站长提供，客户端节点延迟）。');
L.push('- 这些整理图**不包含**下载速度、上传速度、抖动、丢包率，档案中对应字段一律为“图片未显示”，未做任何推算。');
L.push('- 测试运营商、设备、测试软件均未提供；地点仅为“中国测试”。除灵动云保留 2026-11-29 外，其他日期只知道在 2026-11-30 至 2026-12-02 之间。');
L.push('- 图片：原始文件保存在 `data-source/speedtests/originals/`，网站使用同内容副本，**未修改任何数值**；公开前人工检查，图中没有账户、订阅地址等敏感信息。');
L.push('- 【站长实测】（IPCheck.ing）与【品牌方提供测速】（MiaoKo）不生成独立档案，只在品牌详情页以“补充测速记录”原样列出并注明来源。', '');
L.push('## 二、档案清单与一致性检查', '', '| 品牌 | 档案 id | 图片 | 检查结果 |', '|---|---|---|---|');
for (const a of audit) L.push(`| ${a.brand} | ${a.id} | ${a.image ? '有' : '无'} | ${a.problems.length ? a.problems.join('；') : '✅ 数值自洽'} |`);
L.push('', `共生成 **${records.length}** 份测速档案（其中 ${records.filter((r) => r.image).length} 份带图片）。`, '');
fs.writeFileSync(AUDIT, L.join('\n'));
console.log(`[import-speedtests] 生成 ${records.length} 份测速档案。`);
