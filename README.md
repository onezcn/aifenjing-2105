# AI 漫剧短视频生成器

> 输入一句话主题，基于创作模板生成带运镜、音画卡点的漫剧短视频成片，可直接发布到 B 站 / 抖音 / 视频号。

「佳蓝造物 · 每日一造」系列第 1 个开源小工具。

## ✨ 特性

- **一句话出片**：输入一个热点 / 痛点 / 一句话创意，自动生成「群口相声 / 职场吃瓜局」风格的漫剧对话剧本
- **固定角色阵容**：7 个高辨识度角色（老板 / 摸鱼小师妹 / 江湖百晓生 / 张屠夫 / 算账老板娘 / 吃瓜圣女 / 扫地僧），情绪枚举驱动动画与运镜
- **AI 配音**：自动匹配男女音色（Edge TTS），台词逐句配音
- **音画卡点**：按台词节奏生成时间轴，运镜 + 音画卡点成片
- **本地优先**：内置引擎运行库与角色素材，clone 即用；LLM 通道可切换（佳蓝官方 / OpenAI 兼容 / 内置示例）
- **一体化服务器**：内置 onez-server（Node + PHP.wasm + 文件数据库），零外部数据库依赖

## 🎬 效果演示

[![点击播放演示视频](static/demo_cover.jpg)](static/demo.mp4)

> 未生成前即可预览漫剧成片效果；点击封面播放示例视频（GitHub 仓库内直接预览）。

## 🚀 快速开始

要求：**Node.js >= 20.10**（`@php-wasm` 要求）、npm

```bash
npm install
npm start        # 或 node server.js
```

打开 http://localhost:3000 ，输入主题生成你的第一条漫剧短视频。

> 未配置 AI Key 时，使用内置示例剧本，完整流程（剧本 → 配音 → 时间轴 → 播放）依然可跑通。

## ⚙️ 配置

所有配置保存在 `data/settings.json`（首次运行自动生成，**已被 .gitignore 忽略，不会提交**）。

### AI 通道（剧本生成）

| 配置项 | 说明 |
| --- | --- |
| `ai_provider` | `jialan`（佳蓝官方，需 Key）/ `openai`（OpenAI 兼容，默认） |
| `jialan_api_key` | 佳蓝官方 API Key（可选） |
| `openai_base_url` | 服务地址，默认 `https://api.deepseek.com/v1`，可填任意 OpenAI 兼容中转 |
| `openai_api_key` | 你的 API Key |
| `openai_model` | 模型名，默认 `deepseek-v4-flash` |

留空 Key → 使用内置示例剧本。

### TTS（配音）

`tts_voice` / `tts_voice_male` / `tts_voice_female`（默认 XiaoxiaoNeural / YunjianNeural）、语速 `tts_rate`、音调 `tts_pitch`、音量 `tts_volume`。

## 📁 目录结构

```
├── server.js            # 一体化服务器（静态资源 + WebSocket + RPC + PHP.wasm + AI 剧本接口）
├── api.php / index.php / play.php   # 页面与接口
├── pages/               # 工作台 / 播放页
├── lib/                 # PHP 运行时库 + 作品存储
├── plugins/             # onez 插件（cache/data/fetch/json）
├── prompt.md            # 剧本生成系统提示词（角色谱系 / 情绪枚举 / Zod 约束 / 安全边界）
├── js/                  # 前端（含 onez.engine.min.js 引擎运行库）
├── static/              # 角色素材 / 音效 / 字体 / 赞赏码
├── examples/            # 示例剧本
└── data/                # 作品与设置（运行时生成，不入库）
```

## 🧩 作品与数据

- 作品：`data/works/{id}.json`；配音：`static/tts/{id}/*.mp3`
- 文件数据库：`data/`（MongoDB 风格 API，`@seald-io/nedb`），HTTP 层已禁止访问该目录

## 📄 许可

- **工具源码**：MIT（版权：沧州佳蓝网络科技有限公司），见 [LICENSE](./LICENSE)
- **`js/onez.engine.min.js`（佳蓝引擎运行库）**：**专有组件**，仅授权随本工具使用，**禁止二次分发 / 反编译 / 商用**（见 LICENSE「专有组件例外」与 [NOTICE.md](./NOTICE.md)）
- **第三方依赖**：见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)（含 GPL-2.0-or-later 组件，分发时请注意义务）

> 本工具由「佳蓝造物」出品：每天一个原创开源小工具，AI 生成、极简交付。

## 💛 支持 / 赞赏

如果这个工具对你有帮助，欢迎请作者喝杯咖啡 ☕ 打赏随心，感谢支持开源。

<table>
  <tr>
    <td align="center"><img src="static/donate/wechat.png" width="220" alt="微信赞赏码" /><br/><b>微信</b></td>
    <td align="center"><img src="static/donate/alipay.jpg" width="220" alt="支付宝赞赏码" /><br/><b>支付宝</b></td>
  </tr>
</table>

> 打赏是纯支持，不会解锁任何功能；工具本体永久开源（MIT）。
