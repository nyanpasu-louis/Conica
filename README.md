# Dandelin

Dandelin 是一个静态圆锥曲线实验室。`lab` 是 Git 仓库根目录，网站文件集中在 `dist/`，可直接由静态服务器提供。

```text
lab/
├── .github/workflows/pages.yml   GitHub Pages 部署流程
├── dist/
│   ├── index.html
│   ├── app.js
│   ├── geometry.js
│   ├── style.css
│   └── fonts/
├── test.cjs
└── README.md
```

## 部署到 GitHub Pages

1. 在目标 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 提交并将 `lab` 仓库推送到目标 GitHub 仓库的默认分支。仓库中应直接包含 `.github/` 和 `dist/`。
3. 在 **Actions → Deploy to GitHub Pages** 查看部署状态。也可以在该页选择默认分支手动运行。

工作流先运行几何测试，再将 `dist/` 发布为站点根目录。脚本、样式和字体均使用相对路径，支持 `https://<用户名>.github.io/<仓库名>/`。

## 本地检查

在 `lab` 目录运行 `node test.cjs`。双击 `dist/index.html` 可打开页面。
