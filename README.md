# 通联万物 · 信达未来——通信工程 3D 虚拟展厅

一个可在浏览器中漫游的通信工程主题 3D 展厅，包含演进厅、组网厅、应用厅和未来厅。项目使用 React、TypeScript、Vite、Three.js 与 React Three Fiber；包含第三人称骨骼动画人物、展厅穿越、跳跃、背景音乐和展品交互。

展品与场景主要由程序化几何体搭建；人物模型及其授权说明随项目一起放在 `public/models/`。展品图片也随项目放在 `public/exhibits/`，无需从外部下载。

## 本地运行

需要 Node.js 18 或更新版本。

```bash
npm ci
npm run dev
```

Vite 会显示本地预览地址。要生成正式静态网页：

```bash
npm run typecheck
npm run build
npm run preview
```

构建后的静态文件在 `dist/`，可部署到支持静态网站托管的服务。

## 操作方式

1. 点击“进入漫游”或 3D 画面，进入漫游模式。
2. `W / A / S / D` 移动，按住 `Shift` 加速，按 `Space` 跳跃。
3. 移动鼠标转动视角；按 `Esc` 退出鼠标锁定。
4. 靠近展厅穿梭门时按 `E`；对准展品时按 `E` 或鼠标左键查看详情。
5. `V` 切换视角，`M` 开关背景音乐，`R` 回到入口。

界面右上角也提供进入漫游、视角、音乐、重置位置、操作说明和全屏按钮。

## 项目目录

- `src/scene/`：展厅场景、穿梭门、展品、人物与移动控制。
- `src/data/`：展厅、参观路线和展品配置。
- `src/audio/`：背景音乐与穿越音效。
- `src/state/`、`src/ui/`：共享状态和界面组件。
- `src/styles/`：页面样式。
- `public/models/`：人物模型及随附授权说明。
- `public/exhibits/`：展品展示图片。
- `dist/`：已构建的静态网页，可直接部署。

压缩包不含 `node_modules/`，安装依赖后即可运行；`package-lock.json` 用于锁定依赖版本。

## 模型许可

人物模型及使用说明见 `public/models/` 中的 `KAYKIT-LICENSE.txt`。重新分发或修改项目时，请保留该许可文件。

## GitHub Pages 部署

本项目已设置 `base: './'`，并提供 `.github/workflows/deploy.yml`。将本目录上传至 GitHub 仓库 `main` 分支后，在仓库 `Settings → Pages` 中选择 `GitHub Actions` 作为 Source，推送即自动构建并发布。详细步骤见 `GitHub-Pages-部署说明.md`。

注意：临时 Cloudflare Workers 预览链接（2026-11-28 发布）已过期，不能作为作业提交地址；正式提交请使用仓库的 GitHub Pages 链接。

## 说明

展品与数据用于教学和展示，示意模型不代表真实设备尺寸或实测指标。
