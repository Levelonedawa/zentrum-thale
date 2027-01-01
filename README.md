# Samten Dropen Ling 网站

Tibetisch-Buddhistisches Zentrum Thale · 塔勒藏传佛教中心 · བསམ་གཏན་འགྲོ་ཕན་གླིང་།

四种语言（德语、英语、中文、藏语），72 个页面，没有任何依赖。改完 `content/` 里的文件并推送到 GitHub，网站约一两分钟后自动更新。

## 第一次上线

1. 在 GitHub 新建仓库，例如 `zentrum-thale`。
2. 把本文件夹的内容推上去（`.github` 文件夹也要包括在内）：
   ```
   git init -b main
   git add .
   git commit -m "Website"
   git remote add origin https://github.com/用户名/zentrum-thale.git
   git push -u origin main
   ```
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**。
4. Actions 页面里重新运行一次 “Website veröffentlichen”。网址是 `https://用户名.github.io/zentrum-thale/`。

免费 GitHub 账户的 Pages 需要公开仓库。

## 域名

1. 在 `content/site.json` 填 `"domain": "你的域名.de"`。
2. 在仓库 Settings → Pages → Custom domain 填同一个域名，按 GitHub 的提示设置 DNS。
3. DNS 生效后勾选 Enforce HTTPS。

## 正式公开之前必须做

在 `content/site.json` 里：

- 填地址、`email`、`phone`、`openingHours`
- 填 `legal`（Impressum 必填），填 `bank`（填了 `holder` 和 `iban` 后二维码转账自动出现）
- 把 `showExamples` 改为 `false`，所有示例活动就会消失
- 只有拿到公益资质（Gemeinnützigkeit）后才把 `taxDeductible` 改为 `true`

Impressum 和 Datenschutz 是模板，黄色标记处要填写，发布前请找懂德国法律的人看一遍。

## 日常更新

| 想改什么 | 文件 |
|---|---|
| 名称（`name`）、副标题（`descriptor`）、地址、银行、社交媒体 | `content/site.json` |
| 活动 | `content/events.json` |
| 新闻 | `content/news/日期-标题.md`（复制一篇旧的来改） |
| 老师 | `content/teachers.json` |
| 照片 | 图片放 `static/images/`，在 `content/gallery.json` 的 `image` 写 `images/文件名.jpg` |
| Logo | `static/logo-dunkel.webp`（浅色背景用）、`static/logo-hell.webp`（深色背景用），小图标 `static/icon-*.png` |
| 视频、音频、PDF | `content/media.json` |
| 页面文字 | `content/pages.json` |
| 按钮和菜单文字 | `content/ui.json` |
| 常见问题、词汇表、节日说明 | `content/faq.json`、`glossary.json`、`holydays.json` |

活动字段：`category` 是 `meditation`、`lehre`、`ritual`、`kultur` 之一；`repeat` 是 `weekly` 或 `biweekly`；`until` 是重复结束日期；`except` 是取消的日期列表，如 `["2027-04-07"]`。

老师格式：
```json
[{ "image": "images/lama.jpg", "name": "Lama …", "role": {"de": "", "en": "", "zh": "", "bo": ""}, "bio": {"de": "", "en": "", "zh": "", "bo": ""} }]
```

影音格式：
```json
[
  { "type": "video", "youtubeId": "YouTube视频ID", "date": "2027-02-07", "title": {"de": "", "en": "", "zh": "", "bo": ""} },
  { "type": "audio", "file": "audio/losar.mp3", "date": "2027-02-07", "title": {"de": "", "en": "", "zh": "", "bo": ""} },
  { "type": "pdf", "file": "downloads/tara.pdf", "title": {"de": "", "en": "", "zh": "", "bo": ""} }
]
```

不想碰代码的同事可以用 [Pages CMS](https://app.pagescms.org) 登录 GitHub 编辑新闻、活动和图片，配置在 `.pages.yml`。

## 表单

`formEndpoint` 为空时，表单会打开访客的邮件程序（需要先填 `email`）。想直接在网站上发送，就把一个接受 JSON 的表单服务地址（例如 Formspree，或自己的 Cloudflare Worker）填进 `formEndpoint`，并在 `src/legal.mjs` 的隐私政策里补上服务商名称。

## 本地预览

需要 Node 20 以上：`npm run dev`，然后打开 http://localhost:4173 。改 `content/` 会自动重新生成，刷新页面即可。

## 藏历

`src/js/tibcal.js` 按浦派历法计算，任何年份都能用，不需要每年更新。已和公开的 2027 年藏历对照 102 个日期，全部一致。

## 语言

每段文字都有 `de`、`en`、`zh`、`bo` 四个字段。藏语留空时显示英语。新闻文件里依次用 `<!-- en -->`、`<!-- zh -->`、`<!-- bo -->` 分开。
