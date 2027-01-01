# 暖语 WarmReply 微信小程序版

这是暖语的微信小程序源码，与浏览器扩展共用同一份本地引擎（`lib/playbook.js`、`lib/engine.js`，零第三方依赖）。

## 快速开始

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 导入项目，选择本目录 `miniprogram/`。
3. `project.config.json` 里 `appid` 默认是 `touristappid`（游客模式可编译预览）；真机预览/上传请替换成你自己的小程序 AppID。
4. 点击「编译」，在模拟器中体验；点击「预览」扫码在手机微信试用。

## 目录结构

```
miniprogram/
├── project.config.json      # 项目配置（appid 在这里改）
├── app.js / app.json / app.wxss
├── sitemap.json
├── lib/
│   ├── playbook.js          # 公开沟通技巧库（15 个技巧）
│   └── engine.js            # 本地引擎：意图识别、话术生成、自检、提示词构建
├── utils/
│   ├── store.js             # 本地缓存：人设、模型配置、反馈统计
│   └── llm.js               # OpenAI 兼容接口调用（wx.request）
└── pages/
    ├── index/               # 首页：粘贴对话 → 生成回复 → 复制
    └── settings/            # 设置：角色设定、模型、技巧库、反馈
```

## 使用方式

1. 在微信里复制要回复的几条消息。
2. 打开暖语小程序，点「从剪贴板粘贴」（或长按输入框手动粘贴），每行一条；可写 `对方：…` / `我：…`，没写前缀的行当作对方说的。
3. 选语气，点「生成温暖回复」；查看「对方可能想要的是…」、回复、为什么这样回和自检提示。
4. 点「复制」，回微信粘贴发送。小程序不会自动发送任何消息。

## 模型模式（可选）

- 设置页填写 Base URL、模型名、API Key，点「测试连接」。
- 开发者工具：详情 → 本地设置 → 勾选「不校验合法域名…」即可调试任意 HTTPS 接口。
- 正式发布：在小程序后台「开发管理 → 开发设置 → 服务器域名」把接口域名加入 request 合法域名（HTTPS、已备案）。
- **Key 安全**：Key 存在本机缓存，只适合自己用；公开发布请改成自己的服务端/云函数代理。

## 发布提示

- 上传：开发者工具「上传」→ 微信公众平台版本管理 → 提交审核 → 发布。
- AI 生成/聊天辅助类功能可能涉及类目与内容合规要求（如标注“AI 生成内容仅供参考”、接入内容安全能力等），以微信平台审核要求为准。
- 更新共享引擎：在仓库根目录执行 `bash scripts/sync-miniprogram-libs.sh`，然后重新编译。

## 用 miniprogram-ci 上传（可选）

适合让脚本/AI 代你上传开发版本：

1. 微信公众平台「开发管理 → 开发设置 → 小程序代码上传」：
   - 生成并下载**代码上传密钥**，保存到本机 `~/warmreply-upload.key`（不要放进仓库）；
   - 在同一页面把执行上传这台机器的公网 IP 加入**上传 IP 白名单**。
2. 确保本机 `miniprogram/project.config.json` 已写入真实 AppID（`bash scripts/set-miniprogram-appid.sh <AppID>`，不会提交到 git）。
3. 在仓库根目录执行：

```bash
bash scripts/upload-miniprogram.sh --key ~/warmreply-upload.key --version 0.3.0 --desc "暖语体验版"
# 只生成预览二维码：
bash scripts/upload-miniprogram.sh --key ~/warmreply-upload.key --preview --qr dist/preview.jpg
```

脚本会自动在 `~/.warmreply-ci` 安装 `miniprogram-ci`，读取本地 AppID 和密钥上传，不会把密钥写入仓库或打印出来。

4. 上传成功后，打开 [微信公众平台](https://mp.weixin.qq.com) → 管理 → 版本管理 → 开发版本 → 点「选为体验版」，并确认自己是体验成员（管理员默认可用），即可在微信里长期使用体验版。

## 开发测试

仓库根目录执行：

```bash
node --test tests/*.test.js
```

测试覆盖小程序页面逻辑（使用 mock 的 `wx` / `Page`）、本地存储、模型调用与失败回退，以及扩展与小程序 `lib/` 文件一致性校验。
