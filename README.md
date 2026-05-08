# gym_frontend_vue

独立 Vue 3 + Vite 前端项目，用于 RGBD 采集、打包上传和测量结果展示。前端本身不直接访问相机或读写本地文件，所有采集、文件落盘、zip 打包和后端上传能力都通过本地采集服务提供。

## 功能概览

- 展示本地采集服务、RGB 相机、Depth、后端服务和当前会话状态。
- 显示 RGB 实时预览。
- 触发正面、背面采集。
- 支持本地采集包自动打包上传。
- 支持手动选择 zip 包上传。
- 轮询后端测量任务进度。
- 展示手臂、肩宽、大腿、腰围等测量结果。

## 技术栈

- Vue 3
- Vite
- JavaScript
- CSS

## 运行依赖

- Node.js `^20.19.0 || >=22.12.0`
- npm
- 本地采集服务运行在 `http://127.0.0.1:7000`

开发时，Vite 会把前端的 `/api/*` 请求代理到本地采集服务：

```text
Vue frontend http://127.0.0.1:5173
  -> /api/* -> http://127.0.0.1:7000
```

## 本地启动

先安装前端依赖：

```powershell
npm install
```

启动本地采集服务，确保 `7000` 端口可访问。当前项目假设本地服务提供 `/api/health`、`/api/camera/stream`、`/api/capture/*`、`/api/upload/archive` 和 `/api/tasks/*` 等接口。

再启动前端：

```powershell
npm run dev
```

浏览器访问：

```text
http://127.0.0.1:5173
```

## 构建

```powershell
npm run build
```

构建产物会输出到 `dist/`，该目录不需要提交到 GitHub。

## 文件结构

```text
gym_frontend_vue/
├─ .vscode/
│  ├─ extensions.json          # 推荐 VS Code 插件
│  └─ settings.json            # 项目级编辑器设置
├─ public/
│  └─ favicon.ico              # 静态图标
├─ src/
│  ├─ components/              # 可复用界面组件
│  │  ├─ CaptureLogPanel.vue
│  │  ├─ HeroStatusPanel.vue
│  │  ├─ LivePreviewPanel.vue
│  │  ├─ MeasurementProcessingPanel.vue
│  │  ├─ MeasurementResultsPanel.vue
│  │  └─ SidebarNav.vue
│  ├─ composables/             # 业务状态与接口逻辑
│  │  ├─ useCaptureUpload.js
│  │  ├─ useHealthStatus.js
│  │  ├─ useMeasurementResults.js
│  │  └─ useRgbPreview.js
│  ├─ utils/
│  │  └─ client.js             # fetch 与状态样式工具
│  ├─ views/                   # 页面级视图
│  │  ├─ CaptureView.vue
│  │  ├─ OverviewView.vue
│  │  └─ ResultsView.vue
│  ├─ App.vue                  # 应用入口组件
│  └─ main.js                  # Vue 挂载入口
├─ .gitignore
├─ index.html
├─ jsconfig.json
├─ package-lock.json           # npm 依赖锁定文件，建议提交
├─ package.json
├─ README.md
└─ vite.config.js              # Vite 配置与 API 代理
```

## 建议提交到 GitHub 的内容

应该提交：

- `src/`
- `public/`
- `.vscode/extensions.json`
- `.vscode/settings.json`
- `.gitignore`
- `index.html`
- `jsconfig.json`
- `package.json`
- `package-lock.json`
- `README.md`
- `vite.config.js`

不应该提交：

- `node_modules/`
- `dist/`
- `.env`、`.env.*`
- 日志、缓存、测试截图和本地编辑器临时文件

## 使用 SSH 上传到 GitHub

如果这是第一次把本目录上传到 GitHub，可以在 GitHub 创建一个空仓库，然后在本地执行：

```powershell
git init
git add .
git commit -m "Initial frontend project"
git branch -M main
git remote add origin git@github.com:<your-user-or-org>/<your-repo>.git
git push -u origin main
```

如果本机还没有配置 SSH key，可以先生成并添加到 GitHub：

```powershell
ssh-keygen -t ed25519 -C "your-email@example.com"
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub
```

把输出的公钥添加到 GitHub 的 SSH keys 后，用下面命令检查连接：

```powershell
ssh -T git@github.com
```
