# GitHub Pages 部署说明

本项目已按 GitHub Pages 仓库子路径部署要求进行配置：

- `vite.config.ts` 中已设置 `base: './'`，构建产物可通过相对路径加载 JS/CSS/图片/模型。
- `.github/workflows/deploy.yml` 提供 GitHub Actions 自动构建与 Pages 发布流程。
- `dist/` 为已验证的生产构建产物；也可由 Actions 重新生成。

## 上传仓库

1. 在 GitHub 新建公开仓库，例如 `telecom-pavilion`。
2. 将本目录（源码包解压后的根目录）全部文件上传到仓库 `main` 分支。不要只上传 `dist/` 压缩文件；作业要求提交源文件与制作说明。
3. 保留 `README.md`、`package.json`、`package-lock.json`、`src/`、`public/`、`dist/`、模型许可文件和 `.github/workflows/deploy.yml`。`node_modules/` 不需要上传。

## 开启 Pages

1. 进入仓库 `Settings` → `Pages`。
2. `Build and deployment` → `Source` 选择 `GitHub Actions`。
3. 推送或重新运行 `Deploy to GitHub Pages` 工作流。
4. 工作流完成后，在 `Settings` → `Pages` 顶部复制 `Your site is live at ...` 链接，即为可访问的 GitHub Pages 地址。

## 验证

- 打开 Pages 链接，确认首页加载、展品图片可见、人物模型可见、四个展厅导航均可切换、穿梭门按 E 可用。
- 若页面空白或资源 404，检查 `vite.config.ts` 是否保留 `base: './'`，并重新执行 `npm run build`。
- 若 404 或工作流失败，检查仓库是否为公开、Actions 权限是否允许 `pages: write` 与 `id-token: write`。

## 本地运行

```bash
npm ci
npm run dev
```

正式构建：

```bash
npm run typecheck
npm run build
npm run preview
```
