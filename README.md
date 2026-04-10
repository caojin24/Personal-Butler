# Personal Butler

个人订阅与账单管理工具，支持订阅记录、账单管理、图表统计、多维度查询。

## 技术栈

- **前端框架**: React 18 + Vite 6
- **UI 组件**: Ant Design 5
- **图表**: @ant-design/charts
- **状态管理**: Zustand
- **桌面框架**: Tauri 2
- **数据库**: SQLite（本地存储）
- **后端**: Rust

## 项目结构

```
personal-butler/
├── src/                          # 前端 React 代码
│   ├── main.jsx                  # React 入口
│   ├── App.jsx                   # 根组件（布局 + 导航）
│   ├── index.css                 # 全局样式
│   ├── pages/                    # 页面组件
│   │   ├── Dashboard/           # 首页（图表总览）
│   │   ├── Subscription/         # 订阅管理
│   │   ├── Bill/                # 账单记录
│   │   └── Category/            # 订阅分类管理
│   ├── store/                   # Zustand 状态管理
│   └── services/                # Tauri 命令调用封装
│       └── api.js                # 所有 Rust 命令的 invoke 封装
├── src-tauri/                    # Tauri/Rust 后端
│   ├── Cargo.toml               # Rust 依赖
│   ├── tauri.conf.json          # Tauri 配置
│   ├── capabilities/             # 权限配置
│   └── src/
│       ├── main.rs              # Rust 程序入口
│       └── lib.rs               # 核心逻辑（SQLite + 命令定义）
└── package.json
```

## 快速开始

### 环境要求

- Node.js 18+
- Rust 1.70+
- macOS（当前主要支持平台）

### 安装依赖

```bash
cd personal-butler
npm install
```

### 开发调试

```bash
# 前端热更新开发（Vite）
npm run dev

# Tauri 开发模式（自动启动前端 + 桌面窗口）
npm run tauri dev
```

> 注意：首次运行 `tauri dev` 需要下载 Rust 依赖，请确保网络畅通。

### 生产构建

```bash
npm run tauri build
```

构建产物位于：
- `.app`: `src-tauri/target/release/bundle/macos/Personal Butler.app`
- `.dmg`: `src-tauri/target/release/bundle/dmg/Personal Butler_x.x.x_aarch64.dmg`

## 数据存储

数据存储在本地 SQLite 数据库：

```
~/Library/Application Support/com.personal-butler/data.db
```

包含三张表：

| 表名 | 说明 |
|------|------|
| `category` | 订阅分类（名称、图标、颜色） |
| `subscription` | 订阅记录（名称、分类、费用、周期、起始日期） |
| `bill` | 账单记录（关联订阅、金额、日期） |

## 功能概览

### 总览（Dashboard）
- 本月/本年消费总计卡片
- 分类消费占比饼图（年度/月度）
- 近6个月消费趋势折线图
- 按年月筛选新增订阅列表，含费用总计
- 30天内即将续费的订阅列表

### 订阅管理
- 表格展示所有订阅
- 按分类筛选 / 名称搜索
- 按年份/月份筛选（基于起始日期）
- 底部表格总计：总费用、订阅数量、分类数量
- Drawer 新增/编辑订阅
- 支持月付/季付/年付周期
- 到期前通知功能

### 账单记录
- 按时间范围 + 分类筛选
- 账单可关联订阅（可选）
- 支持新增 / 删除账单

### 分类管理
- 自定义订阅分类
- 图标 + 颜色选择
- 支持新增 / 编辑 / 删除分类

## 数据流

```
React 前端 (invoke)
    ↓ 调用
Tauri 命令 (lib.rs)
    ↓ 执行
SQLite 数据库
    ↓ 返回
React 前端更新状态
```

前端通过 `@tauri-apps/api/core` 的 `invoke` 方法调用 Rust 中定义的命令，实现数据的增删改查。

## 常用开发命令

```bash
# 前端单独构建
npm run build

# Rust 单独编译（调试）
cargo build --manifest-path src-tauri/Cargo.toml

# Rust 单独编译（发布）
cargo build --release --manifest-path src-tauri/Cargo.toml
```

## 克隆后使用

克隆本仓库后，按以下步骤运行：

```bash
# 1. 安装前端依赖
npm install

# 2. 开发调试
npm run tauri dev

# 或直接构建生产版本
npm run tauri build
```

### 前置环境

确保已安装 Rust（如果没有，终端运行）：

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

安装完成后重复上面的步骤即可。
