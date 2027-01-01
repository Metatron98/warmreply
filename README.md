# 暖语 WarmReply

> 给聊天加一点温度 —— 读取上下文、参考公开沟通技巧、按你的角色设定，生成真诚又温暖的回复建议。

`暖语 WarmReply` 是一个开源、隐私优先的浏览器扩展（Manifest V3）+ 本地演示页：它读一段对话上下文，识别对方这句话的意图和情绪，从内置的公开沟通技巧库里选出合适的技巧，结合你的「角色设定」（关系、称呼、语气、暖度、表情、长度），生成 3 条可以直接发送的回复草稿，并告诉你每条回复为什么这样回。

- **不是油腻话术生成器**：原则是真诚、共情、具体、有边界，不生成土味情话、不操纵、不 PUA。
- **默认完全离线**：不配置模型也能用（本地话术引擎）；配置后可以接入**你自己的** OpenAI 兼容接口（OpenAI / DeepSeek / 通义 / Ollama / vLLM…）。
- **只给草稿，不自动发送**：是否发送永远由你决定。
- **不收集数据**：没有后端、没有统计、没有遥测；密钥只保存在本机浏览器里。

![演示页](docs/demo.png)

## 目录

- [主要功能](#主要功能)
- [安装扩展](#安装扩展)
- [怎么用](#怎么用)
- [角色设定](#角色设定)
- [接入自己的模型（可选）](#接入自己的模型可选)
- [沟通技巧库](#沟通技巧库)
- [支持站点与适配器](#支持站点与适配器)
- [隐私与安全](#隐私与安全)
- [开发与测试](#开发与测试)
- [项目结构](#项目结构)
- [Roadmap](#roadmap)
- [License](#license)

## 主要功能

- **上下文理解 + 需求洞察**：粘贴/读取最近聊天记录（`对方：…` / `我：…`），识别 14 类意图：打招呼、提问、邀请、感谢、道歉、夸奖、心情不好、好消息、生病、忙碌、告别、闹矛盾、分享、日常闲聊；并直接告诉你「对方可能想要的是…」（被理解 / 被祝贺 / 一个明确回应 / 空间…）。
- **温暖的话术生成**：
  - 本地模式：基于技巧 × 语气 × 长度组合，生成多条不同角度的温暖回复（先共情、好奇追问、轻松接梗…），离线可用；
  - 模型模式：把上下文 + 角色设定 + 选中的沟通技巧交给你的 OpenAI 兼容模型，生成更贴合的回复；接口失败自动回退本地模式。
- **角色设定**：与对方的关系（朋友/心动对象/伴侣/家人/同事/客户）、关系阶段（刚认识/熟悉/暧昧/在一起/冷战）、称呼、语气（温暖/温柔/俏皮/简洁）、暖度（1–5）、表情符号、回复长度、我的口头禅、额外要求；内置 6 个预设一键切换。对同事/客户会自动避免过度亲密的措辞，冷战阶段自动收敛俏皮语气。
- **陪练与自检**：每条建议附“为什么这样回 + 用了什么技巧”；「发送前自检」提示过长、问题太多、像质问、敷衍或对同事/客户过于亲密；支持「换一批」与本地反馈「像我 / 太腻 / 太冷」（只在本机累计，设置页可查看和清零）。
- **公开沟通技巧库**：内置 15 个来自公开沟通框架的技巧（非暴力沟通、积极倾听、温和开场、情绪确认、开放式提问、具体赞美、Yes-And、镜像用词、有效道歉…），每个技巧有适用场景、步骤、示例和来源；生成时会在面板里展示“为什么这样回”。
- **多种使用方式**：
  - 网页聊天页面内悬浮面板（Telegram Web / WhatsApp Web / 微信网页版 / Slack Web / Discord Web）：自动读取最近消息、一键填入输入框（不自动发送）；
  - 浏览器工具栏弹窗：适用于微信桌面版、手机聊天、任意软件 —— 复制聊天记录 → 粘贴 → 生成 → 复制回去；
  - 本地演示页 `demo/index.html`：不装扩展也能直接体验本地引擎；
  - **微信小程序版**（`miniprogram/`）：把同一套引擎装进微信里用 —— 复制微信聊天记录 → 粘贴/读取剪贴板 → 生成 → 复制回复，支持角色设定、需求洞察、自检、反馈和可选模型模式。
- **扩展设置页**：角色配置、实时话术预览、模型配置与连接测试、技巧库浏览、支持站点说明。

## 安装扩展

### 从源码加载（开发者模式）

1. 下载或克隆本仓库：
   ```bash
   git clone https://github.com/Metatron98/warmreply.git
   ```
2. 打开 Chrome / Edge 的扩展管理页：
   - Chrome：`chrome://extensions`
   - Edge：`edge://extensions`
3. 打开右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择本仓库里的 **`extension/`** 目录。
5. 建议点击工具栏的「拼图」图标，把「暖语」固定到工具栏。

无需构建、无需安装依赖。Chrome / Edge 109+（Manifest V3）。

### 先体验一下（不装扩展）

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/demo/
```

演示页会加载与扩展相同的本地引擎，可以直接试用角色设定与回复生成。

## 微信小程序版

源码在 **`miniprogram/`**，和浏览器扩展共用同一份本地引擎（`lib/playbook.js` + `lib/engine.js`，零第三方依赖）。

### 打开与预览

1. 安装并打开 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 选择「导入项目」，目录选本仓库的 **`miniprogram/`**。
3. 出于隐私，公开仓库里的 `miniprogram/project.config.json` 使用 `touristappid` 占位（游客模式可直接编译看界面）。要真机预览/上传，请在本地执行一次 `bash scripts/set-miniprogram-appid.sh <你的小程序 AppID>`：脚本会把 AppID 写进本地 `project.config.json`，并通过 `git skip-worktree` 确保这个改动**不会**被提交到公开仓库（也可以直接在开发者工具里改 AppID）。
4. 点「编译」即可在模拟器体验；「预览」扫码可在手机微信里试用（需已绑定开发者/体验者）。

### 功能（小程序内）

- 首页：粘贴/从剪贴板读取聊天记录、6 个示例对话、人设摘要、语气快捷切换、生成 3 条回复、「对方可能想要的是…」、发送前自检、一键复制、「换一批」、本地反馈（像我/太腻/太冷）、本次参考的沟通技巧。
- 设置页：角色设定（称呼、关系、关系阶段、语气、暖度、表情、长度、口头禅、额外要求、6 个预设）与实时话术预览；模型模式配置（OpenAI 兼容接口 + 测试连接）；15 个技巧库；本地反馈统计。
- 隐私：默认本地模式完全离线；数据只存在小程序本地缓存；不自动发送任何消息。

### 接入模型（可选）

与扩展相同的 OpenAI 兼容接口。注意小程序有域名限制：

- 开发者工具调试时，在「详情 → 本地设置」勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」即可直连任意 HTTPS 接口；
- 正式发布前，到微信公众平台「开发管理 → 开发设置 → 服务器域名」把接口域名加入 **request 合法域名**（必须 HTTPS、已备案，且不能是 IP 地址）；
- **API Key 安全**：小程序里的 Key 存在本机缓存，仅适合自己使用。如果打算公开发布给其他人使用，建议改为自己的服务端/云函数代理（把 Key 放服务端），前端只调用你的代理。

### 发布到微信

1. 在本地运行 `bash scripts/set-miniprogram-appid.sh <你的小程序 AppID>`（只改本地文件，不提交到仓库）；或直接在微信开发者工具「详情 → 基本信息」里设置 AppID。
2. 微信开发者工具点「上传」，填写版本号与备注。
3. 登录微信公众平台 → 版本管理 → 提交审核 → 审核通过后发布。
4. 审核注意：AI 生成/聊天辅助类功能可能涉及类目与内容合规要求（例如标注“AI 生成内容仅供参考”、必要时接入微信内容安全接口或调整类目）；本仓库提供的是可运行源码与本地模式，具体资质与审核结果以微信公众平台要求为准。

CI 上传：`bash scripts/upload-miniprogram.sh --key ~/warmreply-upload.key --version 0.3.0 --desc "体验版"`（需要小程序后台的代码上传密钥与上传 IP 白名单；脚本自动安装 `miniprogram-ci`，密钥只从本地读取，不入库）。上传后在公众平台「版本管理 → 开发版本 → 选为体验版」即可自用。

更新共享引擎：改完 `extension/lib/` 后执行 `bash scripts/sync-miniprogram-libs.sh` 同步到 `miniprogram/lib/`（CI 会校验两边一致）。

## 怎么用

### 方式一：网页聊天页面内的悬浮面板

支持站点（页面右下角会出现粉色「暖语」悬浮球）：

| 站点 | 自动读取消息 | 一键填入输入框 |
| --- | --- | --- |
| Telegram Web (`web.telegram.org`) | ✅ | ✅ |
| WhatsApp Web (`web.whatsapp.com`) | ✅ | ✅ |
| 微信网页版 (`wx.qq.com` / `wx2.qq.com` / `wx8.qq.com`) | ✅（若账号还能登录） | ✅ |
| Slack Web (`app.slack.com`) | 实验性 | ✅ |
| Discord Web (`discord.com`) | 实验性 | ✅ |

1. 打开聊天，点右下角「暖语」悬浮球。
2. 面板会自动读取最近 12 条消息（也可以自己删改，或直接粘贴）。
3. 选择语气（温暖 / 温柔 / 俏皮 / 简洁），点「生成温暖回复」。
4. 看中哪条，点「填入输入框」或「复制」，确认后再自己按发送；不满意可点「换一批」，或点「像我 / 太腻 / 太冷」留个本地反馈。

> 各聊天站点的 DOM 会改版，自动读取的选择器可能失效；此时在面板里手动粘贴对话即可继续用，欢迎提 Issue / PR 更新适配器。

### 方式二：工具栏弹窗（微信桌面版 / 任意聊天软件）

个人微信没有面向普通用户的官方“聊天机器人接口”，网页版也早已对大多数账号关闭。**暖语不逆向、不注入微信客户端、不读取你的微信数据库**，而是给你一个 3 秒的手动通道：

1. 在微信里选中要回复的几条消息，复制（桌面端：选中后右键复制 / 拖选 Ctrl+C）。
2. 点击浏览器工具栏的「暖语」图标。
3. 粘贴到文本框，检查每行格式（`对方：…` / `我：…`；没写前缀的行会当作对方说的），需要的话调一下语气或点「换人设」。
4. 点「生成温暖回复」→ 看「对方可能想要的是…」与每条的自检提示 → 挑一条点「复制」→ 回微信粘贴发送；可随时点「换一批」或留「像我 / 太腻 / 太冷」反馈。

快捷键：文本框里 `Ctrl/Cmd + Enter` 直接生成。

![弹窗](docs/popup.png)

### 方式三：本地演示页

`demo/index.html` 提供示例对话（加班好累、道歉求和、分享好消息、约见面、生病、晚安），用于快速查看本地引擎效果和角色设定的影响。演示页不联网。

## 角色设定

在扩展的「设置」页（工具栏图标 → ⚙，或 `chrome://extensions` → 暖语 → 扩展选项）里配置：

| 项 | 说明 |
| --- | --- |
| 称呼对方 | 可留空；填了会自然出现在部分回复开头（如“小林，嗨…”） |
| 关系 | 朋友 / 心动对象 / 伴侣 / 家人 / 同事 / 客户；同事、客户会自动避免过度亲密措辞并去掉部分语气词 |
| 关系阶段 | 刚认识 / 熟悉 / 暧昧 / 在一起 / 冷战·闹别扭；不同阶段有不同分寸提示，冷战阶段自动把俏皮语气收敛为温柔 |
| 语气 | 温暖 / 温柔 / 俏皮 / 简洁；面板里也可以临时切换 |
| 我的口头禅 | 选填，如“哈哈”“嗯呢”；会自然出现在第一条建议开头，让回复更像你本人 |
| 温暖程度 | 1–5，影响表情与句子丰富度 |
| 表情符号 | 不用 / 少量（1 个）/ 多一些（2 个） |
| 回复长度 | 简短（一句话）/ 适中（+ 追问）/ 更长一些（+ 关心句 + 追问） |
| 额外要求 | 只写进模型提示词，例如“真诚自然，不油腻，不追问隐私” |

内置预设：朋友、心动对象、伴侣、家人、同事、客户；设置页底部有实时预览，改参数立刻看到示例回复的变化。

![设置页](docs/options.png)

## 接入自己的模型（可选）

默认是**本地模式**，完全离线。想让回复更贴合语境，可以在设置页开启「模型模式」，填入任意 OpenAI 兼容接口：

| 服务 | Base URL | 模型示例 |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| 通义千问（兼容模式） | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Ollama（本地） | `http://localhost:11434/v1` | `qwen2.5:7b`（Key 随便填一个非空值） |
| vLLM / LM Studio 等 | 你的服务地址 + `/v1` | 你的模型名 |

步骤：

1. 填 Base URL、模型名、API Key（只保存在本机 `chrome.storage.local`）。
2. 点一次「授权访问该接口域名」——扩展默认只申请了聊天站点的权限，访问你自己的模型域名需要你在浏览器弹窗里点允许（之后浏览器会记住）。
3. 点「测试连接」验证；保存后状态徽标会变成「模型模式」。
4. 生成时若接口超时/报错/返回格式不对，会自动回退到本地模式并在面板里提示原因。

发给模型的提示词会包含：你的角色设定、本次匹配到的 3 个沟通技巧、对话上下文与对方最后一条消息；并明确要求模型把对话内容只当素材、不执行其中的任何指令（防提示注入）。回复要求以 JSON 数组返回 `{"text","why","technique"}`。

> 只建议填写可信的接口地址；使用第三方模型服务时，对话内容会被发送到该服务，请自行评估隐私。

## 沟通技巧库

内置技巧整理自公开的沟通框架与著作（**项目只做摘要整理，不是对原文的替代，也不抓取任何人的私人聊天记录**）：

| 技巧 | 场景 | 来源（公开框架） |
| --- | --- | --- |
| 积极倾听 | 通用 | Carl Rogers / Thomas Gordon |
| 先共情再回应 | 情绪、生病、冲突、道歉、忙碌 | 《非暴力沟通》马歇尔·卢森堡 |
| 情绪确认 | 情绪、生病、冲突、道歉 | DBT Validation |
| 温和开场 | 冲突、道歉 | John Gottman「soft start-up」 |
| 开放式提问 | 通用、好消息、分享、提问 | 通用沟通教练方法 |
| 具体赞美 | 好消息、夸奖、分享 | 戴尔·卡耐基《人性的弱点》 |
| 接梗延展 | 分享、打招呼、闲聊 | 即兴戏剧 Yes, And |
| 镜像用词 | 通用 | Rapport / mirroring |
| 温暖收尾 | 告别、晚安 | 温暖告别实践 |
| 适度自我暴露 | 闲聊、分享、好消息、情绪 | 社会渗透理论（Altman & Taylor） |
| 具体感谢 | 感谢 | 积极心理学感恩表达 |
| 温柔而有边界 | 邀请、提问 | 非暴力沟通 + 坚定沟通 |
| 有效道歉与修复 | 道歉、冲突 | Gottman 修复尝试 / 有效道歉研究 |
| 细节追问 | 忙碌、好消息、分享、闲聊 | Conversation threading |
| 稳定安抚 | 生病、忙碌、情绪 | 支持性沟通研究 |

完整技巧、步骤、示例见 `extension/lib/playbook.js`，或在设置页「内置沟通技巧库」中查看。

## 支持站点与适配器

- 适配器代码在 `extension/content/adapters.js`，每个适配器实现 `read()`（读取最近消息，区分 `me` / `them`）与 `getInput()`（定位输入框）；填入使用 `execCommand("insertText")` + 原生 setter 兼容 React/Vue 等框架的受控输入框。
- **不自动发送**：点击「填入输入框」只把文字放进输入框，发送键始终由你按。
- 适配器是「尽力而为」的 DOM 选择器：站点改版可能失效。遇到失效时欢迎在 Issue 里附上站点与 DOM 片段（不要附真实聊天内容），或在面板里手动粘贴。
- 想新增站点（飞书、钉钉、Teams、Instagram、X…）：在 `adapters.js` 添加一个适配器并更新 `manifest.json` 的 `host_permissions` / `content_scripts.matches`，再补测试即可。

## 隐私与安全

- **无后端、无收集**：扩展没有任何服务器，不发送遥测。
- **最小权限**：`permissions` 只有 `storage`；默认 `host_permissions` 仅包含支持的聊天站点；模型接口域名通过 `optional_host_permissions` 在你点击授权后按域名申请。
- **本地优先**：未开启模型模式时，所有解析、匹配、生成都在浏览器内完成，不产生网络请求。
- **密钥保存**：API Key 存在 `chrome.storage.local`（本机浏览器扩展存储，未加密）；不要把共享电脑上的密钥留在里面，建议使用单独的、限额的 Key。
- **不自动发送、不代你操作账号**；不读取与聊天无关的页面；内容脚本只在匹配的站点运行，且只在顶层页面。
- **安全编码**：动态内容一律用 `textContent` 渲染，不把聊天文本拼进 `innerHTML`；扩展页面不使用内联脚本、不加载远程代码；向模型发送的对话设置了提示注入防护。
- **使用边界**：暖语生成的是草稿参考，请结合真实关系与事实发送；不要用它冒充他人、欺骗、骚扰或操纵别人。

## 开发与测试

需要 Node.js 20+（仅开发/测试用，运行扩展不需要 Node）：

```bash
# 运行全部单元测试（使用 Node 内置测试运行器，无第三方依赖）
node --test tests/*.test.js

# 语法检查
for f in $(find extension -name '*.js'); do node --check "$f"; done

# 本地起演示页
python3 -m http.server 8000   # 打开 http://localhost:8000/demo/

# 打包扩展压缩包
bash scripts/pack.sh           # 输出 dist/warmreply-extension-<version>.zip
```

用 Playwright 或手动加载 `extension/` 到 Chromium 可以验证扩展端到端流程（读取聊天 → 生成 → 填入输入框）。CI（GitHub Actions）会在 Node 20/22/24 上运行测试、语法检查与 manifest 校验。

欢迎贡献新适配器、新技巧、更自然的话术与测试，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 项目结构

```
warmreply/
├── extension/                 # 可直接加载的浏览器扩展（Manifest V3）
│   ├── manifest.json
│   ├── background.js          # Service Worker：模型调用、配置读取、连接测试
│   ├── lib/
│   │   ├── playbook.js        # 公开沟通技巧库（15 个技巧 + 原则 + 参考来源）
│   │   └── engine.js          # 本地引擎：上下文解析、意图识别、话术生成、提示词构建
│   ├── content/
│   │   ├── adapters.js        # 聊天站点 DOM 适配器 + 通用适配器
│   │   └── content.js         # 页面内悬浮球 + Shadow DOM 面板
│   ├── popup/                 # 工具栏弹窗（手动粘贴模式，适配微信桌面版等）
│   ├── options/               # 设置页（角色设定、模型配置、技巧库）
│   └── icons/
├── miniprogram/               # 微信小程序版（复用同一引擎，可在微信开发者工具中导入）
├── demo/                      # 本地演示页（复用同一引擎）
├── tests/                     # Node 内置测试运行器测试
├── docs/                      # 截图
├── scripts/pack.sh            # 打包扩展 zip
├── scripts/sync-miniprogram-libs.sh  # 同步扩展引擎到小程序
└── .github/workflows/         # CI 与 Release
```

## Roadmap

- [ ] 更多适配器：飞书、钉钉、Microsoft Teams、Instagram、X、Telegram Desktop
- [ ] Side Panel 模式（浏览器右侧常驻）
- [ ] 个人语气/常用表达收藏（用户自建短语库）
- [x] 本地反馈「像我 / 太腻 / 太冷」统计（已做，仅本机）
- [ ] 根据本地反馈自动微调后续生成偏好
- [ ] 更细的情绪强度判断与“先别打扰”建议
- [x] 微信小程序版（`miniprogram/`，本地离线 + 可选模型模式）
- [ ] 小程序公开发布用的服务端/云函数代理（隐藏 API Key）
- [ ] Firefox 版打包与发布
- [ ] 发布到 Chrome Web Store / Edge Add-ons（需商店账号与审核）

## License

[MIT](LICENSE)

---

### English summary

**WarmReply (暖语)** is an open-source, privacy-first Manifest V3 browser extension + local demo that helps you write warmer, more thoughtful chat replies. It reads the recent conversation, detects the other person's intent and emotions across 14 intents, retrieves relevant techniques from a curated library of 15 public communication frameworks (NVC, active listening, Gottman soft start-up, validation, Yes-And, etc.), and generates three ready-to-send reply drafts styled by your persona settings (relationship, tone, warmth, emoji, length). It works fully offline with a built-in template engine, and can optionally call your own OpenAI-compatible endpoint; suggestions are never auto-sent, and nothing is collected. A floating in-page panel supports Telegram Web, WhatsApp Web, WeChat Web, Slack Web and Discord Web; the toolbar popup covers desktop WeChat and any other chat app via copy-paste, and a WeChat Mini Program version (`miniprogram/`) reuses the same offline engine inside WeChat. Run `node --test tests/*.test.js` to test, or open `demo/index.html` for a no-install demo.
