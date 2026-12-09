# 部署指南（deployment-guide）

> 适用于 fanqiangtz.blog（Astro 静态站）。编写日期：2026-12-08。
> 本文只描述操作步骤；以下所有“验证”“提交”动作**截至本文编写时均未执行**，需站长在拥有域名与站长工具权限后亲自完成。

## 一、本地构建与检查

```powershell
npm ci
npm run build      # 自动执行：导入品牌 → 导入测速 → 内容校验 → astro build → 链接检查 → SEO 检查
npm run check      # TypeScript / Astro 类型检查
npm run lint       # 禁用词、敏感信息等静态检查
npm run test       # Playwright 功能与响应式测试（会自动启动 scripts/serve.mjs）
npm run preview    # 本地预览 dist，http://localhost:4321（真实 404 状态码，无尾斜杠 301）
```

任一检查报错时 `npm run build` 会失败，不要跳过检查强行发布。构建产物在 `dist/`。

## 二、Cloudflare Pages 部署

1. 将项目推送到 Git 仓库（GitHub / GitLab）。不要提交 `node_modules/`、`dist/`、`.indexnow-state.json`、`test-results/`。
2. Cloudflare 控制台 → Workers & Pages → 创建 → Pages → 连接仓库。
3. 构建设置：
   - 框架预设：Astro（或“无”）
   - 构建命令：`npm run build`
   - 输出目录：`dist`
   - 环境变量：`NODE_VERSION` = `22` 或更高（本地开发使用 Node 26）
4. 部署完成后，在“自定义域”中绑定 `fanqiangtz.blog`，并把 `www.fanqiangtz.blog` 301 到裸域（Cloudflare → 规则 → 重定向规则）。
5. SSL/TLS 设为“完全（严格）”，开启“始终使用 HTTPS”。

### 部署后必查

| 检查项 | 方法 | 期望结果 |
|---|---|---|
| 真实 404 | `curl -I https://fanqiangtz.blog/no-such-page/` | `HTTP/2 404`，返回 404.html 内容（含 noindex） |
| 尾斜杠 | `curl -I https://fanqiangtz.blog/navigation` | 308/301 到 `/navigation/` |
| robots | 打开 `/robots.txt` | 含 `Sitemap: https://fanqiangtz.blog/sitemap.xml` |
| sitemap | 打开 `/sitemap.xml` | 65 个 URL，不含 404 |
| canonical | 任一页面源码 | `https://fanqiangtz.blog/...` 带尾斜杠 |
| 图片 | `/images/speedtests/*.webp` | 5 张测速图均可访问 |

Cloudflare Pages 对存在 `404.html` 的静态站会自动返回 404 状态码；对 `xxx/index.html` 会自动处理尾斜杠跳转，无需额外配置。

## 三、Bing 网站管理员工具（未完成，需站长操作）

1. 登录 https://www.bing.com/webmasters ，添加站点 `https://fanqiangtz.blog/`。
2. 选择验证方式（三选一）：
   - **XML 文件**：下载 `BingSiteAuth.xml`，放入项目 `public/` 目录，重新部署，确认 `https://fanqiangtz.blog/BingSiteAuth.xml` 可访问后点击验证；
   - **Meta 标签**：把 `<meta name="msvalidate.01" content="...">` 加到 `src/layouts/BaseLayout.astro` 的 `<head>`；
   - **DNS CNAME**：在 Cloudflare DNS 添加 Bing 给出的记录。
3. 验证通过后：提交 `https://fanqiangtz.blog/sitemap.xml`；用“URL 检查”抽查首页、`/navigation/`、一个品牌页、一个测速页。
4. **没有拿到真实验证文件前，不要在任何文档中写“已验证”。** 当前 `public/` 中没有 `BingSiteAuth.xml`。

## 四、IndexNow（未完成，需站长操作）

1. 生成一个 32 位左右的随机 KEY（字母数字），例如在 PowerShell 中：

```powershell
-join ((48..57)+(97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

2. 新建 `public/<KEY>.txt`，文件内容只有这串 KEY，重新部署，确认 `https://fanqiangtz.blog/<KEY>.txt` 可访问。
3. 先预演（不发送）：

```powershell
$env:INDEXNOW_KEY = '<KEY>'; npm run indexnow
```

4. 确认清单无误后正式提交：

```powershell
$env:INDEXNOW_KEY = '<KEY>'; npm run indexnow -- --submit
```

脚本只提交 HTML 内容发生实质变化的 URL（对比 `.indexnow-state.json` 中的哈希），并把真实提交时间、HTTP 状态码写入 `docs/indexnow-log.md`。首次提交会包含全部页面。不要在没有内容变化时反复提交。

## 五、日常更新流程

1. **更新品牌资料**：把新版资料库 MD 放入 `data-source/brands/`（保留旧文件作留档），修改 `scripts/import-brands.mjs` 中的源文件名，新品牌需在 `brand-map.json` 中补充 slug；运行 `npm run build`，阅读 `docs/navigation-data-report.md` 中的冲突与缺失项。
2. **新增测速图**：原图放 `data-source/speedtests/originals/`，网站副本放 `public/images/speedtests/`，在 `manifest.json` 登记，并在 `src/content/speedtests/` 写 8 模块解说。图中没有显示的数值不得填写。
3. **更新文章**：修改 `src/content/articles/*.md` 时同步更新 frontmatter 的 `updated` 日期；正文不得出现 H1。
4. 每次发布前运行 `npm run build && npm run test`；发布后运行 IndexNow。
5. 推广链接变更时，只改资料库 MD，不要在页面中手写链接。

## 六、30 / 60 / 90 天复查计划

| 时间点 | 复查内容 |
|---|---|
| 上线后第 7 天 | Bing 站长工具：抓取错误、索引覆盖、sitemap 状态；Cloudflare 404 日志中的异常路径 |
| 第 30 天 | 品牌价格与套餐是否变化（逐家核对结算页）；补充浪网 22:00 测速图、全球云 / Sogo云 / 星岛梦 / 光速云测速资料；Bing 搜索表现中的查询词与 `docs/seo-keyword-map.csv` 对照 |
| 第 60 天 | 依据真实查询词调整标题与描述（不堆砌关键词）；检查已停运或跑路品牌并在 `/corrections/` 记录；复跑 Lighthouse |
| 第 90 天 | 全站内容审计：更新日期超过 90 天的文章逐篇复核；品牌资料完整度重新评分；更新 `docs/acceptance-report.md` 中的数据 |

复查结论如影响读者判断（价格变动、品牌停运、测速资料作废），须在 `/corrections/` 页面公开记录。
