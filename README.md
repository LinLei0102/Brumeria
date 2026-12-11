# Brumeria（迷雾之境）简体中文

[Brumeria](https://brumeria.noxrynstudio.com) 的社区简体中文汉化，基于线上 **v78.6** 单文件构建，用**运行时词典**注入，不改游戏逻辑、不动存档格式。

**在线版**：<https://linlei0102.github.io/Brumeria/> —— 打开根地址直接进游戏。

---

## ⚠️ 关于联机与线上功能

本仓库是纯静态前端汉化版，**不提供也不保证**下列依赖作者服务器的功能：

- ⚔️ 竞技场联机（PeerJS P2P）
- 🛡️ 公会（成员同步、公会首领）
- 🏆 全球排行榜
- ☁️ 线上存档同步

需要这些功能，请到**官方站**游玩：<https://brumeria.noxrynstudio.com/brumeria.html>

汉化版的进度只保存在本机浏览器的 `localStorage` 里，与官方站存档**互不相通**；也不要把汉化版的存档当成官方存档。

游戏内点公会 / 竞技场 / 排行榜会弹出提示，设置面板顶部也有同样的说明。

---

## 汉化方式

游戏自带 `I18N_EN`（1,767 条 法→英）与 `tr()` 运行时翻译器，覆盖 DOM 文本节点、`title / placeholder / aria-label` 属性、Canvas `fillText / strokeText`。汉化沿用同一机制：

1. 新增 `I18N_ZH` **2,303 条** 法→中，`LANG` 从二态扩成三态 `fr / en / zh`；
2. `tr()` 中文后处理：`8 h 23 min → 8 小时 23 分`、`25 s → 25 秒`、`« X » → 「X」`、怪物名倒装（`Fripouille sauvage → 野生 弗里普伊`）；
3. 更新日志用独立数组 `NEWS_ZH`，英法模式仍读原文；
4. 字体栈补 CJK（含 Canvas `font`），并关闭 Service Worker 缓存；
5. DOM 层游戏名统一为「迷雾之境」，位图 logo / 图标保留 `Brumeria`。

## 覆盖情况

| 项 | 数值 |
| --- | --- |
| 词典条目 | **2,303** |
| 更新日志整段译文 | 298 |
| 全 UI 审计（headless 遍历标题→战斗→5 主标签→全部子标签→设置→更新日志→四个首页面板） | 可见文本 1,058 条，**拉丁残留 0**，**Canvas 残留 0** |

## 语言切换

- 标题屏左上角 🇫🇷 / 🇬🇧 / 🇨🇳 按钮循环切换；
- **⚙️ 设置 → 🌐 语言 / Language**（推荐）；
- URL 参数：`?lang=zh`（如 `https://linlei0102.github.io/Brumeria/?lang=zh`）。

语言只是本机设置（`localStorage.brumeriaLangue`），**不进存档**，随时可切回原版语言对照。

## 仓库结构

```
index.html         汉化版游戏（部署入口，打开根地址直接进游戏）
brumeria.html      同一份游戏的兼容别名（旧链接仍可用）
zh/                译文源
  i18n.zh.json       合并后的法→中词典（2,303 条）
  parts/             分片译文（part1-5）
  news.zh.json       更新日志译文
  supplement.zh.json 短词 / 装备名 / 怪物名 / 技能名等补充
  extra.zh.json      英语词典漏收的 136 条文案
tools/
  build.cjs          构建：合并译文 → 注入三态语言 → 产出 brumeria.html（缺 key 即报错）
  audit-final.cjs    无头浏览器全 UI 审计，统计中文残留
  serve.cjs          本地静态服务器
upstream/            上游 v78.6 原版镜像（对照 / 回滚）
```

## 构建与维护

```bash
node tools/serve.cjs . 8124        # 本地预览 http://127.0.0.1:8124/
node tools/build.cjs --deploy      # 重新构建（--deploy 注入汉化说明与联机提示）
node tools/audit-final.cjs         # 全 UI 审计
```

上游更新时的流程：把新版 HTML 换进 `upstream/` → 跑 `build.cjs`（缺 key 会直接抛错，不会静默漏翻）→ 用审计脚本找出新的拉丁残留 → 补进 `zh/supplement.zh.json` → 复查 → 提交。

## 许可与致谢

游戏本体与美术版权归作者 **FrenchGuyy & Ryutsukii** 所有（见 [LICENSE](LICENSE)），本仓库只包含**译文与构建脚本**，未修改游戏逻辑；联机库 PeerJS 许可见 [PEERJS_LICENSE.txt](PEERJS_LICENSE.txt)。

原版：<https://brumeria.noxrynstudio.com/brumeria.html>
