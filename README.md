# 品牌黑名单数据库

从 `phdsx-before-home-redesign-20261114-200941.zip` 中提取的独立站点。原始记录与图片按原文件保存。展示标题按原档案的定性概括，详情页可查看原标题。历史草稿未进入查询目录。

## 打开网页

在线浏览 [品牌黑名单数据库](https://phdsx.github.io/brand-blacklist-archive/)。

使用 Node.js 运行 `node scripts/export-html.mjs`，可生成能直接在浏览器打开的 `品牌黑名单.html`。文件内含数据库、样式和截图。

## 编辑数据

本地管理台需要 Node.js 18 或以上版本。在本目录执行：

```powershell
node manager/server.mjs
```

- [浏览品牌档案](http://127.0.0.1:8770/brand-blacklist/)
- [打开本地管理台](http://127.0.0.1:8770/)

可在命令后追加端口号。管理服务仅监听本机地址，前台运行时按 Ctrl+C 停止。

## 维护

- `dist/database/blacklist.json` 是展示页和本地管理台共同使用的数据库。管理台可维护品牌记录、分类与图片，图片存放在 `dist/assert/`。
- 同一事件可在多条记录中填写相同的关联事件标识。日期说明可记录活动上线、报道或截图传播等口径。
- 编辑后执行 `node scripts/export-html.mjs`，重新生成独立网页。
- 运行 `node scripts/validate-brand-blacklist.mjs` 核对分类、记录 ID、日期、来源链接格式和图片路径。
- 推送到 `main` 后，GitHub Actions 校验数据库并将 `dist/` 发布到 GitHub Pages。
