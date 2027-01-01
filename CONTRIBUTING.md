# 贡献指南

感谢你愿意让暖语更温暖、更好用！

## 本地开发

无需安装依赖：

```bash
git clone https://github.com/Metatron98/warmreply.git
cd warmreply
node --test tests/*.test.js
```

加载扩展：Chrome/Edge 打开扩展管理页 → 开发者模式 → 加载已解压的扩展程序 → 选择 `extension/`。
演示页：`python3 -m http.server 8000` 后打开 `http://localhost:8000/demo/`。

## 欢迎的贡献

- **新站点适配器**：在 `extension/content/adapters.js` 中新增适配器（`hosts`、`read(limit)`、`getInput()`），并更新 `extension/manifest.json` 的 `host_permissions` 与 `content_scripts.matches`，补 `tests/adapters.test.js` 用例。
- **新沟通技巧**：在 `extension/lib/playbook.js` 添加技巧（名称、摘要、步骤、示例、适用意图、公开来源），为对应意图补话术模板，并确保每个意图至少有一个技巧。
- **更自然的话术**：在 `extension/lib/engine.js` 的 `PROFILES` 中补充或润色各语气/各意图的句子，并在 `tests/engine.test.js` 中补测试。
- **Bug / 误判**：请附最小上下文片段（**请脱敏，不要附真实聊天内容或个人信息**）、期望意图与实际结果。

## 原则与底线

- 只做真诚、尊重边界的沟通辅助：不加入 PUA、操纵、欺骗、冒充他人或骚扰类话术。
- 不收集用户数据、不引入遥测、不加载远程代码；新增权限需在 PR 中说明必要性。
- 不逆向或自动操作即时通讯软件客户端；不自动发送消息。
- 动态文本一律使用 `textContent` 渲染，避免 XSS。

## 提交 PR

- 一次 PR 聚焦一件事，说明改了什么、为什么、如何测试。
- 确保 `node --test tests/*.test.js` 全部通过，JS 语法检查通过，manifest 校验通过。
- 提交信息用简短祈使句，例如 `Add Feishu adapter` 或 `Fix emoji duplication in long replies`。
