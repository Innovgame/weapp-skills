# weapp-skills

面向**原生微信小程序**开发、排障、样式治理与发版门禁的跨端 AI Agent Skills 仓库（兼容 Antigravity / Claude Code / Codex / `.agents`）。

## 目录结构

```text
weapp-skills/
├── install.sh                                  # 一键同步全部 skills 软链接至本机各 Agent
├── README.md
└── skills/
    └── wechat-webview-styling/                 # 标准 WebView 样式对齐、避坑与发版前验收
        ├── SKILL.md
        ├── references/patterns.md
        └── scripts/audit_webview_style.mjs
```

## 已收录 Skills

| Skill | 适用场景 | 附带工具 |
|---|---|---|
| [`wechat-webview-styling`](./skills/wechat-webview-styling/SKILL.md) | 原生微信小程序标准 WebView WXML/WXSS 样式开发、真机对齐排障、自定义顶栏/底栏几何校准、体验版上传前双主题截图门禁 | [`audit_webview_style.mjs`](./skills/wechat-webview-styling/scripts/audit_webview_style.mjs)（零依赖静态审计 CLI） |

## 安装与同步

将 `skills/*` 以软链接方式安装到本机已存在的 Agent 技能目录（`~/.gemini/config/skills`、`~/.claude/skills`、`~/.codex/skills`、`~/.agents/skills`）：

```bash
# 安装 / 更新全部 skills 软链接
./install.sh

# 查看当前链接状态
./install.sh --status

# 卸载本仓库创建的软链接
./install.sh --uninstall
```

## 独立运行静态审计脚本

```bash
node ./skills/wechat-webview-styling/scripts/audit_webview_style.mjs /path/to/your/miniprogram
```

支持检测：Skyline / `glass-easel` 误开启、`"style": "v2"` 按钮重置缺失、自定义组件缺失 `styleIsolation` / `:host` / `box-sizing: border-box`、WXSS 非法通配符 `*`、`inset:` 简写、多行 `<text>` 撑畸胶囊、`white-space: pre*` 模板缩进空行。
