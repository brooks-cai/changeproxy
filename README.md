# changeproxy

`changeproxy` 是一个基于 Wails + React + TypeScript 的桌面工具，用来管理并快速切换 Claude Code 和 Codex 的代理配置。

它主要适合下面这些场景：

- 在多个 API 代理地址之间快速切换
- 分别维护 Claude Code 和 Codex 的不同配置
- 从本机现有配置导入后再保存为可复用的 profile
- 在切换 Codex 配置后，顺手重启 VSCode 扩展宿主

## 功能概览

- 支持 `Claude Code` 配置管理
- 支持 `Codex` 配置管理
- 支持新增、编辑、删除配置
- 支持一键应用指定配置
- 支持检测本机 Codex CLI / 桌面版是否已安装
- 支持从当前本机配置导入

## 配置文件位置

程序会读写以下本机配置：

- 应用自身配置：`~/.changeproxy/profiles.json`
- Claude Code 配置：`~/.claude/settings.json`
- Codex 配置：`$CODEX_HOME/config.toml` 或 `~/.codex/config.toml`
- Codex 鉴权信息：`$CODEX_HOME/auth.json` 或 `~/.codex/auth.json`

## 开发环境

建议准备：

- Go
- Node.js / npm
- Wails CLI

安装 Wails CLI：

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

## 本地开发

在项目根目录执行：

```bash
wails dev
```

这会同时启动 Wails 和前端开发环境，适合日常联调。

## 构建

生成桌面应用：

```bash
wails build
```

项目中也提供了 Linux amd64 的构建脚本：

```bash
./scripts/build-linux-amd64.sh
```

## 项目结构

```text
.
├─ app.go                    # Wails 后端入口与业务方法
├─ claude.go                 # Claude Code 配置读写
├─ codex.go                  # Codex 配置读写
├─ profiles.go               # Profile 存储与规范化
├─ frontend/                 # React 前端
└─ scripts/                  # 构建脚本
```

## 作者

- Author: caizh
- Email: brookstscai@gmail.com
