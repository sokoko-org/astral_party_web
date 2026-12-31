# 星盘 Astrolabe

吉星派对玩家战绩与全服统计。

## 开发

```bash
npm install
npm run dev
```

未配置 `ASTRAL_API_BASE` 时，开发环境读取本地 `.dev-fixtures/` 样本。

站点地址用于 canonical、sitemap 与分享卡片：优先读 `SITE_URL`，在 Vercel 上未设置时使用生产域名。

## 素材

```bash
npm run sync-assets -- <cwebp> [--photos <dir>] [--art <dir>] [--relics <dir>] [--relic-table <Relic.json>] [--hero-names <names.json>]
```

转换为 WebP 写入 `public/`，只处理给出的选项。
