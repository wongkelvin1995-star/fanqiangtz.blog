# 翻墙梯子 / Fanqiang Navigation

https://fanqiangtz.blog/ 的源码：中文翻墙知识与梯子导航博客，Astro 静态站。编辑：啊南。

## 常用命令

```powershell
npm ci
npm run build     # 导入资料 → 内容校验 → 构建 → 链接检查 → SEO 检查
npm run preview   # 本地预览 dist（http://localhost:4321）
npm run test      # Playwright 功能与响应式测试
npm run check     # 类型检查
```

## 目录

| 路径 | 内容 |
|---|---|
| `data-source/brands/` | 品牌资料库 MD（只读原件）与 `brand-map.json`（中文名 → slug） |
| `data-source/speedtests/` | 测速原图与 `manifest.json` |
| `src/data/generated/` | 构建时由脚本生成的 `brands.json`、`speedtests.json`，不要手改 |
| `src/content/` | 文章、品牌解说、测速解说、首页内容块（Markdown） |
| `src/data/faq.json` | 35 条 FAQ |
| `scripts/` | 导入、校验、链接检查、SEO 检查、IndexNow 提交、关键词地图 |
| `docs/` | 数据报告、审计报告、验收报告、部署指南 |

## 内容规则

所有内容规则见 `docs/content-brief.md`，主要有：

- 不虚构使用经验、测试历史或用户评价。
- 不使用绝对化表述。
- 图片未显示的数值不得填写。
- 推广链接必须标注，并带 `rel="sponsored nofollow noopener"`。

部署与上线后的复查见 `docs/deployment-guide.md`，当前完成情况见 `docs/acceptance-report.md`。
